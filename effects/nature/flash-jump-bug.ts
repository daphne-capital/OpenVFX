import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { lanternHopper } from '../../shapes/flash-jump-bug.ts';

const duration = 1.25;
const span = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));

function build(fx: Fx) {
  const { size, wait, reach, height, flare, rays, dust, wake } = fx.p as Record<
    'size' | 'wait' | 'reach' | 'height' | 'flare' | 'rays' | 'dust' | 'wake', number>;
  const calm = fx.reduced;
  const travel = calm ? 0.44 : 1;
  const body = size * fx.rand.range(0.97, 1.03) * Math.pow(fx.intensity, 0.2);
  const antenna = fx.rand.range(-0.046, 0.052);
  const launch = wait / duration;
  const flight = (u: number) => span(u, launch, 0.96);
  const crouch = (u: number) => ease.smooth(span(u, launch - 0.16, launch)) * (1 - ease.out(span(flight(u), 0, 0.1)));
  const scale = (u: number) => body * ease.outCubic(span(u, 0, 0.074)) * (1 - 0.26 * flight(u))
    * (1 - ease.smooth(span(flight(u), 0.63, 1)));
  const tall = (u: number) => scale(u) * (1 - 0.27 * crouch(u));
  const x = (s: number) => travel * reach * s * (1.23 - 0.23 * s);
  const y = (s: number) => travel * height * s * (3.24 - 2.62 * s);
  const shine = (u: number) => ease.out(span(u, launch - 0.178, launch - 0.11))
    * (1 - ease.smooth(span(u, launch - 0.11, launch - 0.009)));

  const contact = (u: number) => scale(u) * (1 - ease.out(span(flight(u), 0, 0.28)));
  fx.shape(disc, {
    name: 'shadow', dur: duration, pos: u => [x(flight(u)) * 0.45, 0],
    size: [u => 0.95 * contact(u), u => 0.1075 * contact(u)], color: 'secondary', color2: 'secondary',
    alpha: 0.55, glow: 0, p: { hole: -0.1, radius: 0.72, bloom: 0 },
  });

  // The lantern lights up while both feet are planted. The shell goes dark again just before the kick.
  const lamp = (u: number) => [-0.46 * scale(u), 0.44 * tall(u)] as const;
  const radius = (u: number) => flare * body * shine(u) * (calm ? 0.58 : 1);
  if (fx.look.edge > 0.2) {
    fx.shape(glow, { name: 'flash', dur: duration, pos: lamp, size: u => 1.27 * radius(u),
      color: 'primary', color2: 'core', glow: 0.82, alpha: 0.73, p: { power: 1.6 } });
  }
  fx.shape(burst, {
    name: 'flash', dur: duration, pos: lamp, size: radius, rot: fx.rand.angle(),
    color: 'accent', color2: 'core', glow: 0.65, p: { spikes: Math.round(rays), inner: 0.29, sharp: 1.92, jitter: 0.22 },
  });
  fx.sprites({
    name: 'dust', at: wait, sprite: 'mote', count: dust * fx.intensity,
    from: { shape: 'box', at: [-0.16 * body, 0.045], w: 0.56 * body, h: 0.08 }, life: [0.19, 0.44],
    speed: [1.25, 3.55], gravity: 6.3, dir: 2.16, spread: 1.58, drag: 1.45,
    size: [0.045, 0.09], sizeOver: u => 1 - u * u, color: ['accent', 'primary', 'secondary'], glow: 0.24,
  });
  // Sample earlier poses so that the streak follows the curved leap rather than cutting across it.
  fx.ribbon({
    name: 'wake', at: wait, dur: 0.96 * duration - wait, segments: 24,
    path: (s, u) => {
      const t = u - Math.min(u, wake) * (1 - s);
      const age = launch + t * (0.96 - launch);
      return [x(t) - 0.33 * scale(age), y(t) + 0.44 * tall(age)];
    },
    width: u => 0.19 * body * travel * ease.out(span(u, 0, 0.16)) * (1 - ease.smooth(span(u, 0.48, 0.96))),
    taper: s => s * (2 - s), color: ['secondary', 'primary', 'accent'], glow: 0.44,
  });
  fx.shape(lanternHopper, {
    name: 'bug', dur: duration, size: [scale, tall], pos: u => [x(flight(u)), y(flight(u)) + 0.47 * tall(u)],
    rot: u => travel * ease.out(span(flight(u), 0, 0.12)) * (0.72 - 1.29 * flight(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { kick: u => ease.out(span(flight(u), 0, 0.12)) * (1 - ease.smooth(span(flight(u), 0.27, 0.68))),
      curl: u => antenna + 0.07 * crouch(u) + 0.08 * flight(u), blink: u => shine(u) * (calm ? 0.32 : 0.88) },
  });
  fx.shape(disc, {
    name: 'flash', dur: duration, pos: lamp, size: u => radius(u) * 0.432,
    color: 'accent', color2: 'core', glow: 0.85, p: { hole: -0.1, radius: 0.6, bloom: 1.1 },
  });
  fx.signal('takeoff', wait);
  fx.sound('hit', { at: wait - 0.15, pitch: 1.93, volume: 0.17 });
  fx.sound('whoosh', { at: wait, pitch: 1.8, volume: 0.32 });
}

export default defineEffect({
  id: 'nature.flash-jump-bug', category: 'nature', title: 'Bug flashes then jumps away',
  use: 'Place at the feet of a startled beetle for a single warning flash followed by a spring to the right.',
  find: {
    en: ['bug flashes then jumps away', 'glowing beetle leaps away', 'startled firefly jump', 'single insect blinks and hops off'],
    zh: ['小虫闪一下就跳走', '甲虫发光后跃走', '萤火虫受惊跳开', '一只虫子闪光逃跑'],
  },
  events: ['charge.release'], kind: 'figure', objects: ['bug'], timing: 'once', duration,
  center: [0.74, 1.12], extent: 2.54, extentMax: 3.48,
  params: {
    size: { default: 1.02, min: 0.73, max: 1.23, about: 'Size of the beetle before it jumps.' },
    wait: { default: 0.47, min: 0.36, max: 0.66, about: 'Seconds spent on the ground before the kick.' },
    reach: { default: 2.87, min: 1.7, max: 3.63, about: 'Horizontal distance of the escaping leap.' },
    height: { default: 2.13, min: 1.23, max: 2.85, about: 'Height gained at the top of the leap.' },
    flare: { default: 1.12, min: 0.78, max: 1.36, about: 'Radius of the flash in beetle sizes.' },
    rays: { default: 8, min: 5, max: 13, about: 'Points of light around the lantern.' },
    dust: { default: 10, min: 4, max: 21, about: 'Grains kicked back at takeoff.' },
    wake: { default: 0.32, min: 0.13, max: 0.54, about: 'Fraction of the jump traced out behind the beetle.' },
  },
  variants: {
    flea: { about: 'A tiny quick jumper shoots nearly straight up with a short streak.',
      speed: 1.24, params: { size: 0.76, wait: 0.37, reach: 1.73, height: 2.79, wake: 0.16, dust: 5 } },
    firefly: { about: 'A green lantern blazes wide and leaves a long golden trace.',
      colors: ['#91eb65', '#17536b', '#ffeb69', '#fffeca'], params: { flare: 1.35, rays: 12, wake: 0.51, wait: 0.6 } },
    ladybird: { about: 'A broad red beetle makes a low bound with a puff of grit.',
      colors: ['#fa463e', '#312849', '#ffc765'], params: { size: 1.2, reach: 3.39, height: 1.29, dust: 19, rays: 5 } },
  },
  build, reduced: build,
});
