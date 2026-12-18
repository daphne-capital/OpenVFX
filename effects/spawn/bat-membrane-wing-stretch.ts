import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { batWingMembrane, batWingSpars } from '../../shapes/spawn-bat-membrane-wing-stretch.ts';

type Params =
  | 'wingSpan'
  | 'unfurlSpeed'
  | 'foldCount'
  | 'archHeight'
  | 'scallopDepth'
  | 'backlight'
  | 'gustStrength'
  | 'motes';

const DURATION = 1.15;
const UP = Math.PI / 2;
const ROOM = 1.18;

function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.wingSpan;
  const speed = fx.p.unfurlSpeed;
  const folds = Math.round(fx.p.foldCount);
  const arch = fx.p.archHeight;
  const scallop = fx.p.scallopDepth;
  const back = fx.p.backlight;
  const gust = fx.p.gustStrength;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Unfurl sweeps visibly across the opening third (~0.46s at default speed=1), holds taut at peak span, then dissolves cleanly.
  const openU = clamp01(0.46 / speed);
  const snapAt = DURATION * Math.max(0.18, Math.min(0.48, openU * 0.85));
  const holdEnd = Math.min(0.74, Math.max(0.58, openU + 0.18));
  const wingDur = DURATION * 0.92;
  // Quad has ~19% halo room around the wingtips (x <= 0.81, |y| <= 0.78*invAsp) so soft glow never clips the quad edge.
  const quadW = span * 1.38 * (0.9 + 0.1 * k);
  const quadH = span * 0.92 * (0.65 + 0.35 * arch) * (0.9 + 0.1 * k);
  const wingPos: readonly [number, number] = [0, 0.16 * span * (0.7 + 0.3 * arch)];

  // Smooth cloak-to-wing unfurl curve with a crisp taut snap settle when full motion is active.
  const unfurlCurve = (u: number): number => {
    const t = clamp01(u / Math.max(openU, 0.18));
    if (calm) return 0.06 + 0.94 * ease.outCubic(t);
    if (t < 0.76) return 0.03 + 0.97 * ease.inOut(t / 0.76);
    const s = (t - 0.76) / 0.24;
    return 1 - 0.035 * Math.sin(s * Math.PI);
  };

  // Geometric sweep-dissolve at the end so flat themes vanish cleanly without alpha ghosts or pixel checkerboards.
  const retractCurve = (u: number): number => {
    if (u <= holdEnd) return 0;
    return ease.inCubic(clamp01((u - holdEnd) / (0.95 - holdEnd)));
  };

  // Backlit translucence swells as the wings stretch taut across the spars.
  const backlightCurve = (u: number): number => {
    const peakAt = Math.min(0.56, openU * 0.96);
    const surge = u < peakAt ? ease.outCubic(u / Math.max(peakAt, 0.12)) : 1 - 0.3 * clamp01((u - peakAt) / (1 - peakAt));
    return back * (0.5 + 0.85 * surge);
  };

  // ---- 1. Dusk backlight halo behind the shoulders (soft themes only, inside the membrane part)
  if (soft) {
    fx.shape(glow, {
      name: 'membrane',
      at: 0.01,
      dur: wingDur * 0.88,
      pos: wingPos,
      size: [quadW * 0.88, quadH * 0.94],
      color: 'secondary',
      color2: 'primary',
      glow: 0.85,
      alpha: (u) => 0.42 * Math.min(1.4, back) * bump(Math.min(0.45, openU))(u),
      p: { power: 1.9 },
    });
  }

  // ---- 2. Main unfurling bat-wing membrane (folded cloak -> scalloped backlit wings -> clean sweep-dissolve)
  const wingScaleY = (u: number): number => {
    const t = clamp01(u / Math.max(openU, 0.18));
    return quadH * (calm ? 0.78 + 0.22 * ease.outCubic(t) : 0.72 + 0.28 * ease.outBack(t));
  };
  fx.shape(batWingMembrane, {
    name: 'membrane',
    dur: wingDur,
    pos: wingPos,
    size: [quadW, wingScaleY],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.48 : 0.08,
    alpha: flat ? 1 : keys([0, 0.4], [0.06, 1], [holdEnd, 0.96], [0.96, 0]),
    p: {
      unfurl: unfurlCurve,
      folds,
      scallop,
      backlight: backlightCurve,
      retract: retractCurve,
    },
  });

  // ---- 3. Taut skeletal finger spars, hooked wrist thumbs & outward vein-ignition pulse
  const sparBaseW = (0.0145 + 0.0045 * Math.min(1.5, gust)) * Math.sqrt(chunk);
  fx.shape(batWingSpars, {
    name: 'spars',
    dur: wingDur * 0.97,
    pos: wingPos,
    size: [quadW, wingScaleY],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.82 : 0.25,
    alpha: flat ? 1 : keys([0, 0.35], [0.05, 1], [holdEnd, 0.95], [0.95, 0]),
    p: {
      unfurl: unfurlCurve,
      folds,
      scallop,
      backlight: backlightCurve,
      retract: retractCurve,
      sparWidth: (u) => {
        const ret = retractCurve(u);
        return sparBaseW * (1 - 0.18 * clamp01(u)) * (1 - ret);
      },
      pulse: (u) => clamp01((u - 0.08) / Math.max(openU * 1.15, 0.24)),
    },
  });

  // ---- 4. Sweeping transformation gust arcs whipped outward past both wingtips as the cloak snaps open
  const arcDur = Math.max(0.34, Math.min(0.62, 0.46 / Math.sqrt(speed)));
  const arcAt = Math.max(0.06, snapAt * 0.34);
  const arcReach = span * (1.02 + 0.2 * gust);
  const arcLift = span * 0.64 * (0.7 + 0.3 * arch);
  const arcWidth = (0.095 + 0.085 * gust) * (calm ? 0.65 : 1) * Math.sqrt(chunk);
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'arcs',
      at: arcAt,
      dur: arcDur,
      segments: 22,
      path: (s, u) => {
        // Bold outer crescent wind-slash whipping outward and upward around the soaring wingtip.
        const sweep = ease.outCubic(s);
        const expand = 0.88 + 0.22 * ease.outCubic(u);
        const x = side * (0.34 * span + arcReach * sweep * expand);
        const y = wingPos[1] - 0.34 * arcLift + arcLift * (Math.sin(sweep * Math.PI * 0.85) * 1.12 + 0.2 * u * sweep);
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.54)),
      tail: (u) => ease.inCubic(clamp01((u - 0.16) / 0.72)),
      width: (u) => arcWidth * keys([0, 0.35], [0.22, 1], [0.74, 0.55], [0.92, 0])(u),
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.72,
      color: ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 0.25], [0.14, 0.94], [0.74, 0.65], [0.94, 0]),
      glow: 0.85,
    });
  }

  // ---- 5. Ground transformation shock / gust ring framing the wings as they snap wide open
  const ringR = span * (0.96 + 0.3 * gust) * (0.9 + 0.1 * k);
  const ringDur = Math.max(0.32, Math.min(0.54, 0.4 / Math.sqrt(speed)));
  const ringAt = Math.min(0.28, snapAt * 0.62);
  if (flat) {
    fx.shape(solidRing, {
      name: 'gustRing',
      space: 'ground',
      at: ringAt,
      dur: ringDur,
      pos: [0, -0.02 * span],
      size: ringR,
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.42, 0.95, ease.outCubic),
        width: keys([0, 0.068 * chunk], [0.18, 0.084 * chunk], [0.85, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'gustRing',
      space: 'ground',
      at: ringAt,
      dur: ringDur,
      pos: [0, -0.02 * span],
      size: ringR * ROOM,
      color: 'secondary',
      color2: 'accent',
      glow: 0.82,
      alpha: keys([0, 0], [0.12, 0.8], [0.85, 0]),
      p: {
        radius: ramp(0.42 / ROOM, 0.95 / ROOM, ease.outCubic),
        width: ramp(0.095 / ROOM, 0.024 / ROOM, ease.out),
        bloom: 0.75,
      },
    });
  }

  // ---- 6. Transformation wisps & sparks burst off the shoulders as the cloak breaks open
  const wispCount = Math.round((8 + 7 * gust) * fx.intensity);
  const wispSpeed = (1.55 + 1.05 * gust) * (calm ? 0.55 : 1);
  const puffSizeOver = pix ? keys([0, 0.4], [0.18, 1], [0.72, 0.6], [1, 0]) : keys([0, 0.35], [0.2, 1], [1, 0.25]);
  const sparkSizeOver = pix ? keys([0, 0.6], [0.2, 1], [0.74, 0.55], [1, 0]) : fall(0.25);

  // Billowing cloak wisps drifting outward and upward on buoyancy (negative gravity).
  fx.sprites({
    name: 'wisps',
    sprite: 'puff',
    at: 0.04,
    emit: 0.16,
    count: wispCount,
    life: [0.3, 0.56],
    from: { shape: 'box', w: span * 0.94, h: span * 0.42, at: [0, wingPos[1] * 0.35] },
    dir: UP,
    spread: 2.6,
    speed: [wispSpeed * 0.45, wispSpeed * 0.9],
    gravity: -0.95 * (0.6 + 0.4 * gust),
    drag: 2.7,
    size: [0.1, 0.18],
    sizeOver: puffSizeOver,
    alphaOver: pix ? undefined : fade(0.12, 0.42),
    color: ['secondary', 'primary'],
    glow: 0.35,
  });

  // Crisp transformation sparks darting outward along both wings and arcing under real gravity.
  fx.sprites({
    name: 'wisps',
    sprite: 'spark',
    at: ringAt,
    emit: 0.12,
    count: Math.round((8 + 8 * gust) * fx.intensity),
    life: [0.24, 0.46],
    from: { shape: 'line', from: [-span * 0.8, wingPos[1]], to: [span * 0.8, wingPos[1]] },
    dir: UP,
    spread: 2.8,
    speed: [wispSpeed * 0.85, wispSpeed * 1.48],
    gravity: 3.4 * (0.6 + 0.4 * gust),
    drag: 2.9,
    size: [0.055, 0.088],
    aspect: [2.2, 3.6],
    rot: 'velocity',
    sizeOver: sparkSizeOver,
    alphaOver: pix ? undefined : fade(0.08, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 7. Buoyant dusk motes lifting off the taut wing membranes (0 for none)
  if (fx.p.motes >= 1) {
    const moteSizeOver = pix ? keys([0, 0.35], [0.16, 1], [0.7, 0.6], [1, 0]) : keys([0, 0.2], [0.18, 1], [1, 0.22]);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.08,
      emit: 0.24,
      count: fx.p.motes * fx.intensity,
      life: [0.36, 0.56],
      from: { shape: 'box', w: span * 1.78, h: span * 0.72 * (0.7 + 0.3 * arch), at: wingPos },
      dir: UP,
      spread: 1.5,
      speed: [0.35, 0.98 * (0.7 + 0.3 * gust)],
      gravity: -(1.55 + 0.65 * gust),
      drag: 2.0,
      wobble: calm ? undefined : { amp: 0.12, freq: 1.5 },
      size: [0.06, 0.115],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      color: ['core', 'secondary', 'accent'],
      glow: 1,
    });
  }

  // ---- 8. Dusk backlight illumination, camera feel and transformation audio
  fx.light({
    name: 'light',
    dur: wingDur,
    pos: wingPos,
    color: 'primary',
    intensity: (u) => 1.25 * Math.min(1.6, back) * bump(Math.min(0.45, openU))(u),
    radius: span * 2.6 + 1,
  });

  if (!calm) {
    fx.feel({ at: snapAt * 0.85, shake: 0.16 * Math.min(1.4, gust), zoom: 0.032 });
  }
  fx.sound('whoosh', { at: 0.02, volume: 0.82, pitch: 0.78 + 0.22 * speed });
  fx.sound('sweep', { at: snapAt * 0.72, volume: 0.72, pitch: 0.88 });
  fx.sound('sparkle', { at: snapAt + 0.08, volume: 0.32, pitch: 0.95 });
}

export default defineEffect({
  id: 'spawn.bat-membrane-wing-stretch',
  title: 'Bat Membrane Wing Stretch',
  category: 'spawn',
  kind: 'peel',
  objects: ['membrane', 'spars'],
  source: 'bat-membrane-wing-stretch/shapeshifter-cloak-unfurl-at-dusk',
  use: 'A shapeshifter transforms or spawns as a dark cloak unfurls from both shoulders into sweeping backlit bat wings; play at the character torso.',
  find: {
    en: [
      'bat wings',
      'wing unfurl',
      'shapeshifter',
      'cloak unfurl',
      'vampire transform',
      'bat membrane',
      'dark wings',
      'dusk transformation',
    ],
    zh: ['蝙蝠翅膀', '翼膜展开', '变形者', '斗篷展开', '暗影双翼', '黄昏变身'],
  },
  events: ['spawn', 'spawn.enemy', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [0, 0.18],
  // At wingSpan 2.4, archHeight 1.5, gustStrength 1.8 and motes 48, wing quad, gust arcs, ground ring and rising motes stay within 4.75 units of center.
  extentMax: 4.75,
  elemental: true,
  params: {
    wingSpan: {
      default: 1.5,
      min: 0.85,
      max: 2.4,
      about: 'Half-width of the unfurled bat wings in units; 1.5 frames a character with a sweeping span.',
    },
    unfurlSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How rapidly the cloak snaps open into full wingspan: 0.55 is a slow ceremonial unfurl, 1.8 a fierce snap.',
    },
    foldCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of scalloped membrane bays and radiating finger spars per wing; rounded to a whole number.',
    },
    archHeight: {
      default: 1,
      min: 0.6,
      max: 1.5,
      about: 'Vertical lift of the wrist crest and wing arch: 0.6 low gliding wings, 1.5 towering arched wings.',
    },
    scallopDepth: {
      default: 0.22,
      min: 0.08,
      max: 0.38,
      about: 'How deeply the trailing membrane edge arches inward between finger tips.',
    },
    backlight: {
      default: 1,
      min: 0.25,
      max: 1.8,
      about: 'Strength of the dusk backlight shining through the stretched membrane panels and glowing veins.',
    },
    gustStrength: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Reach and weight of the transformation gust arcs, ground shock ring and shoulder wisps.',
    },
    motes: {
      default: 20,
      min: 0,
      max: 48,
      about: 'How many glowing dusk motes lift off the unfurling wings; 0 for none.',
    },
  },
  variants: {
    duskLantern: {
      about: 'Warm amber-lit dusk wings: lantern-gold backlit membranes with slow ceremonial unfurl and extra drifting motes.',
      colors: ['#ff9c38', '#4b1636', '#ffe066', '#fff6d1'],
      params: { unfurlSpeed: 0.72, backlight: 1.7, motes: 36, archHeight: 1.25 },
    },
    bloodMoon: {
      about: 'Fierce crimson transformation: wide, deeply scalloped wings snapping open fast with bright scarlet spars and a heavy gust.',
      colors: ['#e81c4f', '#3d081c', '#ff7096', '#ffe3ec'],
      params: { wingSpan: 2.05, unfurlSpeed: 1.6, foldCount: 5, scallopDepth: 0.34, gustStrength: 1.5 },
      shake: 1.6,
    },
    shadowCloak: {
      about: 'Compact stealth shift: tight low-arched indigo wings with quiet motes, faster pacing and no ground ring.',
      colors: ['#6842c2', '#1d1038', '#a688ff', '#e4dcff'],
      params: { wingSpan: 1.05, archHeight: 0.72, foldCount: 3, backlight: 0.55, motes: 6, gustStrength: 0.6 },
      parts: { gustRing: { off: true } },
      speed: 1.2,
    },
    moonlitVellum: {
      about: 'Translucent pale silver-teal wings: six delicate scalloped bays with luminous ice-blue vein tracery and buoyant mist.',
      colors: ['#6be8ff', '#234a78', '#c4f5ff', '#ffffff'],
      params: { foldCount: 6, scallopDepth: 0.28, backlight: 1.55, archHeight: 1.3, motes: 30 },
      speed: 0.82,
    },
    obsidianTips: {
      about: 'Glossy blue-black wings unfurl as a silver glint runs along the ribs to the tips.',
      colors: ['#50658a', '#0d1121', '#385880', '#f6ffff'],
      params: {
        wingSpan: 2, unfurlSpeed: 0.84, foldCount: 4, scallopDepth: 0.23,
        backlight: 1.48, gustStrength: 0.4, motes: 0,
      },
      parts: { arcs: { off: true }, gustRing: { off: true }, wisps: { off: true } },
      glow: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
