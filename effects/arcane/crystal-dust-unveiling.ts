import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { crystalShaft, fallingVelvet } from '../../shapes/arcane-crystal-dust-unveiling.ts';

type Param = 'width' | 'pleats' | 'dropTime' | 'count' | 'grainSize' | 'beamWidth' | 'fall';

function draw(fx: Fx<Param>, calm: boolean) {
  const { width, pleats, dropTime, count, grainSize, beamWidth, fall } = fx.p;
  const flat = fx.look.solid > 0;
  const weight = Math.sqrt(fx.intensity);
  const release = 0.28 * dropTime;
  const drift = calm ? 0.18 : 1;
  const grain = grainSize * (flat ? 1 : 1.35) / Math.sqrt(fx.look.chunk);
  for (let i = -1; i <= 1; i++) {
    const x = width * i * 0.4;
    const start = release + 0.04 * (i + 1);
    const beam = fade(0.25, 0.42);
    fx.shape(crystalShaft, {
      name: 'beams', at: start, dur: 1.68, pos: [x, 0.04], rot: -0.13,
      size: [u => beamWidth * (flat ? 0.38 : 1) * weight * beam(u), 1.57],
      color: 'secondary', color2: 'primary', alpha: flat ? 1 : u => 0.42 * beam(u),
      glow: 0.7, p: { focus: 0.93 },
    });
    const cloud = {
      shape: 'box' as const, at: [x + 0.04, 0.52] as const,
      w: 0.4 * width, h: 0.97,
    };
    fx.sprites({
      name: 'dust', at: start, emit: 0.63, life: [0.71, 1.1], count: count * fx.intensity / 3,
      from: cloud, sprite: 'mote', gravity: fall * (calm ? 0.4 : 1),
      speed: [0.04, 0.24 * drift + 0.05], size: [0.42 * grain, grain],
      color: ['core', 'accent', 'primary'], alphaOver: fade(0.12, 0.38), glow: 0.86,
    });
    fx.sprites({
      name: 'crystals', at: start + 0.06, emit: 0.47, life: [0.65, 1.02], count: count * fx.intensity / 11,
      from: cloud, sprite: 'shard', gravity: fall * (calm ? 0.53 : 1.23),
      speed: [0.05, 0.28 * drift + 0.06], size: [grain, 1.46 * grain], aspect: [1.25, 1.73],
      rot: [0, TAU], spin: [-3 * drift, 3 * drift], color: ['primary', 'core', 'accent'],
      sizeOver: keys([0, 0], [0.17, 1], [0.64, 0.86], [1, 0]), glow: 0.46,
    });
    fx.sprites({
      name: 'glints', at: start + 0.23, emit: 0.9, life: [0.24, 0.5], count: count * fx.intensity / 16,
      from: { ...cloud, at: [x, 0.16], h: 1.32 }, sprite: 'flare', gravity: fall * 0.55,
      size: [1.85 * grain, 3.05 * grain], color: ['accent', 'core', 'primary'],
      sizeOver: keys([0, 0], [0.32, 1], [1, 0]), glow: 1,
    });
  }

  // The top edge catches up with the hem as the cloth piles up.
  const duration = dropTime + 0.54;
  const fold = (u: number) => {
    const t = clamp01(u * duration / dropTime);
    return t * t * (2 - t);
  };
  const settle = (u: number) => 1 - ease.outCubic(clamp01((duration * u - dropTime - 0.04) / 0.5));
  const height = (u: number) => (1.14 - 0.94 * fold(u)) * settle(u);
  const { gravity, floor, wind } = fx.look;
  fx.shape(fallingVelvet, {
    name: 'cloth', dur: duration, size: [u => width * (1 + 0.08 * fold(u)) * settle(u), height],
    pos: u => {
      const progress = fold(u);
      const down = Math.tanh(gravity) * (calm ? 0.5 : 1.4);
      const y = 0.14 - progress * down;
      return [0.6 * Math.tanh(wind / 12) * progress, floor ? Math.max(y, floor.y + 0.79 * height(u)) : y];
    },
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { gather: fold, flutter: drift, pleats },
  });
  fx.sound('sweep', { at: release, volume: 0.36, pitch: 0.87 });
  fx.sound('sparkle', { at: release + 0.27, volume: 0.54 });
}

export default defineEffect({
  id: 'arcane.crystal-dust-unveiling',
  title: 'Crystal dust unveiling',
  category: 'arcane',
  use: 'Place on a hidden treasure to drop a velvet cover and reveal crystal dust in shafts of light.',
  find: {
    en: ['falling cloth revealing crystal dust', 'velvet curtain drops', 'unveil glittering powder', 'dust falling in beams'],
    zh: ['幕布落下露出水晶粉尘', '绒布揭幕', '光束中的落尘'],
  },
  events: ['chest.open', 'spawn'],
  timing: 'once',
  duration: 2.25,
  extent: 1.67,
  extentMax: 2.2,
  kind: 'motes',
  objects: ['cloth'],
  params: {
    width: { default: 1.36, min: 0.85, max: 1.83, about: 'Span of the cloth and the dust behind it.' },
    pleats: { default: 5, min: 3, max: 8, about: 'Number of ripples across the hanging fabric.' },
    dropTime: { default: 0.88, min: 0.56, max: 1.28, about: 'Seconds for the cover to gather below the dust.' },
    count: { default: 102, min: 42, max: 165, about: 'Number of grains with matching flakes and glints.' },
    grainSize: { default: 0.071, min: 0.045, max: 0.1, about: 'Size of the grains and their reflections.' },
    beamWidth: { default: 0.44, min: 0.21, max: 0.68, about: 'Width of each shaft of light.' },
    fall: { default: 2.04, min: 0.72, max: 2.95, about: 'Downward acceleration of the dust.' },
  },
  variants: {
    flashGrowth: {
      about: 'Turquoise crystals spring up in a cloud of fine gold dust.',
      colors: ['#008ab6', '#2457bd', '#25e2bc', '#87f8ff'],
      params: { width: 1.12, dropTime: 0.56, count: 48, grainSize: 0.09, fall: 0.72 },
      parts: {
        cloth: { off: true }, beams: { off: true }, glints: { off: true },
        dust: { colors: ['#e89825', '#ffbe47', '#ffce63', '#fff095'], size: 0.69 }, crystals: { size: 2.6 },
      },
      speed: 2.35, glow: 0.14,
    },
    dustInBeams: {
      about: 'Fine golden dust falls through three shafts of sunlight in a quiet room.',
      colors: ['#ffce74', '#c07336', '#ffedab', '#fffae9'],
      parts: { cloth: { off: true }, crystals: { off: true }, glints: { off: true } },
      params: { beamWidth: 0.59, count: 158, grainSize: 0.058, fall: 2.48 }, speed: 0.63,
    },
    rubySilk: {
      about: 'A broad crimson silk curtain drops quickly to reveal bright ruby flakes.',
      colors: ['#ed3256', '#641043', '#ffc17d'], params: { pleats: 7, width: 1.76, dropTime: 0.62, grainSize: 0.096 },
    },
    frost: {
      about: 'A small icy veil uncovers a slow snowfall of pale blue crystal fragments.',
      colors: ['#7cbcff', '#394db2', '#86ffed'], params: { width: 0.94, fall: 0.84, dropTime: 1.15 },
      parts: { beams: { off: true } },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
