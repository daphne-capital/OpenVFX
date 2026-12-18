import { defineEffect, fall } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

const duration = 1.32;
const contact = 1.04;
const tau = Math.PI * 2;

// All bands reach the same contact frame, even when the return time changes.
function reach(t: number, turn: number, brake: number) {
  if (t < turn) return 1 - 0.93 * (1 - t / turn) ** brake;
  const back = Math.min(1, (t - turn) / (contact - turn));
  return 1 - back * (0.42 + 0.58 * back);
}

export default defineEffect({
  id: 'energy.snapback-rings',
  title: 'Snapback rings',
  category: 'energy',
  use: 'Play at the point of a heavy strike to stretch concentric rings almost to a standstill, then snap them back into a single spark.',
  find: {
    en: ['slowing rings snap back fast', 'decelerating rings', 'elastic ring recoil', 'concentric circles spring inward', 'slow expansion quick collapse', 'radial snapback'],
    zh: ['减速光环快速回弹', '同心圆急速收缩', '光圈先扩散后回缩', '弹性波纹', '能量环内爆'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration,
  extent: 2.82,
  extentMax: 3.81,
  kind: 'rings',
  objects: [],
  elemental: true,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of concentric bands that snap back together.' },
    radius: { default: 2, min: 1.3, max: 2.7, about: 'Distance to the outer rim at full extension.' },
    width: { default: 0.056, min: 0.034, max: 0.08, about: 'Thickness of the bands relative to the outer radius.' },
    brake: { default: 2.4, min: 1.5, max: 4, about: 'How sharply the outward motion slows near full extension.' },
    snap: { default: 0.21, min: 0.15, max: 0.32, about: 'Seconds for the return stroke after the rings slow down.' },
    twist: { default: 1.6, min: 0.4, max: 3.5, about: 'Radians the rim highlights wind up before unwinding.' },
    spokes: { default: 8, min: 4, max: 14, about: 'Number of inward speed lines on the return stroke.' },
  },
  variants: {
    quickDouble: { about: 'Two close-range bands snap shut for a fast follow-up hit.', speed: 1.45, params: { count: 2, radius: 1.4, width: 0.08, spokes: 5 } },
    timeTrap: { about: 'Five fine violet rings hang in the air before a sudden release.', colors: ['#ab86fa', '#653ec2', '#44fcff'], speed: 0.82, params: { count: 5, width: 0.038, brake: 3.8, radius: 2.6, snap: 0.15 } },
    molten: { about: 'Thick copper coils twist deep into a shower of gold streaks.', colors: ['#ff7832', '#c53143', '#ffcf39'], params: { twist: 3.4, width: 0.078, spokes: 14, snap: 0.31 } },
  },
  build(fx) {
    const { count, radius, width, brake, snap, twist, spokes } = fx.p as Record<'count' | 'radius' | 'width' | 'brake' | 'snap' | 'twist' | 'spokes', number>;
    const R = radius * Math.sqrt(fx.intensity);
    const turn = contact - snap;
    const phase = fx.rand.range(0, tau);
    const weight = width * (1.12 + 0.54 * fx.look.solid) + 0.24 * fx.look.outline * (1 - fx.look.solid);
    const n = Math.round(count);
    const lines = Math.round(spokes);
    const travel = (u: number) => reach(u * contact, turn, brake);

    for (let i = 0; i < n; i++) {
      const band = i / (n - 1);
      const r = R * (1 - 0.61 * band);
      const sign = i % 2 === 0 ? 1 : -1;
      const start = phase + i * 2.4;
      const color = i === 0 ? 'primary' : i === n - 1 ? 'accent' : 'secondary';
      fx.shape(ring, {
        name: i === 0 ? 'rim' : 'coils', dur: contact, color, color2: color, glow: 0.46,
        size: u => r * travel(u) / 0.71,
        p: { radius: 0.71, width: weight * R / r * 0.71 },
      });
      // Paired, tapering reflections make the braking and reversal visible on a round band.
      for (let side = 0; side < 2; side++) {
        fx.ribbon({
          name: 'highlights', dur: contact, color: [color, 'core'], glow: 0.72,
          path(s, u) {
            const k = travel(u);
            const a = start + side * Math.PI + sign * (twist * k + (s - 1) * 0.96);
            return [Math.cos(a) * r * k, Math.sin(a) * r * k];
          },
          width: u => R * width * 1.5 * travel(u), taper: s => Math.sin(Math.PI * s) ** 0.65,
        });
      }
    }

    for (let j = 0; j < lines; j++) {
      const a = phase + tau * (j + 0.24 * fx.rand.range(0, 1)) / lines;
      const span = fx.rand.range(0.62, 1);
      fx.ribbon({
        name: 'streaks', at: turn, dur: snap, color: ['secondary', 'accent', 'core'], glow: 0.8,
        path(s, u) {
          const k = reach(turn + u * snap, turn, brake);
          const d = R * span * (k + (0.63 - s) * 0.61 * Math.sin(Math.PI * u));
          return [d * Math.cos(a), d * Math.sin(a)];
        },
        width: u => R * weight * 1.25 * Math.sin(Math.PI * u), taper: s => (1 - s) ** 0.76,
      });
    }
    fx.sprites({
      name: 'sparks', at: contact - 0.02, sprite: 'spark', count: lines * fx.intensity,
      life: [0.14, 0.21], speed: [2.4 * R, 3.8 * R], drag: 6, size: [0.044 * R, 0.067 * R],
      aspect: [1.7, 3.2], sizeOver: fall(0.1), color: ['core', 'accent', 'primary'], glow: 0.85,
    });
    fx.feel({ at: contact, shake: 0.12 });
    fx.sound('hit', { at: contact });
  },
  reduced(fx) {
    const { radius, width } = fx.p as Record<'radius' | 'width', number>;
    const R = radius * Math.sqrt(fx.intensity) * (0.65 + 0.04 * fx.rand.range(0, 1));
    for (const [i, color] of (['primary', 'secondary', 'accent'] as const).entries()) {
      fx.shape(ring, {
        name: i === 0 ? 'rim' : 'coils', color, color2: color, dur: contact + 0.14,
        size: u => R * (1 - i * 0.24) * (0.88 + 0.12 * Math.sin(Math.PI * u)),
        p: { radius: 0.71, width: width * 1.3 }, alpha: fall(0.72), glow: 0.28,
      });
    }
    fx.sound('hit', { at: contact });
  },
});
