import { defineEffect } from '../../core/index.ts';
import { crossStitch } from '../../shapes/cross-stitch.ts';

export default defineEffect({
  id: 'ambient.cross-stitch-row',
  title: 'Cross-stitch embroidery',
  category: 'ambient',
  use: 'Center on a fabric patch or a crafting progress bar to sew a row of crosses one stitch at a time.',
  find: {
    en: ['embroidered crosses appear sequentially', 'cross stitch row', 'sew X marks one by one', 'needlework', 'twisted embroidery thread'],
    zh: ['十字绣逐个出现', '依次绣出叉形针脚', '刺绣线', '缝纫进度条'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 2.4,
  extent: 3.2,
  extentMax: 6.4,
  kind: 'trace',
  objects: [],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of crosses sewn from left to right.' },
    span: { default: 0.36, min: 0.28, max: 0.44, about: 'Half the distance between needle holes on opposite sides.' },
    gauge: { default: 0.32, min: 0.22, max: 0.4, about: 'Thickness of the thread relative to each cross.' },
    gap: { default: 0.31, min: 0.1, max: 0.76, about: 'Space left between adjacent pairs of holes.' },
    bow: { default: 0.34, min: -0.8, max: 0.8, about: 'Height of the middle of the seam above its ends.' },
    sewTime: { default: 1.48, min: 0.9, max: 1.78, about: 'Seconds to pull all the strands into place.' },
    twist: { default: 5, min: 2, max: 8, about: 'Number of twists catching light along each length of floss.' },
  },
  variants: {
    sampler: { about: 'Three chunky crimson crosses for a short hand-sewn label.', colors: ['#ed4258', '#881c43', '#ff8873'], params: { count: 3, span: 0.44, gauge: 0.34, bow: 0, sewTime: 1.04 } },
    hem: { about: 'A long straight border of closely spaced indigo stitches.', colors: ['#636bd8', '#29307d', '#90ceff'], params: { count: 7, gap: 0.1, bow: 0, gauge: 0.22, twist: 7 } },
    garland: { about: 'Widely spaced golden crosses dip in the middle like a festive garland.', colors: ['#ffbd29', '#b95322', '#fff191'], params: { count: 4, bow: -0.8, gap: 0.74, sewTime: 1.76 } },
  },
  build(fx) {
    const { span, gauge, gap, bow, sewTime, twist } = fx.p;
    const count = Math.round(fx.p.count);
    const pitch = span * (2 + 3.1 * gauge + gap);
    const radius = span * gauge;
    const box = (count - 1) * pitch * 0.5 + span + 1.9 * radius;
    const dur = 2.22;
    const p = {
      count, pitch: pitch / box, span: span / box, gauge: radius / box, bow: bow / box, twist,
      slack: 0.48 * span / box,
      sewn: (u: number) => count * u * dur / sewTime,
      release: (u: number) => (u * dur - 1.8) * count / (dur - 1.8),
    };
    const size = box * Math.sqrt(fx.intensity);
    fx.shape(crossStitch, { name: 'eyelets', size, dur, color: 'secondary', color2: 'primary', p: { ...p, pass: 0 } });
    fx.shape(crossStitch, { name: 'underThread', size, dur, color: 'primary', color2: 'secondary', color3: 'core', p: { ...p, pass: 1 } });
    fx.shape(crossStitch, { name: 'overThread', size, dur, color: 'accent', color2: 'secondary', color3: 'core', p: { ...p, pass: 2 } });
    for (let i = 0; i < count; i++) {
      fx.sound('click' as Parameters<typeof fx.sound>[0], { at: (i + 0.92) * sewTime / count, volume: 0.19, pitch: 0.86 + i * 0.055 });
    }
  },
});
