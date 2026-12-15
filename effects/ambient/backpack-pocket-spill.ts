import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { pullTab, zipperTrack } from '../../shapes/ambient-backpack-pocket-spill.ts';

type Param =
  | 'toothCount'
  | 'pullSpeed'
  | 'clickSpark'
  | 'zipLength'
  | 'flapSpread'
  | 'tabSize'
  | 'spillCount'
  | 'toothFlash';

/** Total play duration in seconds. */
const DURATION = 0.84;
/** Segments along the zipper run used to emit rapid chattering click sparks behind the pull tab. */
const SPARK_STEPS = 4;
/** Quad margin keeping zipper geometry inside [-0.70..+0.70] aligned to requested zipLength. */
const ZIP_QUAD = 1.42;

/** Build the chattering zipper unzip, sparking pull tab, peeling flap ribbons and comic pocket spill. */
function buildPocketSpill(fx: Fx<Param>, calm: boolean): void {
  const teeth = Math.round(fx.p.toothCount);
  const pullSpeed = fx.p.pullSpeed;
  const zipLen = fx.p.zipLength;
  const spread = fx.p.flapSpread;
  const tabS = fx.p.tabSize;
  const flash = fx.p.toothFlash;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Per-part recolour helper so single-part recolours show the requested colour clearly.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Time it takes the pull tab to run the full length of the zipper.
  const zipDur = Math.min(0.56, Math.max(0.24, 0.4 / pullSpeed));
  const trackDur = Math.min(0.76, zipDur + 0.26);
  const halfLen = zipLen * 0.5 * k;
  const zipQuadW = halfLen * ZIP_QUAD;
  const zipQuadH = (0.78 + spread * 0.42) * k;

  // Shared zipper progress 0..1 at time sec so the pull tab stays locked on the parting seam.
  const zipOpenAt = (sec: number): number => {
    const t = Math.min(1, Math.max(0, sec / zipDur));
    return calm ? ease.smooth(t) : ease.outCubic(t);
  };
  const sliderXAt = (sec: number): number => lerp(-halfLen, halfLen, zipOpenAt(sec));

  // ---- 1. Parting rucksack zipper track with staggered flashing metal teeth.
  const trackEnv = (u: number): number => keys([0, 0.72], [0.08, 1], [0.76, 1], [1, 0])(u);
  fx.shape(zipperTrack, {
    name: 'zipper',
    at: 0,
    dur: trackDur,
    size: [(u) => zipQuadW * trackEnv(u), (u) => zipQuadH * trackEnv(u)],
    color: 'primary',
    color2: hot('zipper'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.9], [0.74, 1], [1, 0]),
    glow: 0.62,
    p: {
      open: (u) => zipOpenAt(u * trackDur),
      teeth,
      spread: Math.min(0.54, 0.2 + 0.22 * spread),
      flash,
      bloom: soft ? 0.8 : 0,
    },
  });

  // ---- 2. Metallic zipper slider and dangling pull tab riding the exact parting seam.
  // Finishes shrinking cleanly while the zipper track is still at full width so it never detaches on the right.
  const tabDur = Math.min(0.62, zipDur + 0.12);
  const tabEnv = (u: number): number => keys([0, 0.62], [0.1, 1], [0.78, 1], [1, 0])(u);
  fx.shape(pullTab, {
    name: 'pullTab',
    at: 0,
    dur: tabDur,
    pos: (u) => [sliderXAt(u * tabDur), 0],
    size: (u) => tabS * k * tabEnv(u),
    color: own('pullTab') ? 'primary' : 'accent',
    color2: hot('pullTab'),
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0.94], [0.76, 1], [1, 0]),
    glow: 0.8,
    p: {
      // Hangs naturally downward-left with lively chatter while zipping, then swings cleanly at the stop.
      swing: (u) => {
        if (calm) return 0.55;
        const sec = u * tabDur;
        if (sec < zipDur) return 0.48 + 0.16 * Math.sin(sec * 42);
        const post = (sec - zipDur) / Math.max(0.05, tabDur - zipDur);
        return 0.72 + 0.52 * Math.exp(-post * 3.2) * Math.cos(post * 12);
      },
      bloom: soft ? 0.82 : 0,
    },
  });

  // ---- 3. Twin peeling pocket-flap ribbons curving open behind the pull tab as the flap falls aside.
  const seamDur = Math.min(0.74, zipDur + 0.24);
  const seamW = (flat ? 0.13 : 0.1) * k;
  const seamWidth = keys([0, seamW * 0.78], [0.35, seamW], [0.76, seamW * 0.48], [0.95, 0]);
  const seamHead = (u: number): number => zipOpenAt(u * seamDur);
  const seamTail = keys([0, 0], [0.36, 0], [1, 1]);
  const seamTaper = (s: number): number => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.45;

  for (const side of [-1, 1]) {
    const seamPaint: readonly Role[] = own('seamGlow')
      ? ['secondary', 'primary', 'primary']
      : ['accent', 'accent', hot('seamGlow')];
    const flapPath = (s: number, u: number): Vec2 => {
      const x = lerp(-halfLen, halfLen, s);
      const opened = Math.max(0, zipOpenAt(u * seamDur) - s);
      const bend = side * spread * (0.28 + 0.56 * ease.out(Math.min(1, opened * 1.4))) * (1 - 0.35 * s) * k;
      return [x, bend];
    };
    fx.ribbon({
      name: 'seamGlow',
      at: 0.02,
      dur: seamDur,
      path: flapPath,
      head: seamHead,
      tail: seamTail,
      width: seamWidth,
      taper: seamTaper,
      color: seamPaint,
      alpha: flat ? 1 : fall(0.5, ease.out),
      glow: 0.85,
      segments: 24,
    });
  }

  // ---- 4. Chattering click sparks jumping from the pull tab as teeth release (real positive gravity).
  const totalSparks = Math.round(fx.p.clickSpark * n);
  const sparkPaint: readonly Role[] = own('clickSparks')
    ? ['primary', 'secondary']
    : flat
      ? ['accent', 'primary', 'secondary']
      : [hot('clickSparks'), 'accent', 'primary'];

  for (let i = 0; i < SPARK_STEPS; i += 1) {
    const share = Math.round((totalSparks * (i + 1)) / SPARK_STEPS) - Math.round((totalSparks * i) / SPARK_STEPS);
    if (share > 0) {
      const segAt = (zipDur * i) / SPARK_STEPS;
      const segDur = Math.max(0.03, zipDur / SPARK_STEPS);
      const x0 = sliderXAt(segAt);
      const x1 = sliderXAt(segAt + segDur);
      fx.sprites({
        name: 'clickSparks',
        sprite: 'spark',
        at: segAt,
        emit: segDur * 0.9,
        count: share,
        life: [0.16, 0.3],
        from: { shape: 'line', from: [x0, 0], to: [x1, 0] },
        dir: Math.PI * 0.5,
        spread: 2.8,
        speed: calm ? [1.2 * k, 2.4 * k] : [2.4 * k, 5.2 * k],
        gravity: 6.2,
        drag: 3.1,
        size: [0.062, 0.105],
        aspect: pix ? [1, 1.2] : [2.2, 4.0],
        sizeOver: keys([0, 0.5], [0.15, 1], [0.72, 0.65], [1, 0]),
        alphaOver: pix ? undefined : fade(0.05, 0.25),
        color: sparkPaint,
        glow: 0.92,
      });
    }
  }

  // ---- 5. Comic pocket spill: tumbling loose trinkets (positive gravity) + soft pocket lint puffs (negative buoyancy).
  if (fx.p.spillCount >= 1) {
    const spillTotal = Math.round(fx.p.spillCount * n);
    const trinkets = Math.max(2, Math.round(spillTotal * 0.55));
    const lintPuffs = Math.max(2, spillTotal - trinkets);
    const spillAt = Math.min(0.34, zipDur * 0.62);
    const spillSizeOver = keys([0, 0.35], [0.16, 1], [0.74, 0.85], [1, 0]);
    const spillAlpha = pix ? undefined : fade(0.08, 0.28);

    // Loose tumbling backpack trinkets spilling out and tumbling downward out of the parted pocket.
    fx.sprites({
      name: 'spillBits',
      sprite: 'shard',
      at: spillAt,
      emit: 0.08,
      count: trinkets,
      life: [0.28, 0.42],
      from: { shape: 'box', w: halfLen * 1.15, h: 0.24 * spread, at: [-halfLen * 0.12, 0] },
      dir: Math.PI * 0.42,
      spread: 2.6,
      speed: calm ? [1.2 * k, 2.2 * k] : [2.2 * k, 4.4 * k],
      gravity: 6.4,
      drag: 1.4,
      size: [0.095, 0.155],
      aspect: pix ? [1, 1.25] : [1.2, 2.0],
      rot: [0, Math.PI * 2],
      spin: calm ? [-1.0, 1.0] : [-4.8, 4.8],
      sizeOver: spillSizeOver,
      alphaOver: spillAlpha,
      color: own('spillBits') ? ['primary', 'secondary'] : ['accent', 'accent', 'primary'],
      glow: 0.7,
    });

    // Soft pocket lint puffs drifting gently up and out from the canvas lining.
    const puffBoost = soft ? 1.42 : 1.05;
    fx.sprites({
      name: 'spillBits',
      sprite: 'puff',
      at: spillAt,
      emit: 0.08,
      count: lintPuffs,
      life: [0.26, 0.4],
      from: { shape: 'box', w: halfLen * 1.15, h: 0.28 * spread, at: [-halfLen * 0.12, 0.04] },
      dir: Math.PI * 0.5,
      spread: 2.5,
      speed: calm ? [0.6 * k, 1.3 * k] : [1.2 * k, 2.5 * k],
      gravity: -1.1,
      drag: 2.3,
      size: [0.12 * puffBoost, 0.22 * puffBoost],
      sizeOver: spillSizeOver,
      alphaOver: spillAlpha,
      spin: [-2.0, 2.0],
      color: own('spillBits') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: 0.35,
    });
  }

  // ---- 6. Dynamic gleam light, tactile chatter feel and sound.
  fx.light({
    name: 'light',
    at: 0,
    dur: Math.min(0.6, zipDur + 0.16),
    color: 'primary',
    intensity: keys([0, 0.5], [0.45, 1.25], [1, 0]),
    radius: (zipLen + 1.4) * k,
  });

  fx.feel({ at: 0.02, shake: 0.12 });
  fx.feel({ at: zipDur * 0.9, shake: 0.14, zoom: 0.02 });
  fx.sound('sweep', { at: 0, pitch: 1.35 * Math.min(1.3, pullSpeed), volume: 0.72 });
  fx.sound('pop', { at: zipDur * 0.85, pitch: 1.18, volume: 0.62 });
  fx.sound('sparkle', { at: zipDur * 0.5, pitch: 1.3, volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.backpack-pocket-spill',
  title: 'Backpack Pocket Spill',
  category: 'ambient',
  source: 'backpack-pocket-spill/zipper-teeth-stagger',
  use: 'A rucksack zipper runs open in a rapid metallic chatter with sparking pull-tab clicks, peeling flap ribbons and a playful spill of pocket trinkets. Place over a bag, chest or inventory slot.',
  find: {
    en: ['backpack spill', 'zipper open', 'rucksack zip', 'pocket spill', 'zipper teeth', 'bag open', 'inventory spill', 'comic unzip'],
    zh: ['背包拉链', '口袋洒出', '拉开背包', '拉链火花', '行囊开启', '物件掉出'],
  },
  events: ['chest.open', 'item.drop', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.25,
  // At max params (zipLength 3.6, flapSpread 1.55, tabSize 0.85, clickSpark 36), pull tab and spilling trinkets stay
  // inside 3.65 units of origin.
  extentMax: 3.7,
  elemental: true,
  params: {
    toothCount: { default: 12, min: 6, max: 20, about: 'Number of staggered metal zipper teeth along the track; rounded to a whole number.' },
    pullSpeed: { default: 1, min: 0.55, max: 1.75, about: 'How fast the pull tab zips open the pocket: 0.55 a slow unzip, 1.75 a frantic rip.' },
    clickSpark: { default: 16, min: 4, max: 36, about: 'Small metallic click sparks jumping from the pull tab as the zipper teeth chatter open.' },
    zipLength: { default: 2.4, min: 1.4, max: 3.6, about: 'Total horizontal length of the rucksack zipper track in units.' },
    flapSpread: { default: 0.9, min: 0.45, max: 1.55, about: 'How wide the parted zipper tape and pocket flap open behind the slider.' },
    tabSize: { default: 0.7, min: 0.4, max: 0.96, about: 'Size of the metallic zipper slider and dangling pull tab in units.' },
    spillCount: { default: 14, min: 0, max: 32, about: 'Loose pocket trinkets and lint puffs spilling out as the flap falls aside; 0 for none.' },
    toothFlash: { default: 1, min: 0.3, max: 1.9, about: 'Brightness and reach of the metallic release flash chasing each tooth as it unhooks.' },
  },
  variants: {
    brassPack: {
      about: 'A weathered trail rucksack: warm brass teeth, forest-olive lining, crisp golden sparks and a lively pocket spill.',
      colors: ['#f0b429', '#3d6b47', '#ff7b3b', '#fff7d6'],
      params: { toothCount: 10, clickSpark: 22, spillCount: 22 },
    },
    ripZip: {
      about: 'A frantic high-speed rip: rapid electric-cyan unzip flinging the flap wide with intense flashes and sparks.',
      colors: ['#38d9ff', '#274690', '#ff577f', '#ffffff'],
      speed: 1.25,
      shake: 1.8,
      params: { pullSpeed: 1.65, flapSpread: 1.45, clickSpark: 30, toothFlash: 1.7 },
    },
    stealthPouch: {
      about: 'A quiet night-pack unzip: slow deliberate violet track with fine teeth, soft shimmer and no spilled trinkets.',
      colors: ['#9b72ff', '#3b246b', '#52e5c8', '#f0e6ff'],
      speed: 0.78,
      params: { pullSpeed: 0.62, toothCount: 18, spillCount: 0 },
      parts: { seamGlow: { off: true } },
    },
    comicBurst: {
      about: 'A punchy cartoon pocket pop: crimson-and-gold track with oversized pull tab, bold teeth and an overflowing spill.',
      colors: ['#ff4757', '#78142b', '#ffd32a', '#fff9db'],
      params: { tabSize: 0.8, toothCount: 8, flapSpread: 1.35, spillCount: 30 },
    },
  },
  build(fx) {
    buildPocketSpill(fx, false);
  },
  reduced(fx) {
    buildPocketSpill(fx, true);
  },
});
