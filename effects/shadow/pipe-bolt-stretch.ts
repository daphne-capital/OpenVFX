import { defineEffect, ease } from '../../core/index.ts';
import { pipeLining, boltCast, capScrews } from '../../shapes/pipe-bolt-stretch.ts';

export default defineEffect({
  id: 'shadow.pipe-bolt-stretch', category: 'shadow', title: 'Bolt shadows lengthen inside a pipe',
  use: 'Place at the mouth of a service pipe as an inspection lamp passes the flange and throws long shadows down the bore.',
  find: {
    en: ['bolt shadows lengthen inside pipe', 'pipe flange bolts cast long shadows', 'inspection lamp down a metal tube', 'stretching bolt shadows in a conduit'],
    zh: ['管道内螺栓阴影拉长', '法兰螺丝投影', '检修灯照进管道', '金属管内壁长影'],
  },
  events: ['checkpoint'], timing: 'once', duration: 2.4, extent: 2.3, extentMax: 3.1,
  kind: 'shadow', objects: ['pipe', 'bolts'],
  params: {
    radius: { default: 2.2, min: 1.4, max: 3, about: 'Half-size of the pipe mouth in scene units.' },
    count: { default: 7, min: 4, max: 10, about: 'Number of hex heads around the collar.' },
    head: { default: 0.089, min: 0.063, max: 0.115, about: 'Radius of each head relative to the pipe.' },
    reach: { default: 0.46, min: 0.24, max: 0.53, about: 'Final length of a cast shadow in pipe radii.' },
    travel: { default: 0.62, min: 0.37, max: 0.74, about: 'Fraction of the play spent lowering the lamp.' },
    skew: { default: 0.18, min: -0.29, max: 0.29, about: 'Sideways slant of the light along the inner wall.' },
    depth: { default: 0.84, min: 0.5, max: 1, about: 'Darkness of the projected shadows.' },
  },
  variants: {
    drain: { about: 'Four broad heads throw short shadows inside a small drain.', params: { radius: 1.55, head: 0.115, count: 4, reach: 0.3 } },
    furnace: { about: 'A copper furnace duct catches a low light from the opposite side.', colors: ['#ec8238', '#682e30', '#ffca73', '#fff2c5'], params: { skew: -0.27, reach: 0.53, depth: 1 } },
    turbine: { about: 'A wide turbine collar casts a dense row of thin shadows in quick succession.', params: { count: 10, head: 0.068, radius: 2.8, travel: 0.42 }, speed: 1.2 },
  },
  build(fx) {
    const { radius, count, head, reach, travel, skew, depth } = fx.p as Record<'radius' | 'count' | 'head' | 'reach' | 'travel' | 'skew' | 'depth', number>;
    const angle = fx.rand.range(0, Math.PI * 2 / count);
    const lamp = fx.rand.range(0.45, 2.65);
    const calm = fx.reduced;
    const sweep = (u: number) => ease.smooth(Math.min(1, Math.max(0, (u - 0.055) / travel)));
    const advance = (u: number) => calm ? 0.54 + 0.22 * sweep(u) : sweep(u);
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * (1 - ease.smooth(Math.min(1, Math.max(0, (u - 0.78) / 0.16))));
    const alpha = (u: number) => ease.smooth(Math.min(1, u / 0.1)) * (1 - ease.smooth(Math.max(0, (u - 0.8) / 0.2)));
    const common = { size, alpha, dur: fx.duration, glow: 0 };
    const layout = { count: Math.round(count), angle, lamp, advance };
    fx.shape(pipeLining, { ...common, name: 'pipe', color: 'primary', color2: 'secondary', color3: 'accent', p: layout });
    fx.shape(boltCast, { ...common, name: 'shadows', color: fx.recoloured('shadows', true) ? 'primary' : 'dark',
      color2: 'secondary', color3: 'primary', p: { ...layout, head, reach, skew, depth } });
    fx.shape(capScrews, { ...common, name: 'bolts', color: 'accent', color2: 'secondary', color3: 'core', p: { ...layout, head } });
    fx.sound('hit', { at: fx.duration * 0.065, volume: 0.16, pitch: 0.64 });
  },
});
