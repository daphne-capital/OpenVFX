import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { umbrella } from '../../shapes/tumbling-umbrella.ts';

type Control = 'radius' | 'crown' | 'handle' | 'turns' | 'drift' | 'drops' | 'slant' | 'length';

function storm(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, crown, handle, turns, drift, drops, slant, length } = fx.p as Record<Control, number>;
    const phase = fx.rand.range(-0.42, 0.42);
    const gust = fx.rand.range(0.88, 1.12);
    const strength = Math.sqrt(fx.intensity);
    const swing = calm ? 0.18 : 1;
    const fall = calm ? 4 : 9.5;
    const g = fx.look.gravity;
    const span = keys([0, 0], [0.09, 0.75], [0.18, 1], [0.72, 1], [0.83, 0.88], [0.96, 0]);
    const tau = 2 * Math.PI;
    const roll = (u: number) => tau * u + 0.38 * Math.sin(tau * u + phase);
    const angle = (u: number) => phase + (calm ? 0.21 * Math.sin(tau * u) : -turns * roll(u));
    const gustX = drift * swing * gust;
    const gravity = Math.sign(g || 1);
    // Two sheets of driven rain. Launch at terminal speed, with drag balancing the pull.
    for (const near of [false, true]) {
      if (near) {
        fx.shape(umbrella, {
          name: 'umbrella', dur: fx.duration, color: 'primary', color2: 'secondary', color3: 'accent',
          size: u => radius * span(u) * (0.94 + 0.06 * Math.cos(2 * roll(u))) * strength,
          pos: u => [gustX * (2 * u - 1) + 0.018 * fx.look.wind * u * u,
            swing * (0.45 * Math.sin(roll(u) * 1.5 - 0.85) + g * (0.47 - 1.1 * u * u))],
          rot: angle, glow: 0,
          p: { crown, reach: handle, billow: u => swing * 0.085 * Math.sin(roll(u) * 3) },
        });
      }
      const v = near ? fall * 1.24 : fall;
      const life = (calm ? 0.74 : 0.5) / (near ? 1.24 : 1);
      const driftSpeed = v * slant;
      const coarse = fx.look.theme.pixel > 0;
      const width = coarse ? (near ? 0.035 : 0.024) : (near ? 0.069 : 0.054);
      const distance = life * v;
      fx.sprites({
        name: near ? 'rain' : 'farRain', sprite: 'spark',
        count: drops * fx.intensity * (near ? 0.24 : 0.76) * (coarse ? 0.44 : 1), emit: fx.duration - life - 0.12,
        life, from: { shape: 'box', w: 4.65, h: 0.52, at: [-distance * slant / 2, gravity * distance / 2] },
        dir: Math.atan2(-g, slant), spread: 0.018, speed: Math.hypot(v * g, driftSpeed), gravity: 1.15 * v, drag: 1.15,
        size: [width * 0.8, width * 1.3], aspect: [6 * length, 10 * length],
        sizeOver: keys([0, 0], [0.18, 0.85], [0.48, 1], [0.78, 0.9], [1, 0]),
        color: near ? ['core', 'primary', 'accent'] : ['secondary', 'accent', 'secondary'],
        alpha: near ? 0.85 : 0.56, glow: near ? 0.32 : 0.12,
      });
    }
    fx.sound('rain', { volume: 0.68 });
  };
}

export default defineEffect({
  id: 'weather.tumbling-umbrella',
  title: 'Tumbling umbrella in heavy rain',
  category: 'weather',
  use: 'Place at the middle of a gust that tears an open umbrella loose and rolls it through a downpour.',
  find: {
    en: ['tumbling canopy in heavy rain', 'umbrella blown away', 'spinning umbrella', 'windblown parasol', 'umbrella caught in a storm'],
    zh: ['暴雨中翻滚的雨伞', '大风吹走雨伞', '雨中旋转的伞', '狂风暴雨', '翻飞的伞面'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 2.4, extent: 3.2, extentMax: 4.2,
  kind: 'drops', objects: ['umbrella'], elemental: true,
  params: {
    radius: { default: 1.55, min: 1.1, max: 1.95, about: 'Half the span of the open umbrella before it turns.' },
    crown: { default: 0.7, min: 0.48, max: 0.84, about: 'Height of the curved canopy relative to its radius.' },
    handle: { default: 0.63, min: 0.4, max: 0.74, about: 'Length of the shaft down to its hooked grip.' },
    turns: { default: 1.42, min: 0.65, max: 2.4, about: 'Number of end-over-end rolls during the gust.' },
    drift: { default: 1.38, min: 0.45, max: 2.1, about: 'Horizontal distance the umbrella travels on either side of the gust centre.' },
    drops: { default: 480, min: 180, max: 740, about: 'Number of rain streaks split between the two sheets.' },
    slant: { default: 0.26, min: 0.04, max: 0.55, about: 'Sideways launch speed of the rain as a fraction of its fall speed.' },
    length: { default: 1, min: 0.58, max: 1.42, about: 'Length multiplier for the streaks of water.' },
  },
  variants: {
    squall: {
      about: 'A sudden gust sends a small umbrella cartwheeling through long, slanting sheets of rain.',
      params: { radius: 1.26, turns: 2.25, slant: 0.5, drops: 690, drift: 1.95, length: 1.3 }, speed: 1.24,
    },
    parasol: {
      about: 'A broad, shallow pink parasol turns slowly in a passing shower.',
      colors: ['#fa497d', '#86286a', '#ffce75'], params: { crown: 0.5, radius: 1.9, turns: 0.8, drops: 220, drift: 0.85 }, speed: 0.8,
    },
    nightRain: {
      about: 'A deep blue bell canopy rolls almost in place behind short silver drops.',
      colors: ['#3965d8', '#23337a', '#97eafa'], params: { crown: 0.83, drift: 0.52, length: 0.64, slant: 0.07, handle: 0.48 },
    },
  },
  build: storm(false), reduced: storm(true),
});
