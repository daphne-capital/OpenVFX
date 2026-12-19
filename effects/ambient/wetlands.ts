import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx } from '../../core/index.ts';
import { bubbleFilm, bubbleRipple } from '../../shapes/ambient-wetlands.ts';

type Params = 'bubbles' | 'size' | 'depth' | 'rise' | 'wobble' | 'spread' | 'ripples' | 'rings' | 'spray' | 'silt' | 'seep' | 'width' | 'shimmer';

/** One turn of the loop: a whole number of drawings in the stepped themes, and a whole number of every stream's lives. */
const PERIOD = 3;
/** Seconds a bubble sits at the surface as a dome before it breaks, and seconds the break itself takes. */
const DOME = 0.22;
const POP = 0.12;
/** Seconds a ripple takes to spread and die. */
const SPREAD = 0.8;
/** Spray lives at most this long, and a pop never starts later than PERIOD less this, so its spray ends inside the turn. */
const SPRAY_LIFE = 0.45;
/** Where the bubble's radius sits inside its quad (uv units; the quad is 2 high). */
const SPHERE = 0.55;
/** A rising bubble's radius at the default size, in units. */
const BUBBLE = 0.24;

/** One bubble of the column: when it starts rising and breaks, where, and how big. */
interface Bubble {
  /** Second of the turn at which it breaks the surface. */
  pop: number;
  /** Where it breaks, across the column. */
  x: number;
  sway: number;
  phase: number;
  r: number;
}

/** Both versions share this builder; `calm` is reduced motion: nothing sways and the mud stays quiet. */
function pond(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.max(1, Math.min(12, Math.round(p.bubbles * fx.intensity)));
  const rise = p.rise;
  const top = p.depth / 2;
  const mud = -top;
  const chunk = fx.look.chunk;
  const sway = calm ? 0 : p.wobble * 0.22;
  const flat = fx.look.solid > 0;

  // The pops are spread over the turn with a little chance in each slot, so the column never ticks like a clock.
  const lo = 0.2;
  const hi = PERIOD - SPREAD - 0.15;
  const bubbles: Bubble[] = [];
  for (let i = 0; i < n; i++) {
    const slot = (i + 0.15 + 0.7 * fx.rand.next()) / n;
    bubbles.push({
      pop: lo + slot * (hi - lo),
      x: (fx.rand.next() - 0.5) * 2 * p.spread,
      sway: 0.6 + 0.8 * fx.rand.next(),
      phase: fx.rand.next(),
      r: BUBBLE * p.size * (0.75 + 0.5 * fx.rand.next()),
    });
  }

  /** Seconds since this bubble began to rise, 0 up to PERIOD, at layer time u. */
  const since = (b: Bubble, u: number): number => {
    const t = u * PERIOD - (b.pop - rise - DOME);
    return ((t % PERIOD) + PERIOD) % PERIOD;
  };
  /** Across the column at a moment of the rise. */
  const across = (b: Bubble, s: number): number => b.x + sway * b.sway * Math.sin(TAU * (1.2 * s + b.phase)) * (0.3 + 0.7 * clamp01(s / rise));
  const upTo = (s: number): number => {
    const f = clamp01(s / rise);
    return mud + p.depth * (0.55 * f + 0.45 * f * f);
  };
  /** The bubble's radius in units at a moment of its life, 0 when it is not there. */
  const radius = (b: Bubble, s: number): number => {
    if (s < rise) return b.r * (0.45 + 0.55 * ease.out(clamp01(s / rise)));
    if (s < rise + DOME) return b.r * (1.05 + 0.15 * ((s - rise) / DOME));
    if (s < rise + DOME + POP) return b.r * (1.2 + 0.5 * ease.outCubic((s - rise - DOME) / POP));
    return 0;
  };

  // The surface of the water: a long thin line with a slow swell.
  fx.ribbon({
    name: 'surface', path: (s, u) => [(s - 0.5) * p.width, top + 0.03 * Math.sin(TAU * (s * p.width * 0.45 - u))],
    width: 0.05 * Math.sqrt(chunk), taper: (s) => Math.min(1, s * 7, (1 - s) * 7), color: ['secondary', 'accent', 'primary'],
    alpha: 0.75, glow: 0.5, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
  });

  // Mud and seeping gas at the bottom, and the bubble column itself.
  const column = Math.max(0.2, p.spread * 1.2);
  if (!calm) {
    fx.sprites({
      name: 'silt', sprite: 'puff', rate: p.silt * fx.intensity, life: [0.9, 1.5], from: { shape: 'box', w: column + 0.6, h: 0.15, at: [0, mud] },
      dir: Math.PI / 2, spread: 1.4, speed: [0.15, 0.5], gravity: -0.4, drag: 0.5, size: [0.12, 0.22], sizeOver: (u) => 0.5 + 0.9 * ease.out(u),
      color: 'secondary', alpha: 0.55, alphaOver: fade(0.15, 0.75), glow: 0.1,
      each: (q) => { if (flat) { q.rgb[0] *= 0.65; q.rgb[1] *= 0.65; q.rgb[2] *= 0.65; } }, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.sprites({
    name: 'seep', sprite: 'mote', rate: p.seep * fx.intensity, life: [1, 1.5], from: { shape: 'box', w: column + 0.4, h: 0.1, at: [0, mud + 0.05] },
    dir: Math.PI / 2, spread: 0.4, speed: [0.4, 0.9], gravity: -1.6, size: [0.035, 0.065], sizeOver: fall(0.3),
    wobble: calm ? undefined : { amp: 0.06, freq: 3 }, color: ['core', 'accent'], alphaOver: fade(0.15, 0.5), glow: 0.7, close: { size: keys([0, 1], [0.4, 0]) },
  });

  for (const b of bubbles) {
    const rim = 0.065 * chunk;
    const quad = (s: number): number => Math.max(radius(b, s), 0) / SPHERE;
    const rimUv = (s: number): number => {
      const q = quad(s);
      if (q <= 0) return 0.1;
      const pop = s > rise + DOME ? 1 - clamp01((s - rise - DOME) / POP) : 1;
      return Math.min(0.32, (rim * pop) / q);
    };
    const bend = (s: number): number => {
      if (s < rise) return 0;
      if (s < rise + DOME) return 0.5 * ease.smooth(clamp01((s - rise) / DOME)) * p.shimmer;
      return (1.5 - 1.1 * clamp01((s - rise - DOME) / POP)) * p.shimmer;
    };
    const film: Record<string, Curve> = {
      radius: SPHERE, tint: fx.look.backdrop === 'light' ? 2 : 1,
      rim: (u) => rimUv(since(b, u)),
      cut: (u) => {
        const s = since(b, u);
        return s < rise ? -1 : -1 + clamp01((s - rise) / 0.07);
      },
      spec: (u) => (since(b, u) > rise + DOME ? 0 : 1),
      bend: (u) => {
        const s = since(b, u);
        const dome = s >= rise + DOME && s < rise + DOME + POP;
        return dome || s >= rise ? bend(s) : 0;
      },
    };
    fx.shape(bubbleFilm, {
      name: 'bubbles', size: (u) => quad(since(b, u)),
      pos: (u) => {
        const s = since(b, u);
        return s < rise ? [across(b, s), upTo(s)] : [across(b, rise), top];
      },
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.7, p: film, close: { size: keys([0, 1], [0.45, 0]) },
    });

    // The ring spreads from where the dome stood, a beat after it breaks.
    const where = [across(b, rise), top] as const;
    const reach = 0.8 * p.ripples;
    const spreadAt = (u: number): number => since(b, u) - (rise + DOME + 0.04);
    fx.shape(bubbleRipple, {
      name: 'ripples', pos: where, size: (u) => (spreadAt(u) >= 0 && spreadAt(u) < SPREAD ? reach : 0),
      color: 'accent', color2: 'secondary', glow: 0.9,
      alpha: (u) => {
        const f = spreadAt(u) / SPREAD;
        return f < 0.45 ? 1 : 1 - ease.smooth(clamp01((f - 0.45) / 0.55));
      },
      p: {
        radius: (u) => 0.12 + 0.8 * ease.outCubic(clamp01(spreadAt(u) / SPREAD)),
        width: (u) => (0.03 + 0.11 * (1 - clamp01(spreadAt(u) / SPREAD)) ** 0.8) * (flat ? 0.7 : 1),
        rings: fx.look.theme.pixel > 0 ? 1 : p.rings, gap: 0.24, squash: 0.38,
      },
      close: { size: keys([0, 1], [0.45, 0]) },
    });

    // Droplets thrown up as it breaks.
    fx.sprites({
      name: 'spray', sprite: 'mote', at: b.pop, count: p.spray * fx.intensity * (b.r / BUBBLE) ** 0.5, life: [0.28, SPRAY_LIFE],
      from: { shape: 'point', at: [where[0], top + 0.03] }, dir: Math.PI / 2, spread: 1, speed: [1.3, 2.8], gravity: 8,
      size: [0.04, 0.07], sizeOver: fall(0.4), color: ['core', 'accent'], alphaOver: fade(0, 0.5), glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
    });
    fx.sound('pop', { at: b.pop, volume: 0.22, pitch: 0.9 + 0.6 * b.phase });
  }
}

export default defineEffect({
  id: 'ambient.wetlands',
  title: 'Wetlands bubbles',
  category: 'ambient',
  kind: 'bubbles',
  objects: [],
  source: 'wetlands/rising-bubble-column',
  use: 'A swamp, marsh or still pond has gas seeping up from the mud: play it centred on the spot, side on, and stop it when the pond goes quiet.',
  find: {
    en: ['swamp', 'marsh', 'bog', 'wetlands', 'pond bubbles', 'bubble column', 'rising bubbles', 'marsh gas', 'bubbling mud', 'water surface ripple'],
    zh: ['沼泽', '湿地', '气泡', '池塘', '冒泡', '水面涟漪', '沼气'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  extent: 2.2,
  extentMax: 3.8,
  params: {
    bubbles: { default: 5, min: 2, max: 8, about: 'Bubbles that break the surface every 3 seconds (rounded): 2 is a lone seep, 8 a steady stream.' },
    size: { default: 1, min: 0.5, max: 2, about: 'Size of the bubbles: 0.5 are pinheads, 2 are fat marsh bubbles.' },
    depth: { default: 3, min: 1.6, max: 5, about: 'Depth of the water in units, from the mud the bubbles start in to the surface they break.' },
    rise: { default: 1.5, min: 0.8, max: 1.8, about: 'Seconds a bubble takes to climb to the surface: 0.8 darts up, 1.8 drifts lazily.' },
    wobble: { default: 0.6, min: 0, max: 1.5, about: 'How far each bubble sways from side to side as it climbs; 0 for straight up.' },
    spread: { default: 0.35, min: 0, max: 1.2, about: 'Width of the column: 0 is one line of bubbles, 1.2 a loose, wide cluster.' },
    ripples: { default: 1, min: 0.5, max: 2, about: 'How far the rings spread over the water where a bubble breaks.' },
    rings: { default: 2, min: 1, max: 3, about: 'Rings in each ripple (rounded): 1 is a single ring, 3 a ring with two inside it.' },
    spray: { default: 5, min: 0, max: 14, about: 'Droplets thrown up as each bubble breaks; 0 for none.' },
    silt: { default: 8, min: 0, max: 24, about: 'Puffs of mud stirred up each second at the bottom; 0 for none.' },
    seep: { default: 6, min: 0, max: 20, about: 'Tiny gas bubbles leaking up each second beside the big ones; 0 for none.' },
    width: { default: 3.2, min: 1.6, max: 6, about: 'Width of the water surface line in units.' },
    shimmer: { default: 1, min: 0, max: 2, about: 'How brightly light bends round the dome as a bubble breaks; 0 for none.' },
  },
  variants: {
    methane: {
      about: 'A sickly green marsh seeping gas: more bubbles, more mud, a thin bent glow round each dome.',
      colors: ['#9dff5a', '#3f9d2f', '#f3ffb0'], params: { bubbles: 7, silt: 16, seep: 12, shimmer: 1.5 },
    },
    boiling: {
      about: 'A hot spring on the boil: fast, fat, swaying bubbles and a spray at every break.',
      colors: ['#ffb347', '#d9481c', '#fff2c2'], params: { bubbles: 8, rise: 0.9, wobble: 1.3, size: 1.3, spray: 12, silt: 20, seep: 18 }, volume: 1.3, pitch: 1.2,
    },
    still: {
      about: 'A deep, quiet pool: one or two slow bubbles and wide, lingering rings, with no mud or spray.',
      colors: ['#7fd6ff', '#2a6f9e', '#e6f7ff'],
      params: { bubbles: 2, wobble: 0.15, rise: 1.8, ripples: 1.6, rings: 3, spray: 0, silt: 0, seep: 2, shimmer: 1.4 }, volume: 0.6,
    },
    mini: {
      about: 'A small seep from a puddle or a pot, with a short surface and tiny bubbles.',
      scale: 0.8, params: { bubbles: 4, size: 1.2, width: 2.2, spray: 3, silt: 12, seep: 12 }, volume: 0.7,
    },
    abyss: {
      about: 'A very deep dark pool where big bubbles take their time, with the mud and spray left out.',
      colors: ['#6a3dff', '#2a1a8a', '#b9a6ff'], params: { depth: 4.6, rise: 1.8, size: 1.5, bubbles: 3 },
      parts: { silt: { off: true }, spray: { off: true } }, pitch: 0.8,
    },
    bubbleCloud: {
      about: 'A puffy cloud of bright soapy bubbles and soft foam billowing over the water surface.',
      colors: ['#ccefff', '#2b95d9', '#ffffff'],
      intensity: 1.5, density: 1.4, glow: 1.05,
      params: { bubbles: 8, size: 1.55, depth: 1.6, rise: 1.0, wobble: 0.9, spread: 1.2, ripples: 1.5, rings: 3, spray: 4, silt: 24, seep: 18, width: 4.5, shimmer: 1.8 },
      parts: {
        silt: { colors: ['#f0fbff', '#b8ebff', '#ffffff'], offset: [0, 1.48], size: 2.55, stretch: [1.25, 0.9], brightness: 1.55 },
        bubbles: { offset: [0, 0.18], brightness: 1.15 },
        seep: { offset: [0, 1.05], size: 1.3 },
      },
      volume: 0.7, pitch: 1.25,
    },
    milkSimmer: {
      about: 'Small bubbles break the surface of simmering milk, each leaving one thin ring that spreads and fades.',
      colors: ['#fff2cc', '#cda478', '#fffdf4'], glow: 0.12, volume: 0.45,
      params: { bubbles: 3, size: 1.2, depth: 1.6, rise: 0.8, wobble: 0.12, spread: 0.88, ripples: 1.25, rings: 1, spray: 0, silt: 0, seep: 0, width: 4.2, shimmer: 0.4 },
      parts: {
        surface: { colors: ['#fff6de', '#fff0d1', '#fffdf4'], size: 5, offset: [0, -0.035] },
        bubbles: { brightness: 1.4 },
        ripples: { colors: ['#fff9e7', '#d9ac71', '#fff8df'], brightness: 1.8 },
      },
    },
    muddySilt: {
      about: 'A cloud of brown silt billows from the pond bed and thins into drifting grains beneath the water surface.',
      colors: ['#588c91', '#9f693e', '#a2c5bf'], speed: 0.7, glow: 0, volume: 0,
      params: { bubbles: 2, size: 0.5, depth: 1.8, rise: 1.8, spread: 0.7, spray: 0, silt: 24, seep: 16, width: 3.5, shimmer: 0 },
      parts: {
        silt: { size: 3.6, stretch: [1.2, 1.38], offset: [0, 0.26] },
        seep: { colors: ['#805430', '#a47a4a', '#bf905b'], size: 0.75, offset: [0, 0.18] },
        surface: { colors: ['#528f94', '#45767e', '#83aca6'] },
        bubbles: { size: 0.55 }, ripples: { off: true },
      },
    },
  },
  build(fx) {
    pond(fx, false);
  },
  reduced(fx) {
    pond(fx, true);
  },
});
