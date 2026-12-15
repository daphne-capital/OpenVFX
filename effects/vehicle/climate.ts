import { defineEffect, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glacierIce, glacierRock } from '../../shapes/vehicle-glacier.ts';

type Params = 'retreatRate' | 'winters' | 'morainHeight' | 'meltwaterWidth' | 'valleyWidth' | 'crevasses' | 'calving';

// One decade, shown as a few seconds. 3 s is a whole number of drawings at 12 and 15 a second.
const PERIOD = 3;
// Length of the ice tongue drawn, in units, from its back end to its snout.
const ICE = 2.6;
// Units the ice quad reaches past the snout, and the rock quad back under the ice.
const SNOUT_MARGIN = 0.25;
const ROCK_MARGIN = 0.5;

/**
 * The view follows the snout, so the snout stays at the origin while the glacier retreats: the bare rock and the
 * moraine ridges it leaves slide away down the valley, and a new ridge is made at the snout each winter. The ridges
 * start staggered by one period over the number of winters, and each travels for a whole period, so the loop closes.
 * `calm` is the reduced-motion one: the cracks hold still and nothing breaks off.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.valleyWidth;
  // The ice is a little narrower than the valley it lies in.
  const Wi = 0.88 * W;
  const L = fx.p.retreatRate * PERIOD;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const winters = Math.max(1, Math.round(fx.p.winters));

  // How the ice and the rock close over the release: they shrink toward their quad's centre, content and all.
  const shut = keys([0, 1], [0.6, 0.0001]);

  // ---- the bare rock the snout leaves behind
  const rockHalf = (L + ROCK_MARGIN + 0.15) / 2;
  fx.shape(glacierRock, {
    name: 'rock', size: [rockHalf, W + 0.15], pos: [rockHalf - ROCK_MARGIN, 0], color: 'accent', color2: 'core', color3: 'secondary',
    p: { length: L, halfWidth: W * 0.97, margin: ROCK_MARGIN, solid: flat ? 1 : 0, line: Math.max(1, chunk * 0.85) },
    close: { size: shut, p: { fit: shut } },
  });

  // ---- moraine ridges: arcs about the snout's centre that appear at the snout and slide away, one winter each
  const centreX = -Wi;
  const arc = (x0: number, wob: number, off: number, s: number): Vec2 => {
    const rr = Wi + x0 + off;
    const h = Math.asin(Math.min(1, (0.95 * W) / rr));
    const th = (s - 0.5) * 2 * h;
    const r = rr * (1 + 0.04 * Math.sin(th * 7 + wob));
    return [centreX + r * Math.cos(th), r * Math.sin(th)];
  };
  const bulk = 0.4 * fx.p.morainHeight * (0.6 + 0.4 * chunk);
  const grow = keys([0, 0], [0.1, 1], [0.78, 1], [1, 0]);
  for (let j = 0; j < winters; j += 1) {
    const at = (j * PERIOD) / winters;
    const lumps = 2.1 * j;
    fx.ribbon({
      name: 'ridges', at, path: (s, u) => arc(L * u, lumps, 0, s), width: (u) => bulk * grow(u),
      taper: (s) => Math.sin(Math.PI * s) ** 0.5, color: 'secondary', segments: 28, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
    // The lit crest on the side toward the ice.
    fx.ribbon({
      name: 'ridges', at, path: (s, u) => arc(L * u, lumps + 1, -bulk * 0.28, s), width: (u) => bulk * 0.4 * grow(u),
      taper: (s) => Math.sin(Math.PI * s) ** 0.5, color: 'accent', segments: 28, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
  }

  // ---- the meltwater stream: it leaves the snout and wanders down the rock, rippling
  const streamW = 0.16 * fx.p.meltwaterWidth * (0.6 + 0.4 * chunk);
  const stream = (phase: number, side: number) => (s: number, u: number): Vec2 => {
    const sway = 0.2 * W * Math.sin(s * 6.5 - TAU * 2 * (calm ? 0 : u) + phase) * Math.min(1, s * 3);
    return [-0.15 + s * L * 0.95, side * 0.12 * W * Math.min(1, s * 2) + sway];
  };
  fx.ribbon({
    name: 'meltwater', path: stream(0, 0), width: streamW, taper: (s) => Math.min(1, s * 8) * (1 - 0.45 * s * s),
    color: ['core', 'primary', 'primary'], glow: 0.5, segments: 36, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
  });
  fx.ribbon({
    name: 'meltwater', path: stream(2.2, 1), width: streamW * 0.55, taper: (s) => Math.min(1, s * 8) * (1 - 0.6 * s * s),
    color: ['core', 'primary', 'primary'], glow: 0.5, segments: 36, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- the ice
  const iceHalf = (ICE + SNOUT_MARGIN + 0.2) / 2;
  fx.shape(glacierIce, {
    name: 'ice', size: [iceHalf, W + 0.15], pos: [SNOUT_MARGIN - iceHalf, 0], color: 'primary', color2: 'core', color3: 'secondary',
    p: {
      halfWidth: Wi, margin: SNOUT_MARGIN, crack: 1.8 * fx.p.crevasses, flow: calm ? 0 : ramp(0, 2), line: Math.max(1, chunk * 0.85),
      solid: flat ? 1 : 0,
    },
    close: { size: shut, p: { fit: shut } },
  });

  // ---- bits of ice that break off the snout and drift away
  if (!calm) {
    fx.sprites({
      name: 'calving', sprite: 'shard', rate: fx.p.calving * fx.intensity, life: [0.8, 1.5], from: { shape: 'arc', r: Wi, a0: -1.3, a1: 1.3, at: [centreX, 0] },
      speed: [0.1, 0.45], drag: 0.7, size: [0.04, 0.1], aspect: [1, 1.8], rot: [0, TAU], spin: [-1.5, 1.5],
      sizeOver: keys([0, 0.4], [0.2, 1], [0.7, 1], [1, 0]), color: ['core', 'primary'], glow: 0.4, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }
  // When it ends, the snout crumbles: a spray of ice bits and drops.
  fx.sprites({
    name: 'calving', when: 'stop', at: 0.05, sprite: 'shard', count: (14 + fx.p.calving * 2) * k, life: [0.3, 0.6],
    from: { shape: 'arc', r: Wi, a0: -1.3, a1: 1.3, at: [centreX, 0] }, speed: [0.6, 2], drag: 2.4, size: [0.05, 0.11], aspect: [1, 1.8],
    rot: [0, TAU], sizeOver: fall(0.3), color: ['core', 'primary'], glow: 0.5,
  });

  fx.sound('rain', { loop: true, volume: 0.25, pitch: 0.7 });
  fx.sound('heavy', { when: 'stop', volume: 0.4, pitch: 0.6 });
}

export default defineEffect({
  id: 'vehicle.climate',
  title: 'Glacier retreat',
  category: 'vehicle',
  use: 'A glacier retreats over the years: its snout leaks meltwater while bare rock and a new debris ridge for each winter slide away down the valley.',
  find: {
    en: ['glacier', 'glacier retreat', 'climate change', 'melting ice', 'moraine', 'meltwater', 'time-lapse', 'ice tongue', 'global warming'],
    zh: ['冰川', '冰川退缩', '气候变化', '融水', '冰碛', '冰融化', '全球变暖'],
  },
  events: ['weather.snow'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.5,
  extent: 2.8,
  center: [-0.2, 0],
  // The rock band runs to 3.6 units at the fastest retreat and the valley is 1.4 units each side at its widest.
  extentMax: 4,
  source: 'climate/tongue-pulling-back',
  params: {
    retreatRate: { default: 0.7, min: 0.4, max: 1.2, about: 'How fast the snout retreats, in units a second; the bare rock behind it is that long, and the ridges slide at that speed.' },
    winters: { default: 2, min: 1, max: 4, about: 'Ridges of debris made every 3 seconds, one for each winter; rounded to a whole number.' },
    morainHeight: { default: 1, min: 0.5, max: 2, about: 'How thick the ridges of debris are; 2 is twice as heavy.' },
    meltwaterWidth: { default: 1, min: 0.4, max: 2.5, about: 'Width of the meltwater stream running from the snout.' },
    valleyWidth: { default: 1, min: 0.6, max: 1.4, about: 'Half the width of the valley in units; the tongue and the rock band fill it.' },
    crevasses: { default: 1, min: 0.5, max: 2, about: 'How closely the cracks across the ice are spaced; 2 is twice as many.' },
    calving: { default: 3, min: 0, max: 12, about: 'Bits of ice breaking off the snout each second; 0 for none.' },
  },
  variants: {
    ashen: {
      about: 'A grey, dust-covered glacier under volcanic ash, with heavy ridges and tight cracks.',
      colors: ['#cfd6dc', '#6b727a', '#b9aea0', '#f4f6f8'], params: { morainHeight: 1.8, crevasses: 1.6 },
    },
    rapid: {
      about: 'A glacier in collapse: a fast retreat, a ridge every few moments and ice shedding from the snout.',
      params: { retreatRate: 1.2, winters: 4, calving: 10, meltwaterWidth: 1.6 },
    },
    silt: {
      about: 'A glacier running with brown, silt-heavy meltwater through a wide valley.',
      colors: ['#bfe3ee', '#8a5a34', '#c99a62', '#f5efe6'], params: { meltwaterWidth: 2.3, valleyWidth: 1.3, winters: 1 },
    },
    narrow: {
      about: 'A slender mountain glacier in a tight valley, with fine cracks and a thin trickle.',
      params: { valleyWidth: 0.65, crevasses: 1.8, meltwaterWidth: 0.5, winters: 3, retreatRate: 0.5 }, volume: 0.7,
    },
    dry: {
      about: 'A drought year: a slow retreat with a single thin ridge, a faint trickle and no breakaway ice.',
      params: { retreatRate: 0.4, winters: 1, meltwaterWidth: 0.4, calving: 0, morainHeight: 0.6 }, parts: { calving: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
