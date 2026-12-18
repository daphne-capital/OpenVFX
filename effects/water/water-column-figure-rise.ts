import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { shingleFootprint, tideWashSheet } from '../../shapes/water-water-column-figure-rise.ts';

type Params =
  | 'printDepth'
  | 'fadeSpeed'
  | 'wetSheen'
  | 'steps'
  | 'stride'
  | 'columnHeight'
  | 'spray'
  | 'foam';

/** Total play duration in seconds. */
const DURATION = 2.0;

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: gentler droplet speeds and smoother water-column rise while keeping
 * every wet footprint press, sunlit gleam, tide wash drain, and shoreline audio intact.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const depth = fx.p.printDepth;
  const fadeSpd = fx.p.fadeSpeed;
  const sheen = fx.p.wetSheen;
  const stepCount = Math.round(fx.p.steps);
  const stride = fx.p.stride;
  const colH = fx.p.columnHeight;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const hot: Role = 'core';

  // Compute alternating left/right footprint positions marching across the wet shingle bed
  const stepPoints: Array<{ x: number; y: number; side: number; at: number; dur: number }> = [];
  const startX = -stride * 0.42;
  const endX = stride * 0.42;
  for (let i = 0; i < stepCount; i++) {
    const frac = stepCount === 1 ? 0.5 : i / (stepCount - 1);
    const side = i % 2 === 0 ? -1 : 1;
    const x = startX + (endX - startX) * frac;
    // Slight shoreline diagonal + natural alternating stance offset
    const y = -0.34 + 0.14 * frac + side * 0.21;
    const at = 0.04 + frac * 0.62;
    // Higher fadeSpeed drains each footprint sooner; always finishes cleanly before DURATION
    const idealDur = 1.16 / fadeSpd;
    const dur = Math.max(0.42, Math.min(DURATION - at - 0.06, idealDur));
    stepPoints.push({ x, y, side, at, dur });
  }
  const lastStep = stepPoints[stepPoints.length - 1]!;

  // ---- 1. Wet Shingle Bed & Sliding Tide Wash (`shingleBed`): shoreline pebbles swept flat by the incoming tide.
  const bedW = stride * 0.72 + 0.76;
  const bedH = 1.14 + 0.15 * depth;
  fx.shape(tideWashSheet, {
    name: 'shingleBed',
    at: 0,
    dur: DURATION - 0.04,
    pos: [0, -0.32],
    size: [bedW, bedH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.35 + 0.22 * sheen : 0,
    alpha: flat
      ? (u) => (u < 0.96 ? 1 : 0)
      : keys([0, 0], [0.1, 0.92], [0.74, 0.88], [1, 0]),
    p: {
      tide: (u) => ease.inOut(Math.min(1, u * 1.08)),
      depth,
      sheen,
      scale: (u) => {
        if (u < 0.1) return 0.55 + 0.45 * ease.out(u / 0.1);
        if (u > 0.76) {
          const s = 1 - ease.in((u - 0.76) / 0.24);
          return flat && s < 0.28 ? 0 : s;
        }
        return 1;
      },
    },
  });

  // ---- 2. Unseen Wet Footprints (`wetFootprints`): press one by one into the pebbles, gleam in low sun, then drain flat.
  const printW = (0.43 + 0.06 * depth) * (flat ? Math.sqrt(chunk) : 1);
  const printH = (0.56 + 0.08 * depth) * (flat ? Math.sqrt(chunk) : 1);
  // Footprints point along the walking direction (+x with slight upward shore tilt)
  const walkRot = -Math.PI / 2 + 0.16;

  for (const st of stepPoints) {
    fx.shape(shingleFootprint, {
      name: 'wetFootprints',
      at: st.at,
      dur: st.dur,
      pos: [st.x, st.y],
      size: [printW, printH],
      rot: walkRot + st.side * 0.07,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.55 + 0.3 * sheen : 0,
      alpha: flat
        ? (u) => (u < 0.95 ? 1 : 0)
        : keys([0, 0], [0.09, 0.98], [0.68, 0.9], [1, 0]),
      p: {
        side: st.side,
        depth,
        sheen,
        // Low-sun specular gleam glides cleanly across the freshly pressed wet print
        gleam: (u) => ease.out(Math.min(1, u * 1.45)),
        // Press holds full, then drains inward smoothly as the tide slides over it
        drain: (u) => {
          if (u < 0.34) return 0;
          const d = ease.in((u - 0.34) / 0.66);
          return flat && d > 0.78 ? 1 : d;
        },
      },
    });
  }

  // ---- 3. Step Impact Water Ripples (`waterRipples`): fine sunlit water rings expanding around each unseen footstep.
  const ripSize = (0.92 + 0.22 * depth) * k * (flat ? Math.sqrt(chunk) : 1);
  for (const st of stepPoints) {
    const ripDur = Math.max(0.32, Math.min(DURATION - st.at - 0.08, 0.68 / Math.sqrt(fadeSpd)));
    fx.shape(ring, {
      name: 'waterRipples',
      at: st.at,
      dur: ripDur,
      pos: [st.x, st.y],
      size: [
        (u) => ripSize * (0.28 + 0.85 * ease.out(u)),
        (u) => ripSize * 0.58 * (0.28 + 0.85 * ease.out(u)),
      ],
      color: 'accent',
      color2: 'primary',
      glow: soft ? 0.78 : 0,
      alpha: flat ? (u) => (u < 0.82 ? 1 : 0) : keys([0, 0], [0.12, 0.88], [0.7, 0.45], [1, 0]),
      p: {
        radius: 0.6,
        width: (u) => {
          const w = (0.11 + 0.03 * sheen) * (1 - 0.85 * ease.out(u));
          return flat && u > 0.78 ? 0 : w;
        },
      },
    });
  }

  // ---- 4. Rising Water-Column Silhouette (`columnRise`): luminous shoreline water spire lifting from the final step & settling back.
  const riseAt = lastStep.at + 0.06;
  const riseDur = Math.max(0.55, DURATION - riseAt - 0.06);
  const colBaseX = lastStep.x;
  const colBaseY = lastStep.y + 0.04;
  const colBaseW = (0.24 + 0.07 * sheen) * k * (flat ? Math.sqrt(chunk) : 1);

  // Central luminous water-column trunk rising from the final footprint and sinking cleanly back into the surf
  const colHead = (u: number): number => {
    const h = keys([0, 0.08], [0.3, 1], [0.66, 0.94], [0.94, 0.06], [1, 0])(u);
    return flat && u > 0.88 ? 0 : h;
  };
  fx.ribbon({
    name: 'columnRise',
    at: riseAt,
    dur: riseDur,
    segments: 16,
    path: (s, u) => {
      const lift = keys([0, 0.12], [0.34, 1], [0.66, 0.94], [1, 0.1])(u);
      const y = colBaseY + s * colH * lift;
      const sway = calm ? 0 : Math.sin(u * Math.PI * 2.2 + s * 3.5) * 0.04 * s;
      return [colBaseX + sway, y];
    },
    head: colHead,
    tail: 0,
    width: (u) => {
      const w = colBaseW * 1.15 * keys([0, 0.25], [0.28, 1], [0.66, 0.86], [0.92, 0.18], [1, 0])(u);
      return flat && w < colBaseW * 0.3 ? 0 : w;
    },
    taper: (s) => 0.45 + 0.55 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
    color: ['primary', hot, 'accent'],
    alpha: flat ? keys([0, 1], [0.85, 1], [0.93, 0]) : keys([0, 0], [0.16, 0.9], [0.68, 0.82], [1, 0]),
    glow: soft ? 0.82 : 0,
  });

  // Two intertwined outer water streams sculpting shoulder, waist & standing figure silhouette, anchored at the shore
  for (let strand = -1; strand <= 1; strand += 2) {
    fx.ribbon({
      name: 'columnRise',
      at: riseAt,
      dur: riseDur,
      segments: 18,
      path: (s, u) => {
        const lift = keys([0, 0.12], [0.34, 1], [0.66, 0.94], [1, 0.1])(u);
        const y = colBaseY + s * colH * lift;
        // Standing human-figure contour: flared surf base, slender waist, sculpted shoulders, rounded head crest
        const shoulders = Math.exp(-Math.pow((s - 0.68) / 0.18, 2)) * 0.26;
        const baseFlare = Math.exp(-Math.pow(s / 0.24, 2)) * 0.22;
        const headRound = Math.exp(-Math.pow((s - 0.90) / 0.10, 2)) * 0.10;
        const contour = (0.09 + shoulders + baseFlare + headRound) * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI * 0.96 + 0.06);
        const sway = calm ? 0 : Math.sin(u * Math.PI * 2.5 + s * 4.0) * 0.05 * s;
        const x = colBaseX + strand * contour * (0.45 + 0.55 * lift) + sway;
        return [x, y];
      },
      head: colHead,
      tail: 0,
      width: (u) => {
        const w = colBaseW * 0.82 * keys([0, 0.25], [0.28, 1], [0.66, 0.86], [0.92, 0.18], [1, 0])(u);
        return flat && w < colBaseW * 0.26 ? 0 : w;
      },
      taper: (s) => 0.35 + 0.65 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
      color: strand < 0 ? ['primary', hot, 'accent'] : ['accent', hot, 'primary'],
      alpha: flat ? keys([0, 1], [0.85, 1], [0.93, 0]) : keys([0, 0], [0.16, 0.94], [0.68, 0.86], [1, 0]),
      glow: soft ? 0.9 : 0,
    });
  }

  // Sunlit spray crown ring blooming briefly at the top of the standing water column
  const crownScale = 1.25 * k * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(ring, {
    name: 'columnRise',
    at: riseAt + riseDur * 0.24,
    dur: riseDur * 0.56,
    pos: [colBaseX, colBaseY + colH * 0.92],
    size: [
      (u) => (0.34 + 0.28 * ease.out(u)) * crownScale,
      (u) => (0.34 + 0.28 * ease.out(u)) * crownScale * 0.45,
    ],
    color: hot,
    color2: 'accent',
    glow: soft ? 0.95 : 0,
    alpha: flat ? (u) => (u < 0.84 ? 1 : 0) : keys([0, 0], [0.2, 0.92], [0.72, 0.48], [1, 0]),
    p: {
      radius: 0.6,
      width: (u) => {
        const w = (0.13 + 0.035 * sheen) * (1 - 0.88 * ease.out(u));
        return flat && u > 0.8 ? 0 : w;
      },
    },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'columnRise',
      at: riseAt,
      dur: riseDur,
      pos: [colBaseX, colBaseY + colH * 0.52],
      size: [0.58 + 0.22 * sheen, colH * 0.88 + 0.35],
      color: 'accent',
      color2: hot,
      glow: 0.85,
      alpha: keys([0, 0], [0.26, 0.42 + 0.18 * sheen], [0.68, 0.34], [1, 0]),
      p: { power: 1.7 },
    });
  }

  fx.light({
    name: 'columnRise',
    at: 0,
    dur: DURATION,
    pos: [colBaseX * 0.4, 0.15],
    color: 'accent',
    intensity: keys([0, 0], [0.22, 0.65 + 0.25 * sheen], [0.62, 0.95 + 0.3 * sheen], [1, 0]),
    radius: stride * 1.2 + 1.8,
  });

  // ---- 5. Sunlit Step & Crown Spray Droplets (`sprayDrops`): falling splash droplets kicked up by each step and column crest.
  const totalSpray = Math.round(fx.p.spray * fx.intensity);
  if (totalSpray > 0) {
    const perStep = Math.max(2, Math.round(totalSpray / (stepCount + 1.5)));
    for (const st of stepPoints) {
      const maxLife = Math.max(0.28, Math.min(0.68, DURATION - st.at - 0.08));
      fx.sprites({
        name: 'sprayDrops',
        sprite: 'spark',
        at: st.at,
        count: perStep,
        life: [maxLife * 0.5, maxLife],
        from: { shape: 'disc', r: 0.14, at: [st.x, st.y] },
        dir: Math.PI / 2,
        spread: 1.25,
        speed: calm ? [0.75, 1.35] : [1.15, 2.25],
        // Real downward gravity so droplets arc cleanly and gravity: 0 visibly alters their paths (forces-kept).
        gravity: 5.8,
        drag: 1.2,
        size: flat ? [0.036, 0.058] : [0.045, 0.078],
        aspect: [1.4, 2.2],
        sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.75, 0.72], [1, 0.1]),
        alphaOver: pix ? undefined : fade(0.08, 0.35),
        color: [hot, 'accent', 'primary'],
        glow: 0.9,
      });
    }

    // Crown splash droplets bursting from the top of the rising water column
    const crownAt = riseAt + riseDur * 0.22;
    const crownMaxLife = Math.max(0.28, Math.min(0.72, DURATION - crownAt - 0.06));
    fx.sprites({
      name: 'sprayDrops',
      sprite: 'spark',
      at: crownAt,
      count: Math.max(4, Math.round(totalSpray * 0.45)),
      life: [crownMaxLife * 0.52, crownMaxLife],
      from: { shape: 'disc', r: 0.16, at: [colBaseX, colBaseY + colH * 0.88] },
      dir: Math.PI / 2,
      spread: 2.1,
      speed: calm ? [0.7, 1.3] : [1.1, 2.1],
      gravity: 5.6,
      drag: 1.35,
      size: flat ? [0.038, 0.062] : [0.048, 0.082],
      aspect: [1.3, 2.0],
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.35], [0.16, 1], [0.76, 0.72], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: [hot, 'primary', 'accent'],
      glow: 0.94,
    });
  }

  // ---- 6. Receding Tide Foam & Sea Mist (`tideFoam`): sunlit foam beads and sea mist lifting as the tide drains flat.
  const foamCount = Math.round(fx.p.foam * fx.intensity);
  if (foamCount > 0) {
    fx.sprites({
      name: 'tideFoam',
      sprite: 'mote',
      at: 0.14,
      dur: 0.95,
      count: foamCount,
      life: [0.42, 0.82],
      from: { shape: 'box', w: stride * 0.95 + 0.5, h: 0.55, at: [0, -0.30] },
      dir: Math.PI / 2 - 0.2,
      spread: 0.85,
      speed: calm ? [0.22, 0.52] : [0.38, 0.88],
      gravity: -1.45,
      drag: 1.8,
      wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
      size: flat ? [0.038, 0.062] : [0.052, 0.095],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.78], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      color: ['accent', 'secondary', hot],
      glow: 0.86,
    });
  }

  // Soft wet footsteps on shingle + surging water column whoosh + gentle camera breath
  stepPoints.forEach((st, idx) => {
    fx.sound('pop', { at: st.at, volume: 0.34, pitch: 0.78 + idx * 0.07 });
  });
  fx.sound('whoosh', { at: riseAt, volume: 0.52, pitch: 0.86 });
  if (!calm) {
    fx.feel({ at: riseAt + 0.08, shake: 0.16, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'water.water-column-figure-rise',
  title: 'Water Column Figure Rise',
  category: 'water',
  kind: 'creep',
  objects: ['shingleBed', 'wetFootprints'],
  use: 'Unseen wet footprints press across northern shingle, gleam in low sun and lift a brief water-column spire before the tide drains them flat.',
  find: {
    en: [
      'water column',
      'shingle footprint',
      'wet footprints',
      'invisible steps',
      'tide wash',
      'water figure',
      'shoreline rise',
      'sunlit spray',
    ],
    zh: ['水柱人形', '湿润脚印', '砾石滩足迹', '潮水冲刷', '浪花升起', '海滩幻影'],
  },
  events: ['water.splash', 'footstep', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0.06, 0.22],
  // At stride 3.2, columnHeight 2.2, printDepth 1.8, spray 56, foam 44: bed, column crest & spray stay inside 4.05 units.
  extentMax: 4.05,
  elemental: true,
  params: {
    printDepth: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'Depth of each wet footprint pressed into the shingle pebbles, strengthening the dark trough and displaced rim.',
    },
    fadeSpeed: {
      default: 1.0,
      min: 0.5,
      max: 2.0,
      about: 'How quickly each wet footprint drains flat after gleaming in the sun; higher values drain faster.',
    },
    wetSheen: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'Brightness of the low-sun specular reflection across the wet footprints, tide wash and rising column.',
    },
    steps: {
      default: 4,
      min: 2,
      max: 5,
      about: 'Number of alternating unseen footprints stepping across the shingle shore; rounded to a whole number.',
    },
    stride: {
      default: 2.2,
      min: 1.2,
      max: 3.2,
      about: 'Total horizontal distance covered by the wet footprint trail across the pebbles, in units.',
    },
    columnHeight: {
      default: 1.5,
      min: 0.65,
      max: 2.2,
      about: 'Height of the shimmering water-column plume that lifts above the final footprint before draining away, in units.',
    },
    spray: {
      default: 24,
      min: 0,
      max: 56,
      about: 'Sunlit water droplets kicked up from each footstep and the rising crest; 0 for none.',
    },
    foam: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Pale tide-wash foam beads and fine sea mist skimming over the draining shingle; 0 for none.',
    },
  },
  variants: {
    nordicDusk: {
      about: 'A cold northern twilight shore with pale silver-blue surf, deep indigo shingle prints and brisk draining steps.',
      colors: ['#5eb8ff', '#1b2d47', '#d8f4ff'],
      params: { printDepth: 1.5, fadeSpeed: 1.5, wetSheen: 1.35, spray: 32 },
    },
    lowSunGold: {
      about: 'A warm amber low-sun shoreline where long-lingering prints blaze with golden water sheen and tall misty spray.',
      colors: ['#ffbe55', '#4a3222', '#fff3c4'],
      speed: 0.8,
      params: { fadeSpeed: 0.6, wetSheen: 1.75, columnHeight: 2.0, foam: 36 },
    },
    stormSurge: {
      about: 'A hurried five-step sprint across a wide stormy beach with heavy splash crowns and rushing emerald tide foam.',
      colors: ['#2ee6b8', '#103b3a', '#c9fff0'],
      params: { steps: 5, stride: 3.0, columnHeight: 1.9, spray: 52, foam: 38 },
    },
    drainingDimple: {
      about: 'Two deep prints dimple the shallows, catch a pale rim of light and drain flat in turn.',
      colors: ['#044461', '#021329', '#d5fcff'],
      glow: 0.52,
      params: { steps: 2, stride: 1.5, printDepth: 1.75, wetSheen: 0.8, fadeSpeed: 1.05, spray: 0, foam: 4 },
      parts: {
        columnRise: { off: true },
        wetFootprints: { size: 1.55 },
        waterRipples: { size: 1.45 },
        shingleBed: { colors: ['#41a6ae', '#225a76', '#5cbecb'], size: 1.2 },
      },
    },
    beachHoles: {
      about: 'A turquoise tide creeps over small dark hollows in wet sand as ripples spread from each one.',
      colors: ['#108fb0', '#114459', '#baf9f1'],
      glow: 0.35,
      speed: 0.78,
      params: { steps: 4, stride: 2.45, printDepth: 1.35, wetSheen: 0.25, fadeSpeed: 0.5, spray: 0, foam: 22 },
      parts: {
        columnRise: { off: true },
        shingleBed: { colors: ['#269eaf', '#c38a54', '#b4f6ff'], size: 1.16 },
        wetFootprints: { colors: ['#14252b', '#14242b', '#14252b'], size: 0.45 },
        waterRipples: { colors: ['#25b6c8', '#0b789b', '#b5f9fa'], size: 1.25 },
      },
    },
    surfColumn: {
      about: 'A tall turquoise column of seawater rises from foaming surf and spills white spray from its crest.',
      colors: ['#0086ab', '#064d70', '#a2fff1'],
      speed: 0.72,
      intensity: 1.35,
      glow: 0.22,
      params: { steps: 3, stride: 1.2, wetSheen: 1.2, columnHeight: 2.2, spray: 40, foam: 44 },
      parts: {
        wetFootprints: { off: true },
        waterRipples: { off: true },
        shingleBed: { size: 1.55, colors: ['#078ea6', '#075573', '#c5fff8'] },
        columnRise: { size: 1.2, colors: ['#047998', '#075573', '#43dfd0'] },
        sprayDrops: { size: 1.32, colors: ['#32c9ec', '#088eb5', '#f0fffe'] },
        tideFoam: { size: 1.6, colors: ['#a4f5ff', '#60e1de', '#f3fffc'] },
      },
    },
    quietEbb: {
      about: 'A subtle two-step ghost imprint on a calm flat tideline: shallow prints, low mist and no splash droplets.',
      params: { steps: 2, stride: 1.4, printDepth: 0.6, columnHeight: 0.75, spray: 0, foam: 10 },
    },
  },
  source: 'water-column-figure-rise/greywake-shingle-footprint',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
