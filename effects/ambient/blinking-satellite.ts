import { defineEffect } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'ambient.blinking-satellite',
  title: 'Blinking satellite',
  category: 'ambient',
  use: 'Place at the midpoint of a night sky pass for a lone satellite blinking at regular intervals as it crosses.',
  find: {
    en: ['blinking satellite crossing night sky', 'satellite flyover', 'flashing pinpoint moving in a straight line', 'orbiting beacon', 'moving star without a tail'],
    zh: ['夜空中闪烁的卫星', '人造卫星过境', '匀速划过天空的光点', '没有拖尾的移动星光'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: 4,
  extent: 3.8,
  extentMax: 6,
  kind: 'sky',
  objects: [],
  params: {
    span: { default: 5.8, min: 3.5, max: 8, about: 'Horizontal distance covered in one pass.' },
    slope: { default: 0.28, min: -0.68, max: 0.68, about: 'Vertical travel per unit across the sky, negative for a descending pass.' },
    radius: { default: 0.21, min: 0.14, max: 0.28, about: 'Radius of the light at full brightness.' },
    blinks: { default: 5, min: 2, max: 8, about: 'Blink cycles across the full flight.' },
    duty: { default: 0.48, min: 0.32, max: 0.76, about: 'Fraction of each cycle that catches the light.' },
    halo: { default: 5.6, min: 3.5, max: 6.5, about: 'Reach of the halo in light radii.' },
    glint: { default: 2.6, min: 1.5, max: 3.6, about: 'Length of the four diffraction points in light radii.' },
  },
  variants: {
    polar: { about: 'A steep ice-blue ascent with slow, broad glints for a polar pass.', colors: ['#77caff', '#3959e0', '#c6faff'], params: { slope: 0.66, blinks: 3, duty: 0.7, glint: 3.5 } },
    distant: { about: 'A small, slow beacon skims a nearly level horizon.', speed: 0.72, params: { radius: 0.18, halo: 6.4, slope: 0.04, span: 4.6, glint: 1.6, blinks: 4 } },
    descending: { about: 'A warm navigation light blinks rapidly on a descending track.', colors: ['#ffb14c', '#e24d38', '#ffeb96'], params: { slope: -0.44, radius: 0.2, blinks: 7, duty: 0.38 } },
  },
  build(fx) {
    const { span, slope, radius, blinks, duty, halo, glint } = fx.p as Record<'span' | 'slope' | 'radius' | 'blinks' | 'duty' | 'halo' | 'glint', number>;
    const calm = fx.reduced;
    const distance = span * (calm ? 0.5 : 1);
    const height = fx.rand.range(-0.24, 0.24);
    const phase = fx.rand.range(-0.07, 0.07);
    const r = radius * Math.sqrt(fx.intensity);
    const pos = (u: number) => {
      const x = distance * (u - 0.5);
      return [x, height + x * slope] as const;
    };
    const edge = (u: number) => Math.min(1, u * 12, Math.max(0, (0.99 - u) * 13));
    // Distance from the nearest reflection peak, independent of the satellite's speed.
    const pulse = (u: number) => {
      const t = (u - 0.5) * blinks * (calm ? 0.5 : 1) + phase;
      const d = Math.abs(t - Math.round(t));
      const width = calm ? 0.48 : duty * 0.5;
      return 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, d / width));
    };
    const shine = (u: number) => calm ? 0.48 + 0.32 * pulse(u) : pulse(u);
    const size = (u: number) => r * edge(u) * (0.68 + 0.32 * shine(u));
    const flat = fx.look.solid > 0 || fx.look.theme.pixel > 0;
    const aura = (u: number) => halo * r * edge(u) * (0.66 + 0.34 * shine(u));
    if (flat) {
      fx.shape(disc, {
        name: 'halo', pos, dur: fx.duration, color: 'secondary', color2: 'accent',
        size: u => 0.9 * aura(u), p: { hole: -0.2, radius: 0.61, bloom: 0 },
      });
    } else {
      fx.shape(glow, {
        name: 'halo', pos, dur: fx.duration, color: 'secondary', color2: 'accent',
        size: aura, alpha: u => 0.52 + 0.46 * shine(u), glow: 0.75, p: { power: 1.65 },
      });
    }
    fx.shape(burst, {
      name: 'glint', pos, dur: fx.duration, color: 'accent', color2: 'core',
      size: u => glint * r * edge(u) * shine(u) * (flat ? 1.35 : 1), glow: 0.65,
      p: { spikes: 4, jitter: 0, sharp: flat ? 1.5 : 2.5, inner: 0.18 },
    });
    fx.shape(disc, {
      name: 'beacon', pos, dur: fx.duration, size: u => 1.4 * size(u), color: 'primary', color2: 'accent',
      alpha: u => 0.64 + 0.36 * shine(u), glow: 0.32, p: { hole: -0.2, radius: 0.61, bloom: 0 },
    });
    fx.shape(disc, {
      name: 'pinpoint', pos, dur: fx.duration, color: 'core', color2: 'core',
      size: u => size(u) * (0.46 + 0.32 * shine(u)), glow: 0.7, p: { hole: -0.2, radius: 0.6, bloom: 0 },
    });
    fx.sound('sparkle', { at: fx.duration * (0.5 - phase / (blinks * (calm ? 0.5 : 1))), volume: 0.09, pitch: 1.15 });
  },
});
