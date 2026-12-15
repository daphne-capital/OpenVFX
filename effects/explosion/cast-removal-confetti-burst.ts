import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { doorSweepWave, welcomeMat } from '../../shapes/explosion-cast-removal-confetti-burst.ts';

type Params =
  | 'puffCount'
  | 'driftSpeed'
  | 'matWidth'
  | 'liftHeight'
  | 'flakeSize'
  | 'streamers'
  | 'scatter'
  | 'glints';

const DURATION = 1.65;
const MAT_Y = -0.52;

function make(fx: Fx<Params>, calm: boolean): void {
  const count = fx.p.puffCount;
  const drift = fx.p.driftSpeed;
  const matW = fx.p.matWidth;
  const lift = fx.p.liftHeight;
  const flakeS = fx.p.flakeSize;
  const ribbonCount = Math.round(fx.p.streamers);
  const scatterCount = fx.p.scatter;
  const glintCount = fx.p.glints;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  const matHalfW = matW * 0.78;
  const matHalfH = Math.max(0.38, matW * 0.32);
  const neonBoost = flat ? 1 : 1.28;
  const by = (a: number, b: number, s: number): [number, number] => [a * s, b * s];

  // ---- 1. Woven hallway doormat resting on the tiles, rippling softly as the first footstep lands.
  // Ends cleanly well before DURATION so flat and stepped themes show zero ghost or pop at the end.
  const matDur = 1.42;
  const matScale = (u: number): number => {
    if (u < 0.1) return 0.45 + 0.55 * ease.outBack(u / 0.1);
    if (u < 0.72) return 1;
    const t = (u - 0.72) / 0.28;
    const s = 1 - ease.in(Math.min(1, t));
    return flat && s < 0.22 ? 0 : s;
  };
  fx.shape(welcomeMat, {
    name: 'doormat',
    at: 0,
    dur: matDur,
    pos: [0, MAT_Y],
    size: [(u) => matHalfW * matScale(u), (u) => matHalfH * matScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.12,
    alpha: flat ? keys([0, 1], [0.76, 1], [0.92, 0]) : keys([0, 0.3], [0.08, 0.94], [0.68, 0.88], [0.95, 0]),
    p: {
      ripple: (u) => ease.outCubic(Math.min(1, Math.max(0, (u - 0.03) / 0.42))),
      solid: flat ? 1 : 0,
      phase,
    },
  });

  // ---- 2. Footstep compression ring & doorway breeze arc sweeping off the mat toward the stairs (+x).
  fx.shape(doorSweepWave, {
    name: 'footstepWave',
    at: 0.03,
    dur: 0.52,
    pos: [0.15 * drift, MAT_Y + 0.06],
    size: [matHalfW * 1.32 + 0.34 * drift, matHalfH * 1.55 + 0.24 * lift],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.7,
    alpha: flat ? keys([0, 1], [0.7, 1], [0.95, 0]) : keys([0, 0.9], [0.3, 0.85], [1, 0]),
    p: {
      radius: ramp(0.2, 0.76, ease.outCubic),
      width: ramp(0.13, 0, ease.out),
      sweep: ramp(0.05, 1, ease.outCubic),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Curled celebratory streamers arching off the doormat toward the hallway stairs.
  if (ribbonCount > 0) {
    const palettes: readonly (readonly Role[])[] = [
      ['core', 'primary', 'accent'],
      ['core', 'accent', 'secondary'],
      ['core', 'secondary', 'primary'],
    ];
    for (let i = 0; i < ribbonCount; i += 1) {
      const spreadFrac = ribbonCount === 1 ? 0 : (i / (ribbonCount - 1)) * 2 - 1;
      const startX = spreadFrac * matHalfW * 0.52;
      const reachX = (0.75 + 0.65 * drift + 0.22 * Math.abs(spreadFrac)) * (spreadFrac < -0.45 ? 0.55 : 1);
      const peakY = MAT_Y + (0.78 + 0.52 * lift + (i % 2) * 0.22);
      const curlAmp = (calm ? 0.05 : 0.15) * (i % 2 === 0 ? 1 : -1);
      const palette = palettes[i % palettes.length] ?? ['core', 'primary', 'accent'];

      fx.ribbon({
        name: 'streamers',
        at: 0.04 + i * 0.025,
        dur: 0.72,
        segments: 20,
        path: (s, u): Vec2 => {
          const t = s * (0.35 + 0.65 * ease.outCubic(u));
          const x = startX + reachX * t + Math.sin(t * TAU * 1.5 + i * 1.7) * curlAmp * 0.7;
          const arc = 4 * t * (1 - t);
          const y = MAT_Y + 0.05 + (peakY - MAT_Y) * arc * (1 - 0.35 * u) + Math.cos(t * TAU * 1.6 + i) * curlAmp;
          return [x, y];
        },
        head: ramp(0.15, 1, ease.outCubic),
        tail: ramp(0, 0.98, ease.inOut),
        width: (u) => (0.075 + 0.045 * flakeS) * (pix ? 1.2 : 1) * keys([0, 0.85], [0.22, 1], [0.78, 0.42], [0.96, 0])(u),
        taper: (s) => 0.3 + 0.7 * Math.sin(s * Math.PI),
        color: palette,
        alpha: keys([0, 1], [0.7, 0.92], [0.95, 0]),
        glow: 0.65,
      });
    }
  }

  // ---- 4. Main confetti puff: pale & festive paper flakes lifting off the doormat and fluttering gently down.
  // Real downward gravity + air drag + flutter wobble so `gravity: 0`, `wind` and `floor` all act physically.
  const flakeScale = flakeS * (pix ? 0.92 : neonBoost);
  const puffSpeedMin = (1.55 + 1.05 * lift) * (calm ? 0.65 : 1);
  const puffSpeedMax = (2.55 + 1.45 * lift) * (calm ? 0.7 : 1);
  const puffGravity = 2.65;
  const puffSizeOver = pix
    ? keys([0, 0.45], [0.12, 1], [0.72, 0.82], [0.95, 0])
    : keys([0, 0.45], [0.1, 1], [0.75, 0.88], [1, 0]);
  const puffAlphaOver = flat ? undefined : fade(0.06, 0.28);

  const confettiBands: readonly { share: number; color: readonly Role[]; glow: number }[] = [
    { share: 0.4, color: ['core', 'primary'], glow: 0.65 },
    { share: 0.35, color: ['accent', 'accent'], glow: 0.55 },
    { share: 0.25, color: ['secondary', 'primary'], glow: 0.45 },
  ];
  for (const band of confettiBands) {
    fx.sprites({
      name: 'confetti',
      at: 0.04,
      emit: 0.14,
      sprite: 'shard',
      count: Math.max(2, Math.round(count * band.share * fx.intensity)),
      life: [0.68, 1.24],
      from: { shape: 'line', from: [-matHalfW * 0.76, MAT_Y + 0.04], to: [matHalfW * 0.76, MAT_Y + 0.04] },
      // Slight forward tilt toward the stairs (+x) scaled by driftSpeed.
      dir: Math.PI * (0.48 - 0.12 * Math.min(1.8, drift)),
      spread: 1.25,
      speed: [puffSpeedMin, puffSpeedMax],
      gravity: puffGravity,
      drag: 2.35,
      wobble: calm ? undefined : { amp: 0.24 * (0.7 + 0.3 * drift), freq: 5.2 },
      size: by(0.075, 0.125, flakeScale),
      aspect: pix ? [1, 1.4] : [1.3, 2.2],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-10, 10],
      sizeOver: puffSizeOver,
      ...(puffAlphaOver ? { alphaOver: puffAlphaOver } : {}),
      color: band.color,
      glow: band.glow,
    });
  }

  // ---- 5. Tile-skimming scatter: flakes carried horizontally across the hallway tiles toward the stairs (+x).
  if (scatterCount > 0) {
    const scSpeedMin = (1.1 + 1.05 * drift) * (calm ? 0.6 : 1);
    const scSpeedMax = (1.85 + 1.55 * drift) * (calm ? 0.65 : 1);
    fx.sprites({
      name: 'tileScatter',
      at: 0.14,
      emit: 0.2,
      sprite: 'shard',
      count: Math.max(2, Math.round(scatterCount * 0.55 * fx.intensity)),
      life: [0.55, 1.05],
      from: { shape: 'line', from: [-matHalfW * 0.35, MAT_Y + 0.06], to: [matHalfW * 0.72, MAT_Y + 0.1] },
      dir: 0.28,
      spread: 0.65,
      speed: [scSpeedMin, scSpeedMax],
      gravity: 1.9,
      drag: 2.1,
      wobble: calm ? undefined : { amp: 0.16, freq: 4.5 },
      size: by(0.065, 0.105, flakeScale),
      aspect: pix ? [1, 1.35] : [1.25, 2.0],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-8, 8],
      sizeOver: puffSizeOver,
      ...(puffAlphaOver ? { alphaOver: puffAlphaOver } : {}),
      color: ['primary', 'accent'],
      glow: 0.5,
    });
    fx.sprites({
      name: 'tileScatter',
      at: 0.18,
      emit: 0.2,
      sprite: 'mote',
      count: Math.max(2, Math.round(scatterCount * 0.45 * fx.intensity)),
      life: [0.48, 0.96],
      from: { shape: 'box', w: matHalfW * 1.1, h: 0.24, at: [0.18, MAT_Y + 0.12] },
      dir: 0.2,
      spread: 0.72,
      speed: [scSpeedMin * 0.8, scSpeedMax * 0.85],
      gravity: 1.4,
      drag: 2.2,
      size: by(0.055, 0.085, flakeScale),
      sizeOver: puffSizeOver,
      ...(puffAlphaOver ? { alphaOver: puffAlphaOver } : {}),
      color: ['core', 'secondary'],
      glow: 0.65,
    });
  }

  // ---- 6. Cheerful doorway sparkles catching the sunlight as the front door opens, plus warm hallway light.
  if (glintCount > 0) {
    fx.sprites({
      name: 'sparkles',
      at: 0.06,
      emit: 0.22,
      sprite: 'flare',
      count: Math.max(2, Math.round(glintCount * fx.intensity)),
      life: [0.4, 0.95],
      from: { shape: 'box', w: matHalfW * 1.5, h: 0.85 * lift, at: [0.22 * drift, MAT_Y + 0.55 * lift] },
      dir: Math.PI * 0.35,
      spread: 1.8,
      speed: by(0.25, 0.85, 0.7 + 0.3 * drift),
      gravity: -0.65,
      drag: 2.4,
      size: by(0.09, 0.15, flakeScale),
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: bump(0.32) }),
      spin: calm || pix ? 0 : [-4, 4],
      color: ['core', 'accent'],
      glow: 0.95,
    });
  }
  fx.light({
    name: 'sparkles',
    at: 0.02,
    dur: 0.65,
    pos: [0.1, MAT_Y + 0.3],
    color: 'core',
    radius: matHalfW * 2.1 + 0.8,
    intensity: (u) => 1.15 * k * keys([0, 0.4], [0.12, 1], [1, 0])(u),
  });

  // ---- Sound & camera feel
  fx.sound('whoosh', { at: 0, volume: 0.45, pitch: 1.05 });
  fx.sound('pop', { at: 0.04, volume: 0.72, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.16, volume: 0.48, pitch: 1.2 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.06, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'explosion.cast-removal-confetti-burst',
  title: 'Cast Removal Confetti Burst',
  category: 'explosion',
  use: 'A front door swings open and a celebratory puff of pale confetti lifts off the welcome mat as the first footstep lands, settling across the hallway tiles toward the stairs.',
  find: {
    en: [
      'confetti burst',
      'cast removal',
      'homecoming',
      'doormat puff',
      'paper confetti',
      'hallway celebration',
      'party flakes',
      'welcome mat',
    ],
    zh: ['彩纸绽放', '拆石膏庆祝', '回家惊喜', '门垫彩纸', '纸屑飘落', '庆祝纸花'],
  },
  events: ['victory', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  extentMax: 4.1,
  center: [0.22, 0.05],
  source: 'cast-removal-confetti-burst/front-door-mat-confetti-puff',
  params: {
    puffCount: {
      default: 36,
      min: 12,
      max: 72,
      about: 'Paper confetti flakes lifted off the doormat in the main burst.',
    },
    driftSpeed: {
      default: 1,
      min: 0.4,
      max: 2,
      about: 'How briskly the open-door draught carries the confetti across the tiles toward the stairs.',
    },
    matWidth: {
      default: 1.5,
      min: 0.9,
      max: 2.3,
      about: 'Width of the front doormat and the confetti launch strip in units.',
    },
    liftHeight: {
      default: 1,
      min: 0.5,
      max: 1.6,
      about: 'How high the confetti puff rises off the doormat before fluttering down.',
    },
    flakeSize: {
      default: 1,
      min: 0.55,
      max: 1.7,
      about: 'Size of the tumbling paper confetti flakes and scatter specks.',
    },
    streamers: {
      default: 3,
      min: 0,
      max: 5,
      about: 'Curled celebration ribbons arching off the doormat; 0 for none. Rounded to a whole number.',
    },
    scatter: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Low confetti flakes skimming across the hallway tiles toward the stairs; 0 for none.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Bright doorway sparkles twinkling in the air as the door opens; 0 for none.',
    },
  },
  variants: {
    pastelHome: {
      about: 'A soft pastel homecoming puff in blush, mint and cream with slow fluttering flakes and warm sparkles.',
      colors: ['#ffd1e6', '#8be0c4', '#fff0a3'],
      params: { puffCount: 28, driftSpeed: 0.65, liftHeight: 0.85, flakeSize: 0.95, glints: 18 },
      speed: 0.85,
    },
    grandCheer: {
      about: 'A wide, exuberant doorway shower of large confetti, five ribbons and heavy stair-bound scatter for a big homecoming.',
      colors: ['#ff4d79', '#ffc43d', '#3a86ff'],
      params: { puffCount: 68, driftSpeed: 1.5, matWidth: 2.1, liftHeight: 1.4, flakeSize: 1.35, streamers: 5, scatter: 36, glints: 24 },
      shake: 1.6,
      pitch: 1.1,
    },
    paperOnly: {
      about: 'Grounded tumbling paper confetti and tile scatter with no ribbons or sparkles, for an understated hallway welcome.',
      params: { puffCount: 44, streamers: 0, glints: 0, scatter: 28 },
      parts: { streamers: { off: true }, sparkles: { off: true } },
      volume: 0.7,
    },
    quickStep: {
      about: 'A brisk, compact threshold puff with crisp small flakes that settle fast on a narrow doormat.',
      params: { puffCount: 20, driftSpeed: 1.35, matWidth: 1.0, liftHeight: 0.65, flakeSize: 0.75, scatter: 10 },
      speed: 1.3,
      shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
