import { defineEffect, keys } from '../../core/index.ts';
import { backlitWallSequence } from '../../shapes/backlit-wall-sequence.ts';

type WallBuilder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function illuminate(fx: WallBuilder, calm: number) {
  const { span, radius, spread, rim, arch, linger } = fx.p as Record<'span' | 'radius' | 'spread' | 'rim' | 'arch' | 'linger', number>;
  const count = Math.round(fx.p.count!);
  const offset = Math.floor(fx.rand.range(0, 5));
  const size = keys([0, 0], [0.08 + 0.08 * calm, 1], [0.83 - 0.06 * calm, 1], [0.95, 0], [1, 0]);
  const phase = (u: number) => (u - 0.12) * (count - 1) / 0.62;
  const common = { count, radius, spread, rim, arch, linger, offset, phase, calm };
  const width = span * Math.sqrt(fx.intensity);
  const surface = { dur: 2.6, size: (u: number) => width * size(u) };
  fx.shape(backlitWallSequence, { ...surface, name: 'tiles', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { ...common, layer: 0 } });
  fx.shape(backlitWallSequence, { ...surface, name: 'spill', color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.75, p: { ...common, layer: 1 } });
  fx.shape(backlitWallSequence, { ...surface, name: 'rims', color: 'primary', color2: 'secondary', color3: 'core', glow: 0.35, p: { ...common, layer: 2 } });
  fx.shape(backlitWallSequence, { ...surface, name: 'plaques', color: 'accent', color2: 'secondary', color3: 'primary', glow: 0, p: { ...common, layer: 3 } });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.31 });
}

export default defineEffect({
  id: 'light.backlit-wall-sequence',
  title: 'Backlit wall shapes glowing sequentially',
  category: 'light',
  use: 'Centre on a puzzle wall to send a wave of light behind its raised geometric plaques as a code is confirmed.',
  find: {
    en: ['backlit wall shapes glowing sequentially', 'geometric wall panels lighting up one by one', 'puzzle light chase', 'sequential halo behind plaques'],
    zh: ['墙面几何图案依次亮起', '背光浮雕', '解谜墙灯光序列'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 2.6,
  extent: 2.7,
  extentMax: 3.6,
  kind: 'glow',
  objects: ['tiles', 'plaques'],
  elemental: true,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of plaques along the wall.' },
    span: { default: 2.7, min: 1.8, max: 3.6, about: 'Half width of the wall in world units.' },
    radius: { default: 0.57, min: 0.4, max: 0.64, about: 'Size of each plaque relative to its tile.' },
    spread: { default: 0.36, min: 0.18, max: 0.58, about: 'How far the backlight spills onto the wall.' },
    rim: { default: 0.085, min: 0.04, max: 0.14, about: 'Depth of the bright lip behind each plaque.' },
    arch: { default: 0.24, min: -0.42, max: 0.52, about: 'Bend of the course of tiles, from a dip to a raised centre.' },
    linger: { default: 1.55, min: 0.85, max: 3.2, about: 'How many steps a lamp stays warm after the wave passes.' },
  },
  variants: {
    vault: { about: 'Three large amber seals light slowly above a vault.', colors: ['#ffb238', '#7d4235', '#ffe389'], params: { count: 3, arch: 0.48, radius: 0.62 }, speed: 0.78 },
    runway: { about: 'A straight bank of seven cool lamps gives a quick direction cue.', colors: ['#44eeff', '#294c97', '#42ffc1'], params: { count: 7, arch: 0, linger: 2.8 }, speed: 1.24 },
    hollow: { about: 'Open violet shapes chase along a dipping course without solid face plates.', parts: { plaques: { off: true } }, colors: ['#d798ff', '#522188', '#ff5696'], params: { arch: -0.4, spread: 0.55, radius: 0.44 } },
  },
  build(fx) { illuminate(fx, 0); },
  reduced(fx) { illuminate(fx, 1); },
});
