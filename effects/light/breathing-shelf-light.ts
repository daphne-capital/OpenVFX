import { defineEffect, keys } from '../../core/index.ts';
import { shelfLight } from '../../shapes/breathing-shelf-light.ts';

export default defineEffect({
  id: 'light.breathing-shelf-light',
  title: 'Breathing shelf light',
  category: 'light',
  use: 'Centre on a bookcase or display rack to let a faint pool of light swell and settle along each shelf in turn.',
  find: {
    en: ['faint breathing light on shelves', 'softly pulsing bookshelf glow', 'display shelf lighting', 'library shelf lights', 'cabinet light strips'],
    zh: ['书架上的微弱呼吸灯', '陈列架灯光', '书柜柔光', '层板灯带'],
  },
  events: [],
  timing: 'loop', duration: 4, release: 0.65,
  extent: 2, extentMax: 2.8,
  kind: 'glow', objects: ['shelves', 'books'],
  params: {
    rows: { default: 3, min: 1, max: 4, about: 'Number of horizontal shelves sharing the pulse.' },
    span: { default: 1.8, min: 1.15, max: 2.55, about: 'Distance from the centre to either end of each board.' },
    gap: { default: 1.06, min: 0.82, max: 1.3, about: 'Vertical spacing between rows of light.' },
    reach: { default: 0.68, min: 0.36, max: 0.76, about: 'Height of the wash as a fraction of the shelf spacing.' },
    spread: { default: 0.76, min: 0.42, max: 0.82, about: 'Share of each ledge reached by the light.' },
    lag: { default: 0.08, min: 0, max: 0.28, about: 'Delay per shelf in cycles, with zero making the lights breathe together.' },
    depth: { default: 0.78, min: 0.28, max: 0.95, about: 'How far the illumination falls between breaths.' },
    lip: { default: 0.12, min: 0.07, max: 0.18, about: 'Thickness of the front edge relative to the row spacing.' },
  },
  variants: {
    nightLibrary: { about: 'Four narrow shelves take turns catching a blue glow in a quiet archive.', colors: ['#507ebb', '#292f62', '#7bdfff'], params: { rows: 4, gap: 0.89, lag: 0.24, spread: 0.59 }, speed: 0.76 },
    displayCase: { about: 'A pair of wide empty ledges glows together under amber display lighting.', colors: ['#c5884d', '#59334a', '#ffd883'], params: { rows: 2, span: 2.3, lag: 0, gap: 1.24 }, parts: { books: { off: true } } },
    hiddenStrip: { about: 'A single strip of light breathes on an existing shelf without drawing any furniture.', objects: false, params: { rows: 1, spread: 0.82, reach: 0.76, depth: 0.55 } },
  },
  build(fx) {
    const { rows, span, gap, reach, spread, lag, depth, lip } = fx.p;
    const count = Math.round(rows);
    const frame = Math.max(span * 1.08, gap * count * 0.5 + 0.1);
    const p = { rows: count, span: span / frame, gap: gap / frame, reach, spread, lag, depth, lip };
    const shared = { size: frame, dur: 4, close: { size: keys([0, 1], [0.22, 0.82], [0.74, 0], [1, 0]) } };
    fx.shape(shelfLight, { ...shared, name: 'shelves', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...p, layer: 0 } });
    fx.shape(shelfLight, { ...shared, name: 'books', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...p, layer: 1 } });
    fx.shape(shelfLight, { ...shared, name: 'wash', color: 'accent', color2: 'primary', glow: 0.58, p: { ...p, layer: 2 } });
    fx.shape(shelfLight, { ...shared, name: 'reflection', color: 'core', color2: 'accent', glow: 0.75, p: { ...p, layer: 3 } });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.08 });
  },
});
