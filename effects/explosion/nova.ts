import { defineEffect, ease, fade, fall, keys, materialPaint, materialShape, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { novaBand, novaWake } from '../../shapes/nova.ts';

type Params = 'radius' | 'bandWidth' | 'jagged' | 'spikes' | 'shards' | 'sparks' | 'wake' | 'flashSize';

const UP = Math.PI / 2;
const DURATION = 1.02;
// Quad room multiplier so the ragged spikes and soft outer halo never touch the quad border.
const ROOM = 1.24;

/** Both versions share one builder; `calm` is the reduced-motion version with gentle flash, calmer wave and no shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const bandW = fx.p.bandWidth;
  const jagged = calm ? fx.p.jagged * 0.55 : fx.p.jagged;
  const spikes = Math.round(fx.p.spikes);
  const wakeAmt = fx.p.wake;
  const fSize = fx.p.flashSize;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.angle();
  // Radius of the nova inside its quad (leaves space outside for spikes and soft bloom).
  const target = 0.94 / ROOM;
  const quad = R * ROOM;

  // ---- 1. Wake on the floor (drawn first so it sits under the rushing band and lingers toward 1 s).
  // Flat themes erode the wake cleanly to zero fragments (no faint grey ring or pixel checkerboard);
  // soft themes both fade and erode into dissipating elemental residue.
  if (wakeAmt > 0.01) {
    const wakeW = (0.08 + 0.068 * Math.min(wakeAmt, 2)) / ROOM;
    fx.shape(novaWake, {
      name: 'wake',
      space: 'ground',
      at: 0.16,
      dur: flat ? 0.74 : 0.82,
      size: quad,
      ...materialShape('lightning'),
      glow: soft ? 0.55 : 0.1,
      alpha: flat
        ? keys([0, 0], [0.1, 1], [0.94, 1], [1, 0])
        : keys([0, 0], [0.14, Math.min(0.86, 0.62 * wakeAmt)], [0.58, Math.min(0.6, 0.38 * wakeAmt)], [1, 0]),
      p: {
        radius: ramp(target * 0.76, target * 0.96, ease.outCubic),
        width: flat ? keys([0, wakeW * 0.95], [0.48, wakeW * 0.78], [0.92, 0], [1, 0]) : ramp(wakeW * 1.12, wakeW * 0.58),
        erode: flat ? keys([0, 0.1], [0.28, 0.24], [0.92, 1], [1, 1]) : keys([0, 0.04], [0.48, 0.34], [1, 1]),
        bloom: soft ? 0.75 * Math.min(wakeAmt, 1.5) : 0,
      },
    });
  }

  // ---- 2. Centre flash at the caster's feet (0..0.18 s).
  // In reduced motion: a gentle soft glow/disc swell with low luminance so it never flashes.
  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      space: 'ground',
      dur: calm ? 0.3 : 0.19,
      size: ramp(0.7 * fSize, 1.55 * fSize * (R / 3), ease.outCubic),
      color: 'secondary',
      color2: 'core',
      glow: calm ? 0.35 : 1,
      alpha: calm ? keys([0, 0], [0.3, 0.3], [1, 0]) : keys([0, 0.92], [0.28, 0.68], [1, 0]),
      p: { power: 1.6 },
    });
  }
  if (!calm) {
    fx.shape(burst, {
      name: 'flash',
      space: 'ground',
      dur: 0.15,
      size: flat ? keys([0, 0.55 * fSize], [0.35, 1.2 * fSize * (R / 3)], [0.85, 0.12 * fSize], [1, 0]) : ramp(0.52 * fSize, 1.38 * fSize * (R / 3), ease.outExpo),
      rot: phase,
      color: 'primary',
      color2: 'core',
      glow: 0.9,
      alpha: flat ? 1 : fall(0.25, ease.out),
      p: { spikes: Math.min(12, Math.max(6, Math.round(spikes * 0.6))), sharp: 1.5, inner: ramp(0.45, 0.16), jitter: 0.45 },
    });
    fx.shape(disc, {
      name: 'flash',
      space: 'ground',
      dur: 0.11,
      size: flat ? keys([0, 0.36 * fSize], [0.4, 0.66 * fSize], [1, 0]) : ramp(0.36 * fSize, 0.74 * fSize, ease.outExpo),
      color: 'core',
      color2: 'core',
      glow: 1,
      alpha: flat ? 1 : fall(0.35),
      p: { radius: 0.78, hole: -0.2, bloom: 0.6 },
    });
  } else {
    fx.shape(disc, {
      name: 'flash',
      space: 'ground',
      dur: 0.28,
      size: keys([0, 0.2 * fSize], [0.35, 0.55 * fSize], [1, 0]),
      color: 'primary',
      color2: 'secondary',
      glow: 0.25,
      alpha: flat ? 1 : keys([0, 0], [0.32, 0.32], [1, 0]),
      p: { radius: 0.75, hole: -0.2, bloom: 0.25 },
    });
  }

  // ---- 3. The ragged, bright elemental nova band bursting outward from 0 to `radius` in ~0.3 s!
  // Reaches full radius by u = 0.74 (~0.30 s) and thins smoothly to zero by 0.40 s so flat themes leave no ghost.
  // In reduced motion (`calm`), expands more slowly with gentle contrast so no part of the screen flashes.
  const peakBand = Math.min(0.44, bandW / ROOM);
  fx.shape(novaBand, {
    name: 'band',
    space: 'ground',
    at: 0.01,
    dur: calm ? 0.64 : 0.4,
    size: quad,
    color: 'primary',
    color2: calm ? 'primary' : 'accent',
    color3: 'secondary',
    glow: soft ? (calm ? 0.3 : 0.68) : 0.25,
    alpha: flat
      ? 1
      : calm
        ? keys([0, 0], [0.22, 0.4], [0.68, 0.34], [1, 0])
        : keys([0, 0.9], [0.12, 1], [0.72, 0.95], [1, 0]),
    p: {
      radius: (u) => target * (0.1 + 0.9 * ease.outCubic(Math.min(1, u / 0.76))),
      width: keys([0, peakBand * 0.58], [0.22, peakBand], [0.68, peakBand * 0.84], [0.94, 0], [1, 0]),
      spikes,
      jagged,
      bloom: soft ? (calm ? 0.5 : 0.78) : 0,
      crest: calm ? 0.25 : keys([0, 1.45], [0.55, 1.25], [1, 0.45]),
      phase,
    },
  });

  // ---- 4. Elemental shards / frost spikes / flame licks surging outward RIGHT ALONG the leading frontier on the floor.
  if (fx.p.shards >= 1) {
    const scaleR = R / 3;
    fx.sprites({
      name: 'shards',
      space: 'ground',
      at: 0.05,
      sprite: 'shard',
      count: fx.p.shards * k,
      emit: 0.14,
      life: [0.26, 0.42],
      from: { shape: 'ring', r: R * 0.62 },
      speed: calm ? [4.2 * scaleR, 7.2 * scaleR] : [7.2 * scaleR, 12.2 * scaleR],
      drag: 5.2,
      size: [0.12 * Math.sqrt(scaleR), 0.2 * Math.sqrt(scaleR)],
      aspect: [1.5, 2.5],
      rot: 'velocity',
      sizeOver: keys([0, 0.45], [0.2, 1.1], [0.7, 0.8], [1, 0]),
      alphaOver: fade(0.05, 0.3),
      color: materialPaint('lightning'),
      glow: 0.88,
    });
  }

  // ---- 5. Particles leaving the expanding edge outward (on the ground plane) AND upward (rising off the ring).
  if (fx.p.sparks >= 1) {
    const scaleR = R / 3;
    // Outward sparks shooting radially off the expanding frontier along the floor (stays aligned in side-view too!).
    fx.sprites({
      name: 'sparks',
      space: 'ground',
      at: 0.06,
      sprite: 'spark',
      count: fx.p.sparks * 0.55 * n,
      emit: 0.16,
      life: [0.28, 0.48],
      from: { shape: 'ring', r: R * 0.72 },
      speed: calm ? [2.4 * scaleR, 4.4 * scaleR] : [4.8 * scaleR, 8.6 * scaleR],
      drag: 4.8,
      size: [0.065, 0.11],
      aspect: [1.6, 2.7], rot: 'velocity', velocityStretch: { amount: 0.25, max: 2.6 },
      sizeOver: keys([0, 0.5], [0.18, 1], [0.72, 0.72], [1, 0]),
      alphaOver: fade(0.05, 0.32),
      material: 'embers', color: ['core', 'accent', 'primary', 'primary', 'secondary'],
      glow: 1,
    });

    // Upward-arcing sparks leaving directly from the expanding frontier ring under real gravity.
    fx.sprites({
      name: 'sparks',
      space: 'ground',
      at: 0.08,
      sprite: 'spark',
      count: fx.p.sparks * 0.35 * n,
      emit: 0.16,
      life: [0.3, 0.52],
      from: { shape: 'ring', r: R * 0.82 },
      dir: UP,
      spread: 1.35,
      speed: calm ? [1.6, 2.8] : [2.8, 5.0],
      gravity: 5.5,
      drag: 2.2,
      size: [0.058, 0.098],
      aspect: [1.8, 3.0],
      sizeOver: keys([0, 0.55], [0.2, 1], [0.75, 0.7], [1, 0]),
      alphaOver: fade(0.05, 0.3),
      material: 'embers', color: ['core', 'accent', 'primary', 'primary', 'secondary'],
      glow: 1,
    });

    // Buoyant elemental motes lifting up directly off the outer ring edge (negative gravity).
    fx.sprites({
      name: 'sparks',
      space: 'ground',
      at: 0.12,
      sprite: 'mote',
      count: fx.p.sparks * 0.45 * n,
      emit: 0.18,
      life: [0.36, 0.6],
      from: { shape: 'ring', r: R * 0.88 },
      dir: UP,
      spread: 0.75,
      speed: calm ? [0.55, 1.1] : [0.9, 1.8],
      gravity: -2.0,
      drag: 1.5,
      wobble: calm ? { amp: 0.04, freq: 1.8 } : { amp: 0.14, freq: 3.6 },
      size: [0.065, 0.11],
      sizeOver: keys([0, 0.4], [0.2, 1], [0.75, 0.72], [1, 0]),
      alphaOver: fade(0.08, 0.32),
      material: 'embers', color: ['core', 'accent', 'primary', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Dynamic light, audio and camera feel.
  fx.light({
    name: 'light',
    dur: 0.58,
    color: 'primary',
    radius: R * 2.2,
    intensity: calm ? keys([0, 0], [0.2, 1.1], [1, 0]) : keys([0, 2.2], [0.18, 1.5], [0.55, 0.55], [1, 0]),
  });

  fx.sound('whoosh', { volume: 0.85, pitch: 0.85 });
  fx.sound('explosion', { at: 0.02, volume: 0.55, pitch: 1.25 });
  fx.sound('sparkle', { at: 0.14, volume: 0.4, pitch: 1.0 });

  if (!calm) {
    fx.feel({ shake: 0.24, zoom: 0.035, hitstop: 35 });
  }
}

export default defineEffect({
  id: 'explosion.nova',
  title: 'Nova',
  category: 'explosion',
  kind: 'rings',
  objects: [],
  use: 'A caster releases their element in a ragged ground ring around their feet (fire nova, frost nova, holy nova). Play it at the caster feet.',
  find: {
    en: ['nova', 'frost nova', 'fire nova', 'holy nova', 'ring burst', 'aoe burst', 'elemental ring', 'radial blast', 'shock ring'],
    zh: ['新星', '冰霜新星', '火焰新星', '神圣新星', '环形爆发', '范围爆发', '元素波'],
  },
  events: ['charge.release', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 4,
  extentMax: 6.5,
  elemental: true,
  params: {
    radius: { default: 3, min: 1.5, max: 5, about: 'Radius the nova band reaches across the floor in units; 3 surrounds a caster and nearby foes.' },
    bandWidth: { default: 0.28, min: 0.12, max: 0.55, about: 'Thickness of the expanding elemental band as a share of the nova radius.' },
    jagged: { default: 1, min: 0.1, max: 2, about: 'How ragged and spiky the leading edge is: 0.1 is a smooth ring, 2 is fiercely jagged.' },
    spikes: { default: 14, min: 6, max: 24, about: 'Number of elemental spikes or flame licks round the leading edge; rounded to a whole number.' },
    shards: { default: 22, min: 0, max: 48, about: 'Elemental shards and licks burst outward along the leading edge on the floor; 0 for none.' },
    sparks: { default: 26, min: 0, max: 60, about: 'Sparks and embers leaving the expanding edge outward and upward; 0 for none.' },
    wake: { default: 1, min: 0, max: 2, about: 'Visibility and thickness of the lingering elemental ring left on the floor; 0 leaves no wake.' },
    flashSize: { default: 1, min: 0.4, max: 1.8, about: 'Size of the bright elemental flash at the caster centre.' },
  },
  variants: {
    frost: {
      about: 'A sharp frost nova: icy cyan spikes, diamond crystal shards and a lingering frozen ring on the floor.',
      colors: ['#7ceeff', '#1c70e8', '#e6fbff'],
      shapes: { spark: 'diamond', shard: 'diamond', mote: 'diamond' },
      params: { jagged: 1.8, spikes: 18, bandWidth: 0.22, shards: 34, wake: 1.7 },
      pitch: 1.3,
    },
    fire: {
      about: 'A scorching fire nova: a broad turbulent band of orange flame with abundant rising embers and heavy shake.',
      colors: ['#ff881a', '#c92200', '#ffe65c'],
      params: { bandWidth: 0.44, jagged: 1.3, spikes: 12, sparks: 48, flashSize: 1.4, wake: 1.3 },
      shake: 1.5,
      pitch: 0.85,
    },
    holy: {
      about: 'A radiant golden nova: a smooth luminous ring with star bursts, a bold centre flash and no scorched wake.',
      colors: ['#ffd94a', '#ff9b24', '#fff9d6'],
      shapes: { spark: 'star', mote: 'star' },
      params: { jagged: 0.2, spikes: 8, bandWidth: 0.26, flashSize: 1.7, wake: 0, shards: 12 },
      parts: { wake: { off: true } },
      pitch: 1.2,
    },
    arcane: {
      about: 'A tight violet pulse: a fast compact arcane burst with many sharp sparks and a slim wake.',
      colors: ['#b85cff', '#4b16c7', '#ff8cf5'],
      speed: 1.3,
      params: { radius: 2, bandWidth: 0.18, jagged: 1.5, spikes: 20, sparks: 40, wake: 0.7 },
      pitch: 1.35,
    },
    cataclysm: {
      about: 'A massive boss nova: a wide, thick, fiercely jagged elemental wave throwing a storm of shards and sparks.',
      params: { radius: 4.8, bandWidth: 0.45, jagged: 1.8, spikes: 22, shards: 44, sparks: 54, flashSize: 1.6, wake: 1.8 },
      shake: 2,
      pitch: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
