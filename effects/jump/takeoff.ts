import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'dust' | 'squirt' | 'ringSize' | 'specks' | 'hop' | 'lift';

const DURATION = 0.35;
const UP = Math.PI / 2;
/** Extra quad margin around the ground ring so soft glow never clips at the quad edge. */
const ROOM = 1.32;

/** Shared builder: `calm` is the reduced-motion version with gentler puffs and no camera shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const scale = fx.p.size;
  const dustTotal = fx.p.dust;
  const squirt = fx.p.squirt * (calm ? 0.65 : 1);
  const ringR = fx.p.ringSize * scale;
  const speckCount = fx.p.specks;
  const hop = fx.p.hop * (calm ? 0.65 : 1);
  const liftCount = fx.p.lift;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Flat ground ring under the feet that widens quickly and vanishes before 0.28 s (part: 'ring')
  // Flat themes use solidRing with a held width curve so the expanding ring reads clearly for multiple stepped frames
  // before thinning cleanly to nothing (zero all-ink toon rings, zero pixel dots).
  const ringShape = flat ? solidRing : ring;
  fx.shape(ringShape, {
    name: 'ring', space: 'ground', dur: 0.27, size: ringR * ROOM * k,
    color: 'primary', color2: 'core', glow: flat ? 0.1 : 0.58,
    alpha: flat ? 1 : keys([0, 0.96], [0.45, 0.88], [1, 0]),
    p: {
      radius: ramp(0.18 / ROOM, 0.88 / ROOM, ease.outCubic),
      width: flat
        ? keys([0, (0.21 * Math.sqrt(chunk)) / ROOM], [0.5, (0.14 * Math.sqrt(chunk)) / ROOM], [0.95, 0])
        : ramp(0.16 / ROOM, 0.018 / ROOM, ease.out),
      ...(flat ? {} : { bloom: 0.75 }),
    },
  });

  // ---- 2. Two sideways puffs of dust squirting left and right along the floor, low and fast (part: 'puffs')
  // Split into symmetric left and right jets with leading billows and a low trailing tail so the sideways squirt
  // reads immediately in both top-down and side-view perspectives.
  const halfDust = Math.max(1, Math.round(dustTotal * 0.5 * n));
  const puffSizeOver = keys([0, 0.5], [0.22, 1], [0.7, 0.85], [1, 0]);
  const puffAlphaOver = fade(0.05, 0.52);

  for (const side of [-1, 1] as const) {
    const dir = side > 0 ? 0.14 : Math.PI - 0.14;
    fx.sprites({
      name: 'puffs', sprite: 'puff', count: halfDust, emit: 0.03, life: [0.2, 0.28],
      from: { shape: 'box', w: 0.16 * scale, h: 0.06 * scale, at: [side * 0.18 * scale, 0.05 * scale] },
      dir, spread: 0.32, speed: [3.5 * squirt * scale, 6.2 * squirt * scale], drag: 6.2, gravity: -0.75,
      size: soft ? [0.22 * scale, 0.35 * scale] : [0.15 * scale, 0.24 * scale], sizeOver: puffSizeOver,
      alpha: soft ? 0.9 : 1, alphaOver: puffAlphaOver,
      rot: [0, TAU], spin: calm ? 0 : [side * -4.5, side * -1.8],
      color: 'secondary', glow: soft ? 0.14 : 0,
    });
  }

  // ---- 3. Three or four crisp specks hopping up from the feet under real gravity (part: 'specks')
  if (speckCount >= 1) {
    const speckScale = (1 + 0.25 * fx.look.edge) / Math.sqrt(chunk);
    fx.sprites({
      name: 'specks', sprite: 'mote', count: Math.max(1, Math.round(speckCount * n)), emit: 0.02, life: [0.19, 0.275],
      from: { shape: 'line', from: [-0.4 * scale, 0.03 * scale], to: [0.4 * scale, 0.03 * scale] },
      dir: UP, spread: 1.15, speed: [3.2 * hop * scale, 4.9 * hop * scale], drag: 1.8, gravity: 15.0,
      size: [0.044 * scale * speckScale, 0.072 * scale * speckScale],
      sizeOver: keys([0, 0.6], [0.16, 1], [0.7, 0.8], [1, 0]),
      alphaOver: fade(0.04, 0.38), color: ['core', 'secondary'], glow: soft ? 0.6 : 0,
    });
  }

  // ---- 4. Delicate upward air-push wisps marking the upward leap without overpowering the dust (part: 'push')
  if (liftCount >= 1) {
    const pushScale = 1 / Math.sqrt(chunk);
    fx.sprites({
      name: 'push', sprite: 'spark', count: Math.max(1, Math.round(liftCount * n)), emit: 0.015, life: [0.09, 0.15],
      from: { shape: 'line', from: [-0.26 * scale, 0.08 * scale], to: [0.26 * scale, 0.08 * scale] },
      dir: UP, spread: 0.42, speed: [2.4 * hop * scale, 4.2 * hop * scale], drag: 6.5, gravity: 1.5,
      size: [0.028 * scale * pushScale, 0.044 * scale * pushScale], aspect: [2.8, 4.2], sizeOver: fall(0.25),
      alpha: soft ? 0.72 : 1, alphaOver: fade(0.05, 0.45), color: ['core', 'primary'], glow: soft ? 0.85 : 0,
    });
  }

  // ---- 5. Subtle takeoff floor light (part: 'light')
  fx.light({ name: 'light', dur: 0.18, color: 'primary', intensity: fall(0, ease.out), radius: 2.0 * scale });

  // ---- Sound & tiny push feel
  fx.sound('whoosh', { pitch: 1.25, volume: 0.6 });
  fx.sound('pop', { pitch: 1.1, volume: 0.28 });
  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
}

export default defineEffect({
  id: 'jump.takeoff',
  title: 'Jump dust',
  category: 'jump',
  kind: 'vapour',
  objects: [],
  use: 'A character leaves the ground: two fast sideways dust puffs, a flat ground ring and a few hopping specks. Play it at their feet on jump.',
  find: {
    en: ['jump dust', 'takeoff', 'jump puff', 'leap dust', 'foot puff', 'hop dust', 'push off'],
    zh: ['起跳尘土', '跳跃烟尘', '起跳', '脚底尘土', '跳起'],
  },
  events: ['jump'],
  timing: 'once',
  duration: DURATION,
  extent: 1.5,
  // Single-param max (size 1.6) reaches ~2.25; combined max (size 1.6, ringSize 1.5, squirt 1.5) reaches ~3.2.
  extentMax: 3.3,
  elemental: true,
  params: {
    size: { default: 1, min: 0.55, max: 1.6, about: 'Overall scale of the sideways dust puffs, ground ring and specks.' },
    dust: { default: 8, min: 2, max: 24, about: 'Total dust puffs squirting left and right along the floor.' },
    squirt: { default: 1, min: 0.5, max: 1.5, about: 'How fast and far the left and right dust puffs shoot out sideways.' },
    ringSize: { default: 1, min: 0.5, max: 1.5, about: 'Radius the flat ground ring widens to under the feet, in units.' },
    specks: { default: 4, min: 0, max: 14, about: 'How many small specks hop up from the feet on takeoff (0 for none).' },
    hop: { default: 1, min: 0.5, max: 1.6, about: 'How high the specks and upward air streaks hop.' },
    lift: { default: 4, min: 0, max: 12, about: 'Number of brief upward air-push streaks at the moment of pushing off (0 for none).' },
  },
  variants: {
    mud: {
      about: 'A muddy takeoff: thick earthy brown puffs and a spray of clod specks with no upward air streaks.',
      colors: ['#966238', '#4f3018', '#d6a97c'],
      params: { dust: 16, specks: 10, squirt: 0.75, hop: 0.85, lift: 0 },
      parts: { push: { off: true } },
    },
    dash: {
      about: 'A springy high-speed leap: bright cyan air streaks shooting fast sideways with a wide ring and minimal dust.',
      colors: ['#4ce8ff', '#1a6dff', '#e0fcff'],
      speed: 1.25,
      params: { dust: 4, squirt: 1.45, ringSize: 1.4, lift: 10, hop: 1.45 },
    },
    snow: {
      about: 'Jumping off powder snow: cool icy puffs and crisp star-shaped flakes hopping softly upward.',
      colors: ['#cfefff', '#76b5e8', '#ffffff'],
      shapes: { mote: 'star' },
      particleSize: 1.35,
      params: { dust: 14, specks: 12, squirt: 0.85, hop: 1.2, lift: 2 },
    },
    tiny: {
      about: 'A light nimble hop for a small creature or short jump: compact ring, two tiny puffs and three specks.',
      volume: 0.6,
      pitch: 1.35,
      params: { size: 0.72, dust: 6, specks: 3, ringSize: 0.8, squirt: 0.8, hop: 0.85, lift: 2 },
    },
    superJump: {
      about: 'A charged power leap: golden burst with a wide ground ring, full sideways clouds and high-flying specks.',
      colors: ['#ffd54a', '#ff8c24', '#fff7d1'],
      shake: 2.5,
      pitch: 0.82,
      params: { size: 1.45, dust: 20, squirt: 1.35, ringSize: 1.4, specks: 12, hop: 1.5, lift: 11 },
    },
    brassFrost: {
      about: 'A tiny pale frost cloud puffing gently off warm burnished brass with faint icy motes and a soft brass glint.',
      colors: ['#f0c04a', '#7ccdf5', '#eefbff'],
      scale: 0.88,
      speed: 0.68,
      glow: 0.95,
      volume: 0.45,
      pitch: 1.45,
      params: { size: 0.64, dust: 14, squirt: 0.5, ringSize: 0.62, specks: 10, hop: 0.95, lift: 0 },
      parts: {
        ring: { size: 0.85, brightness: 1.35, colors: ['#f2c24c', '#b87c18', '#ffeca3'] },
        puffs: { size: 1.6, brightness: 0.92, colors: ['#9be0ff', '#62bce8', '#e6f9ff'] },
        specks: { size: 1.1, colors: ['#e8faff', '#7ccdf5', '#ffffff'] },
        push: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
