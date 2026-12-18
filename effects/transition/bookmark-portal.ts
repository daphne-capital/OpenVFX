import { defineEffect, type Fx } from '../../core/index.ts';
import { bookmarkFold, bookmarkRibbon } from '../../shapes/bookmark-portal.ts';

const duration = 1.6;
function smooth(a: number, b: number, u: number) {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function unfold(fx: Fx, calm: boolean) {
  const p = fx.p as Record<'lead' | 'length' | 'trim' | 'folds' | 'depth' | 'width' | 'notch', number>;
  const start = p.lead;
  const fade = (u: number) => smooth(0.06, 0.44, u) - smooth(0.56, 0.94, u);
  const spread = (u: number) => calm ? 1 : smooth(start, 0.46, u);
  const opening = (u: number) => calm ? 0 : smooth(0.55, 0.97, u);
  const tip = (u: number) => 1.15 - p.length * (calm ? 1 : smooth(0.04, start + 0.12, u) - smooth(0.49, 0.72, u));
  const alpha = calm ? fade : 1;
  const tone = calm ? 0.33 : 0.78;
  const trim = p.trim * Math.pow(fx.intensity, 0.25);
  const sheet = {
    spread, opening, tone, folds: Math.round(p.folds), depth: p.depth, trim,
    drift: (u: number) => calm ? 0 : 1.3 - u * 2.6,
  };
  fx.post(bookmarkFold, {
    name: 'pages', dur: duration, alpha, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...sheet, edgeOnly: 0 },
  });
  fx.post(bookmarkFold, {
    name: 'gilding', dur: duration, alpha, color: 'accent', color2: 'core',
    p: { ...sheet, edgeOnly: 1 },
  });
  fx.post(bookmarkRibbon, {
    name: 'bookmark', dur: duration, alpha, color: 'accent', color2: 'secondary', color3: 'core',
    p: { tip, tone, width: p.width, notch: p.notch, trim, jewel: 0.58 },
  });
  fx.sound('whoosh', { at: duration * start });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: duration * 0.5 });
  fx.signal('covered', duration * 0.5);
}

export default defineEffect({
  id: 'transition.bookmark-portal',
  title: 'Bookmark portal',
  category: 'transition',
  use: 'Change chapters with a bookmark that unfolds into a screen of pleated pages and parts to reveal the next scene.',
  find: {
    en: ['bookmark portal screen unfold', 'storybook chapter transition', 'accordion paper wipe', 'ribbon bookmark reveal'],
    zh: ['书签传送门', '折页展开转场', '章节切换', '丝带书签揭幕'],
  },
  events: ['scene.change', 'level.start'],
  timing: 'transition',
  duration,
  extent: 1,
  kind: 'transition',
  objects: ['bookmark'],
  params: {
    lead: { default: 0.19, min: 0.12, max: 0.26, about: 'Fraction of the transition reserved for the bookmark before the pages unfold.' },
    length: { default: 1.8, min: 1.35, max: 2.06, about: 'Reach of the bookmark down the screen in half heights.' },
    width: { default: 0.19, min: 0.13, max: 0.31, about: 'Half width of the bookmark on a square screen.' },
    notch: { default: 0.18, min: 0.09, max: 0.33, about: 'Depth of the V cut into the ribbon end.' },
    folds: { default: 4, min: 2, max: 7, about: 'Number of paper panels on each side of the bookmark.' },
    depth: { default: 0.26, min: 0.1, max: 0.44, about: 'Perspective lift of each alternating paper hinge.' },
    trim: { default: 0.036, min: 0.021, max: 0.053, about: 'Weight of the foil rules along the paper and silk edges.' },
  },
  variants: {
    illuminated: { about: 'Open a lavish manuscript with broad garnet silk and gold foil.', colors: ['#893546', '#341731', '#f4bc51', '#fff4cd'], params: { width: 0.29, trim: 0.05, folds: 3 }, speed: 0.8 },
    moonlit: { about: 'Use narrow silver pleats and a deep blue ribbon for a midnight chapter.', colors: ['#478bb6', '#18183d', '#afa8fc', '#e3ffff'], params: { folds: 7, width: 0.14, depth: 0.4, notch: 0.26 } },
    quickRead: { about: 'Skip ahead with two simple green leaves and an unadorned page edge.', colors: ['#56bc93', '#153e41', '#f1c880'], params: { folds: 2, lead: 0.12, length: 1.4 }, parts: { gilding: { off: true } }, speed: 1.35 },
  },
  build(fx) { unfold(fx, false); },
  reduced(fx) { unfold(fx, true); },
});
