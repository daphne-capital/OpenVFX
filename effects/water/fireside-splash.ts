import { defineEffect, ease, keys, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'water.fireside-splash',
  title: 'Fireside splash',
  category: 'water',
  kind: 'spray',
  objects: [],
  use: 'Place at the waterline to throw curling sheets of water up beside a small fire on the right bank.',
  find: {
    en: ['arcing water splashes near fire', 'water spray beside flames', 'campfire splash', 'droplets by a bonfire'],
    zh: ['火焰旁的弧形水花', '篝火边溅水', '火堆旁的水滴'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.2,
  extent: 2.25,
  extentMax: 2.95,
  center: [0, 0.88],
  params: {
    height: { default: 1.86, min: 1.15, max: 2.55, about: 'Height of the tallest water arc above the splash.' },
    reach: { default: 1.55, min: 1.05, max: 2, about: 'Distance to the far splashdown on the left.' },
    thickness: { default: 0.26, min: 0.16, max: 0.35, about: 'Thickness of the water sheets as they peel away.' },
    flight: { default: 0.66, min: 0.5, max: 0.8, about: 'Seconds the leading crest takes to reach the water again.' },
    count: { default: 23, min: 8, max: 42, about: 'Number of loose drops thrown up between the crests.' },
    fireHeight: { default: 1.28, min: 0.76, max: 1.8, about: 'Height of the central flame before it bends away.' },
    fireWidth: { default: 0.83, min: 0.53, max: 1.1, about: 'Width of the bank of flickering flames.' },
    ripple: { default: 0.52, min: 0.33, max: 0.78, about: 'Radius of the spreading rings where the water lands.' },
  },
  variants: {
    bonfire: { about: 'Tall broad flames tower over a low scatter of spray.', params: { fireHeight: 1.8, fireWidth: 1.1, height: 1.18, count: 13 } },
    breaker: { about: 'A heavy crest throws a dense shower over a little flame.', params: { height: 2.45, thickness: 0.29, count: 40, fireHeight: 0.82, flight: 0.79 } },
    moonlit: { about: 'Silver water catches violet firelight in a slow night splash.', colors: ['#53caff', '#3562ca', '#c081ff', '#f1ffff'], parts: { flames: { colors: ['#af60ff', '#ffb4eb', '#fff0fa'] } }, speed: 0.82 },
  },
  build(fx) {
    const p = fx.p;
    const calm = (fx as typeof fx & { reduced?: boolean }).reduced;
    const k = Math.sqrt(fx.intensity);
    const bank = 0.71 * p.reach + 0.43;
    const heat = fx.recoloured('flames');
    const phase = 0.7;
    const sway = calm ? 0.035 : 0.105;
    // A shared root holds the tongues together while the splash bends their tips away.
    const burn = keys([0, 0.25], [0.11, 1], [0.46, 0.94], [0.62, 0.72], [0.75, 0.88], [0.99, 0]);
    for (const [side, tall, wide, inner] of [[-0.29, 0.62, 0.41, 0], [0.28, 0.72, 0.44, 0], [0, 1, 0.66, 0], [0.02, 0.66, 0.43, 1], [-0.12, 0.36, 0.25, 2]] as const) {
      fx.ribbon({
        name: 'flames', dur: 1.12,
        path: (s, u) => {
          const flick = phase + side * 9 + u * (calm ? 3 : 18) - 5 * s;
          const lean = 0.29 * Math.sin(Math.PI * u) ** 4;
          const x = side * (0.7 + s) + s * (lean + sway * Math.sin(flick) * 1.8);
          return [bank + p.fireWidth * x * burn(u), p.fireHeight * tall * s * burn(u) * (1 + sway * Math.sin(flick + 1))];
        },
        width: u => p.fireWidth * wide * burn(u) * k,
        taper: s => (0.74 + 0.55 * Math.sin(4.2 * s)) * (1 - s ** 2),
        color: inner === 2 ? 'core' : inner ? (heat ? 'secondary' : 'gold') : (heat ? 'accent' : 'bad'),
        glow: 0.36,
      });
    }
    // Each crest sheds its root before the tip lands. The high edge is a narrower strand of foam.
    const arcs = [[-1, 0.72, 0.91, 0], [0.64, 1, 1, 0.035], [-0.45, 0.49, 0.72, 0.12], [0.4, 0.44, 0.75, 0.18]] as const;
    for (const [span, rise, time, start] of arcs) {
      const x = span * p.reach;
      const h = rise * p.height * (calm ? 0.72 : 1);
      const dur = time * p.flight;
      const width = p.thickness * time * k;
      const sweep = keys([0, 0.03], [0.16, 1.24], [0.52, 1.12], [0.84, 0.9], [1, 0]);
      for (const foam of [false, true]) {
        fx.ribbon({
          name: 'crests', at: start, dur,
          path: s => [x * s, 4 * h * s * (1 - s) + (foam ? width * 0.24 * Math.sin(Math.PI * s) : 0)],
          head: u => Math.min(1, u * 1.12), tail: u => u ** (calm ? 6 : 5),
          width: u => width * sweep(u) * (foam ? 0.29 : 1),
          taper: s => 0.84 + 0.24 * Math.cos(11 * s + span) + 0.15 * Math.sin(21 * s),
          color: foam ? 'core' : ['secondary', 'primary', 'primary', 'secondary'], glow: foam ? 0.34 : 0.05,
        });
      }
    }
    fx.sprites({
      name: 'droplets', sprite: 'mote', count: p.count * fx.intensity, emit: 0.17,
      dir: 1.62, spread: 0.33, speed: [3.35 * p.height / p.flight, 4.1 * p.height / p.flight],
      gravity: 8.6 * p.height / (p.flight * p.flight), life: [0.52 * p.flight, 0.78 * p.flight],
      size: [0.055, 0.104], aspect: [1.05, 1.5], sizeOver: keys([0, 0.3], [0.21, 1], [0.72, 0.9], [1, 0]),
      color: ['primary', 'accent', 'core'], glow: 0.26,
    });
    // Elliptical ripples flatten the impact into a waterline without drawing the bank itself.
    for (const [x, at, radius] of [[0, 0, 1.6], [-p.reach, p.flight * 0.85, 1], [0.64 * p.reach, p.flight * 0.96, 0.83]] as const) {
      const grow = ramp(0.12, p.ripple * radius, ease.outCubic);
      fx.ribbon({
        name: 'ripples', at, dur: at ? 0.33 : 0.55,
        path: (s, u) => [x + grow(u) * Math.cos(s * Math.PI * 2), grow(u) * 0.21 * Math.sin(s * Math.PI * 2)],
        width: u => 0.135 * k * (1 - u ** 1.5),
        color: ['secondary', 'primary', 'core', 'primary', 'secondary'], glow: 0.12,
      });
    }
    fx.feel({ shake: 0.055 });
    fx.sound('splash' as Parameters<typeof fx.sound>[0]);
  },
});
