import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { gravelBar } from '../../shapes/explosion-gravel.ts';

type Params = 'radius' | 'waterLevel' | 'dryRate' | 'glintStrength' | 'pebbleSize' | 'surge' | 'flung' | 'spray';

/** Seconds the whole effect lasts. */
const LENGTH = 2.2;

/** Both versions share one builder; `calm` is the reduced-motion one: the bar rises and dries, with no flung stones. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const R = p.radius;
  const quad = R * 1.15;
  const rate = calm ? p.dryRate * 0.8 : p.dryRate;
  // How far the stones throw, in view units: smaller beds throw nearer.
  const s = R / 2.2;

  // The river drops: a surge of water slaps out over the ground and draws away as the bar rises.
  fx.shape(ring, {
    name: 'surge', space: 'ground', dur: 0.55, size: quad * (0.8 + 0.5 * p.surge), color: 'secondary', color2: 'accent', alpha: fall(0.3, ease.out), glow: 0.8,
    p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.2, 0.025, ease.out) },
  });
  // The silt the stones lie in: it spreads as the water drops and dries from wet to dull.
  fx.shape(gravelBar, {
    name: 'silt', space: 'ground', at: 0.02, dur: LENGTH, size: quad, color: 'secondary', color2: 'primary', glow: 0.3,
    alpha: keys([0, 1], [0.82, 1], [1, 0]),
    p: { cells: 3.8 / p.pebbleSize, level: p.waterLevel, dry: rate, glint: 0, rise: 0.22, silt: 1 },
  });
  // The bar itself: the stones rise from the water, shine wet and dry from their edges inward.
  fx.shape(gravelBar, {
    name: 'bar', space: 'ground', at: 0.02, dur: LENGTH, size: quad, color: 'accent', color2: 'primary', color3: 'core', glow: 0.4,
    alpha: keys([0, 1], [0.82, 1], [1, 0]),
    p: { cells: 3.8 / p.pebbleSize, level: p.waterLevel, dry: rate, glint: p.glintStrength, rise: 0.22, silt: 0 },
  });
  // Glints: wet shine winking on the stones, fewer and fainter as they dry.
  fx.sprites({
    name: 'glints', space: 'ground', sprite: 'flare', at: 0.2, count: 22 * p.glintStrength * k, emit: 1.1 / rate, life: [0.2, 0.4],
    from: { shape: 'disc', r: 0.72 * quad }, speed: 0, size: [0.08, 0.15], sizeOver: bump(0.4), alphaOver: bump(0.4),
    spin: calm ? 0 : [-2, 2], color: ['core', 'accent', 'primary'], glow: 1,
  });
  if (!calm) {
    // Stones thrown up by the surge, landing on the bar.
    if (p.flung >= 1) {
      fx.sprites({
        name: 'pebbles', sprite: 'shard', count: p.flung * k, emit: 0.06, life: [0.5, 0.85], from: { shape: 'disc', r: 0.35 * quad },
        dir: Math.PI / 2, spread: 1.7, speed: [3 * s, 7.5 * s], drag: 0.8, gravity: 16 * s,
        size: [0.07, 0.14], aspect: [1, 1.7], rot: [0, 6.28], spin: [-6, 6], sizeOver: fall(0.3), alphaOver: fall(0.6),
        color: ['accent', 'secondary', 'core'], glow: 0.2,
      });
    }
    // Spray from the surge.
    if (p.spray >= 1) {
      fx.sprites({
        name: 'spray', sprite: 'mote', count: p.spray * k, emit: 0.1, life: [0.3, 0.55], from: { shape: 'ring', r: 0.4 * quad },
        speed: [1.5 * s, 4.5 * s], drag: 2, gravity: 9 * s, size: [0.05, 0.1], sizeOver: fall(0.2), alphaOver: fade(0.1, 0.6),
        color: ['core', 'primary', 'accent'], glow: 0.9,
      });
    }
  }
  fx.light({ name: 'bar', dur: 0.8, color: 'primary', radius: 1.6 * quad, intensity: keys([0, 0], [0.3, 0.8], [1, 0]) });
  if (!calm) fx.feel({ shake: 0.12 });
  fx.sound('sweep', { volume: 0.7 });
}

export default defineEffect({
  id: 'explosion.gold-rush',
  title: 'Gravel bar at dawn',
  category: 'explosion',
  kind: 'liquid',
  objects: ['bar'],
  use: 'A river drops and a bar of stones bursts into the light: play it centred on the spot where the shoal rises, such as a prospecting claim, a river crossing or a reveal.',
  find: {
    en: ['gravel bar', 'river stones', 'wet pebbles', 'shoal', 'riverbed', 'panning for gold', 'stones drying', 'water recedes', 'pebble burst'],
    zh: ['河滩', '鹅卵石', '砂金', '河床', '水退', '淘金'],
  },
  events: ['explode.small', 'break.stone', 'scene.change'],
  elemental: true,
  timing: 'once',
  duration: LENGTH,
  extent: 3.2,
  // At radius 4 the bar's quad is 4.6 units across each half; stones fly a little past it.
  extentMax: 7.5,
  params: {
    radius: { default: 2.2, min: 1.2, max: 4, about: 'Half-width of the gravel bar in units; 2.2 fits a small shoal.' },
    waterLevel: { default: 0.7, min: 0.2, max: 1, about: 'How deep the water starts: 0.2 only a few stones are hidden, 1 the whole bar is under water and rises late.' },
    dryRate: { default: 1, min: 0.4, max: 2, about: 'How fast the stones dry from their edges inward: 0.4 stay wet to the end, 2 dull within a moment.' },
    glintStrength: { default: 1, min: 0.2, max: 2, about: 'How strong the wet shine is: the glint on each stone and the winking sparks over the bar.' },
    pebbleSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the stones: 0.6 fine gravel, 1.6 a few big cobbles.' },
    surge: { default: 1, min: 0.4, max: 2, about: 'How far the surge of water ring slaps out over the ground.' },
    flung: { default: 14, min: 0, max: 40, about: 'Stones thrown up by the surge as the bar bursts out; 0 for none.' },
    spray: { default: 16, min: 0, max: 40, about: 'Droplets of spray thrown up with the surge; 0 for none.' },
  },
  variants: {
    dawn: {
      about: 'Warm early light: gold glints on slowly drying rosy stones.',
      colors: ['#c9a27a', '#e8b87a', '#ffd9a0', '#fff1d6'], params: { dryRate: 0.6, glintStrength: 1.6 },
    },
    glacial: {
      about: 'Cold milky meltwater over pale stones that stay wet.',
      colors: ['#a8c4cc', '#5ea8c8', '#9ad0e8', '#f2fbff'], params: { waterLevel: 1, dryRate: 0.5, surge: 1.6, spray: 30 },
    },
    cobbles: {
      about: 'A few large dry cobbles heaved up with a heavy splash.',
      params: { pebbleSize: 1.6, flung: 24, waterLevel: 0.4 }, shake: 1.5,
    },
    gleam: {
      about: 'Mostly shine: tiny wet pebbles, a swarm of glints and no thrown stones.',
      params: { pebbleSize: 0.6, glintStrength: 2, flung: 0 }, parts: { pebbles: { off: true } },
    },
    gravelGust: {
      about: 'A crosswind sweeps wet slate chips and bright droplets off a low gravel bank.',
      colors: ['#567e92', '#263744', '#91b2c5', '#e1fbff'], wind: 14, gravity: 0.55, shake: 0, glow: 0.6,
      params: { radius: 1.45, pebbleSize: 0.78, waterLevel: 0.2, dryRate: 0.4, glintStrength: 1.2, flung: 38, spray: 32 },
      parts: {
        surge: { off: true }, glints: { off: true }, silt: { speed: 1.85, size: 0.85 }, bar: { speed: 1.85, size: 0.85 },
        pebbles: { size: 1.65 }, spray: { size: 1.35, delay: 0.09 },
      },
    },
    rainCobbles: {
      about: 'Big grey cobbles darkening as water drops spatter and soak into them.',
      colors: ['#6d7378', '#46505a', '#7f95a6', '#dbe8f0'],
      params: { pebbleSize: 1.5, waterLevel: 0.2, dryRate: 0.4, glintStrength: 0.5, surge: 0.5, flung: 0, spray: 24 }, parts: { pebbles: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
