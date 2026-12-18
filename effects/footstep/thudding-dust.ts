import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'footstep.thudding-dust',
  title: 'Rhythmic thudding dust puffs',
  category: 'footstep',
  use: 'Place at ground level under a heavy walker or pounding machine for three evenly spaced thuds that kick dust out to both sides.',
  find: {
    en: ['rhythmic thudding dust puffs', 'repeated stomps', 'pounding footfalls', 'three heavy steps', 'dust clouds on the beat'],
    zh: ['有节奏的重踏扬尘', '连续跺脚', '沉重脚步声', '三次踏地', '地面尘土飞扬'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.55,
  extent: 1.8,
  extentMax: 2.55,
  center: [0, 0.34],
  kind: 'vapour',
  objects: [],
  params: {
    interval: { default: 0.4, min: 0.31, max: 0.46, about: 'Seconds between consecutive ground strikes.' },
    stance: { default: 0.16, min: 0.02, max: 0.36, about: 'Distance to either side of centre for alternate footfalls.' },
    radius: { default: 0.52, min: 0.32, max: 0.72, about: 'Size of each rolling bank of powder.' },
    spread: { default: 0.94, min: 0.55, max: 1.28, about: 'How far the pressure wave drives dust sideways.' },
    life: { default: 0.51, min: 0.38, max: 0.57, about: 'Seconds a cloud hangs in the air before it breaks up.' },
    grit: { default: 9, min: 3, max: 17, about: 'Number of loose grains flung out on each side per strike.' },
    kick: { default: 0.66, min: 0.32, max: 1.02, about: 'Launch angle of the spray of loose grit in radians.' },
  },
  variants: {
    march: { about: 'Quick narrow steps flick fine ochre dust up from a dry path.', colors: ['#c99556', '#825535', '#ffdf95'], params: { interval: 0.31, radius: 0.35, life: 0.39, stance: 0.3, kick: 0.93 }, scale: 0.82 },
    pileDriver: { about: 'Slow blows land on one spot and shove broad banks of grey rubble aside.', colors: ['#a5a6ac', '#535261', '#e6dcca'], params: { interval: 0.46, spread: 1.26, stance: 0.02, grit: 17, radius: 0.69 }, scale: 1.3 },
    snow: { about: 'Soft landings send a low veil of fine snow skimming across the ground.', colors: ['#d9f6ff', '#7298ca', '#9ad5ff'], params: { kick: 0.34, life: 0.57, grit: 4, radius: 0.62 }, parts: { pressure: { off: true } } },
  },
  build(fx) {
    const { interval, stance, radius, spread, life, grit, kick } = fx.p as Record<'interval' | 'stance' | 'radius' | 'spread' | 'life' | 'grit' | 'kick', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const first = fx.rand.sign();
    for (let beat = 0; beat < 3; beat++) {
      const at = beat * interval;
      const foot = first * (beat === 1 ? -1 : 1);
      const x = foot * stance * k;
      const weight = (beat === 1 ? 0.86 : beat === 2 ? 1.09 : 1) * k;
      const reach = spread * weight;
      const r = radius * weight;
      fx.feel({ at, shake: 0.13 * weight });
      fx.sound('hit', { at, pitch: beat === 1 ? 0.72 : 0.6, volume: beat === 1 ? 0.48 : 0.65 });
      fx.shape(ring, {
        name: 'pressure', at, dur: 0.19, pos: [x, 0], space: 'ground',
        size: [1.04 * reach, 0.16 * reach], color: 'secondary', color2: 'primary', glow: 0,
        p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.22, 0, ease.out) },
        alpha: u => 1 - u * u,
      });
      fx.sprites({
        name: 'powder', at, count: 8 * fx.intensity, emit: 0.04,
        from: { shape: 'point', at: [x, 0.045 * weight] }, sprite: 'puff',
        dir: Math.PI / 2, spread: 2.55, speed: [0.5 * reach, 1.8 * reach], drag: 4.5, gravity: -0.4,
        life: [0.46 * life, 0.77 * life], size: [0.24 * r, 0.47 * r],
        sizeOver: keys([0, 0.63], [0.26, 1], [0.57, 0.8], [1, 0]),
        color: ['accent', 'secondary', 'secondary'], alphaOver: u => 1 - u * u, glow: 0,
      });
      for (const side of [-1, 1]) {
        const drift = reach * fx.rand.range(0.78, 0.98);
        const puff = r * fx.rand.range(0.87, 1.09);
        const swell = keys([0, 0.3], [0.22, 1], [0.45, 1.12], [0.68, 0.81], [0.86, 0.35], [1, 0]);
        // A compressed wedge at contact rolls outward into two separate banks.
        fx.shape(billow, {
          name: 'banks', at, dur: life, glow: 0,
          pos: u => [x + side * drift * (0.08 + 0.92 * ease.outCubic(u)), puff * (0.08 + 0.64 * u)],
          size: [u => 1.24 * puff * swell(u), u => puff * swell(u) * (0.46 + 0.72 * u)],
          color: 'secondary', color2: 'primary', color3: 'accent',
          p: { age: u => u, light: u => 0.64 * (1 - u) }, alpha: u => flat ? 1 : 0.93 * (1 - u * u),
        });
        fx.sprites({
          name: 'powder', at: at + 0.025, count: 6 * fx.intensity, emit: 0.035,
          from: { shape: 'point', at: [x + side * r * 0.18, r * 0.07] },
          sprite: 'puff', life: [life * 0.57, life * 0.94], dir: side > 0 ? 0.36 : Math.PI - 0.36,
          speed: [1.7 * reach, 4.7 * reach], spread: 0.52, gravity: -0.86, drag: 3.8,
          size: [r * 0.19, r * 0.46], sizeOver: keys([0, 0.45], [0.32, 1.1], [0.68, 0.84], [1, 0]),
          color: ['accent', 'primary', 'secondary'], glow: 0, alphaOver: u => 1 - u * u,
        });
        fx.sprites({
          name: 'grit', at, count: grit * fx.intensity, emit: 0.024,
          from: { shape: 'point', at: [x, 0.04 * weight] },
          sprite: 'mote', dir: side > 0 ? kick : Math.PI - kick, spread: 0.84,
          speed: [3.8 * reach, 6.1 * reach], gravity: 10 * weight, drag: 1.9,
          life: [0.23, 0.39], size: [0.045 * weight, 0.089 * weight],
          sizeOver: keys([0, 0.62], [0.14, 1], [0.59, 0.89], [1, 0]),
          color: ['core', 'accent', 'accent', 'secondary'], glow: 0,
        });
      }
    }
  },
});
