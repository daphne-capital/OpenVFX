import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { tallyLeaf } from '../../shapes/ui-leaf-swirl-counter.ts';

type Setting = 'total' | 'count' | 'radius' | 'leafSize' | 'turns' | 'digitSize' | 'trackWidth' | 'finish';
const duration = 2.2;

function buildCounter(calm: boolean) {
  return function build(fx: Fx<Setting>) {
    const { total, count, radius, leafSize, turns, digitSize, trackWidth, finish } = fx.p as Record<Setting, number>;
    const target = Math.round(total);
    const steps = Math.min(target, 12);
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * TAU;
    const appear = (u: number) => ease.outCubic(clamp01(u / 0.12));
    const close = (u: number) => ease.smooth(clamp01((0.96 - u) / 0.18));
    const envelope = (u: number) => appear(u) * close(u);
    const progress = (u: number) => clamp01((u - 0.06) / (finish - 0.06));
    const settle = (u: number) => Math.sin(Math.PI * clamp01((u - finish) / 0.16));
    const badge = (u: number) => k * envelope(u) * (1 + (calm ? 0 : 0.09) * settle(u));

    // The track closes at twelve o'clock on the same beat as the final digit.
    fx.shape(disc, {
      name: 'medallion', dur: duration, size: u => 0.85 * badge(u),
      color: fx.look.backdrop === 'light' ? 'secondary' : 'primary',
      color2: fx.look.backdrop === 'light' ? 'primary' : 'secondary',
      p: { radius: 0.89, hole: fx.look.backdrop === 'light' ? 0.69 : -0.2, bloom: 0.3 }, glow: 0,
    });
    fx.ribbon({
      name: 'progress', dur: duration, segments: 64, width: u => trackWidth * badge(u),
      path: (s, u) => [0.84 * badge(u) * Math.sin(TAU * s), 0.84 * badge(u) * Math.cos(TAU * s)],
      head: progress, taper: () => 1, alpha: close, color: ['primary', 'accent', 'core'], glow: 0.22,
    });

    // Stagger the arrival of the leaves and narrow the orbit as the count locks in.
    const blades = Math.min(10, Math.max(3, Math.round(count * k)));
    for (let i = 0; i < blades; i++) {
      const start = phase + TAU * (i + 0.28 * (fx.rand.next() - 0.5)) / blades;
      const flutter = TAU * fx.rand.next();
      const size = leafSize * k * (0.76 + 0.28 * fx.rand.next());
      const delay = 0.085 * fx.rand.next();
      const lane = 0.15 * (fx.rand.next() - 0.5);
      const angle = (u: number) => start - (calm ? 0.22 : turns * TAU) * (1 - (1 - u) ** 1.65);
      const orbit = (u: number) => {
        const drawIn = calm ? 1 : 0.48 + 0.52 * close(u);
        const sweep = calm ? 0 : 0.18 * (1 - progress(u)) + 0.075 * Math.sin(flutter + u * TAU * 2);
        return k * drawIn * (radius + lane + sweep);
      };
      const unfold = (u: number) => size * appear(u - delay) * close(u + delay);
      const fold = (u: number) => Math.sin(flutter + (calm ? 0.3 : 2.4) * TAU * u);
      fx.shape(tallyLeaf, {
        name: 'leaves', dur: duration,
        pos: u => [orbit(u) * Math.cos(angle(u)), orbit(u) * Math.sin(angle(u))],
        size: [unfold, u => unfold(u) * (0.87 + 0.25 * fold(u))],
        rot: u => angle(u) - Math.PI / 2 + 0.38 * fold(u),
        color: i % 2 ? 'secondary' : 'primary', color2: i % 2 ? 'primary' : 'accent', color3: 'core',
        p: { curl: u => 0.16 + 0.1 * fold(u) }, glow: 0.05,
      });
      if (i === 0 || i === Math.floor(blades / 2)) {
        fx.ribbon({
          name: 'breeze', dur: duration, segments: 18, width: u => 0.17 * unfold(u), alpha: u => close(u + delay),
          path: (s, u) => {
            const a = angle(u) + (1 - s) * (calm ? 0.36 : 0.85) + 0.13;
            const r = orbit(u) + (1 - s) * 0.13 * k;
            return [r * Math.cos(a), r * Math.sin(a)];
          },
          taper: s => Math.sin(Math.PI * s), color: ['secondary', 'primary', 'accent'], glow: 0.22,
        });
      }
    }

    // A short series of mutually exclusive text layers keeps the tally seekable.
    const beat = (finish - 0.06) / steps;
    for (let i = 0; i <= steps; i++) {
      const start = i === 0 ? 0 : 0.06 + i * beat;
      const end = i === steps ? 1 : 0.06 + (i + 1) * beat;
      fx.text({
        name: 'number', text: String(Math.round(target * i / steps)), at: duration * start, dur: duration * (end - start),
        color: fx.recoloured('number', true) ? 'primary' : 'core',
        size: u => digitSize * badge(start + u * (end - start)),
      });
    }
    fx.signal('counted', duration * finish);
    fx.sound('coin', { at: 0.1, volume: 0.32, pitch: 0.95 });
    fx.sound('coin', { at: 0.5 * duration * finish, volume: 0.36, pitch: 1.12 });
    fx.sound('sparkle', { at: duration * finish, volume: 0.56, pitch: 1.16 });
  };
}

export default defineEffect({
  id: 'ui.leaf-swirl-counter', title: 'Leaf swirl counter', category: 'ui',
  use: 'Place over a harvest reward or nature score to count up to the total as a wreath of leaves swirls around it.',
  find: {
    en: ['swirling leaves counting ui readout', 'leaf swirl counter', 'harvest tally', 'nature score count up', 'orbiting leaves progress dial'],
    zh: ['旋转树叶计数器', '树叶环绕数字', '收获计分', '自然积分递增', '叶片旋风进度环'],
  },
  events: ['score.gain', 'ui.confirm'], kind: 'hud', objects: [], needs: ['text'],
  timing: 'once', duration, extent: 2.05, extentMax: 2.5,
  params: {
    total: { default: 24, min: 3, max: 99, about: 'Whole number shown when the tally finishes.' },
    count: { default: 8, min: 4, max: 10, about: 'Number of leaves around the dial at normal intensity.' },
    radius: { default: 1.29, min: 1.18, max: 1.62, about: 'Radius of the settled wreath.' },
    leafSize: { default: 0.47, min: 0.3, max: 0.57, about: 'Half-length of each leaf before flutter.' },
    turns: { default: 1.15, min: 0.45, max: 1.85, about: 'Revolutions of the wreath before it disappears.' },
    digitSize: { default: 0.78, min: 0.55, max: 0.92, about: 'Height of the digits in the central dial.' },
    trackWidth: { default: 0.09, min: 0.05, max: 0.16, about: 'Thickness of the filling progress arc.' },
    finish: { default: 0.62, min: 0.42, max: 0.72, about: 'Fraction of the play when the total is reached.' },
  },
  variants: {
    autumn: { about: 'A full wreath of copper and gold for a large harvest.', colors: ['#e97029', '#913623', '#ffc34a', '#fff4ca'], params: { count: 10, radius: 1.5, turns: 1.55 } },
    sprout: { about: 'Four fresh green leaves spin up a small pickup tally.', colors: ['#35b169', '#175748', '#b7ed65', '#f9ffce'], scale: 0.82, params: { count: 4, total: 5, leafSize: 0.48, finish: 0.48 } },
    moonlit: { about: 'A quiet silver-blue wreath with no wind trails for end-of-round scores.', colors: ['#648ad4', '#302e68', '#80e9ef', '#fffaff'], parts: { breeze: { off: true } }, params: { turns: 0.48, trackWidth: 0.15, count: 6 }, speed: 0.78 },
  },
  build: buildCounter(false), reduced: buildCounter(true),
});
