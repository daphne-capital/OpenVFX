import { defineEffect, ease, keys } from '../../core/index.ts';
import { starMasonry, starOpening } from '../../shapes/star-wall-holes.ts';

// The first cut is the point of impact; each subsequent cut has less area.
const cuts: readonly [number, number, number][] = [
  [0, 0, 1], [-1.08, 0.59, 0.64], [1.07, -0.39, 0.73],
  [0.91, 0.78, 0.5], [-0.86, -0.8, 0.46], [-1.55, -0.27, 0.35], [1.56, 0.33, 0.32],
];

export default defineEffect({
  id: 'light.star-wall-holes',
  title: 'Bright star holes on a wall',
  category: 'light',
  use: 'Place at the first breach in a wall as light breaks through a cluster of five-pointed holes.',
  find: {
    en: ['bright star holes on wall', 'star-shaped holes', 'light through brickwork', 'backlit star cutouts', 'starlight through a wall'],
    zh: ['墙上的明亮星形孔洞', '星形透光孔', '星光穿透砖墙', '五角星镂空'],
  },
  events: ['hit.heavy', 'hit.crit'],
  timing: 'once', duration: 1.8, extent: 2.25, extentMax: 3.1,
  kind: 'glow', objects: ['wall'], elemental: true,
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of star holes punched through the wall.' },
    radius: { default: 0.68, min: 0.43, max: 0.78, about: 'Tip radius of the central opening in units.' },
    spread: { default: 1, min: 0.88, max: 1.26, about: 'Spacing of the openings and span of the masonry.' },
    waist: { default: 0.44, min: 0.32, max: 0.56, about: 'Inner radius of each star as a fraction of its tips.' },
    depth: { default: 0.1, min: 0.035, max: 0.18, about: 'Offset of the back edge that reveals the thickness of the cut.' },
    stagger: { default: 0.075, min: 0.02, max: 0.12, about: 'Seconds between consecutive openings.' },
    reach: { default: 1.3, min: 0.34, max: 1.65, about: 'Length of the angled shafts of light in units.' },
    dust: { default: 5, min: 0, max: 10, about: 'Lit grains released per opening, 0 for none.' },
  },
  variants: {
    keyhole: {
      about: 'A pair of broad, deeply recessed openings for a heavy vault door.',
      params: { count: 2, radius: 0.78, waist: 0.54, depth: 0.18, reach: 0.44, dust: 2 },
    },
    constellation: {
      about: 'Seven fine blue stars open in sequence across a wide wall.',
      params: { count: 7, radius: 0.49, stagger: 0.11, spread: 1.17, waist: 0.36 },
      colors: ['#63ceff', '#5844b4', '#88faff', '#fcfffe'],
    },
    sunrise: {
      about: 'Warm, long rays spill through three holes in a dusty ruin.',
      params: { count: 3, reach: 1.55, dust: 10, stagger: 0.035 }, speed: 0.8,
      colors: ['#ffb135', '#933c40', '#ffe078', '#fffbd6'],
    },
  },
  build(fx) {
    const { count, radius, spread, waist, depth, stagger, reach, dust } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'waist' | 'depth' | 'stagger' | 'reach' | 'dust', number>;
    const k = Math.sqrt(fx.intensity);
    const span = k * spread;
    const flat = fx.look.solid > 0;
    fx.shape(starMasonry, {
      name: 'wall', size: [2.35 * span, 1.98 * span], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { grain: fx.rand.next(), tint: fx.recoloured('wall') ? 1 : 0,
        reveal: keys([0, 0], [0.13, 1], [0.72, 1], [0.84, 0.46], [0.89, 0]) },
      alpha: keys([0, 1], [0.88, 1], [0.9, 0]),
    });
    for (let i = 0; i < Math.round(count); i++) {
      const [x, y, weight] = cuts[i]!;
      const pos: [number, number] = [x * span, y * span];
      const r = radius * k * weight;
      const at = 0.06 + i * stagger;
      const dur = 1.48 - i * stagger - 0.025 * i;
      const rot = (fx.rand.next() - 0.5) * (i === 0 ? 0.32 : 0.86);
      const open = keys([0, 0], [0.15 / dur, 1], [0.71, 1], [0.97, 0]);
      const length = reach * k * Math.sqrt(weight) * (fx.reduced ? 0.54 : 1);
      fx.ribbon({
        name: 'rays', at: at + 0.055, dur: dur - 0.055,
        path: s => [pos[0] + 0.6 * s * length, pos[1] - 0.8 * s * length],
        head: u => ease.outCubic(Math.min(1, u * 3.2)),
        width: u => r * (flat ? 0.28 : 0.7) * open(u), taper: s => (1 - s) * (1 + 2 * s),
        color: ['core', 'accent', 'primary'], alpha: flat ? 1 : 0.5, glow: 0.8,
      });
      fx.shape(starOpening, {
        name: 'holes', at, dur, pos, rot, size: u => r / 0.76 * ease.out(open(u)),
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.22,
        p: { waist, depth, shine: keys([0, 0.35], [0.17, 1], [0.48, 0.76], [0.64, 0.97], [1, 0.18]) },
      });
    }
    // One veil of dust in the air in front of the wall, lit as the cuts open.
    const drift = reach * k * (fx.reduced ? 0.42 : 0.78);
    fx.sprites({
      name: 'dust', at: 0.16, count: dust * Math.round(count) * fx.intensity,
      emit: 0.3 + (Math.round(count) - 1) * stagger, life: [0.28, 0.52],
      sprite: 'mote', from: { shape: 'disc', r: span * 0.96 },
      dir: -0.93, spread: 1.2, speed: [0.46 * drift, 1.65 * drift], gravity: 0.54 * k, drag: 1.2,
      size: [0.039 * k, 0.077 * k], sizeOver: keys([0, 0.25], [0.23, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    fx.sound('hit', { at: 0.06, pitch: 1.35, volume: 0.48 });
  },
});
