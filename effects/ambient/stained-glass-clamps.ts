import { defineEffect, ease } from '../../core/index.ts';
import { leadedSquare, screwClamp, seatGleam } from '../../shapes/stained-glass-clamps.ts';

const smooth = (x: number) => ease.smooth(Math.min(1, Math.max(0, x)));

export default defineEffect({
  id: 'ambient.stained-glass-clamps',
  title: 'Clamps tighten around stained glass',
  category: 'ambient',
  use: 'Centre on a stained glass panel when a crafting station grips the edges to secure the finished window.',
  find: {
    en: ['clamps tighten around stained glass', 'screw clamps gripping a glass pane', 'window vise closing', 'secure a leaded glass panel', 'crafting bench clamps lock in place'],
    zh: ['夹具收紧夹住彩色玻璃', '彩绘玻璃窗固定', '螺旋夹钳合拢', '工作台夹紧玻璃板'],
  },
  events: ['ui.confirm', 'achievement'],
  timing: 'once', duration: 2, extent: 2.8, extentMax: 3.85,
  kind: 'jolt', objects: ['glass'], elemental: true,
  params: {
    radius: { default: 1.25, min: 0.95, max: 1.48, about: 'Half-size of the window blank in units.' },
    points: { default: 8, min: 4, max: 12, about: 'Number of star points in the pane, rounded to opposite pairs.' },
    lead: { default: 0.018, min: 0.009, max: 0.03, about: 'Half the width of each lead seam in window radii.' },
    gap: { default: 0.42, min: 0.2, max: 0.61, about: 'Starting clearance of the clamps in window radii.' },
    jaw: { default: 0.68, min: 0.52, max: 0.79, about: 'Size of each screw assembly relative to the window.' },
    span: { default: 0.51, min: 0.34, max: 0.7, about: 'Half-span of each gripping pad in clamp units.' },
    lock: { default: 0.98, min: 0.72, max: 1.22, about: 'Seconds until the second pair of screws finishes tightening.' },
  },
  variants: {
    jewelBox: {
      about: 'Short clamps snap onto a small emerald and amber four-point inlay.',
      colors: ['#00bb99', '#2b4973', '#ffbd53', '#fffad9'], params: { radius: 0.97, jaw: 0.54, points: 4, lock: 0.73 },
    },
    cathedral: {
      about: 'Slow broad jaws secure a tall ruby and sapphire window with twelve rays.',
      colors: ['#d62c58', '#3438ac', '#ffd46a', '#fff6dd'], stretch: [0.83, 1.16], params: { points: 12, span: 0.68, lock: 1.2, lead: 0.012 },
    },
    heavyDuty: {
      about: 'Oversize steel screws travel farther to lock a thickly leaded six-point panel.',
      parts: { clamps: { colors: ['#90a6c0', '#31425c', '#edf4ff'] } }, params: { gap: 0.61, jaw: 0.79, span: 0.65, lead: 0.028, points: 6 },
    },
  },
  build(fx) {
    const { radius, points, lead, gap, jaw, span, lock } = fx.p as Record<'radius' | 'points' | 'lead' | 'gap' | 'jaw' | 'span' | 'lock', number>;
    const k = radius * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const grain = fx.rand.next() * 19;
    const travel = gap * (calm ? 0.32 : 1);
    const size = (u: number) => k * (1 - smooth((u - 0.765) / 0.205));
    fx.shape(leadedSquare, {
      name: 'glass', dur: 2, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { lead, points: 2 * Math.round(points / 2), grain,
        gleam: u => calm ? -2 : -1.5 + 3 * smooth((2 * u - lock + 0.11) / 0.51) },
    });

    // The collar advances first. The last fraction of the stroke is the screw
    // alone, with the T-handle turning edge-on and then broadside again.
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const seat = lock * (i % 2 === 0 ? 0.73 : 1);
      const phase = fx.rand.next() * 0.46;
      const arrive = (u: number) => smooth((2 * u / seat - 0.12) / 0.61);
      const twist = (u: number) => smooth((2 * u / seat - 0.62) / 0.38);
      const centre = (u: number) => size(u) * (0.95 + jaw * 0.29 + travel * (1 - arrive(u)));
      fx.shape(screwClamp, {
        name: 'clamps', dur: 2, pos: u => [dx * centre(u), dy * centre(u)], rot: angle,
        size: u => jaw * size(u), color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { span, feed: u => 0.155 * (1 - twist(u)), turn: u => phase + (calm ? 0.24 : Math.PI) * twist(u) },
      });
      const glint = k * jaw * (calm ? 0.22 : 0.46);
      const offset = k * jaw * span * (0.52 + 0.37 * fx.rand.next());
      fx.shape(seatGleam, {
        name: 'glints', at: seat - 0.055, dur: 0.31, rot: angle + 0.21,
        pos: [dx * 0.88 * k - dy * offset, dy * 0.88 * k + dx * offset],
        size: u => glint * smooth(u / 0.19) * (1 - smooth((u - 0.19) / 0.81)),
        color: 'core', color2: 'accent', glow: 0.42,
      });
    }
    fx.sound('hit', { at: lock * 0.73, volume: 0.33, pitch: 1.45 });
    fx.sound('hit', { at: lock, volume: 0.41, pitch: 1.12 });
    fx.signal('clamped', lock);
  },
});
