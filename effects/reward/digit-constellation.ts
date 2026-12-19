import { defineEffect, ease, keys } from '../../core/index.ts';
import { poleStar, skyDigit } from '../../shapes/digit-constellation.ts';

// Each entry pairs a place in the loose cloud with a socket on the star chart.
// The last index gives its parent, so extra stars can grow off the main figure.
const chart = [
  [-1.54, 0.14, -1.55, 0.91, 0],
  [-0.95, 1.12, -0.75, 0.64, 0],
  [-0.79, -0.75, -0.26, -0.09, 1],
  [0.03, 0.54, 0.38, 0.02, 2],
  [1.31, 1.09, 1.53, 0.4, 3],
  [1.52, -0.31, 1.24, -0.67, 4],
  [0.21, -1.16, 0.41, -1.02, 5],
  [-1.54, -1.22, -0.89, -1.15, 2],
  [0.35, 1.53, 0.56, 1.19, 3],
] as const;
const digits = [2, 7, 5, 8, 3, 6, 9, 0, 4] as const;
const unit = (v: number) => Math.min(1, Math.max(0, v));

export default defineEffect({
  id: 'reward.digit-constellation',
  title: 'Digit constellation',
  category: 'reward',
  use: 'Play over a solved number puzzle as floating digits turn into stars and trace a constellation.',
  find: {
    en: ['floating digits form linked stars', 'numbers turn into a constellation', 'connect the stars', 'celestial puzzle solved', 'score becomes a star chart'],
    zh: ['漂浮数字连成星座', '数字化作星星', '星星连线', '数字解谜成功', '星图点亮'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration: 2.6, extent: 2.1, extentMax: 2.65,
  kind: 'glyph', objects: [],
  params: {
    count: { default: 7, min: 6, max: 9, about: 'Number of floating digits that light up as stars.' },
    spread: { default: 1, min: 0.86, max: 1.26, about: 'Spacing of the numeral cloud and the finished constellation.' },
    digitSize: { default: 0.39, min: 0.29, max: 0.46, about: 'Half-height of the floating number tiles.' },
    hover: { default: 0.13, min: 0.04, max: 0.21, about: 'Amplitude of the bobbing motion before the numbers settle.' },
    gather: { default: 0.91, min: 0.67, max: 1.13, about: 'Seconds until the first numeral reaches its socket.' },
    starSize: { default: 0.34, min: 0.23, max: 0.43, about: 'Length of the rays on each star.' },
    width: { default: 0.047, min: 0.026, max: 0.086, about: 'Width of the lines traced between stars.' },
    waist: { default: 0.22, min: 0.15, max: 0.31, about: 'Fullness of the facets between the four rays.' },
  },
  variants: {
    cipher: { about: 'A short green code resolves quickly into a small six-star clue.', colors: ['#56ffcc', '#127faf', '#d1ff63'], params: { count: 6, gather: 0.7, digitSize: 0.45, spread: 0.92 }, speed: 1.32 },
    stargazer: { about: 'Nine fine stars fan out into a wide, slowly drawn violet sky chart.', colors: ['#ad9bff', '#6066eb', '#ff9bec'], params: { spread: 1.2, count: 9, width: 0.029, starSize: 0.26, gather: 1.1 }, speed: 0.86 },
    jackpot: { about: 'Chunky golden stars and bold links celebrate a winning combination.', colors: ['#ffb42b', '#ec5664', '#ffed78'], params: { waist: 0.31, starSize: 0.43, width: 0.08, hover: 0.2 } },
  },
  build(fx) {
    const { count, spread, digitSize, hover, gather, starSize, width, waist } = fx.p as Record<
      'count' | 'spread' | 'digitSize' | 'hover' | 'gather' | 'starSize' | 'width' | 'waist', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.15 : 1;
    // Keep hairlines continuous on an art-pixel grid without bulking up bold links.
    const lineWeight = k * (width + 0.016 * fx.look.solid + 0.005 * fx.look.theme.pixel);
    const offset = fx.rand.int(digits.length);
    const points = chart.slice(0, Math.round(count)).map(([sx, sy, x, y, parent], i) => ({
      x: (x + fx.rand.range(-0.045, 0.045)) * spread * k,
      y: (y + fx.rand.range(-0.05, 0.05)) * spread * k,
      sx: sx * spread * k, sy: sy * spread * k, parent,
      phase: fx.rand.angle(), arrive: gather + i * 0.079,
      end: 2.29 + i * 0.027,
    }));

    // Trace from the previous star just as the next numeral folds shut.
    for (let i = 1; i <= points.length; i++) {
      const close = i === points.length;
      const b = points[close ? 3 : i]!;
      const a = points[close ? Math.min(6, points.length - 1) : b.parent]!;
      const at = close ? points[points.length - 1]!.arrive + 0.06 : b.arrive - 0.04;
      const dur = Math.min(a.end, b.end) - at - 0.035;
      fx.ribbon({
        name: 'links', at, dur, segments: 6,
        path: s => [a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s],
        head: u => ease.out(unit(u * dur / 0.18)), tail: u => ease.inOut(unit(1 - (1 - u) * dur / 0.21)),
        width: u => lineWeight * (1 + 0.42 * (1 - u) ** 5) * unit((1 - u) * dur / 0.21),
        taper: () => 1, color: ['secondary', 'primary', 'accent'], glow: 0.44,
      });
    }
    const radiusFor = (i: number, phase: number) =>
      starSize * k * (i === 3 || i === 0 ? 1.18 : 0.92 + 0.1 * Math.sin(phase));
    points.forEach(({ sx, sy, x, y, arrive, phase, end }, i) => {
      const at = i * 0.024;
      const dur = arrive - at + 0.045;
      const tint = (['primary', 'accent', 'secondary'] as const)[i % 3]!;
      fx.shape(skyDigit, {
        name: 'digits', at, dur,
        pos: u => {
          const drift = motion * (1 - ease.smooth(unit((u - 0.35) / 0.55)));
          const sway = hover * k;
          return [x + drift * (sx - x + sway * 0.52 * Math.cos(5 * u + phase)),
            y + drift * (sy - y + sway * Math.sin(7 * u + phase))];
        },
        size: u => digitSize * k * ease.out(unit(u * dur / 0.18)) * ease.smooth(unit((1 - u) * dur / 0.19)),
        rot: u => motion * 0.09 * Math.sin(5 * u + phase) * (1 - u),
        color: tint, color2: i % 3 === 2 ? 'accent' : 'secondary', color3: 'core', glow: 0.35,
        p: { digit: digits[(i + offset) % digits.length]!, weight: 0.125 },
      });
      const life = end - arrive + 0.065;
      const gleam = keys([0, 0], [0.16, 1.21], [0.28, 0.95], [0.65, 1], [0.8, 0.92], [1, 0]);
      const radius = radiusFor(i, phase);
      fx.shape(poleStar, {
        name: 'stars', at: arrive - 0.065, dur: life, pos: [x, y],
        size: u => radius * gleam(u) * (1 + motion * 0.08 * Math.sin(12 * u + phase)),
        rot: u => 0.13 * Math.sin(phase) + motion * 0.55 * (1 - u) ** 5,
        color: i % 2 ? 'primary' : 'accent', color2: 'secondary', color3: 'core', glow: 0.46, p: { waist },
      });
    });
    points.forEach(({ x, y, arrive, phase }, i) => {
      const radius = radiusFor(i, phase);
      fx.sprites({
        name: 'stardust', at: arrive + 0.03, from: { shape: 'point', at: [x, y] },
        sprite: 'mote', count: 4 * fx.intensity, life: [0.28, 0.5], speed: [2.4 * radius * motion, 5 * radius * motion], drag: 2.2,
        size: [0.09 * radius, 0.19 * radius], sizeOver: keys([0, 0], [0.28, 1], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.65,
      });
    });
    fx.sound('pickup', { at: gather, volume: 0.55 });
    fx.sound('sparkle', { at: points[points.length - 1]!.arrive + 0.06, volume: 0.68 });
  },
});
