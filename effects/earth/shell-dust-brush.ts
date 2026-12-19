import { defineEffect } from '../../core/index.ts';
import { dustingBrush, scallopValve, shellPowder } from '../../shapes/shell-dust-brush.ts';

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'earth.shell-dust-brush',
  title: 'Brushing dust off a shell',
  category: 'earth',
  use: 'Place at the centre of a dusty seashell when a collecting brush uncovers its pearly ribs.',
  find: {
    en: ['brush wiping dust off shell', 'clean a scallop shell', 'brush sand off a seashell', 'dusting a shell fossil', 'sweep grit from shell ridges'],
    zh: ['刷去贝壳上的灰尘', '清扫扇贝壳', '刷掉贝壳上的沙子', '清理贝壳化石'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 1.85,
  extent: 2.05, extentMax: 2.65, center: [0, 0.45],
  kind: 'sweep', objects: ['shell', 'brush'],
  params: {
    radius: { default: 1.2, min: 0.94, max: 1.43, about: 'Scale of the shell and the tool that fits it.' },
    ribs: { default: 9, min: 6, max: 13, about: 'Number of flutes across the scalloped lip.' },
    stroke: { default: 0.77, min: 0.56, max: 0.94, about: 'Seconds the bristles take to pass from lip to hinge.' },
    fan: { default: 0.84, min: 0.66, max: 0.92, about: 'Width of the splayed bristle tips.' },
    grain: { default: 12, min: 6, max: 21, about: 'Fineness of the powder resting between the ribs.' },
    count: { default: 42, min: 16, max: 76, about: 'Loose grains brushed off the shell.' },
    speed: { default: 1.8, min: 1, max: 2.6, about: 'Speed of grit kicked away by the bristles.' },
  },
  variants: {
    sandDollar: { about: 'A quick, wide sweep lifts heavy beach sand from a warm shell.', colors: ['#ef976b', '#884243', '#fcd98d'], params: { fan: 0.92, count: 72, speed: 2.52, grain: 7, stroke: 0.59 } },
    porcelain: { about: 'A narrow brush carefully dusts fine blue porcelain ridges.', colors: ['#7ddcf1', '#3b498c', '#f197a9'], params: { ribs: 13, fan: 0.69, stroke: 0.94, count: 18, grain: 19 } },
    fossil: { about: 'A small fossil with deep, widely spaced grooves sheds coarse ochre powder.', scale: 0.82, colors: ['#dfb26a', '#69473d', '#bc8057'], params: { ribs: 6, speed: 1.1, grain: 6, radius: 1.01 } },
  },
  build(fx) {
    const { radius, ribs, stroke, fan, grain, count, speed } = fx.p as Record<'radius' | 'ribs' | 'stroke' | 'fan' | 'grain' | 'count' | 'speed', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const start = 0.16;
    const pass = calm ? 0.95 : stroke;
    const offset = fx.rand.range(0.1, 8.5);
    const lean = fx.rand.range(-0.09, 0.09);
    const front = (t: number) => 0.91 - 1.86 * smooth(t);
    const scale = (u: number) => r * smooth(u / 0.09) * smooth((0.97 - u) / 0.21);
    fx.shape(scallopValve, {
      name: 'shell', size: scale, dur: fx.duration, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { ribs, lustre: u => calm ? -1 : 2.4 * smooth((u * fx.duration - start - pass + 0.04) / 0.46) - 0.28 },
    });
    fx.shape(shellPowder, {
      name: 'coating', size: scale, dur: fx.duration, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { ribs, grain, offset, edge: u => front((u * fx.duration - start) / pass) },
    });
    const brushSize = (u: number) => (calm ? 0.64 : 0.87) * r * smooth(u / 0.23) * smooth((1 - u) / 0.23);
    const drift = (u: number) => lean + (calm ? 0 : 0.2 * (u - 0.5));
    // Sample the same contact curve as the tool. The release line narrows toward the hinge.
    for (let i = 0; i < 8; i++) {
      const t = 0.21 + 0.08 * i;
      const y = front(t);
      const x = drift(t);
      const span = Math.min(fan * 0.84, 0.78 + y, 0.76 - y * y * 0.64);
      const at = start + pass * t;
      const kick = speed * (calm ? 0.34 : 1);
      fx.sprites({
        name: 'grit', at, emit: pass * 0.055, count: count * fx.intensity / 8,
        from: { shape: 'line', from: [r * (x - span), r * y], to: [r * (x + span), r * y] },
        sprite: 'mote', life: [0.21, 0.39], dir: -1.37, spread: 2.95, gravity: 4.8, drag: 1.9,
        speed: [0.6 * kick, 1.32 * kick], size: [r * 0.027, r * 0.061], sizeOver: u => 1 - smooth(u),
        color: ['core', 'accent', 'secondary'], glow: 0,
      });
      if (i < 7) {
        const side = i % 2 === 0 ? 1 : -1;
        fx.sprites({
          name: 'powder', at, count: 4 * fx.intensity, sprite: 'puff', life: [0.3, 0.49],
          from: { shape: 'point', at: [r * (x + side * span * 0.94), r * y] },
          dir: side > 0 ? -0.54 : Math.PI + 0.54, spread: 1.28, gravity: -1.6, drag: 2.6, speed: [0.58 * kick, 1.3 * kick],
          size: [0.065 * r, 0.132 * r], sizeOver: u => (0.8 + u) * (1 - smooth((u - 0.38) / 0.62)),
          color: ['accent', 'secondary'], alphaOver: u => 0.93 * (1 - u * u), glow: 0,
        });
      }
    }
    fx.shape(dustingBrush, {
      name: 'brush', at: start, dur: pass, size: brushSize,
      pos: u => [r * drift(u), r * front(u) + 0.72 * brushSize(u)],
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { width: fan, bend: u => -0.07 * Math.sin(Math.PI * u) },
    });
    fx.sound('sweep', { at: start + 0.12 * pass, volume: 0.38, pitch: 0.93 });
    fx.signal('clean', start + pass);
  },
});
