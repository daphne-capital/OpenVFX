import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { listCards, listCursor, listIndices, listLabels } from '../../shapes/digital-list-slide.ts';

const duration = 1.2;

function build(fx: Fx) {
  const { breadth, neighbors, spacing, height, digit, length, pointer, slide } = fx.p as Record<
    'breadth' | 'neighbors' | 'spacing' | 'height' | 'digit' | 'length' | 'pointer' | 'slide', number>;
  const rows = Math.round(neighbors);
  const pitch = spacing / (rows + 0.5);
  const seed = fx.rand.next();
  const start = 0.23;
  const arrive = start + slide;
  const travel = (u: number) => {
    const t = clamp01((u * duration - start) / slide);
    return fx.reduced ? (t < 0.65 ? 0 : 1) : ease.smooth(t);
  };
  const lock = (u: number) => ease.smooth(clamp01(1 - Math.abs(u * duration - arrive) / 0.17));
  const size = (u: number) => {
    const enter = ease.outCubic(clamp01(u / 0.16));
    const exit = ease.smooth(clamp01((0.96 - u) / 0.23));
    return 1.68 * Math.sqrt(fx.intensity) * enter * exit;
  };
  const panel = { dur: duration, size: [(u: number) => size(u) * breadth, size] as const, glow: 0 };
  const strip = { rows, pitch, travel };
  fx.shape(listCards, { ...panel, name: 'cards', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...strip, height, lock } });
  fx.shape(listIndices, { ...panel, name: 'numbers', color: 'primary', color2: 'secondary',
    p: { ...strip, digit } });
  fx.shape(listLabels, { ...panel, name: 'labels', color: 'accent', color2: 'primary', color3: 'secondary',
    p: { ...strip, length, seed } });
  fx.shape(listCursor, { ...panel, name: 'cursor', color: 'secondary', color2: 'accent', color3: 'core',
    p: { ...strip, lock, pointer } });
  fx.sound('pop', { at: arrive, pitch: 1.44, volume: 0.26 });
}

export default defineEffect({
  id: 'ui.digital-list-slide', category: 'ui', title: 'Digital list sliding to the next item',
  use: 'Play at the center of a menu when the player moves down one item and the next row snaps into focus.',
  find: {
    en: ['digital list sliding to next', 'scroll menu one row', 'next item selection', 'numbered list scrolling up', 'move down in a menu'],
    zh: ['数字列表滑到下一项', '菜单向上滚动一行', '选中下一项', '列表切换选项'],
  },
  events: ['ui.select'], timing: 'once', duration, extent: 1.72, extentMax: 2.08,
  kind: 'hud', objects: ['cards', 'numbers', 'labels'],
  params: {
    breadth: { default: 1, min: 0.76, max: 1.22, about: 'Width of the list relative to its height.' },
    neighbors: { default: 2, min: 1, max: 3, about: 'Number of visible rows on either side of the selected item.' },
    spacing: { default: 0.85, min: 0.66, max: 0.96, about: 'Vertical span of the entries and scroll rail.' },
    height: { default: 0.405, min: 0.33, max: 0.456, about: 'Half height of a card in row pitches.' },
    digit: { default: 1, min: 0.78, max: 1.18, about: 'Size of the segmented row numbers.' },
    length: { default: 0.93, min: 0.58, max: 1.02, about: 'Length of the title bars in each entry.' },
    pointer: { default: 1, min: 0.57, max: 1.37, about: 'Width of the arrow pointing to the active row.' },
    slide: { default: 0.43, min: 0.22, max: 0.61, about: 'Seconds to advance exactly one entry.' },
  },
  variants: {
    quickPick: { about: 'Three large entries snap forward for a quick choice.', params: { neighbors: 1, slide: 0.22, digit: 1.16, spacing: 0.69 }, speed: 1.25 },
    directory: { about: 'Seven tightly packed rows show a longer directory.', params: { neighbors: 3, breadth: 1.2, spacing: 0.96, height: 0.45 }, colors: ['#64edbd', '#23688c', '#efcd68'] },
    compact: { about: 'A narrow violet picker with short labels fits a side menu.', params: { breadth: 0.77, length: 0.62, pointer: 1.3, slide: 0.56 }, colors: ['#cf94ff', '#6948aa', '#82faff'] },
  },
  build, reduced: build,
});
