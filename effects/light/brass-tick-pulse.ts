import { defineEffect, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { brassMount, tickLens, tickStar } from '../../shapes/brass-tick-pulse.ts';

const duration = 2.1;

export default defineEffect({
  id: 'light.brass-tick-pulse',
  title: 'Ticking light pulse on brass',
  category: 'light',
  use: 'Centre this three-tick light on a clockwork switch to count down to its release.',
  find: {
    en: ['ticking light pulse on brass', 'clockwork indicator lamp', 'brass panel countdown', 'mechanical timer blink', 'jewel light ticking'],
    zh: ['黄铜面板上的滴答脉冲光', '机械计时指示灯', '发条倒计时', '宝石灯闪烁'],
  },
  events: ['attack.warning'],
  timing: 'once',
  duration,
  extent: 1.55,
  extentMax: 2.25,
  kind: 'glow',
  objects: ['plate', 'lens'],
  params: {
    radius: { default: 1.4, min: 0.85, max: 1.8, about: 'Half-width of the brass fitting and its light in world units.' },
    lens: { default: 0.32, min: 0.22, max: 0.4, about: 'Radius of the jewel relative to the plate.' },
    teeth: { default: 18, min: 8, max: 30, about: 'Number of notches around the bezel and facets in the glass.' },
    chamfer: { default: 0.22, min: 0.08, max: 0.41, about: 'How far the corners are cut back on the brass plate.' },
    interval: { default: 0.6, min: 0.46, max: 0.72, about: 'Seconds between successive ticks.' },
    decay: { default: 0.7, min: 0.4, max: 0.98, about: 'Fraction of each tick lit by the falling pulse.' },
    flare: { default: 0.76, min: 0.48, max: 1.08, about: 'Reach of the reflected rays and light spill.' },
  },
  variants: {
    alarm: { about: 'A red warning jewel beats quickly in a deeply clipped copper plate.', colors: ['#ff562c', '#84151b', '#ffa04e', '#fff7bb'], params: { interval: 0.47, chamfer: 0.4, lens: 0.39, decay: 0.52 } },
    marine: { about: 'A slow sea-green instrument light shines from a silver mount.', colors: ['#84ebce', '#075776', '#2abcc3', '#e2ffff'], params: { teeth: 10, interval: 0.71, decay: 0.95, flare: 0.58 } },
    pinlight: { about: 'A tiny amber pin flashes on a narrow beam for a miniature mechanism.', scale: 0.72, colors: ['#ffc644', '#9b4614', '#f68023', '#fffacf'], params: { lens: 0.23, flare: 1, teeth: 26, chamfer: 0.12 } },
  },
  build(fx) {
    const { radius, lens, teeth, chamfer, interval, decay, flare } = fx.p as Record<'radius' | 'lens' | 'teeth' | 'chamfer' | 'interval' | 'decay' | 'flare', number>;
    const span = radius * Math.sqrt(fx.intensity);
    const angle = 0.24 + fx.rand.next() * 1.1;
    const count = Math.round(teeth);
    const first = 0.17;
    const fit = keys([0, 0], [0.06, 1], [0.85, 1], [0.96, 0]);
    const size = (u: number) => span * fit(u);
    const phase = (u: number) => {
      const t = (u * duration - first) / interval;
      return t < 0 || t >= 3 ? 1 : Math.min(1, (t - Math.floor(t)) / decay);
    };
    const strike = (t: number) => Math.min(1, t / 0.11) * (1 - t) ** 2 * 1.24;
    const beat = (u: number) => strike(phase(u));
    const tinted = fx.recoloured('plate');
    fx.shape(brassMount, {
      name: 'plate', size, dur: duration, color: 'gold', color2: tinted ? 'secondary' : 'gold', color3: tinted ? 'accent' : 'gold', glow: 0,
      p: { seat: lens, cut: chamfer, angle, count, shine: u => Math.sin(Math.PI * phase(u)), wave: u => lens + 0.67 * phase(u) },
    });
    fx.shape(tickLens, {
      name: 'lens', size: u => size(u) * lens / 0.9, dur: duration,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.08,
      p: { beat, facets: count, phase: angle },
    });
    if (fx.look.solid > 0) {
      fx.shape(disc, {
        name: 'spill', size: u => size(u) * (0.09 + flare * 0.36 * beat(u)),
        dur: duration, color: 'accent', color2: 'primary', p: { radius: 0.88, hole: -0.1 },
      });
    } else {
      fx.shape(glow, {
        name: 'spill', size: u => size(u) * flare * (0.36 + 0.7 * Math.sqrt(beat(u))),
        dur: duration, color: 'accent', glow: 0.85, alpha: u => 0.15 + 0.68 * beat(u),
      });
    }
    fx.shape(tickStar, {
      name: 'glint', dur: duration, color: 'core', color2: 'primary', glow: 0.58,
      size: u => size(u) * flare * (0.14 + 0.9 * beat(u)), rot: (angle - 0.8) * 0.26,
      p: { waist: u => 0.09 + 0.07 * beat(u) },
    });
    for (let i = 0; i < 3; i++) {
      fx.sound('pop', { at: first + i * interval, volume: 0.24, pitch: i === 1 ? 1.55 : 1.85 });
    }
  },
});
