import { bump, defineEffect, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { steamJet } from '../../shapes/steam.ts';

type Params = 'period' | 'jetLength' | 'direction' | 'burstDur' | 'billow' | 'spread' | 'wisp' | 'buoyancy';

// 2 seconds: exact whole number of steps in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
const RELEASE = 0.6;
const UP = Math.PI / 2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Local 0..1 progress inside [startSec, startSec + durSec] within the 2 s loop, or -1 outside. */
function localU(u: number, startSec: number, durSec: number): number {
  const t = u * PERIOD;
  if (t < startSec || t > startSec + durSec) return -1;
  return (t - startSec) / durSec;
}

/** Both full and reduced-motion versions share one builder; `calm` softens the blast surge and velocity streaks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.jetLength;
  const dir = fx.p.direction;
  const cx = Math.cos(dir);
  const sy = Math.sin(dir);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';

  // Period 2 fires 1 rhythmic burst per 2 s loop; period <= 1.4 fires 2 faster bursts per 2 s loop.
  const doubleBurst = fx.p.period <= 1.4;
  const maxBurst = doubleBurst ? Math.min(fx.p.burstDur, 0.42) : fx.p.burstDur;
  const burstStarts: readonly number[] = doubleBurst ? [0.1, 0.1 + fx.p.period * 0.9] : [0.12];
  const puffLifeMax = doubleBurst ? 0.46 : 0.74;
  const puffLifeMin = doubleBurst ? 0.3 : 0.48;

  // Jet core quad spans from the vent mouth (0, 0) out along `dir` for ~62% of jetLength before breaking into billows.
  const coreLen = L * 0.62;
  const quadW = coreLen * 0.61; // x0 = -0.82 puts the vent mouth right at (0, 0)
  const quadH = Math.max(0.68, L * Math.sin(Math.min(0.75, fx.p.spread)) * 0.96);
  const jetCenterX = cx * (coreLen * 0.5);
  const jetCenterY = sy * (coreLen * 0.5);
  const flare = Math.min(0.58, 0.28 + fx.p.spread * 0.58);

  // Pale steam palettes: mostly `hot` (pale cream/vapor) shading gently into `primary` so it reads as pale steam
  // rather than fire in toon/pixel while staying 100% responsive to recolours, hue and saturation.
  const steamColors: readonly Role[] = [hot, hot, 'primary'];
  const wispColors: readonly Role[] = [hot, 'primary'];

  // Clean shrink-out curves for stop() so the last burst trails off cleanly with zero flat-theme ghosts.
  const closeJet = { size: keys([0, 1], [0.22, 0]) };
  const closePuffs = { size: keys([0, 1], [0.48, 0]) };
  const closeFast = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Lazy leaking wisp rising gently during the pause (seamless stream; max life 1 s divides the 2 s period).
  if (fx.p.wisp >= 0.5) {
    fx.sprites({
      name: 'wisp',
      sprite: 'puff',
      rate: fx.p.wisp * 1.15 * n,
      life: [0.65, 1.0],
      from: { shape: 'disc', r: 0.08, at: [cx * 0.1, sy * 0.1] },
      dir: dir * 0.3 + UP * 0.7,
      spread: 0.55,
      speed: [0.65, 1.35],
      gravity: -fx.p.buoyancy * 1.1,
      drag: 0.6,
      wobble: calm ? undefined : { amp: 0.2, freq: 1.8 },
      size: soft ? [0.24, 0.42] : [0.14, 0.23],
      sizeOver: keys([0, 0.3], [0.2, 0.88], [0.68, 1.2], [0.93, 0], [1, 0]),
      alpha: soft ? 0.68 : 0.9,
      alphaOver: fade(0.14, 0.44),
      rot: [-3.14, 3.14],
      spin: [-0.9, 0.9],
      color: wispColors,
      glow: 0.1,
      close: closePuffs,
    });
  }

  // ---- 2. Pressurized rhythmic steam blasts (1 or 2 per 2 s loop depending on `period`).
  const topSpeed = (L * 3.55) / Math.max(0.45, Math.min(0.85, puffLifeMax + 0.12));

  for (let b = 0; b < burstStarts.length; b += 1) {
    const start = burstStarts[b] ?? 0.12;

    // 2a. Tight pressurized steam jet cone shooting straight out of the nozzle.
    fx.shape(steamJet, {
      name: 'jet',
      pos: [jetCenterX, jetCenterY],
      rot: dir,
      size: [
        (u) => (localU(u, start, maxBurst) < 0 ? 0 : quadW),
        (u) => (localU(u, start, maxBurst) < 0 ? 0 : quadH),
      ],
      color: hot,
      color2: 'primary',
      color3: 'secondary',
      glow: soft ? 0.2 : 0.06,
      alpha: (u) => {
        const lu = localU(u, start, maxBurst);
        if (lu < 0) return 0;
        return soft ? keys([0, 0], [0.12, 0.92], [0.76, 0.82], [1, 0])(lu) : 1;
      },
      p: {
        reach: (u) => {
          const lu = localU(u, start, maxBurst);
          if (lu < 0) return 0;
          return keys([0, 0.22], [0.18, 1], [0.82, 1], [1, 0.3])(lu);
        },
        open: (u) => {
          const lu = localU(u, start, maxBurst);
          if (lu < 0) return 0;
          return keys([0, 0.35], [0.14, 1], [0.76, 0.92], [0.94, 0], [1, 0])(lu);
        },
        flare,
        flow: calm ? 0.35 : 1,
      },
      close: closeJet,
    });

    // 2b. Billowing steam clouds: narrow & fast at the mouth, decelerating sharply and billowing wide as they slow.
    const puffScale = 0.82 + 0.18 * k;
    fx.sprites({
      name: 'billow',
      at: start,
      dur: PERIOD,
      sprite: 'puff',
      count: fx.p.billow * n,
      emit: maxBurst * 0.86,
      life: [puffLifeMin, puffLifeMax],
      from: { shape: 'disc', r: 0.08, at: [cx * 0.12, sy * 0.12] },
      dir,
      spread: fx.p.spread,
      speed: [topSpeed * 0.6, topSpeed * 1.05],
      drag: 3.15,
      gravity: -fx.p.buoyancy,
      size: soft ? [0.34 * puffScale, 0.58 * puffScale] : [0.18 * puffScale, 0.32 * puffScale],
      sizeOver: keys([0, 0.3], [0.22, 0.85], [0.68, 1.42], [0.94, 0], [1, 0]),
      alpha: soft ? 0.82 : 0.96,
      alphaOver: fade(0.08, 0.42),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.6, 0.6] : [-2.4, 2.4],
      color: steamColors,
      glow: 0.12,
      close: closePuffs,
    });

    // 2c. High-velocity hiss streaks shooting tightly out of the vent mouth during the blast.
    if (!calm) {
      fx.sprites({
        name: 'spray',
        at: start,
        dur: PERIOD,
        sprite: 'spark',
        count: Math.max(4, Math.round(fx.p.billow * 0.42)) * n,
        emit: maxBurst * 0.8,
        life: [0.12, 0.24],
        from: { shape: 'disc', r: 0.05, at: [cx * 0.06, sy * 0.06] },
        dir,
        spread: fx.p.spread * 0.46,
        speed: [topSpeed * 0.75, topSpeed * 1.15],
        drag: 4.0,
        gravity: -fx.p.buoyancy * 0.4,
        size: [0.045, 0.07],
        aspect: [2.8, 4.8],
        sizeOver: fall(0.25),
        alphaOver: fade(0.05, 0.4),
        color: [hot, 'primary'],
        glow: 0.3,
        close: closeFast,
      });
    }

    // 2d. Fine mist / condensation droplets scattering around the pressurized jet.
    fx.sprites({
      name: 'droplets',
      at: start + 0.02,
      dur: PERIOD,
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.billow * 0.32)) * n,
      emit: maxBurst * 0.78,
      life: [0.22, 0.4],
      from: { shape: 'disc', r: 0.08, at: [cx * 0.15, sy * 0.15] },
      dir,
      spread: fx.p.spread * 0.95,
      speed: [topSpeed * 0.4, topSpeed * 0.8],
      drag: 2.6,
      gravity: fx.p.buoyancy * 1.4,
      size: [0.055, 0.095],
      sizeOver: bump(0.25),
      alphaOver: fade(0.08, 0.38),
      color: steamColors,
      glow: 0.18,
      close: closeFast,
    });
  }

  // ---- 3. On stop: the last burst trails off gently from the vent mouth and shrinks cleanly away before release ends.
  fx.sprites({
    name: 'billow',
    when: 'stop',
    sprite: 'puff',
    count: Math.max(4, Math.round(fx.p.billow * 0.28)) * n,
    emit: 0.1,
    life: [0.2, 0.28],
    from: { shape: 'disc', r: 0.08, at: [cx * 0.12, sy * 0.12] },
    dir,
    spread: fx.p.spread * 0.85,
    speed: [topSpeed * 0.25, topSpeed * 0.48],
    drag: 3.5,
    gravity: -fx.p.buoyancy * 0.8,
    size: soft ? [0.2, 0.34] : [0.14, 0.24],
    sizeOver: keys([0, 0.5], [0.24, 1], [0.88, 0], [1, 0]),
    alpha: soft ? 0.68 : 0.92,
    alphaOver: fade(0.08, 0.34),
    rot: [-3.14, 3.14],
    spin: [-1.4, 1.4],
    color: steamColors,
    glow: 0.1,
  });

  // ---- 4. Soft pale vent light pulsing with each steam blast.
  fx.light({
    name: 'light',
    pos: [cx * 0.45, sy * 0.45],
    color: 'primary',
    intensity: (u) => {
      let val = 0.12;
      for (let b = 0; b < burstStarts.length; b += 1) {
        const lu = localU(u, burstStarts[b] ?? 0.12, maxBurst + 0.15);
        if (lu >= 0) val = Math.max(val, 0.85 * keys([0, 0], [0.15, 1], [0.7, 0.7], [1, 0])(lu));
      }
      return val;
    },
    radius: L * 0.85 + 1.2,
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });

  // ---- 5. Subtle mechanical vibration & rhythmic steam hiss audio.
  const firstStart = burstStarts[0] ?? 0.12;
  fx.feel({ at: firstStart, shake: 0.08 });
  fx.sound('rain', { loop: true, volume: 0.24, pitch: 1.55 });
  fx.sound('whoosh', { at: firstStart, volume: 0.68, pitch: 1.45 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 1.15 });
}

export default defineEffect({
  id: 'smoke.steam-vent',
  title: 'Steam vent',
  category: 'smoke',
  use: 'A pipe, grate or crack periodically blasts a pressured jet of pale steam, pausing with a lazy wisp between bursts. Place at the vent mouth; aim with direction or rotation and stop when shut off.',
  find: {
    en: ['steam vent', 'steam jet', 'pipe steam', 'steam blast', 'steam grate', 'boiler vent', 'pressure vent', 'hiss'],
    zh: ['蒸汽喷口', '蒸汽喷射', '管道蒸汽', '泄压阀', '蒸汽柱', '喷气口'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 2.4,
  // Default blast shoots along +x for ~3.2 units and drifts upward with buoyancy.
  center: [1.5, 0.35],
  // At max jetLength 5.5 (or direction 1.57 straight up), reach lands near 4.6 from center.
  extentMax: 5.1,
  params: {
    period: { default: 2, min: 1, max: 2, about: 'Seconds between steam bursts inside the 2 s loop: 2 fires once per loop, 1 fires twice per loop.' },
    jetLength: { default: 3.2, min: 1.5, max: 5.5, about: 'How far the pressurized steam jet reaches from the vent mouth, in units.' },
    direction: { default: 0, min: 0, max: 1.57, about: 'Blast angle in radians: 0 shoots along +x (from a pipe), 1.57 shoots straight up (from a floor grate).' },
    burstDur: { default: 0.5, min: 0.25, max: 0.8, about: 'How long each high-pressure blast stays open, in seconds.' },
    billow: { default: 28, min: 6, max: 48, about: 'How many expanding steam clouds billow out of each blast.' },
    spread: { default: 0.34, min: 0.14, max: 0.72, about: 'How wide the steam jet flares as it slows, in radians.' },
    wisp: { default: 7, min: 0, max: 18, about: 'Lazy steam puffs leaking per second during the pause; 0 seals the vent between bursts.' },
    buoyancy: { default: 1.2, min: 0.2, max: 3.2, about: 'Upward lift pulling slowing steam clouds skyward, in units per second squared.' },
  },
  variants: {
    grate: {
      about: 'A street floor grate: blasts straight upward into a tall, wide billowing plume with a steady leaking wisp.',
      params: { direction: 1.57, jetLength: 3.6, spread: 0.5, billow: 34, wisp: 10 },
    },
    toxic: {
      about: 'A leaking chemical pipe: sickly green fumes hissing every second in thick, low-buoyancy clouds.',
      colors: ['#8dff4a', '#246b1a', '#e2ff99'],
      params: { period: 1, billow: 36, buoyancy: 0.35, wisp: 12 },
    },
    boiler: {
      about: 'An overpressured boiler valve: a fierce, long amber-lit jet firing every second with dense hiss streaks.',
      colors: ['#ffd9a0', '#c46218', '#fff4e0'],
      params: { period: 1, jetLength: 4.8, burstDur: 0.65, billow: 40, spread: 0.24 },
      shake: 1.8,
    },
    leak: {
      about: 'A cracked pipe leak: a short, quiet puff every 2 s with a thick steady wisp and no high-speed spray streaks.',
      params: { jetLength: 1.8, burstDur: 0.32, billow: 12, wisp: 14 },
      parts: { spray: { off: true } },
      volume: 0.5,
    },
    cryo: {
      about: 'A cryogenic coolant vent: icy blue vapor sinking downward in dense cold mist.',
      colors: ['#9be8ff', '#2872b8', '#eefaff'],
      gravity: -1.6,
      params: { jetLength: 3.0, spread: 0.55, buoyancy: 2.2, wisp: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
