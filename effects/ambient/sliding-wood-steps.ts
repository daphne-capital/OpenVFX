import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { stairTimber } from '../../shapes/sliding-wood-steps.ts';

function smooth(t: number) {
  return ease.smooth(Math.max(0, Math.min(1, t)));
}

function assembly(calm: boolean) {
  return function build(fx: Fx) {
    const { count, run, rise, depth, travel, cadence, grain, chips } = fx.p as Record<
      'count' | 'run' | 'rise' | 'depth' | 'travel' | 'cadence' | 'grain' | 'chips', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const step = run * k, height = rise * k, back = depth * k;
    const span = n * step + back;
    const base = -(n * height + back * 0.54) / 2;
    const glide = 0.44;
    const last = glide + cadence;
    for (let i = 0; i < n; i++) {
      const rank = i / (n - 1);
      const at = cadence * rank;
      const length = (n - i) * step;
      const left = span / 2 - length;
      const bottom = base + i * height;
      const dx = (i % 2 === 0 ? 1 : -1) * travel * k * (calm ? 0.13 : 1) * fx.rand.range(0.85, 1);
      const dur = fx.duration - at;
      // Contract the assembled staircase towards its foot, keeping all the joints closed.
      const close = (u: number) => 1 - smooth((at + u * dur - 1.54) / 0.41);
      const size = (u: number) => smooth(u * dur / 0.105) * close(u);
      const offset = (u: number) => {
        const t = u * dur / glide;
        return dx * (1 - smooth(t) - 0.045 * Math.sin(Math.PI * smooth((t - 0.83) / 0.42)));
      };
      const width = length + back, thick = height + back * 0.54;
      fx.shape(stairTimber, {
        name: 'timbers', at, dur, glow: 0,
        pos: u => [(span / 2 - width / 2) * close(u) + offset(u), base + (i * height + thick / 2) * close(u)],
        size: [u => 0.54 * width * size(u), u => 0.54 * thick * size(u)],
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { span: length / height, depth: back / height, knot: fx.rand.range(0.25, 0.76),
          phase: fx.rand.angle(), grain, catchLight: u => 0.82 * (1 - smooth(Math.abs(u * dur - glide) / 0.14)) },
      });
      // The slip marks hug the trailing corner, then close up as the block seats.
      for (let j = 0; j < 2; j++) {
        const tail = dx > 0 ? span / 2 : left - back;
        const y = bottom + height * (0.24 + 0.41 * j) + (dx > 0 ? 0 : back * 0.54);
        fx.ribbon({
          name: 'skids', at: at + 0.105, dur: glide - 0.105, color: ['secondary', 'accent', 'core'], glow: 0.2,
          path: (s, u) => [tail + offset((0.105 + u * (glide - 0.105)) / dur) + dx * (1 - s) * (0.49 - j * 0.16) * Math.sin(Math.PI * u), y],
          width: u => height * 0.13 * Math.sin(Math.PI * u), taper: s => s, segments: 4,
        });
      }
      const contact = at + glide;
      const side = dx > 0 ? -1 : 1;
      const speed = (calm ? 0.34 : 1) * k;
      fx.sprites({
        name: 'sawdust', at: contact, count: chips * fx.intensity, sprite: 'shard',
        from: { shape: 'point', at: [side < 0 ? left - back * 0.84 : span / 2, bottom + (side < 0 ? back * 0.48 : 0.05 * height)] },
        life: [0.21, 0.36], dir: side < 0 ? 2.49 : 0.65, spread: 1.1,
        speed: [1.1 * speed, 2.85 * speed], drag: 3, gravity: 9 * speed, spin: [-8, 8],
        size: [0.052 * k, 0.092 * k], aspect: [1.1, 2.3], sizeOver: u => 1 - u * u,
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.05,
      });
      fx.sound('hit', { at: contact, volume: 0.26, pitch: 0.72 + rank * 0.52 });
    }
    fx.signal('assembled', last);
    fx.feel({ at: last, shake: 0.055 });
  };
}

export default defineEffect({
  id: 'ambient.sliding-wood-steps',
  title: 'Wood blocks sliding into steps',
  category: 'ambient',
  use: 'Play at the centre of a puzzle staircase when its wooden steps slide into place from opposite sides.',
  find: {
    en: ['wood blocks sliding into steps', 'wooden staircase assembling', 'sliding timber stairs', 'puzzle steps locking into place'],
    zh: ['木块滑动拼成台阶', '木质楼梯组装', '积木阶梯', '机关楼梯展开'],
  },
  events: ['spawn'],
  timing: 'once', duration: 2.06,
  extent: 3.45, extentMax: 4.85,
  kind: 'growth', objects: [],
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of stacked wooden steps.' },
    run: { default: 0.91, min: 0.7, max: 1.1, about: 'Horizontal run of each exposed tread.' },
    rise: { default: 0.64, min: 0.48, max: 0.87, about: 'Height of each wooden riser.' },
    depth: { default: 0.66, min: 0.42, max: 0.92, about: 'Projected depth of the sawn ends and top faces.' },
    travel: { default: 1.22, min: 0.55, max: 1.6, about: 'Sideways travel before the blocks lock together.' },
    cadence: { default: 0.72, min: 0.41, max: 0.93, about: 'Seconds between the first slide and the last.' },
    grain: { default: 1, min: 0.25, max: 1.55, about: 'Contrast of the growth rings, knots and flowing grain.' },
    chips: { default: 7, min: 3, max: 13, about: 'Loose wood chips knocked out by each landing.' },
  },
  variants: {
    oak: { about: 'Golden oak steps settle into a broad, shallow porch.', colors: ['#d48843', '#62311c', '#ffd985'], params: { count: 3, run: 1.1, rise: 0.5, depth: 0.9 } },
    walnut: { about: 'A steep flight of dark walnut stairs locks together one heavy tread at a time.', colors: ['#995337', '#462638', '#ebb27d'], params: { count: 5, rise: 0.82, run: 0.72, cadence: 0.92, grain: 1.42 }, speed: 0.84 },
    toy: { about: 'Small painted play blocks snap together in quick succession.', colors: ['#f05636', '#325294', '#ffda51'], scale: 0.78, speed: 1.24, params: { grain: 0.32, cadence: 0.43, travel: 0.79, chips: 3 } },
  },
  build: assembly(false),
  reduced: assembly(true),
});
