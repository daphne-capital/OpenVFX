import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { heatPillars, iceShelfSlab } from '../../shapes/ice-ice-shelf-heat-pillars.ts';

type Params =
  | 'glowDepth'
  | 'plumeDrift'
  | 'span'
  | 'thickness'
  | 'pillarCount'
  | 'pillarHeight'
  | 'ribbonWidth'
  | 'bubbles'
  | 'flakes';

// Two seconds: exact whole frame counts in stepped themes (30 frames at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.34;
const RELEASE = 0.55;
const UP = Math.PI / 2;

/** Both normal and reduced-motion versions share one builder; `calm` freezes drift and sway while keeping full readability. */
function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.span;
  const thick = fx.p.thickness;
  const pH = fx.p.pillarHeight;
  const count = Math.round(fx.p.pillarCount);
  const drift = calm ? 0 : Math.round(fx.p.plumeDrift);
  const depth = fx.p.glowDepth;
  const ribW = fx.p.ribbonWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // One fixed per-play phase shared by shelf hotspots, heat pillars and underside ribbons so they lock together.
  const phase = fx.rand.next();

  // Quad placements: origin (0, 0) is the ice shelf underside where warm plumes press against the ceiling.
  const shelfPos: Vec2 = [0, thick * 0.56];
  const shelfSize: readonly [number, number] = [span * 1.06, thick * 0.90];
  const pillarPos: Vec2 = [0, -pH * 0.45 + 0.08];
  const pillarSize: readonly [number, number] = [span * 1.06, pH * 0.55 + 0.14];

  // Pillar base half-width in uv space: scales gracefully with count and flat-theme chunk so columns stay crisp.
  const baseWidth = Math.min(0.16, (0.27 / Math.sqrt(count)) * (flat ? Math.min(1.22, 0.88 + 0.20 * chunk) : 1));

  // Closing curves over release (0 at stop, 1 at end): pillars thin cleanly away first while still tucked under the
  // full-width shelf, then the shelf itself thins smoothly to nothing before e = 0.62 — zero floating gaps or ink hairs.
  const closeShelf = {
    p: {
      open: keys([0, 1], [0.10, 1.04], [0.58, 0]),
      depth: keys([0, 1], [0.42, 0.2]),
    },
    size: keys([0, 1], [0.58, 1], [0.70, 0]),
  };
  const closePillars = {
    p: {
      width: keys([0, 1], [0.10, 1.08], [0.42, 0]),
    },
    size: keys([0, 1], [0.42, 1], [0.55, 0]),
  };
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  const shelfBase = {
    depth,
    count,
    drift,
    phase,
    solid: flat ? 1 : 0,
    pulse: calm ? 0 : 1,
  };
  const pillarBase = {
    count,
    drift,
    width: baseWidth,
    phase,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };

  // ---- Soft-theme ambient underwater warmth pool behind the pillars and shelf lip.
  if (soft) {
    fx.shape(glow, {
      name: 'shelf',
      at: OPEN,
      pos: [0, -0.04 + thick * 0.18 * depth],
      size: [span * 0.96, 0.56 + thick * 0.58 * depth],
      color: 'primary',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => (0.28 + 0.22 * depth) * (0.85 + 0.15 * pulse(1)(u)),
      p: { power: 1.8 },
      close: { alpha: keys([0, 1], [0.48, 0]), size: keys([0, 1], [0.48, 0.8]) },
    });
  }

  // ---- Rising glassy heat pillars: open by climbing up from thermal bases, hold in seamless loop, thin cleanly on stop.
  const openPhase = phase - drift * (OPEN / PERIOD);
  fx.shape(heatPillars, {
    name: 'pillars',
    loop: false,
    dur: OPEN,
    pos: pillarPos,
    size: pillarSize,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.8 : 0.15,
    p: {
      ...pillarBase,
      drift: 0,
      phase: (u) => openPhase + drift * (OPEN / PERIOD) * u,
      rise: ramp(0.28, 1, ease.outCubic),
      width: (u) => baseWidth * (0.65 + 0.35 * ease.out(u)),
    },
    close: closePillars,
  });
  fx.shape(heatPillars, {
    name: 'pillars',
    at: OPEN,
    pos: pillarPos,
    size: pillarSize,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.8 : 0.15,
    p: { ...pillarBase, rise: 1 },
    close: closePillars,
  });

  // ---- Floating faceted ice shelf: expands solidly from center, holds with underside glow tracking the plumes.
  fx.shape(iceShelfSlab, {
    name: 'shelf',
    loop: false,
    dur: OPEN,
    pos: shelfPos,
    size: shelfSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.55 : 0.1,
    p: {
      ...shelfBase,
      drift: 0,
      phase: (u) => openPhase + drift * (OPEN / PERIOD) * u,
      open: ramp(0.32, 1, ease.outBack),
    },
    close: closeShelf,
  });
  fx.shape(iceShelfSlab, {
    name: 'shelf',
    at: OPEN,
    pos: shelfPos,
    size: shelfSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.55 : 0.1,
    p: { ...shelfBase, open: 1 },
    close: closeShelf,
  });

  // ---- Thin light ribbons sweeping along the shelf underside, tracing the warm current in accent & primary.
  // Keep alpha near 1 and close by width -> 0 so toon and pixel never show grey or checkered streaks.
  const ribDir = drift < 0 ? -1 : 1;
  const ribSweep = Math.max(1, Math.abs(drift));
  const ribSpecs = [
    { yOff: 0.04, amp: 0.09, len: 0.86, wMul: 1.05, phaseOff: 0, colors: ['accent', 'primary', 'accent'] as const },
    { yOff: -0.18, amp: 0.12, len: 0.72, wMul: 0.82, phaseOff: 0.42, colors: ['accent', 'core', 'primary'] as const },
  ];
  for (const rs of ribSpecs) {
    const bandW = ribW * rs.wMul * (flat ? Math.max(1.18, chunk * 0.95) : 1);
    const swayAmp = calm ? 0.02 : rs.amp;
    fx.ribbon({
      name: 'ribbons',
      at: OPEN * 0.5,
      path: (s, u) => {
        const x = (s - 0.5) * 2 * span * rs.len;
        const travel = calm ? 0 : u * ribSweep * TAU * ribDir;
        const wave = Math.sin(s * TAU * 1.5 - travel + (phase + rs.phaseOff) * TAU) * swayAmp;
        const arch = 0.06 * Math.cos((s - 0.5) * Math.PI);
        return [x, rs.yOff + wave + arch];
      },
      width: (u) => bandW * (0.85 + 0.15 * Math.sin((u + rs.phaseOff) * TAU)),
      taper: (s) => Math.sin(s * Math.PI) ** 0.55,
      color: rs.colors,
      alpha: flat ? 1 : 0.92,
      glow: soft ? 0.9 : 0.1,
      segments: 24,
      close: { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.38, 1], [0.46, 0]) },
    });
  }

  // ---- Buoyant warm plume motes climbing up the pillars toward the underside glow.
  // Uses real negative gravity so a game's `gravity` and `wind` options naturally steer them.
  const riseSize = pix
    ? keys([0, 0.38], [0.16, 1], [0.76, 0.85], [1, 0])
    : keys([0, 0.3], [0.18, 1], [0.78, 0.8], [1, 0.2]);
  const riseAlpha = pix ? undefined : fade(0.12, 0.32);
  const driftBias = calm ? 0 : drift * 0.14;
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: fx.p.bubbles * fx.intensity,
    life: [0.55, 1.0],
    from: { shape: 'box', w: span * 1.48, h: pH * 0.36, at: [0, -pH * 0.66] },
    dir: UP - driftBias,
    spread: 0.34,
    speed: [0.38 * pH, 0.74 * pH],
    gravity: -0.95 * pH,
    drag: 1.8,
    size: [0.075, 0.13],
    sizeOver: riseSize,
    alphaOver: riseAlpha,
    wobble: calm ? undefined : { amp: 0.07, freq: 1.5 },
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.95 : 0.25,
    close: shrinkOut,
  });

  // Opening surge of warm bubbles rising from the thermal bases.
  if (fx.p.bubbles > 0) {
    fx.sprites({
      name: 'bubbles',
      loop: false,
      at: 0.02,
      sprite: 'mote',
      count: Math.max(5, fx.p.bubbles * 0.55) * k,
      emit: 0.16,
      life: [0.35, 0.62],
      from: { shape: 'box', w: span * 1.35, h: pH * 0.28, at: [0, -pH * 0.55] },
      dir: UP,
      spread: 0.42,
      speed: [0.5 * pH, 0.92 * pH],
      gravity: -0.9 * pH,
      drag: 1.8,
      size: [0.07, 0.12],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 0.7], [1, 0]) : bump(0.25),
      alphaOver: pix ? undefined : fade(0.08, 0.4),
      color: ['core', 'primary'],
      glow: soft ? 0.95 : 0.2,
    });
  }

  // ---- Falling meltwater brine beads & cold crystal flakes detaching from the shelf lip.
  // Real positive gravity so `gravity: 0` stops their fall cleanly.
  const flakeSize = pix ? [0.065, 0.10] as const : [0.075, 0.13] as const;
  fx.sprites({
    name: 'flakes',
    sprite: 'shard',
    rate: fx.p.flakes * fx.intensity,
    life: [0.45, 0.9],
    from: { shape: 'box', w: span * 1.62, h: 0.16, at: [0, -0.04] },
    dir: -UP,
    spread: 0.45,
    speed: [0.2, 0.48],
    gravity: 2.3,
    drag: 1.5,
    size: flakeSize,
    aspect: pix ? [1, 1.4] : [1.2, 2.0],
    rot: pix ? 0 : [0, TAU],
    spin: calm || pix ? 0 : [-4, 4],
    sizeOver: pix ? keys([0, 0.4], [0.15, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.3], [0.15, 1], [0.75, 0.8], [1, 0.25]),
    alphaOver: pix ? undefined : fade(0.1, 0.35),
    color: ['accent', 'secondary'],
    glow: soft ? 0.55 : 0.1,
    close: shrinkOut,
  });

  // Closing shower of frost flakes finishing cleanly before release ends (zero stray blocks at end).
  if (fx.p.flakes > 0) {
    fx.sprites({
      name: 'flakes',
      when: 'stop',
      at: 0.02,
      sprite: 'shard',
      count: Math.max(4, fx.p.flakes * 0.65) * k,
      emit: 0.06,
      life: [0.14, 0.21],
      from: { shape: 'box', w: span * 1.45, h: 0.18, at: [0, 0] },
      dir: -UP,
      spread: 0.75,
      speed: [0.4, 1.1],
      gravity: 2.4,
      drag: 1.8,
      size: flakeSize,
      aspect: pix ? [1, 1.4] : [1.2, 1.9],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-5, 5],
      sizeOver: fall(0.3),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['accent', 'secondary'],
      glow: soft ? 0.55 : 0.1,
    });
  }

  // ---- Warm underside point light for lighting-enabled hosts.
  fx.light({
    name: 'light',
    at: OPEN * 0.5,
    pos: [0, -0.1],
    color: 'primary',
    intensity: (u) => (0.65 + 0.55 * depth) * (0.85 + 0.15 * pulse(1)(u)),
    radius: span * 2.2,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- Audio & subtle tactile feel.
  fx.sound('rise', { pitch: 0.78, volume: 0.45 });
  fx.sound('portal', { loop: true, pitch: 0.68, volume: 0.32 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.85, volume: 0.45 });
  if (!calm) {
    fx.feel({ shake: 0.03, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ice.ice-shelf-heat-pillars',
  title: 'Ice shelf heat pillars',
  category: 'ice',
  kind: 'vapour',
  objects: ['shelf'],
  source: 'ice-shelf-heat-pillars/vaskar-shelf-underside-glow',
  use: 'Warm thermal plumes rise in glassy pillars beneath a floating ice shelf and make its underside glow; place at the shelf underside ceiling and stop when the warmth subsides.',
  find: {
    en: [
      'ice shelf',
      'heat pillars',
      'underside glow',
      'thermal plume',
      'melting ice',
      'glacial warmth',
      'warm water',
      'ice ceiling',
      'subsurface glow',
    ],
    zh: ['冰架', '热柱', '冰底辉光', '热羽流', '融冰', '冰层暖光', '海底热流'],
  },
  events: ['weather.fog', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.75,
  center: [0, -0.22],
  extentMax: 4.15,
  elemental: true,
  params: {
    glowDepth: {
      default: 0.6,
      min: 0.15,
      max: 1.0,
      about: 'How deeply the warm underside light penetrates upward into the floating ice shelf.',
    },
    plumeDrift: {
      default: 1,
      min: -2,
      max: 3,
      about: 'Cycles the warm plumes drift sideways along the shelf per 2 s period; negative drifts left, 0 holds steady. Rounded to a whole number.',
    },
    span: {
      default: 2.25,
      min: 1.2,
      max: 3.4,
      about: 'Half-width of the floating ice shelf in units.',
    },
    thickness: {
      default: 0.9,
      min: 0.45,
      max: 1.35,
      about: 'Vertical thickness of the ice shelf slab in units.',
    },
    pillarCount: {
      default: 3,
      min: 2,
      max: 6,
      about: 'Number of rising warm-water heat pillars pressing under the shelf; rounded to a whole number.',
    },
    pillarHeight: {
      default: 1.85,
      min: 0.9,
      max: 2.6,
      about: 'Height of the rising heat pillars beneath the ice shelf in units.',
    },
    ribbonWidth: {
      default: 0.15,
      min: 0.06,
      max: 0.28,
      about: 'Thickness of the thin light ribbons gliding along the shelf underside.',
    },
    bubbles: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Warm plume motes rising toward the shelf underside per second; 0 for none.',
    },
    flakes: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Melting ice flecks and brine beads falling from the shelf lip per second; 0 for none.',
    },
  },
  variants: {
    abyssal: {
      about: 'Deep-sea hydrothermal glow with magenta plumes climbing tall into a cobalt-violet shelf and broad underside ribbons.',
      colors: ['#ff3d7f', '#3a2a8c', '#4df0ff'],
      params: { glowDepth: 0.9, pillarCount: 4, pillarHeight: 2.3, ribbonWidth: 0.22 },
    },
    glacial: {
      about: 'Cold polar dawn with shallow underside warmth, steady cyan pillars and a brisk shower of melting ice flakes.',
      colors: ['#5ce1ff', '#1d6fa5', '#d9f7ff'],
      params: { glowDepth: 0.28, plumeDrift: 0, pillarCount: 2, flakes: 22, bubbles: 6 },
    },
    magma: {
      about: 'Intense volcanic under-shelf vents sending five fast-drifting amber pillars deep into dark ice with rising embers.',
      colors: ['#ff7a18', '#5c2d4a', '#ffe047'],
      params: { glowDepth: 1.0, plumeDrift: 2, pillarCount: 5, bubbles: 28, ribbonWidth: 0.2 },
    },
    compact: {
      about: 'A small localized ice ledge with two short heat pillars, suited to a compact platform or cave ceiling.',
      params: { span: 1.3, thickness: 0.55, pillarCount: 2, pillarHeight: 1.0, bubbles: 8, flakes: 6 },
      volume: 0.7,
    },
    still: {
      about: 'A quiet wide dawn shelf with steady underside glow and no current ribbons or falling flakes.',
      params: { span: 2.8, thickness: 1.1, glowDepth: 0.75, plumeDrift: 0, bubbles: 6, flakes: 0 },
      parts: { ribbons: { off: true } },
      speed: 0.65,
      volume: 0.5,
    },
    meltGlow: {
      about: 'Melting faceted ice whose underside blurs and dissolves into a luminous icy glow with drifting melt flecks.',
      colors: ['#8cf2ff', '#2e7bb8', '#eefcff'],
      glow: 1.85,
      params: {
        glowDepth: 1.0,
        plumeDrift: 1,
        span: 2.1,
        thickness: 1.15,
        pillarCount: 6,
        pillarHeight: 0.9,
        bubbles: 30,
        flakes: 20,
      },
      parts: {
        pillars: { off: true },
        ribbons: { off: true },
        shelf: { glow: 1.8, brightness: 1.18 },
        bubbles: { sprite: 'glow', size: 4.2, opacity: 0.38, offset: [0, 0.55], blend: 'add', glow: 1.6 },
        flakes: { size: 1.1, glow: 1.4 },
      },
      speed: 0.8,
    },
    bubbleColumn: {
      about: 'Luminous bioluminescent bubbles rising inside a tall glowing vertical column with no ice shelf.',
      colors: ['#00c8a8', '#086b68', '#99fff0'],
      glow: 1.5,
      intensity: 1.45,
      scale: 1.25,
      params: {
        plumeDrift: 0,
        span: 1.2,
        pillarCount: 2,
        pillarHeight: 2.6,
        bubbles: 34,
        flakes: 0,
      },
      parts: {
        shelf: { off: true },
        pillars: { stretch: [0.68, 0.65], offset: [0, 0.42], opacity: 0.42, glow: 1.4 },
        ribbons: { off: true },
        flakes: { off: true },
        bubbles: { size: 2.1, glow: 1.6, stretch: [0.68, 1.05], offset: [0, 0.72] },
      },
      speed: 0.9,
    },
    rustySilt: {
      about: 'Murky rusty-amber silt plumes and billowing sediment clouds spreading beneath a cold blue floating ice shelf.',
      colors: ['#c2571f', '#6b9ab5', '#d9934c'],
      glow: 0.3,
      params: {
        glowDepth: 0.45,
        plumeDrift: 1,
        span: 2.25,
        thickness: 0.95,
        pillarCount: 3,
        pillarHeight: 2.15,
        ribbonWidth: 0.26,
        bubbles: 34,
        flakes: 14,
      },
      parts: {
        shelf: { colors: ['#9e5b34', '#6b9cb8', '#d2ecf7'], glow: 0.2, brightness: 0.95 },
        pillars: { colors: ['#b54d1b', '#692a0e', '#d17e36'], glow: 0.12, opacity: 0.9, brightness: 0.9 },
        ribbons: { colors: ['#b85c24', '#753314', '#d48a42'], glow: 0.08, opacity: 0.42 },
        bubbles: { sprite: 'glow', colors: ['#bf5c24', '#7a3512', '#d98b42'], size: 4.5, opacity: 0.46, glow: 0.08 },
        flakes: { colors: ['#b8d8e8', '#8f4720'], size: 1.1, glow: 0.12 },
      },
      speed: 0.75,
    },
    underIceWaves: {
      about: 'Two blue waves roll beneath a thick slab of pale glacial ice.',
      colors: ['#1462ed', '#84c9ef', '#42cfff'],
      params: { thickness: 1.35, span: 2.35, glowDepth: 0.35, ribbonWidth: 0.28, pillarHeight: 0.9, flakes: 0 },
      parts: {
        pillars: { off: true },
        shelf: { colors: ['#3a91ce', '#97d8f5', '#e3fcff'], glow: 0.4 },
        ribbons: {
          colors: ['#125cf2', '#1879f2', '#2ac6ff'],
          size: 1.65,
          stretch: [1.07, 1.65],
          offset: [0, -0.16],
          glow: 0.65,
        },
      },
      speed: 0.8,
    },
    redUnderlight: {
      about: 'A soft red glow pulses beneath a thin surface stretched taut from side to side.',
      colors: ['#ff2018', '#382337', '#e8a498'],
      params: {
        span: 3.1,
        thickness: 0.45,
        glowDepth: 0.52,
        plumeDrift: 0,
        pillarCount: 6,
        pillarHeight: 0.9,
        bubbles: 28,
        flakes: 0,
      },
      parts: {
        pillars: { off: true },
        ribbons: { off: true },
        bubbles: {
          sprite: 'glow',
          colors: ['#ff1208', '#d60915', '#ff331a'],
          size: 9,
          stretch: [0.95, 0.62],
          offset: [0, 0.18],
          opacity: 0.22,
          blend: 'add',
          glow: 1.6,
        },
      },
      glow: 1.45,
      speed: 0.65,
    },
    meltSteam: {
      about: 'Pale steam rises from a slab of blue ice as meltwater drips from its lower edge.',
      colors: ['#83dcf5', '#2975ad', '#dcfaff'],
      params: { span: 1.85, thickness: 0.72, glowDepth: 0.22, plumeDrift: 1, pillarHeight: 2.15, bubbles: 34, flakes: 12 },
      parts: {
        shelf: { offset: [0, -0.92], glow: 0.25 },
        pillars: { off: true },
        ribbons: { off: true },
        bubbles: {
          sprite: 'glow',
          colors: ['#e2f4fc', '#acc9dc', '#f1faff'],
          offset: [0, 1.36],
          size: 7.4,
          stretch: [0.96, 1.25],
          opacity: 0.32,
          blend: 'normal',
          glow: 0.05,
        },
        flakes: { offset: [0, -0.92], size: 0.72 },
        light: { off: true },
      },
      speed: 0.72,
      glow: 0.35,
    },
    coldThermal: {
      about: 'Darkening cold water thermal plumes sinking beneath a chilled indigo lake surface with cool downward currents.',
      colors: ['#1e4fc2', '#070e2e', '#4aa8ff'],
      glow: 0.15,
      params: {
        glowDepth: 0.25,
        plumeDrift: 1,
        span: 2.5,
        thickness: 0.55,
        pillarCount: 4,
        pillarHeight: 2.2,
        ribbonWidth: 0.22,
        bubbles: 0,
        flakes: 26,
      },
      parts: {
        shelf: { colors: ['#183c8f', '#070e2b', '#4298e8'], glow: 0.14, brightness: 0.85, blend: 'normal' },
        pillars: { colors: ['#1d4fb8', '#050b24', '#3888e0'], glow: 0.1, brightness: 0.85, opacity: 0.95, blend: 'normal' },
        ribbons: { colors: ['#1a469e', '#091845', '#3478c9'], glow: 0.05, opacity: 0.28, blend: 'normal' },
        bubbles: { off: true },
        flakes: { sprite: 'glow', colors: ['#2462cc', '#0a194d'], size: 2.8, opacity: 0.55, glow: 0.06, blend: 'normal' },
        light: { off: true },
      },
      speed: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
