import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'streamers' | 'cone' | 'reach' | 'curl' | 'ribbonWidth' | 'droop' | 'confetti' | 'smoke';

const DURATION = 2.0;

// Vivid multi-coloured streamer palettes: bright core right at the popper mouth, rich role colour across the ribbon.
const STREAMER_PAINTS: readonly (readonly Role[])[] = [
  ['core', 'primary', 'primary', 'primary'],
  ['core', 'secondary', 'secondary', 'secondary'],
  ['core', 'accent', 'accent', 'accent'],
];

const CONFETTI_ROLES: readonly Role[] = ['primary', 'secondary', 'accent'];

/** Build both normal and reduced-motion versions from one shared choreography. */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const gravMul = fx.look.gravity;
  const lift = fx.look.lift;
  const wind = fx.look.wind;
  const floor = fx.look.floor;

  const streamerCount = Math.round(fx.p.streamers);
  const cone = fx.p.cone;
  const reach = fx.p.reach * (0.85 + 0.15 * k);
  const curlParam = fx.p.curl;
  const widthBase = fx.p.ribbonWidth * (1 + 0.18 * (chunk - 1));
  const droopParam = fx.p.droop;
  const confettiCount = fx.p.confetti;
  const smokeCount = fx.p.smoke;

  // ---- 1. Mouth pop: a snappy bang right at the origin (0, 0).
  const popScale = 0.78 * k;
  if (!calm) {
    fx.shape(burst, {
      name: 'pop',
      pos: [0.06, 0],
      dur: 0.16,
      size: flat
        ? keys([0, 0.36 * popScale], [0.22, 0.96 * popScale], [0.68, 0.65 * popScale], [1, 0])
        : ramp(0.42 * popScale, 0.98 * popScale, ease.outExpo),
      rot: fx.rand.angle(),
      color: 'primary',
      color2: 'core',
      alpha: flat ? 1 : fall(0.32, ease.out),
      glow: 0.85,
      p: { spikes: 9, sharp: 1.75, inner: ramp(0.42, 0.16), jitter: 0.45 },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'pop',
      pos: [0.06, 0],
      dur: calm ? 0.26 : 0.19,
      size: 0.86 * popScale,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(calm ? 0.28 : 0.18, 0.92, ease.outCubic), width: ramp(0.24, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pop',
      pos: [0.06, 0],
      dur: calm ? 0.26 : 0.19,
      size: 0.86 * popScale,
      color: 'accent',
      color2: 'core',
      alpha: fall(0.28, ease.out),
      glow: 0.85,
      p: { radius: ramp(calm ? 0.28 : 0.18, 0.92, ease.outCubic), width: ramp(0.24, 0.03, ease.out) },
    });
  }
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'pop',
      pos: [0.05, 0],
      dur: 0.14,
      size: 0.9 * popScale,
      color: 'primary',
      color2: 'core',
      alpha: ramp(0.85, 0, ease.out),
      glow: 1,
    });
  }

  // ---- 2. Mouth wisp of smoke: light airy cap-smoke puffs rising gently above the nozzle.
  if (smokeCount > 0) {
    fx.sprites({
      name: 'smoke',
      sprite: 'puff',
      at: 0.02,
      count: smokeCount * n,
      emit: 0.06,
      life: [0.3, 0.54],
      from: { shape: 'disc', r: 0.1, at: [0.08, 0.04] },
      dir: 0.55,
      spread: Math.min(1.1, cone * 0.65 + 0.35),
      speed: calm ? [0.45, 0.95] : [0.8, 1.7],
      drag: 3.6,
      gravity: -1.15,
      size: [0.11, 0.19],
      sizeOver: flat
        ? keys([0, 0.35], [0.18, 1], [0.65, 0.8], [1, 0])
        : ramp(0.45, 1.28, ease.outCubic),
      rot: [0, TAU],
      spin: calm ? [-0.3, 0.3] : [-1.2, 1.2],
      wobble: { amp: 0.06, freq: 1.9 },
      color: fx.recoloured('smoke') ? ['primary', 'accent', 'secondary'] : ['light', 'light', 'dark'],
      alpha: flat ? 0.95 : 0.52,
      alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : fade(0.1, 0.55),
      glow: 0.08,
    });
  }

  // ---- 3. Curling streamers: long smooth ribbons shooting out toward +x, curling gracefully, then drooping and falling.
  const segments = calm ? 28 : 36;
  // Gentle upward launch angle so the fan arches joyfully forward before gravity pulls the ribbons downward.
  const aimTilt = 0.22;
  for (let i = 0; i < streamerCount; i += 1) {
    const slot = streamerCount > 1 ? i / (streamerCount - 1) - 0.5 : 0;
    const jitter = (fx.rand.next() - 0.5) * (cone / Math.max(streamerCount, 2)) * 0.4;
    const theta = aimTilt + slot * cone + jitter;
    const dx = Math.cos(theta);
    const dy = Math.sin(theta);
    const nx = -dy;
    const ny = dx;

    const lenScale = 0.8 + fx.rand.next() * 0.3;
    const length = reach * lenScale;
    const curlSign = i % 2 === 0 ? 1 : -1;
    // Flowing helical waves (1.15 to 2.1 cycles) scaled smoothly with curlParam so ribbons never kink into sharp elbows.
    const coils = (1.15 + fx.rand.next() * 0.65) * (0.72 + 0.28 * curlParam);
    const phase = fx.rand.next() * TAU;
    const twistFreq = 2.0 + fx.rand.next() * 1.4;
    const atTime = i === 0 ? 0 : 0.006 + fx.rand.next() * 0.022;
    const dur = 1.72 + fx.rand.next() * 0.18;
    const w = widthBase * (0.88 + fx.rand.next() * 0.24);
    const paint = STREAMER_PAINTS[i % STREAMER_PAINTS.length] ?? STREAMER_PAINTS[0]!;
    const droopScale = 0.86 + fx.rand.next() * 0.28;
    // Cap longitudinal tuck strictly below the cycloid cusp threshold (length / (coils * TAU)) so curls stay silky round.
    const maxAlong = (length / (coils * TAU)) * 0.34;

    const head = (u: number): number => ease.outCubic(Math.min(1, u / (calm ? 0.38 : 0.26)));
    // Detach cleanly from the nozzle, hold full ribbon length through flight, then sweep tail to head at the end
    // so flat/pixel themes dissolve cleanly without breaking into thin scattered specks.
    const tail = (u: number): number => {
      if (u <= 0.06) return 0;
      if (u <= 0.74) return 0.34 * ease.outCubic((u - 0.06) / 0.68);
      return 0.34 + 0.64 * ease.in(Math.min(1, (u - 0.74) / 0.2));
    };
    const width = keys([0, w * 0.75], [0.06, w], [0.74, w * 0.9], [0.92, w * 0.35], [0.95, 0], [1, 0]);
    const alpha = flat ? 1 : fall(0.76, ease.out);
    const taper = (q: number): number =>
      Math.sin(Math.PI * q) ** 0.4 * (0.58 + 0.42 * Math.abs(Math.cos(q * twistFreq * Math.PI + phase)));

    const path = (s: number, u: number): [number, number] => {
      const t = u * dur;
      // Fast blast outward, then gentle coasting forward while hanging and falling in air.
      const stretch = 0.76 + 0.24 * ease.outCubic(u);
      const dist = s * length * stretch;
      // Smooth helical curl that blossoms away from the popper mouth and unfurls gently in flight.
      const env = Math.min(1, s * 2.2) * (0.62 + 0.38 * ease.out(u));
      const amp = (0.08 + 0.16 * curlParam) * env * (0.75 + 0.25 * lenScale);
      const wavePhase = s * coils * TAU + phase - (calm ? 0 : u * 1.85 * curlSign);
      const perp = Math.sin(wavePhase) * amp * curlSign;
      const along = -Math.cos(wavePhase) * Math.min(amp * 0.24, maxAlong);

      // Expressive droop and fall: once the ribbon slows, gravity arches the whole streamer downward, tip leading.
      const hang = Math.max(0, u - 0.06) / 0.94;
      const sag = ease.in(hang) * (0.48 + 0.52 * s);
      const drop = droopParam * 1.42 * droopScale * sag;
      // Dragged wind & element lift so wind and elements steer the falling ribbons naturally.
      const dragT = (t - (1 - Math.exp(-3.0 * t)) / 3.0) / 3.0;
      const windX = wind * dragT * 0.22 * (0.4 + 0.6 * s);
      const liftY = lift * dragT * 0.28 * (0.4 + 0.6 * s);

      const px = 0.06 + dx * (dist + along) + nx * perp + windX;
      let py = dy * (dist + along) + ny * perp - drop * gravMul + liftY;
      if (floor && floor.y <= 0 && py < floor.y) py = floor.y;
      return [px, py];
    };

    fx.ribbon({
      name: 'streamers',
      at: atTime,
      dur,
      path,
      head,
      tail,
      width,
      taper,
      color: paint,
      alpha,
      glow: soft ? 0.55 : 0.12,
      segments,
    });
  }

  // ---- 4. Little puff of confetti: crisp tumbling paper bits in primary, secondary and accent.
  if (confettiCount > 0) {
    const roleCount = Math.min(CONFETTI_ROLES.length, Math.max(1, Math.round(confettiCount)));
    const perRole = confettiCount / roleCount;
    const speedScale = 0.62 + 0.38 * (reach / 3.1);
    const confSize = soft ? 1.18 : 0.96;
    for (let c = 0; c < roleCount; c += 1) {
      const role = CONFETTI_ROLES[c]!;
      fx.sprites({
        name: 'confetti',
        sprite: 'shard',
        at: 0.01 + c * 0.008,
        count: perRole * n,
        emit: 0.05,
        life: [1.05, 1.72],
        from: { shape: 'disc', r: 0.14, at: [0.12, 0] },
        dir: aimTilt,
        spread: Math.min(2.3, cone * 1.1 + 0.25),
        speed: calm ? [2.0 * speedScale, 3.8 * speedScale] : [3.4 * speedScale, 7.6 * speedScale],
        drag: 2.9,
        gravity: 2.3 * (0.55 + 0.45 * droopParam),
        size: [0.08 * confSize, 0.135 * confSize],
        aspect: [1.2, 1.85],
        sizeOver: pix
          ? keys([0, 0.6], [0.08, 1], [0.78, 0.9], [1, 0])
          : keys([0, 0.5], [0.08, 1], [0.82, 0.85], [1, 0]),
        rot: [0, TAU],
        spin: calm ? [-2, 2] : [-9, 9],
        wobble: { amp: calm ? 0.05 : 0.15, freq: 3.1 },
        color: role,
        alphaOver: flat ? keys([0, 1], [0.88, 1], [1, 0]) : fade(0.04, 0.26),
        glow: soft ? 0.45 : 0.1,
      });
    }
  }

  // ---- 5. Crisp launch sparkles: celebratory glints bursting out of the mouth with the pop.
  fx.sprites({
    name: 'sparkles',
    sprite: 'spark',
    at: 0,
    count: (calm ? 6 : 11) * n,
    emit: 0.03,
    life: [0.22, 0.48],
    from: { shape: 'disc', r: 0.1, at: [0.1, 0] },
    dir: aimTilt,
    spread: Math.min(2.1, cone + 0.3),
    speed: calm ? [2.2, 4.4] : [4.4, 9.0],
    drag: 5.2,
    gravity: 1.2,
    size: [0.055, 0.09],
    aspect: [2.3, 4.0],
    sizeOver: keys([0, 0.65], [0.12, 1], [0.75, 0.7], [1, 0]),
    alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : fall(0.35),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 6. Light, camera feel and sound.
  fx.light({
    name: 'light',
    pos: [0.35, 0],
    dur: 0.35,
    color: 'primary',
    intensity: calm ? keys([0, 0.85], [0.25, 0.7], [1, 0]) : keys([0, 1.9], [0.18, 1.1], [1, 0]),
    radius: 4.5 * k,
  });
  fx.feel(calm ? { hitstop: 0 } : { shake: 0.16, zoom: 0.025 });
  fx.sound('pop', { at: 0, volume: 0.95 });
  fx.sound('sparkle', { at: 0.07, volume: 0.45, pitch: 1.15 });
}

export default defineEffect({
  id: 'celebration.party-popper',
  title: 'Party popper',
  category: 'celebration',
  use: 'A celebratory popper bangs and blasts curling streamers, confetti and a wisp of smoke toward +x. Place at the popper mouth when an achievement unlocks or a match is won.',
  find: {
    en: ['party popper', 'popper', 'streamers', 'celebration', 'confetti popper', 'victory pop', 'achievement burst', 'party cannon', 'curling ribbons'],
    zh: ['礼花筒', '拉炮', '彩带', '庆祝', '派对拉花', '胜利彩带', '成就庆祝'],
  },
  events: ['achievement', 'victory'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [1.45, -0.15],
  // At full reach the lowest streamer and falling paper clear the centre by over seven units.
  extentMax: 7.5,
  params: {
    streamers: { default: 6, min: 3, max: 10, about: 'Number of curling streamers shot from the popper; rounded to a whole number.' },
    cone: { default: 1.05, min: 0.35, max: 2.0, about: 'Width of the fan the streamers and confetti shoot out in, in radians.' },
    reach: { default: 3.1, min: 1.9, max: 4.8, about: 'How far forward the streamers shoot before slowing and drooping, in units.' },
    curl: { default: 1, min: 0.2, max: 2.0, about: 'How tightly the streamers curl through the air: 0.2 is gentle waves, 2 is deep loops.' },
    ribbonWidth: { default: 0.17, min: 0.1, max: 0.28, about: 'Width of each paper streamer in units.' },
    droop: { default: 1.15, min: 0.3, max: 2.2, about: 'How strongly gravity pulls the streamers downward after they slow.' },
    confetti: { default: 18, min: 0, max: 42, about: 'Number of small confetti paper bits puffed out with the streamers; 0 for none.' },
    smoke: { default: 4, min: 0, max: 12, about: 'Number of small smoke puffs blown from the popper mouth; 0 for none.' },
  },
  variants: {
    golden: {
      about: 'A champagne gold popper with broad, gently drooping metallic streamers and extra shimmer.',
      colors: ['#ffd84a', '#ff9f1c', '#fff4b8'],
      params: { ribbonWidth: 0.24, droop: 0.7, curl: 1.35 },
    },
    cannon: {
      about: 'A big stage cannon blasting ten long, wide-fanned streamers and a fuller burst of confetti.',
      params: { streamers: 10, cone: 1.65, reach: 4.4, confetti: 38, smoke: 10 },
      shake: 1.5,
      volume: 1.25,
    },
    mini: {
      about: 'A small tabletop popper with four short, quick streamers and only a few bits of confetti.',
      speed: 1.35,
      params: { streamers: 4, cone: 0.7, reach: 1.9, ribbonWidth: 0.11, confetti: 8, smoke: 2 },
      volume: 0.65,
    },
    neonParty: {
      about: 'Hot pink, electric cyan and lime ribbons curling tightly in a narrow jet, with no smoke.',
      colors: ['#ff2d95', '#00f0ff', '#a8ff2e'],
      params: { cone: 0.75, curl: 1.85, ribbonWidth: 0.19 },
      parts: { smoke: { off: true } },
    },
    slowFloat: {
      about: 'Dreamy slow-motion streamers that drift far and barely droop, for a dramatic victory screen.',
      speed: 0.6,
      gravity: 0.35,
      params: { droop: 0.45, curl: 1.5, reach: 3.6, confetti: 24 },
      parts: { pop: { opacity: 0.7 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
