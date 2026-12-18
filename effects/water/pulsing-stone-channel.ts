import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stoneFlume } from '../../shapes/stone-flume.ts';

function channel(calm: number) {
  return function build(fx: Fx) {
    const { length, width, masonry, blocks, beats, surge, curl } = fx.p as Record<
      'length' | 'width' | 'masonry' | 'blocks' | 'beats' | 'surge' | 'curl', number>;
    const size = 2.7 * Math.sqrt(fx.intensity);
    const p = {
      span: length, bed: width, wall: masonry, blocks: Math.round(blocks),
      beat: Math.round(beats), surge, curl, calm,
    };
    const close = { size: keys([0, 1], [0.2, 0.93], [0.74, 0.07], [0.86, 0]) };
    fx.shape(stoneFlume, {
      name: 'banks', space: 'ground', size, close, color: 'secondary', color2: 'accent', color3: 'core',
      p: { ...p, layer: 0 }, glow: 0,
    });
    fx.shape(stoneFlume, {
      name: 'current', space: 'ground', size, close, color: 'accent', color2: 'secondary', color3: 'primary',
      p: { ...p, layer: 1 }, glow: 0.06,
    });
    fx.shape(stoneFlume, {
      name: 'crest', space: 'ground', size, close, color: 'core', color2: 'accent',
      p: { ...p, layer: 2 }, glow: 0.36,
    });
    fx.sound('rain', { loop: true, volume: 0.18 + surge * 0.12 });
  };
}

export default defineEffect({
  id: 'water.pulsing-stone-channel',
  title: 'Pulsing stone water channel',
  category: 'water',
  use: 'Center on a garden sluice or temple aqueduct to send repeated surges of water between cut stone banks.',
  find: {
    en: ['pulsing stone water channel', 'surging aqueduct', 'stone flume', 'sluice wave', 'rhythmic canal current'],
    zh: ['脉动的石砌水渠', '石槽涌浪', '水渠波纹', '石砌引水道', '水流脉冲'],
  },
  kind: 'sweep',
  objects: ['banks'],
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.6, elemental: true,
  extent: 2.55, extentMax: 2.7,
  params: {
    length: { default: 0.71, min: 0.45, max: 0.76, about: 'Half the run between the open ends as a share of the frame.' },
    width: { default: 0.15, min: 0.09, max: 0.21, about: 'Half the width of the flowing water.' },
    masonry: { default: 0.11, min: 0.074, max: 0.15, about: 'Thickness of the stone coping along each bank.' },
    blocks: { default: 8, min: 4, max: 12, about: 'Number of cut stones along each wall.' },
    beats: { default: 2, min: 1, max: 4, about: 'Whole waves that pass through the channel each cycle.' },
    surge: { default: 1, min: 0.4, max: 1.5, about: 'Strength of the rising water light and breadth of the foam.' },
    curl: { default: 0.065, min: 0.015, max: 0.14, about: 'How far the center of a wave leads its edges.' },
  },
  variants: {
    spring: { about: 'A narrow spring trickles slowly between heavy old stones.', params: { width: 0.092, beats: 1, blocks: 5, masonry: 0.14, surge: 0.58 } },
    flood: { about: 'Wide rushing water sends sharply curved breakers down a shallow rim.', params: { width: 0.21, beats: 4, surge: 1.45, masonry: 0.08, curl: 0.13 } },
    moonwell: { about: 'A short moonlit run with violet stones carries a broad silver pulse.', colors: ['#527edf', '#493970', '#a0d9ff', '#f1fbff'], params: { length: 0.48, blocks: 4, width: 0.185, curl: 0.025 } },
  },
  build: channel(0),
  reduced: channel(1),
});
