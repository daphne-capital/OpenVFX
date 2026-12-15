import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { rattleArcs, scrapDoorPlate } from '../../shapes/ambient-convoy-war-rig-dust-trail.ts';

type Params =
  | 'rattleRate'
  | 'loosePlateCount'
  | 'dustShake'
  | 'plateSize'
  | 'rattleForce'
  | 'rustFlakes'
  | 'wakeLength'
  | 'windDrift';

// Two seconds: exact whole frames in both 15 fps (toon: 30 frames) and 12 fps (pixel: 24 frames).
const PERIOD = 2;
const RELEASE = 0.65;

/** Settle bounce then crisp shrink to zero well before the release ends, leaving no residual dot in any theme. */
function closePlate(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14
      ? 1 + 0.05 * ease.out(e / 0.14)
      : 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.62)));
    const cutoff = flat ? 0.24 : 0.05;
    return s < cutoff ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const bumps = calm ? 1 : Math.round(fx.p.rattleRate);
  const plates = Math.round(fx.p.loosePlateCount);
  const size = fx.p.plateSize;
  const force = fx.p.rattleForce;
  const dust = fx.p.dustShake;
  const wake = fx.p.wakeLength;
  const drift = fx.p.windDrift;
  const windSign = drift < 0 ? -1 : 1;
  const windSpeed = Math.abs(drift);
  const k = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  // Over a light backdrop `core` turns dark/ink when recoloured with one colour, so keep body accents on `accent`.
  const glint: Role = onDark ? 'core' : 'accent';
  const closeShapes = { size: closePlate(flat) };
  const closeParticles = { size: keys([0, 1], [0.36, 0]) };
  // Thin ribbons cleanly to zero width first (solid in flat themes), then zero alpha once width is gone.
  const closeRibbons = { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.42, 0]) };

  // Place the rattling door slightly upwind of centre so the trailing dust wake fills the frame cleanly.
  const hullX = -windSign * size * 0.28;
  const hullY = 0.12;

  // 1. Three sculpted dust-shear wake ribbons streaming cleanly off the trailing edge of the door plate.
  //    Each emerges from the trailing rim and fans out naturally into the convoy's dust wake.
  const wakeWaveAmp = calm ? 0.035 : 0.13 * Math.min(1.35, 0.55 + force * 0.55);
  const wakeStart = hullX + windSign * size * 0.58;
  const wakeEnd = hullX + windSign * (size * 0.58 + wake);
  const wakeWidth = (0.25 + 0.09 * dust) * (0.78 + 0.22 * size);
  const wakeTaper = (s: number): number => Math.sin(Math.PI * Math.min(1, s)) * (1 - 0.35 * s);

  fx.ribbon({
    name: 'windWake',
    width: wakeWidth,
    taper: wakeTaper,
    color: onDark ? ['core', 'primary', 'secondary'] : ['primary', 'secondary', 'accent'],
    alpha: flat ? 1 : 0.78,
    glow: 0.45,
    segments: 22,
    path: (s, u) => {
      const x = wakeStart + (wakeEnd - wakeStart) * s * 0.88;
      const sway = Math.sin(TAU * (s * 1.15 - u * bumps)) * wakeWaveAmp * s;
      const y = hullY + size * 0.36 + 0.16 * s + sway - 0.14 * s * s;
      return [x, y];
    },
    close: closeRibbons,
  });

  fx.ribbon({
    name: 'windWake',
    width: wakeWidth * 0.84,
    taper: wakeTaper,
    color: ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.72,
    glow: 0.4,
    segments: 22,
    path: (s, u) => {
      const x = wakeStart + (wakeEnd - wakeStart) * s;
      const sway = Math.sin(TAU * (s * 1.45 - u * bumps + 0.31)) * wakeWaveAmp * 1.15 * s;
      const y = hullY - size * 0.06 + sway - 0.22 * s * s;
      return [x, y];
    },
    close: closeRibbons,
  });

  fx.ribbon({
    name: 'windWake',
    width: wakeWidth * 0.96,
    taper: wakeTaper,
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : 0.74,
    glow: 0.35,
    segments: 22,
    path: (s, u) => {
      const x = wakeStart + (wakeEnd - wakeStart) * s * 0.76;
      const sway = Math.sin(TAU * (s * 1.3 - u * bumps + 0.64)) * wakeWaveAmp * 1.2 * s;
      const y = hullY - size * 0.44 - 0.18 * s + sway - 0.2 * s * s;
      return [x, y];
    },
    close: closeRibbons,
  });

  // 2. Rolling convoy dust plume billowing from behind the rattling seam and streaming far downwind.
  const dustRate = 24 * dust * k;
  const windDir = windSign < 0 ? Math.PI : 0;
  const dustSizeMin = (0.19 + 0.06 * dust) * (0.78 + 0.22 * size);
  const dustSizeMax = (0.33 + 0.1 * dust) * (0.78 + 0.22 * size);

  fx.sprites({
    name: 'dustPlume',
    sprite: 'puff',
    rate: dustRate,
    life: [0.65, 1],
    from: { shape: 'box', w: size * 0.72, h: size * 0.82, at: [hullX + windSign * size * 0.34, hullY - size * 0.18] },
    dir: windDir - windSign * 0.06,
    spread: 0.56,
    speed: [1.15 + windSpeed * 0.75, 1.95 + windSpeed * 1.05],
    gravity: 0.95,
    drag: 1.05,
    size: [dustSizeMin, dustSizeMax],
    sizeOver: pix
      ? keys([0, 0.4], [0.22, 1], [0.78, 0.92], [1, 0])
      : keys([0, 0.35], [0.24, 1], [0.76, 1.18], [1, 0.25]),
    rot: [-3.14, 3.14],
    spin: calm ? [-0.6, 0.6] : [-2.0, 2.0],
    alpha: flat ? 1 : 0.76,
    alphaOver: pix ? undefined : fade(0.12, 0.42),
    color: ['secondary', 'primary'],
    glow: 0.25,
    close: closeParticles,
  });

  // 3. Salvaged chamfered door hull & loose rattling patch plates.
  const rattleAmp = (calm ? 0.18 : 0.76) * force;
  fx.shape(scrapDoorPlate, {
    name: 'plates',
    pos: [hullX, hullY],
    size: size * 1.16,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.45,
    p: {
      plates,
      bumps,
      rattle: rattleAmp,
      gap: 0.05 + 0.042 * force,
      width: 0.62,
      height: 0.68,
      bolts: 0.058 * Math.min(1.25, 0.8 + 0.25 * chunk),
      rib: 0.52,
      bloom: 0.65,
    },
    close: closeShapes,
  });

  // 4. Tapered kinetic rattle brackets and synced bump light around the loose door corners.
  fx.shape(rattleArcs, {
    name: 'seamClank',
    pos: [hullX, hullY],
    size: size * (1.3 + 0.18 * force),
    color: 'accent',
    color2: glint,
    color3: 'primary',
    glow: 0.8,
    p: {
      bumps,
      reach: 0.84,
      thickness: (0.072 + 0.025 * force) * Math.min(1.3, 0.85 + 0.2 * chunk),
      arcs: force > 1.0 ? 3 : 2,
      spread: 0.78 + 0.24 * force,
      bloom: calm ? 0.4 : 0.75,
    },
    close: closeShapes,
  });

  fx.light({
    name: 'seamClank',
    pos: [hullX, hullY],
    color: 'accent',
    intensity: (u) => {
      const ph = (u * bumps) % 1;
      const pulseVal = Math.exp(-ph * 5) * Math.min(1, ph / 0.08);
      return 0.35 + (calm ? 0.25 : 0.75) * force * pulseVal;
    },
    radius: size * 3.2,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // 5. Rust flakes dropping from the bottom seam under real gravity and sifting diagonally downwind.
  const flakeRate = fx.p.rustFlakes * k;
  if (flakeRate > 0) {
    fx.sprites({
      name: 'rustFlakes',
      sprite: 'shard',
      rate: flakeRate,
      life: [0.6, 1],
      from: { shape: 'line', from: [hullX - size * 0.48, hullY - size * 0.44], to: [hullX + size * 0.52, hullY - size * 0.32] },
      dir: windDir - windSign * 0.42,
      spread: 0.65,
      speed: [0.75 + windSpeed * 0.55, 1.35 + windSpeed * 0.85 + force * 0.35],
      gravity: 3.9,
      drag: 1.15,
      size: [0.075, 0.13],
      aspect: [1.4, 2.3],
      sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.8, 0.85], [1, 0]) : keys([0, 0.5], [0.15, 1], [1, 0.28]),
      rot: [-3.14, 3.14],
      spin: calm ? [-1.5, 1.5] : [-5.8, 5.8],
      wobble: { amp: calm ? 0.04 : 0.14, freq: 2.3 },
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: ['accent', 'secondary', 'primary'],
      glow: 0.45,
      close: closeParticles,
    });
  }

  // 6. Fine airborne grit & sunlit dust specks lifted off the rattling plate and swept down the wake.
  const gritRate = (12 + 14 * dust) * k;
  fx.sprites({
    name: 'grit',
    sprite: 'mote',
    rate: gritRate,
    life: [0.38, 0.5],
    from: { shape: 'box', w: size * 0.95, h: size * 0.95, at: [hullX + windSign * size * 0.32, hullY] },
    dir: windDir - windSign * 0.08,
    spread: 0.52,
    speed: [1.35 + windSpeed * 0.8, 2.3 + windSpeed * 1.15],
    gravity: 1.4,
    drag: 1.1,
    size: [0.06, 0.105],
    sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.35], [0.18, 1], [1, 0.2]),
    alphaOver: pix ? undefined : fade(0.08, 0.35),
    color: onDark ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
    glow: 0.75,
    close: closeParticles,
  });

  // ---- Stop / settling burst: one last puff of dust and a few loose flakes as the rig halts and the plate settles.
  fx.sprites({
    name: 'dustPlume',
    when: 'stop',
    sprite: 'puff',
    count: Math.max(4, Math.round(8 * dust * k)),
    emit: 0.08,
    life: [0.22, 0.3],
    from: { shape: 'box', w: size * 0.85, h: size * 0.55, at: [hullX, hullY - size * 0.25] },
    dir: windDir,
    spread: 0.9,
    speed: [0.6 + windSpeed * 0.35, 1.3 + windSpeed * 0.5],
    gravity: 1.0,
    drag: 2.0,
    size: [dustSizeMin * 0.85, dustSizeMax * 0.85],
    sizeOver: keys([0, 0.4], [0.25, 1], [0.75, 0.8], [1, 0]),
    alpha: flat ? 1 : 0.75,
    alphaOver: pix ? undefined : fade(0.06, 0.3),
    color: ['secondary', 'primary'],
    glow: 0.2,
  });

  if (flakeRate > 0) {
    fx.sprites({
      name: 'rustFlakes',
      when: 'stop',
      sprite: 'shard',
      count: Math.max(3, Math.round(fx.p.rustFlakes * 0.35 * k)),
      emit: 0.08,
      life: [0.24, 0.32],
      from: { shape: 'line', from: [hullX - size * 0.48, hullY - size * 0.44], to: [hullX + size * 0.52, hullY - size * 0.32] },
      dir: -Math.PI / 2,
      spread: 0.8,
      speed: [0.45, 1.15],
      gravity: 4.1,
      drag: 1.4,
      size: [0.065, 0.11],
      aspect: [1.35, 2.1],
      sizeOver: keys([0, 0.6], [0.2, 1], [0.75, 0.8], [1, 0]),
      rot: [-3.14, 3.14],
      spin: [-4, 4],
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['accent', 'secondary'],
      glow: 0.4,
    });
  }

  // ---- Audio and camera feel.
  fx.sound('whoosh', { loop: true, volume: Math.min(0.85, 0.28 + 0.2 * dust), pitch: 0.62 });
  fx.sound('hit', { at: 0.06, volume: Math.min(0.8, 0.25 + 0.25 * force), pitch: 0.72 });
  fx.sound('heavy', { when: 'stop', volume: 0.4, pitch: 0.68 });
  fx.feel({ at: 0.06, shake: Math.min(0.28, 0.08 * force) });
}

export default defineEffect({
  id: 'ambient.convoy-war-rig-dust-trail',
  title: 'Convoy Rig Dust Trail',
  category: 'ambient',
  source: 'convoy-war-rig-dust-trail/scrap-hauler-door-rattle',
  use: 'A loose sheet of salvaged door plate on a convoy truck rattles against its bolts on each bump while rust flakes and dust sift away in the wind; place on a moving hull and stop when the rig halts.',
  find: {
    en: ['convoy', 'war rig', 'dust trail', 'door rattle', 'scrap plate', 'rust flakes', 'wasteland truck', 'loose hull panel', 'vehicle dust'],
    zh: ['车队扬尘', '废土卡车', '车门抖动', '铁锈碎屑', '废铁护板', '扬尘尾迹'],
  },
  events: ['ambient.dust', 'world.quake'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.5,
  center: [0, -0.2],
  // At plateSize 1.6, wakeLength 3.0, windDrift +-2.4, dustShake 2.2, rattleForce 1.4.
  extentMax: 4.5,
  elemental: true,
  params: {
    rattleRate: {
      default: 2, min: 1, max: 4,
      about: 'Track bumps per 2 s loop that jolt the loose door plates; rounded to a whole number so the loop never jumps.',
    },
    loosePlateCount: {
      default: 2, min: 1, max: 4,
      about: 'Number of salvaged overlapping patch plates bolted to the door hull; rounded to a whole number.',
    },
    dustShake: {
      default: 1, min: 0.3, max: 2.2,
      about: 'Volume and density of the dust clouds and grit shaken loose from the rattling seam.',
    },
    plateSize: {
      default: 1.05, min: 0.65, max: 1.6,
      about: 'Half-size of the salvaged door plate assembly in units.',
    },
    rattleForce: {
      default: 0.75, min: 0.25, max: 1.4,
      about: 'How violently the loose plates shudder and how strongly the kinetic rattle arcs kick out.',
    },
    rustFlakes: {
      default: 18, min: 0, max: 48,
      about: 'Rust flakes dropping from the rattled seam per second; 0 for none.',
    },
    wakeLength: {
      default: 1.9, min: 0.8, max: 3.0,
      about: 'How far the wind-swept dust wake ribbons trail behind the door plate, in units.',
    },
    windDrift: {
      default: -1.5, min: -2.4, max: 2.4,
      about: 'Direction and speed of the convoy crosswind sifting rust and dust away; negative trails left, positive trails right.',
    },
  },
  variants: {
    wastelandRust: {
      about: 'Sun-baked ochre rust and heavy dry dust shaken off a four-plate wasteland war-rig.',
      colors: ['#c86d2d', '#7a3b1e', '#f2b84b'],
      params: { loosePlateCount: 4, dustShake: 1.6, rustFlakes: 34, rattleRate: 3 },
    },
    saltFlatSprint: {
      about: 'A fast galvanized steel panel streaking a long cool dust wake across bright salt flats, with no rust flakes.',
      colors: ['#5a82a6', '#334d66', '#e0a938'],
      speed: 1.35,
      params: { loosePlateCount: 1, rustFlakes: 0, wakeLength: 2.7, windDrift: -2.2, dustShake: 1.4 },
    },
    acidConvoy: {
      about: 'Corrosive green-yellow slag flaking off a heavy rig in a glowing toxic squall.',
      colors: ['#5cb82a', '#245218', '#d9ff3d'],
      glow: 1.35,
      params: { loosePlateCount: 3, rattleForce: 1.25, rustFlakes: 32, dustShake: 1.35 },
    },
    idleRumble: {
      about: 'A slow engine idle: a compact hull panel with a single gentle rattle beat and no streaming wake.',
      speed: 0.7,
      params: { rattleRate: 1, plateSize: 0.8, rattleForce: 0.45, dustShake: 0.55, wakeLength: 1.0 },
      parts: { windWake: { off: true } },
    },
    crosswindBlast: {
      about: 'A fierce right-blowing gale whipping embers, grit and heavy dust across a fast-rattling rig.',
      colors: ['#d9542b', '#522c20', '#ffca45'],
      params: { windDrift: 2.2, wakeLength: 2.6, dustShake: 1.85, rattleRate: 4, rattleForce: 1.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
