import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { chalkDab } from '../../shapes/chalk-dab.ts';

// Trace the two legs without doubling the apex. The crossbar shares both end dots.
function lettering(steps: number, width: number, height: number) {
  const dots: [number, number][] = [];
  for (let i = -steps; i <= steps; i++) {
    dots.push([width * i / steps, height * (1 - 2 * Math.abs(i) / steps)]);
  }
  const row = Math.round(steps * 0.64) / steps;
  const spans = Math.max(3, Math.round(2 * width * row * steps / Math.hypot(width, height * 2)));
  for (let i = 1; i < spans; i++) dots.push([width * row * (2 * i / spans - 1), height * (1 - 2 * row)]);
  return dots;
}

export default defineEffect({
  id: 'text.chalk-dot-letter',
  title: 'Chalk dots forming a letter',
  category: 'text',
  use: 'Play at the centre of a lesson card or grade reveal as loose chalk specks gather into a dotted capital A.',
  find: {
    en: ['dusted chalk dots forming letter', 'chalk dust forming an A', 'dotted letter reveal', 'blackboard stipple', 'powder gathers into a letter'],
    zh: ['粉笔灰聚成字母', '点状字母A', '粉笔圆点显形', '黑板字母揭晓'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 2.2, extent: 2.65, extentMax: 3.5,
  kind: 'glyph', objects: [],
  params: {
    height: { default: 1.53, min: 1.15, max: 1.9, about: 'Half-height of the finished capital.' },
    width: { default: 1.23, min: 0.93, max: 1.6, about: 'Distance from the centre to each foot.' },
    steps: { default: 9, min: 7, max: 12, about: 'Number of dot intervals on each sloping stroke.' },
    pressure: { default: 1, min: 0.72, max: 1.23, about: 'Size of each impression relative to the spacing.' },
    scatter: { default: 1.1, min: 0.35, max: 1.55, about: 'Reach of the loose chalk before it gathers.' },
    gather: { default: 0.58, min: 0.28, max: 0.82, about: 'Seconds between the first dot landing and the crossbar closing.' },
    powder: { default: 7, min: 3, max: 13, about: 'Loose flecks shaken off each dot at contact.' },
    tooth: { default: 0.7, min: 0.18, max: 1, about: 'Roughness of the broken chalk edges and dry gaps.' },
  },
  variants: {
    schoolhouse: { about: 'A broad, firmly pressed letter in pale classroom chalk.', colors: ['#f6f3e4', '#a8c8c5', '#dbe5d6'], params: { width: 1.55, steps: 8, pressure: 1.18, tooth: 1 } },
    pinprick: { about: 'Closely spaced dots settle rapidly into a tall grade marker.', params: { steps: 12, height: 1.85, width: 1.4, pressure: 1, scatter: 0.5, gather: 0.31, powder: 4 }, speed: 1.25 },
    confetti: { about: 'Chunky pastel dots sweep in from farther away with a shower of crumbs.', colors: ['#ff98ae', '#7ec7ff', '#ffe88a'], params: { steps: 7, scatter: 1.5, gather: 0.8, powder: 13, height: 1.75 } },
  },
  build(fx) {
    const { height, width, steps, pressure, scatter, gather, powder, tooth } = fx.p as Record<
      'height' | 'width' | 'steps' | 'pressure' | 'scatter' | 'gather' | 'powder' | 'tooth', number>;
    const n = Math.round(steps);
    const dots = lettering(n, width, height);
    const spacing = Math.hypot(width, height * 2) / n;
    const radius = spacing * 0.55 * pressure * Math.pow(fx.intensity, 0.16);
    const grit = powder * fx.intensity * (fx.look.theme.pixel > 0 ? 0.38 : 1);
    const motion = fx.reduced ? 0.12 : 1;
    const flight = 0.47;
    const tips = dots.map(([x, y], i) => {
      const phase = i / (dots.length - 1);
      const angle = fx.rand.range(0, Math.PI * 2);
      const reach = motion * scatter * fx.rand.range(0.52, 1);
      const dx = reach * Math.cos(angle), dy = reach * Math.sin(angle);
      const start = phase * gather;
      const land = start + flight;
      const end = 1.91 + phase * 0.21 + fx.rand.range(-0.04, 0.04);
      // At the narrow crown the opposite leg is closer than the next dot on the same stroke.
      const crown = Math.abs(i - n) === 1 ? Math.min(1, 2.35 * width / (n * spacing)) : 1;
      const barSpacing = 2 * width * Math.round(n * 0.64) / (n * (dots.length - 2 * n));
      const bar = i > 2 * n ? Math.min(1, barSpacing / spacing) : 1;
      const r = radius * crown * bar * fx.rand.range(0.94, 1.05);
      const position = (t: number): [number, number] => {
        const f = ease.smooth(clamp01((t - start) / flight));
        const bow = 0.31 * Math.sin(Math.PI * f);
        return [x + dx * (1 - f) - dy * bow, y + dy * (1 - f) + dx * bow];
      };
      const size = (t: number) => {
        const press = ease.outBack(clamp01((t - start) / flight));
        return r * ease.out(clamp01(t / 0.2)) * (0.42 + 0.58 * press) * ease.smooth(clamp01((end - t) / 0.38));
      };
      return { x, y, r, land, position, size };
    });
    // Follow each cluster with a tight square and leave a margin around its outer grains.
    for (let i = 0; i < tips.length; i += 5) {
      const group = tips.slice(i, i + 5);
      const box = (u: number) => {
        const t = u * fx.duration;
        let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
        for (const tip of group) {
          const [x, y] = tip.position(t);
          const pad = tip.size(t) * 1.38;
          left = Math.min(left, x - pad);
          right = Math.max(right, x + pad);
          bottom = Math.min(bottom, y - pad);
          top = Math.max(top, y + pad);
        }
        return { x: (left + right) / 2, y: (bottom + top) / 2, half: Math.max(0.05, right - left, top - bottom) / 2 };
      };
      const p: Record<string, number | ((u: number) => number)> = { tooth };
      group.forEach((tip, j) => {
        p[`x${j}`] = u => (tip.position(u * fx.duration)[0] - box(u).x) / box(u).half;
        p[`y${j}`] = u => (tip.position(u * fx.duration)[1] - box(u).y) / box(u).half;
        p[`r${j}`] = u => tip.size(u * fx.duration) / box(u).half;
      });
      fx.shape(chalkDab, {
        name: 'dots', dur: fx.duration, color: 'primary', color2: 'accent', color3: 'secondary', p,
        pos: u => [box(u).x, box(u).y],
        size: u => group.some(tip => tip.size(u * fx.duration) > 0) ? box(u).half : 0,
      });
    }
    for (const [i, { x, y, r, land }] of tips.entries()) {
      const face = i % 4 === 1 ? 'accent' : i % 4 === 3 ? 'secondary' : 'primary';
      fx.sprites({
        name: 'powder', sprite: 'mote', from: { shape: 'disc', at: [x, y], r: r * 0.65 },
        at: land - 0.04, count: Math.ceil(grit), life: [0.34, 0.68],
        speed: [0.45 * motion, 1.6 * motion], gravity: 0.95 * motion, drag: 3.2,
        size: [r * 0.12, r * 0.34], sizeOver: fall(0.16), color: ['core', face, 'accent'],
      });
      fx.sprites({
        name: 'crumbs', sprite: 'shard', from: { shape: 'ring', at: [x, y], r: r * 0.83 },
        at: land, count: Math.ceil(0.52 * grit), life: [0.48, 0.84],
        speed: [0.04 * motion, 0.34 * motion], gravity: 0.33 * motion, drag: 3,
        rot: [-3, 3], size: [r * 0.09, r * 0.21], sizeOver: keys([0, 0.4], [0.15, 1], [0.58, 0.8], [1, 0]),
        color: ['accent', 'primary', 'secondary'],
      });
    }
    fx.sound('hit', { at: flight, volume: 0.12, pitch: 1.6 });
    fx.sound('hit', { at: flight + gather, volume: 0.16, pitch: 1.9 });
  },
});
