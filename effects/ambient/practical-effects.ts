import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import type { Curve, Fx } from '../../core/index.ts';
import { harborHaze, harborPier, harborWater, toyBoat } from '../../shapes/ambient-practical-effects.ts';

type Params = 'focus' | 'band' | 'tilt' | 'falloff' | 'crowd' | 'boats' | 'boatSize' | 'haze' | 'glints';

/** One lap of the harbour: 6 s, a whole number of drawings in the stepped themes (12 and 15 a second). */
const PERIOD = 6;
/** Half sizes of the water slab. */
const HW = 2.1;
const HH = 1.3;
/** Where the far jetty stands (its middle height), above the slab's far edge. */
const PIER_Y = HH - 0.3;
/** Boats fade out by shrinking over this much of the slab's side, so they leave and enter without a pop. */
const SIDE = 0.55;

const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Both versions share one builder. `calm` is the reduced-motion one: the water holds still, boats crawl at one lap. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const soft = fx.look.edge > 0.2;
  // The game may set the band live: where it is (focus), how wide (band) and its tilt in degrees (tilt).
  const band = (): { fy: number; fh: number; tilt: number } => ({
    fy: fx.input('focus', p.focus),
    fh: Math.max(0.05, fx.input('band', p.band)),
    tilt: (Math.min(40, Math.max(-40, fx.input('tilt', p.tilt))) * Math.PI) / 180,
  });
  const fall = p.falloff;
  /** How out of focus a point is: the same maths as the shapes, so a boat is as sharp as the water under it. */
  const blurAt = (x: number, y: number): number => {
    const b = band();
    const dist = y * Math.cos(b.tilt) - x * Math.sin(b.tilt) - b.fy;
    return smoothstep(b.fh, b.fh + fall, Math.abs(dist));
  };
  const focusP: Record<string, Curve> = {
    fy: () => band().fy, fh: () => band().fh, fall, tilt: () => band().tilt,
  };

  // ---- The water: a slab of wave lines, crisp in the band and pale and soft past it.
  fx.shape(harborWater, {
    name: 'water', size: [HW + 0.05, HH + 0.05], color: 'secondary', color2: 'core', color3: 'accent', glow: 0,
    p: { ...focusP, hw: HW, hh: HH, rows: 5, scroll: calm ? 0 : 1, haze: p.haze },
  });

  // ---- The far jetty, which comes into focus if the band is moved up to it.
  fx.shape(harborPier, {
    name: 'pier', pos: [0, PIER_Y], size: [HW + 0.2, 0.4], color: 'accent', color2: 'core', glow: 0,
    p: { ...focusP, oy: PIER_Y, hw: HW, haze: p.haze },
  });

  // ---- Sparkle on the water in the sharp band only.
  if (p.glints > 0) {
    const b = band();
    const c = Math.cos(b.tilt);
    const s = Math.sin(b.tilt);
    const reach = HW - 0.4;
    fx.sprites({
      name: 'glints', sprite: 'spark', rate: (p.glints * (calm ? 0.5 : 1)) / 0.75 * fx.intensity, life: [0.4, 0.75],
      from: { shape: 'line', from: [-reach * c - s * b.fy, -reach * s + c * b.fy], to: [reach * c - s * b.fy, reach * s + c * b.fy] },
      speed: 0, size: [0.03, 0.06], aspect: 1, rot: 0, sizeOver: (u) => Math.sin(u * Math.PI), alphaOver: (u) => Math.sin(u * Math.PI),
      color: ['core', 'accent'], glow: 1,
    });
  }

  // ---- The toy boats. Each one crawls across the slab on its own row and laps it a whole number of times per period,
  // so the loop closes; the crowd's speed is how many laps. They shrink away at the sides instead of popping.
  const n = Math.round(p.boats);
  const span = 2 * (HW - 0.2);
  for (let i = 0; i < n; i += 1) {
    const dir = i % 2 === 0 ? 1 : -1;
    const row = (i * 0.381966 + 0.13) % 1;
    const y0 = -HH + 0.4 + row * (2 * HH - 1.0);
    const laps = Math.max(1, Math.round(p.crowd * (0.5 + ((i * 37) % 7) / 6)));
    const start = fx.rand.next() * span;
    const x = (u: number): number => ((((start + dir * laps * u * span) % span) + span) % span) - span / 2;
    const y = (u: number): number => y0 + (calm ? 0 : 0.03 * Math.sin(u * TAU * 3 + i));
    const near = 0.9 + 0.3 * (1 - (y0 + HH) / (2 * HH));
    const grow = (u: number): number => near * p.boatSize * smoothstep(0, SIDE, HW - 0.2 - Math.abs(x(u)));
    fx.shape(toyBoat, {
      name: 'boats', pos: (u) => [x(u), y(u)], size: [(u) => 0.7 * grow(u) + 1e-3, (u) => 0.48 * grow(u) + 1e-3],
      color: 'primary', color2: 'core', color3: 'accent', glow: 0,
      p: { blur: (u) => blurAt(x(u), y(u)), dir, haze: p.haze },
    });
  }

  // ---- Haze over the far side, drawn last so it veils boats and pier alike.
  fx.shape(harborHaze, {
    name: 'haze', size: [HW + 0.05, HH + 0.05], color: 'core', glow: 0,
    p: { ...focusP, hw: HW, hh: HH, haze: p.haze },
  });

  fx.sound('rain', { loop: true, volume: 0.18 });
}

export default defineEffect({
  id: 'ambient.practical-effects',
  title: 'Tilt-shift harbor',
  category: 'ambient',
  use: 'A scene shot like a miniature model: toy boats crawl across a harbor, sharp in a narrow band and soft and pale away from it. Play it as a living backdrop and set the band live.',
  find: {
    en: ['tilt shift', 'miniature', 'toy harbor', 'diorama', 'toy boats', 'depth of field', 'focus band', 'model town', 'blur', 'harbor'],
    zh: ['移轴', '微缩模型', '玩具港口', '景深', '小船', '对焦带', '港口'],
  },
  events: ['ambient.dust', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.45,
  attack: 0.4,
  extent: 2.4,
  params: {
    focus: { default: 0.05, min: -0.9, max: 0.9, about: 'Where the sharp band lies across the harbor: negative toward the near edge, positive toward the far piers. Live: handle.set("focus").' },
    band: { default: 0.25, min: 0.1, max: 0.8, about: 'Half width of the sharp band: 0.1 a hairline strip, 0.8 nearly the whole harbor in focus. Live: handle.set("band").' },
    tilt: { default: 8, min: -25, max: 25, about: 'How far the band is turned, in degrees; 0 runs it level, negative turns it the other way. Live: handle.set("tilt").' },
    falloff: { default: 0.55, min: 0.3, max: 1.6, about: 'How quickly the blur builds up past the band: 0.3 is a sudden drop, 1.6 a long gentle blur.' },
    crowd: { default: 1, min: 1, max: 3, about: 'How fast the boats crawl, as whole laps of the harbor per cycle (rounded): 1 is a slow drift, 3 a busy rush.' },
    boats: { default: 6, min: 3, max: 9, about: 'How many toy boats are on the water (rounded).' },
    boatSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the toy boats: 0.6 tiny, 1.5 chunky.' },
    haze: { default: 0.7, min: 0, max: 1, about: 'How much pale haze fills the out-of-focus water and softens the far piers; 0 for none.' },
    glints: { default: 6, min: 0, max: 16, about: 'Sparkles dancing on the water inside the sharp band, per cycle step; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A purple and orange evening: a wider band over a long, hazy far shore.',
      colors: ['#7a3d8f', '#ffb15c', '#ff6f7d', '#ffe9c8'], params: { band: 0.45, haze: 1, falloff: 1.2, glints: 12 },
    },
    macro: {
      about: 'A hairline focus strip with everything else melted away, for a strong miniature look.',
      params: { band: 0.12, falloff: 0.5, haze: 0.9, tilt: 14 },
    },
    rush: {
      about: 'A crowded harbor at rush hour: nine chunky boats racing past.',
      params: { boats: 9, crowd: 3, boatSize: 1.2, glints: 3 },
    },
    still: {
      about: 'A near-empty harbor with three small boats, a level band and no sparkle, for a quiet backdrop.',
      params: { boats: 3, boatSize: 0.7, tilt: 0, glints: 0, band: 0.5 }, parts: { pier: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
