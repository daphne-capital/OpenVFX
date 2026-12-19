import { defineEffect, keys } from '../../core/index.ts';
import { loomRails, loomWeave, loomCowries, loomGlints } from '../../shapes/shell-bead-loom.ts';

export default defineEffect({
  id: 'light.shell-bead-loom',
  title: 'Glinting shell beads on a loom',
  category: 'light', kind: 'glints',
  objects: ['frame', 'threads', 'shells'],
  use: 'Centre on a bead loom at a crafting station to send a ripple of light across the newly threaded cowries.',
  find: {
    en: ['glinting shell beads on loom', 'cowrie shell beadwork', 'shimmering mother of pearl', 'woven seashell bracelet', 'bead loom sparkle'],
    zh: ['织机上闪光的贝壳珠', '贝壳串珠', '珍珠母贝闪光', '编织贝壳手链'],
  },
  events: ['objective'],
  timing: 'loop', duration: 2, release: .48, elemental: true,
  extent: 1.95, extentMax: 2.52,
  params: {
    radius: { default: 1.95, min: 1.3, max: 2.52, about: 'Half span of the loom including its projecting roller ends.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of cowries held between the warp threads.' },
    bead: { default: .86, min: .6, max: .98, about: 'Fraction of the gap between threads filled by each shell.' },
    dip: { default: .18, min: .03, max: .31, about: 'Depth of the bow in the row of threaded shells.' },
    thread: { default: .014, min: .01, max: .022, about: 'Thickness of warp and weft relative to the frame.' },
    glint: { default: 1.45, min: .72, max: 2.1, about: 'Length of the light rays in shell widths.' },
    linger: { default: .36, min: .19, max: .6, about: 'Seconds each shell catches the passing light.' },
  },
  variants: {
    coral: {
      about: 'Three broad pink cowries catch a slow wash of light on a coral bracelet.',
      colors: ['#ff9776', '#752348', '#ffdb97', '#fff6e7'], speed: .72,
      params: { count: 3, bead: .96, dip: .06, linger: .57 },
    },
    lagoon: {
      about: 'A fine line of green shells glitters in quick succession over blue thread.',
      colors: ['#50e1b7', '#145582', '#8de7ff', '#efffff'], speed: 1.32,
      params: { count: 7, bead: .78, dip: .3, thread: .011, linger: .21 },
    },
    bridal: {
      about: 'Golden starbursts play over pearl beads on a frameless woven band.',
      colors: ['#f1bd58', '#865136', '#ffd998', '#fffdf5'], parts: { frame: { off: true } },
      params: { count: 4, dip: .12, glint: 2.04, thread: .019 },
    },
  },
  build(fx) {
    const { radius, count, bead, dip, thread, glint, linger } = fx.p as Record<
      'radius' | 'count' | 'bead' | 'dip' | 'thread' | 'glint' | 'linger', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [.18, .94], [.7, .08], [.85, 0], [1, 0]) };
    const n = Math.round(count);
    const phase = fx.rand.range(0, 6.28);
    const loom = { size, close, glow: 0 };
    const reflection = { n, bead, dip, phase, linger, calm: fx.reduced ? 1 : 0 };
    fx.shape(loomRails, { ...loom, name: 'frame', color: 'secondary', color2: 'primary', color3: 'accent' });
    fx.shape(loomWeave, { ...loom, name: 'threads', color: 'accent', color2: 'secondary', color3: 'primary',
      p: { n, thread, dip } });
    fx.shape(loomCowries, { ...loom, name: 'shells', color: 'primary', color2: 'secondary', color3: 'core', p: reflection });
    fx.shape(loomGlints, { size, close, name: 'glints', color: 'primary', color2: 'accent', color3: 'core',
      glow: .55, p: { ...reflection, glint } });
    fx.sound('chime', { volume: .32 });
  },
});
