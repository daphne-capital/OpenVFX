import { defineEffect, keys } from '../../core/index.ts';
import { plasmaBasin, plasmaFoam, plasmaSheet, spillway } from '../../shapes/plasma-runoff.ts';

function cascade(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { width, height, thickness, bend, reach, pool, spray, pace } = fx.p as Record<'width' | 'height' | 'thickness' | 'bend' | 'reach' | 'pool' | 'spray' | 'pace', number>;
    const size = Math.max(height + 0.56, width * pool + 0.5, width + 0.92);
    const span = width / size;
    const rise = height / size;
    const radiance = fx.look.solid > 0 ? 0 : 0.6;
    const phase = (u: number) => calm ? 0.08 * Math.sin(2 * Math.PI * u) : u * Math.round(pace);
    const close = { size: keys([0, 1], [0.23, 0.86], [0.54, 0.36], [0.72, 0]) };
    fx.shape(spillway, {
      name: 'wall', size, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { span: (width + 0.57) / size, height: rise }, close,
    });
    fx.shape(plasmaBasin, {
      name: 'pool', size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.42,
      p: { span: span * pool, height: rise, phase, radiance }, close,
    });
    fx.shape(plasmaSheet, {
      name: 'plasma', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.36,
      p: { span, height: rise, gauge: thickness / size, twist: bend / size, reach, phase, radiance }, close,
    });
    fx.shape(plasmaFoam, {
      name: 'spatter', size, color: 'primary', color2: 'accent', glow: 0.82,
      p: { span, height: rise, phase, spray: spray / size * (calm ? 0.5 : 1) }, close,
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true });
  };
}

export default defineEffect({
  id: 'light.plasma-runoff',
  title: 'Glowing plasma pouring down a wall',
  category: 'light',
  use: 'Place at the centre of a leaking wall to send ribbons of hot plasma over the panels into a rippling pool.',
  find: {
    en: ['glowing plasma pouring down wall', 'luminous energy spill', 'reactor wall leak', 'liquid plasma cascade', 'neon runoff'],
    zh: ['发光等离子体沿墙流下', '反应堆泄漏', '流淌的能量瀑布', '霓虹液体溢出'],
  },
  events: ['water.splash'],
  timing: 'loop', duration: 2, release: 0.6, elemental: true,
  extent: 2.1, extentMax: 2.7, kind: 'liquid', objects: ['wall'],
  params: {
    width: { default: 0.91, min: 0.62, max: 1.2, about: 'Half the length of the seam feeding the streams.' },
    height: { default: 1.45, min: 1, max: 1.97, about: 'Half the height between the leaking seam and the pool.' },
    thickness: { default: 0.18, min: 0.105, max: 0.26, about: 'Radius of the flowing strands before they merge.' },
    bend: { default: 0.068, min: 0.018, max: 0.13, about: 'How far the plasma snakes sideways across a plate.' },
    reach: { default: 0.68, min: 0.35, max: 0.92, about: 'How far the two outer tongues hang down the wall.' },
    pool: { default: 1.37, min: 1.05, max: 1.66, about: 'Spread of the glowing puddle relative to the inlet.' },
    spray: { default: 0.37, min: 0.14, max: 0.61, about: 'Height of the splash crests where the streams meet the pool.' },
    pace: { default: 2, min: 1, max: 3, about: 'Whole pulses of liquid through the seam in each cycle.' },
  },
  variants: {
    meltdown: { about: 'A wide, fast curtain of molten fuel for a breached reactor.', colors: ['#ff661d', '#8c2844', '#ffbf28'], params: { width: 1.18, thickness: 0.255, reach: 0.9, pace: 3, spray: 0.56 } },
    trickle: { about: 'A slow narrow leak leaving short luminous fingers on the wall.', params: { width: 0.66, thickness: 0.11, reach: 0.38, spray: 0.19, pace: 1 }, speed: 0.7 },
    coolant: { about: 'A cold turquoise spill pooling across the base of a low conduit.', colors: ['#10dbcf', '#30369e', '#72ffab'], params: { height: 1.03, pool: 1.65, bend: 0.12, width: 1.08 } },
  },
  build: cascade(false),
  reduced: cascade(true),
});
