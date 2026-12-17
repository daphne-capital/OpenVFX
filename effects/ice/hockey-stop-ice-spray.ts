import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { sprayFan } from '../../shapes/ice-hockey-stop-ice-spray.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'sprayWidth'
  | 'sprayCount'
  | 'stopForce'
  | 'plumeSize'
  | 'bladeLength'
  | 'hangDrag'
  | 'frostGlitter';

/** Duration of the sideways hockey stop ice spray in seconds. */
const DURATION = 0.82;
const PLUME_ROOM = 1.24;
const RING_ROOM = 1.22;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const width = fx.p.sprayWidth;
  const force = fx.p.stopForce;
  const plumeR = fx.p.plumeSize;
  const bladeLen = fx.p.bladeLength;
  const drag = fx.p.hangDrag;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) || fx.look.backdrop === 'light' ? 'primary' : 'core');

  const endAll = DURATION * 0.94;

  // ---- 1. Twin parallel skate blade carve marks curving sharply sideways into the ice (0.00s - 0.56s)
  const trackDur = 0.54;
  const trackW = Math.max(0.115 * (flat ? 1.15 : 1), pix ? 0.115 : 0);
  const trackWidth = keys([0, trackW], [0.58, trackW * 0.84], [0.9, 0]);
  const trackAlpha = flat ? 1 : fall(0.68);
  const trackHead = ramp(0.2, 1, ease.outQuint);
  const trackTail = keys([0, 0], [0.46, 0.05], [0.95, 0.92], [1, 1]);

  for (const offset of [-0.18, 0.18] as const) {
    fx.ribbon({
      name: 'tracks',
      dur: trackDur,
      path: (s, u): Vec2 => {
        // Skate cuts in from lower-left and hooks sharply sideways right at the stop point (0, 0).
        const slide = 0.16 * ease.outCubic(u);
        const x = -bladeLen * (1 - s) + slide * s;
        const hook = Math.pow(s, 2.2) * 0.36 * Math.min(1.4, force);
        const y = offset - 0.22 * (1 - s) - hook * 0.45;
        return [x, y];
      },
      head: trackHead,
      tail: trackTail,
      width: trackWidth,
      taper: (s) => 0.38 + 0.62 * Math.sin(s * Math.PI * 0.92),
      color: own('tracks')
        ? ['secondary', 'primary', 'primary']
        : soft
          ? ['secondary', 'primary', hot('tracks')]
          : offset > 0
            ? 'primary'
            : 'secondary',
      alpha: trackAlpha,
      glow: 0.8,
      segments: 20,
    });
  }

  // ---- 2. Ground ice-bite skid ripple right where both skate edges dig in (0.02s - 0.30s)
  const skidQuad = (0.85 + 0.32 * force) * RING_ROOM * k;
  const skidW = Math.max((0.135 * (flat ? chunk * 0.92 : 1)) / RING_ROOM, pix ? 0.13 / Math.max(0.45, skidQuad) : 0);
  if (flat) {
    fx.shape(solidRing, {
      name: 'skidWave',
      space: 'ground',
      at: 0.02,
      dur: 0.28,
      pos: [0.08, -0.2],
      size: skidQuad,
      color: 'accent',
      color2: own('skidWave') ? 'secondary' : 'primary',
      glow: 0,
      p: {
        radius: ramp(0.18 / RING_ROOM, 0.9 / RING_ROOM, ease.outCubic),
        width: keys([0, skidW], [0.35, skidW * 0.85], [0.48, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'skidWave',
      space: 'ground',
      at: 0.02,
      dur: 0.3,
      pos: [0.08, -0.2],
      size: skidQuad,
      color: 'accent',
      color2: hot('skidWave'),
      alpha: keys([0, 0.9], [0.35, 0.7], [1, 0]),
      glow: 0.82,
      p: {
        radius: ramp(0.18 / RING_ROOM, 0.9 / RING_ROOM, ease.outCubic),
        width: ramp(skidW, skidW * 0.2, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 3. Sculpted shaved-ice spray fan crest kicking boldly out sideways & upward (0.02s - 0.50s)
  const sheetDur = Math.min(0.54, 0.46 / Math.pow(force, 0.15));
  const sheetQuad = plumeR * (0.9 + 0.22 * force) * PLUME_ROOM * k;
  fx.shape(sprayFan, {
    name: 'sheet',
    at: 0.02,
    dur: sheetDur,
    pos: (u) => [
      0.42 * plumeR * ease.outCubic(u),
      0.2 * plumeR * ease.outCubic(u) - (calm ? 0 : 0.12 * u * u),
    ],
    size: sheetQuad,
    color: 'primary',
    color2: 'secondary',
    color3: own('sheet') ? 'primary' : 'accent',
    alpha: flat ? 1 : keys([0, 0.25], [0.14, 0.92], [0.56, 0.8], [1, 0]),
    glow: 0.7,
    p: {
      reach: ramp(0.28 / PLUME_ROOM, 0.96 / PLUME_ROOM, ease.outCubic),
      spread: width,
      lift: 0.46,
      thin: flat
        ? keys([0, 0], [0.46, 0.2], [0.76, 0.96], [0.85, 1])
        : keys([0, 0], [0.48, 0.24], [1, 0.96]),
      bloom: 0.85,
    },
  });

  // ---- 4. Billowing shaved-ice powder fan hanging in the cold air then settling under gravity (0.02s - 0.76s)
  const totalCount = Math.max(8, Math.round(fx.p.sprayCount));
  const puffCount = Math.max(4, Math.round(totalCount * 0.48));
  const shardCount = Math.max(4, totalCount - puffCount);

  const puffSize: [number, number] = soft ? [0.22, 0.42] : [0.16, 0.29];
  const puffSizeOver = pix
    ? keys([0, 0.45], [0.22, 1], [0.68, 0.85], [1, 0])
    : keys([0, 0.32], [0.24, 1.15], [0.74, 0.88], [1, 0.16]);
  const puffAlpha = pix ? undefined : fade(0.08, 0.4);

  fx.sprites({
    name: 'snowCloud',
    sprite: 'puff',
    at: 0.02,
    emit: 0.1,
    count: puffCount * n,
    life: pix ? [0.34, 0.56] : [0.42, 0.66],
    from: { shape: 'line', from: [-0.25, -0.2], to: [0.2, 0.1] },
    dir: 0.46,
    spread: width,
    speed: calm ? [2.2 * force, 4.4 * force] : [3.4 * force, 7.2 * force],
    drag,
    gravity: 6.2,
    wobble: calm ? undefined : { amp: 0.13, freq: 1.9 },
    size: puffSize,
    sizeOver: puffSizeOver,
    alphaOver: puffAlpha,
    color: own('snowCloud')
      ? ['primary', 'secondary']
      : soft
        ? [hot('snowCloud'), 'primary', 'secondary', 'secondary']
        : ['primary', 'secondary'],
    glow: 0.65,
  });

  // ---- 5. Crisp shaved-ice chips & shards arcing high out of the blades and falling back to the surface
  const shardSize: [number, number] = soft ? [0.072, 0.125] : [0.07, 0.115];
  const shardSizeOver = pix
    ? keys([0, 0.55], [0.16, 1], [0.7, 0.78], [1, 0])
    : keys([0, 0.38], [0.16, 1], [0.74, 0.8], [1, 0.14]);
  fx.sprites({
    name: 'shards',
    sprite: 'shard',
    at: 0.02,
    emit: 0.09,
    count: shardCount * n,
    life: pix ? [0.32, 0.54] : [0.4, 0.64],
    from: { shape: 'line', from: [-0.22, -0.18], to: [0.2, 0.08] },
    dir: 0.52,
    spread: width * 1.12,
    speed: calm ? [2.6 * force, 5.2 * force] : [4.0 * force, 8.8 * force],
    drag: drag * 0.78,
    gravity: 10.2,
    size: shardSize,
    sizeOver: shardSizeOver,
    alphaOver: pix ? undefined : fade(0.05, 0.34),
    color: own('shards') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
    glow: 0.88,
  });

  // ---- 6. Sparkling cold-air frost glitter catching rink light inside the hanging plume (0 for none)
  if (fx.p.frostGlitter >= 1) {
    const glitterSize: [number, number] = soft ? [0.095, 0.17] : [0.075, 0.12];
    fx.sprites({
      name: 'glitter',
      sprite: 'flare',
      at: 0.05,
      emit: 0.14,
      count: fx.p.frostGlitter * n,
      life: pix ? [0.3, 0.5] : [0.38, 0.6],
      from: { shape: 'box', w: 0.75 * plumeR, h: 0.45 * plumeR, at: [0.55 * plumeR, 0.32 * plumeR] },
      dir: 0.52,
      spread: width * 0.9,
      speed: [1.3 * force, 3.2 * force],
      drag: drag * 1.1,
      gravity: 2.8,
      wobble: calm ? undefined : { amp: 0.15, freq: 2.3 },
      size: glitterSize,
      sizeOver: pix
        ? keys([0, 0.45], [0.22, 1], [0.7, 0.78], [1, 0])
        : keys([0, 0.3], [0.24, 1], [0.76, 0.82], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.1, 0.38),
      color: own('glitter')
        ? ['primary', 'secondary']
        : soft
          ? [hot('glitter'), 'accent', 'secondary']
          : ['accent', 'primary'],
      glow: 0.95,
    });
  }

  // ---- Crisp ice-spray light bounce, braking jolt, and skate-scrape sounds
  fx.light({
    name: 'light',
    at: 0.02,
    dur: Math.min(0.5, endAll),
    pos: [0.5, 0.28],
    color: 'accent',
    intensity: keys([0, 1.5 * Math.min(1.3, force)], [0.25, 1.15], [1, 0]),
    radius: (2.2 + plumeR) * k,
  });
  fx.feel({ at: 0.02, shake: 0.11 * Math.min(1.5, force), hitstop: 18 });
  fx.sound('slash', { at: 0, volume: 0.58, pitch: 1.32 });
  fx.sound('whoosh', { at: 0.03, volume: 0.65, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.12, volume: 0.35, pitch: 1.38 });
}

export default defineEffect({
  id: 'ice.hockey-stop-ice-spray',
  title: 'Hockey Stop Ice Spray',
  category: 'ice',
  kind: 'spray',
  objects: [],
  use: 'A skater turns both blades sideways into a hard hockey stop, carving twin ice tracks and kicking up a wide fan of shaved ice spray and frost glitter that hangs briefly and falls back to the surface. Place it at the skates, facing along +x.',
  find: {
    en: [
      'hockey stop',
      'ice spray',
      'skate stop',
      'shaved ice',
      'ice skid',
      'snow spray',
      'ice plume',
      'blade scrape',
    ],
    zh: ['急停冰花', '冰球急停', '冰屑飞溅', '滑冰刹车', '冰面刮痕', '雪花喷涌'],
  },
  events: ['dash', 'land', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.15,
  center: [0.55, 0.22],
  extentMax: 4.2,
  elemental: true,
  source: 'hockey-stop-ice-spray/sideways-stop-ice-plume',
  params: {
    sprayWidth: {
      default: 1.1,
      min: 0.45,
      max: 1.95,
      about: 'Angular fan width of the kicked-up ice spray in radians: 0.45 a tight jet, 1.95 a wide wall of shaved ice.',
    },
    sprayCount: {
      default: 26,
      min: 8,
      max: 52,
      about: 'How many shaved ice chips and powder puffs are kicked off the skate blades.',
    },
    stopForce: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'How hard the skater digs both blades into the ice, scaling spray launch speed, height and plume reach.',
    },
    plumeSize: {
      default: 1.55,
      min: 0.85,
      max: 2.25,
      about: 'Size of the sweeping sculpted shaved-ice spray sheet kicking up from the skates, in units.',
    },
    bladeLength: {
      default: 1.45,
      min: 0.75,
      max: 2.1,
      about: 'Length of the twin carved skate blade scrape marks curving into the stop, in units.',
    },
    hangDrag: {
      default: 3,
      min: 1.6,
      max: 4.8,
      about: 'Air drag holding the ice powder suspended in the cold air before it falls back to the surface.',
    },
    frostGlitter: {
      default: 14,
      min: 0,
      max: 28,
      about: 'Sparkling rink-light frost crystals catching the air inside the hanging ice cloud; 0 for none.',
    },
  },
  variants: {
    hardBrake: {
      about: 'An all-out emergency hockey stop at full speed: explosive wide ice wall, heavy skate bite and dense flying shavings.',
      colors: ['#e0f7ff', '#3b82f6', '#ffffff'],
      shake: 1.8,
      params: { stopForce: 1.55, sprayCount: 48, sprayWidth: 1.65, plumeSize: 2.05, frostGlitter: 24 },
    },
    pondFrost: {
      about: 'A crisp outdoor frozen-pond stop under sunset sky: pale amber-lit cyan spray hanging longer in still air with deep carve tracks.',
      colors: ['#99e9f2', '#1c7ed6', '#ffe066'],
      speed: 0.82,
      params: { hangDrag: 4.5, bladeLength: 1.95, sprayWidth: 1.35, stopForce: 0.9, frostGlitter: 20 },
    },
    quickPivot: {
      about: 'A brisk heel-pivot edge check: compact narrow spray jet, quick recovery and no ground shock ripple or glitter.',
      colors: ['#cffafe', '#0284c7', '#a5f3fc'],
      speed: 1.35,
      params: { sprayWidth: 0.55, sprayCount: 14, plumeSize: 1.0, stopForce: 0.85, frostGlitter: 0 },
      parts: { skidWave: { off: true } },
    },
    snowTracks: {
      about: 'Two parallel grooves fade behind a pair of skis as loose snow settles at their tips.',
      colors: ['#c5e5f7', '#6389ac', '#f4fbff'],
      speed: 0.6,
      glow: 0.35,
      shake: 0,
      params: { bladeLength: 2.1, stopForce: 0.55, sprayCount: 12, hangDrag: 4.8, frostGlitter: 0 },
      parts: {
        tracks: { speed: 0.67, size: 1.5, offset: [0.62, 0] },
        skidWave: { off: true },
        sheet: { off: true },
        shards: { off: true },
        light: { off: true },
        snowCloud: { size: 0.4, offset: [0.45, 0] },
      },
    },
    highIceFan: {
      about: 'A cloud of powdered ice rises high and spreads into a broad fan edged with tiny ice chips.',
      colors: ['#cff4ff', '#569bd4', '#f3fdff'],
      speed: 0.72,
      density: 1.85,
      glow: 0.32,
      shake: 0,
      params: { stopForce: 1.48, sprayWidth: 1.95, sprayCount: 50, plumeSize: 1.75, hangDrag: 3.7, frostGlitter: 4 },
      parts: {
        tracks: { off: true },
        skidWave: { off: true },
        sheet: { size: 0.7 },
        snowCloud: { size: 1.42, colors: ['#abdff8', '#488abd'] },
        shards: { size: 0.65 },
      },
    },
    pinkSnowFrost: {
      about: 'A puff of pink snow fades beneath a lingering veil of blue-white frost crystals.',
      colors: ['#c1edff', '#589aca', '#f4fdff'],
      speed: 0.55,
      density: 1.45,
      glow: 0.16,
      shake: 0,
      params: { stopForce: 0.72, sprayWidth: 1.95, sprayCount: 50, plumeSize: 1.15, hangDrag: 4.35, frostGlitter: 26 },
      parts: {
        tracks: { off: true },
        skidWave: { off: true },
        sheet: { off: true },
        light: { off: true },
        snowCloud: { colors: ['#ff90c2', '#eb4089'], size: 1.08, speed: 1.28 },
        shards: { size: 1.12, speed: 0.88 },
        glitter: { size: 1.05, speed: 0.84, offset: [-0.29, -0.2] },
      },
    },
    slushSpray: {
      about: 'Heavy wet-ice slush kicked up late in a period: thick low-flying chunks that drop fast under low air drag with no skate tracks.',
      colors: ['#cbd5e1', '#475569', '#38bdf8'],
      params: { hangDrag: 1.7, sprayCount: 34, stopForce: 1.25, plumeSize: 1.65, frostGlitter: 6 },
      parts: { tracks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
