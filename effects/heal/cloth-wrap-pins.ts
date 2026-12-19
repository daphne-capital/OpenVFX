import { defineEffect } from '../../core/index.ts';
import { claspShine, fasteningPin, foldedWrap } from '../../shapes/cloth-wrap-pins.ts';

function smooth(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'heal.cloth-wrap-pins',
  title: 'Pin a cloth wrap',
  category: 'heal',
  use: 'Play over a bandaged limb as safety pins catch the loose cloth and snap shut one at a time.',
  find: {
    en: ['pins fastening cloth wrap', 'secure a bandage', 'safety pins closing', 'pin fabric together', 'fasten gauze dressing'],
    zh: ['别针固定布条', '扣紧绷带', '安全别针扣合', '固定纱布', '用别针别住布料'],
  },
  events: ['pickup.health'],
  timing: 'once',
  duration: 1.6,
  extent: 1.65,
  extentMax: 2.1,
  kind: 'glints',
  objects: ['cloth', 'pins'],
  params: {
    count: { default: 2, min: 1, max: 3, about: 'Number of safety pins closing along the folded edge.' },
    span: { default: 1.53, min: 1.26, max: 1.93, about: 'Half span of the cloth before the ends curl under.' },
    height: { default: 0.58, min: 0.46, max: 0.72, about: 'Depth of the wrap relative to its span.' },
    length: { default: 0.51, min: 0.38, max: 0.62, about: 'Length of each safety pin relative to the cloth.' },
    wire: { default: 0.048, min: 0.034, max: 0.075, about: 'Thickness of the curved wire and its spring.' },
    slant: { default: 0.23, min: -0.38, max: 0.45, about: 'Slope of the overlapping fabric edge.' },
    closure: { default: 0.28, min: 0.16, max: 0.38, about: 'Seconds for each needle to swing into its clasp.' },
    glint: { default: 0.25, min: 0.14, max: 0.37, about: 'Size of the reflected star as each tab catches.' },
  },
  variants: {
    firstAid: { about: 'One broad pin secures a short cream dressing with red trim.', colors: ['#fff4d6', '#ae745b', '#d53049', '#ffffff'], params: { count: 1, length: 0.62, height: 0.46 }, speed: 1.2 },
    fieldKit: { about: 'Three stout pins close a tall olive field dressing.', colors: ['#b4bb77', '#384635', '#eac577', '#f6ffe8'], params: { count: 3, wire: 0.068, height: 0.71, length: 0.43, slant: -0.26 } },
    silk: { about: 'A long violet sash closes slowly with little gold flashes.', colors: ['#b58bff', '#522685', '#ffc457', '#fffadd'], params: { span: 1.86, height: 0.47, glint: 0.34, closure: 0.37 }, speed: 0.84 },
    bananaLeaf: { about: 'Two brass pins pull a deep green banana leaf snug around a parcel.', colors: ['#54a431', '#093a20', '#87bb43', '#fff4bc'], params: { span: 1.46, height: 0.72, slant: 0.44, length: 0.4, wire: 0.052, closure: 0.29, glint: 0.22 }, speed: 0.9 },
  },
  build(fx) {
    const { count, span, height, length, wire, slant, closure, glint } = fx.p as Record<
      'count' | 'span' | 'height' | 'length' | 'wire' | 'slant' | 'closure' | 'glint', number>;
    const n = Math.round(count);
    const duration = 1.6;
    const k = span * Math.sqrt(fx.intensity);
    const scale = (t: number) => k * smooth(t / 0.23) * (1 - smooth((t - 1.12) / 0.43));
    const tilt = fx.rand.range(-0.05, 0.05);
    const first = 0.25;
    const step = 0.45 / Math.max(1, n - 1);
    const tension = (t: number) => smooth((t - first) / closure);
    fx.shape(foldedWrap, {
      name: 'cloth', dur: duration, size: u => scale(u * duration),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { height, fold: slant, pull: u => -0.21 * (1 - smooth(u * duration / 0.42)), tension: u => tension(u * duration) },
    });
    for (let i = 0; i < n; i++) {
      const start = first + i * step;
      const at = start - 0.15;
      const lock = start + closure;
      const dur = duration - at;
      const row = n === 1 ? 0 : (n === 3 ? 0.54 : 0.39) * height * (1 - 2 * i / (n - 1));
      const x = slant * row + 0.05 * Math.sin(5.2 * row) + 0.035;
      const y = row - 0.085 + 0.035 * x;
      const angle = tilt - slant * 0.5 + (i % 2 ? 0.105 : -0.105);
      const size = length * (n === 3 ? 0.81 : 1);
      const time = (u: number) => at + u * dur;
      const land = (u: number) => smooth(u * dur / 0.21);
      const close = (u: number) => smooth((time(u) - start) / closure);
      fx.shape(fasteningPin, {
        name: 'pins', at, dur,
        size: u => scale(time(u)) * size * smooth(u * dur / 0.14),
        pos: u => [scale(time(u)) * (x - 0.23 * (1 - land(u))), scale(time(u)) * (y + 0.35 * (1 - land(u)))],
        rot: u => angle + 0.32 * (1 - land(u)),
        color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
        p: { wire, open: u => 1 - close(u), tuck: u => smooth((close(u) - 0.45) / 0.36) },
      });
      fx.shape(claspShine, {
        name: 'glints', at: lock - 0.055, dur: 0.245,
        pos: u => {
          const r = scale(lock - 0.055 + 0.245 * u);
          return [r * (x + 0.6 * size * Math.cos(angle)), r * (y + 0.6 * size * Math.sin(angle))];
        },
        size: u => k * glint * smooth(u / 0.26) * (1 - smooth((u - 0.26) / 0.74)),
        rot: u => angle + u * 0.52, color: 'core', color2: 'accent', glow: 0.6,
      });
      fx.sound('hit', { at: lock, volume: 0.23, pitch: 1.6 + i * 0.1 });
    }
  },
});
