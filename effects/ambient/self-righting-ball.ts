import { defineEffect, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { tumblerShell } from '../../shapes/tumbler-shell.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function rocking(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, tilt, cycles, damping, belt, ballast, cap, strokes } = fx.p as Record<
      'radius' | 'tilt' | 'cycles' | 'damping' | 'belt' | 'ballast' | 'cap' | 'strokes', number>;
    const side = fx.rand.next() < 0.5 ? -1 : 1;
    const angle = side * tilt * (0.82 + 0.18 * fx.rand.next()) * (calm ? 0.22 : 1);
    const rate = TAU * (calm ? 0.8 : cycles * (0.94 + 0.12 * fx.rand.next()));
    const R = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => R * smooth((0.935 - u) / (calm ? 0.21 : 0.145));
    const decay = (u: number) => Math.exp(-damping * u) * smooth((0.82 - u) / 0.2);
    const lean = (u: number) => angle * Math.cos(rate * u) * decay(u);
    // Rolling without slip: the horizontal distance is the arc unwound at the foot.
    const x = (u: number) => size(u) * lean(u);
    const solid = { radius: 0.64, hole: -0.2, bloom: 0 };
    const padded = (u: number) => size(u) * 0.94 / solid.radius;
    fx.shape(disc, {
      name: 'shadow', pos: u => [x(u), 0], color: 'dark', p: solid,
      size: [u => padded(u) * (0.84 + 0.16 * Math.abs(lean(u))), u => padded(u) * 0.117],
      alpha: fx.look.solid > 0 ? 1 : 0.55,
    });
    // Paired curved ticks trail the receding shoulder, thinning out before the last rock.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < Math.round(strokes); i++) {
        const orbit = 1.16 + i * 0.17;
        const span = 0.96 - 0.16 * i;
        fx.ribbon({
          name: 'sway', segments: 14, color: i === 0 ? 'accent' : i === 1 ? 'secondary' : 'primary',
          dur: fx.duration * 0.82,
          path: (s, t) => {
            const u = t * 0.82;
            const a = (s - 0.5) * span + 0.24 - sign * lean(u) * 0.37;
            return [x(u) + sign * size(u) * orbit * Math.cos(a), size(u) * (1 + orbit * Math.sin(a))];
          },
          width: t => R * (calm ? 0.07 : 0.16) * (1 - i * 0.13) * Math.sqrt(decay(t * 0.82))
            * (0.73 + 0.27 * sign * side * Math.sin(rate * t * 0.82)),
          taper: s => Math.sin(Math.PI * s) ** 0.65,
        });
      }
    }
    const crownX = (u: number) => x(u) + size(u) * Math.sin(lean(u));
    const crownY = (u: number) => size(u) * (1 + Math.cos(lean(u)));
    fx.shape(disc, {
      name: 'crown', color: 'secondary', p: solid, pos: u => [crownX(u), crownY(u)],
      size: u => cap * padded(u),
    });
    fx.shape(disc, {
      name: 'crown', color: 'accent', p: solid, pos: u => [crownX(u), crownY(u)],
      size: u => cap * padded(u) * 0.76,
    });
    fx.shape(tumblerShell, {
      name: 'shell', color: 'primary', color2: 'secondary', color3: 'accent',
      size: u => size(u) / 0.82, pos: u => [x(u), size(u)], p: { lean, belt, ballast },
    });
    fx.shape(disc, {
      name: 'shine', color: 'core', p: solid, rot: 0.71,
      pos: u => [x(u) - 0.5 * size(u), 1.59 * size(u)],
      size: [u => padded(u) * 0.19, u => padded(u) * 0.075],
    });
    fx.sound('hit', { volume: 0.24, pitch: 1.35 });
  };
}

export default defineEffect({
  id: 'ambient.self-righting-ball',
  title: 'Self-righting ball',
  category: 'ambient',
  use: 'Place at the resting ground contact of a round toy or target that rocks back upright after a tap.',
  find: {
    en: ['round object wobbling upright', 'self righting ball', 'roly poly toy rocking back and forth', 'weighted tumbler wobble', 'round target settles upright'],
    zh: ['圆形物体摇晃后立稳', '不倒翁左右摇摆', '重心球自动回正', '圆球晃动复位'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.4,
  center: [0, 0.8], extent: 1.95, extentMax: 2.85,
  kind: 'jolt', objects: ['shell', 'crown', 'shine'],
  params: {
    radius: { default: 0.8, min: 0.55, max: 1, about: 'Radius of the round body in game units.' },
    tilt: { default: 0.98, min: 0.38, max: 1.25, about: 'Initial lean away from vertical in radians.' },
    cycles: { default: 3.5, min: 2, max: 4.6, about: 'Rocking cycles per play before damping is applied.' },
    damping: { default: 3.5, min: 2, max: 5.5, about: 'How quickly the counterweight arrests the rocking.' },
    belt: { default: 0.115, min: 0.055, max: 0.19, about: 'Half-width of the bright curved belt around the shell.' },
    ballast: { default: 0.17, min: 0.06, max: 0.38, about: 'Depth of the weighted cup seam below the equator.' },
    cap: { default: 0.24, min: 0.15, max: 0.35, about: 'Radius of the top button relative to the ball.' },
    strokes: { default: 2, min: 1, max: 3, about: 'Number of curved motion strokes on each side.' },
  },
  variants: {
    heavy: { about: 'A large brass weight rocks slowly and stops after a short swing.', colors: ['#edac46', '#653628', '#ffe69a'], params: { radius: 0.96, cycles: 2.2, damping: 5, ballast: 0.07, strokes: 1 } },
    springy: { about: 'A bright rubber toy swings wide with a long series of quick rebounds.', colors: ['#ef526a', '#592d83', '#ffd55a'], params: { tilt: 1.23, cycles: 4.5, damping: 2.2, cap: 0.33, strokes: 3 } },
    marble: { about: 'A small polished marble rolls gently back into balance without a top button.', colors: ['#60e1ce', '#21478c', '#dcffeb'], parts: { crown: { off: true } }, params: { radius: 0.6, tilt: 0.64, belt: 0.06, strokes: 1 } },
  },
  build: rocking(false),
  reduced: rocking(true),
});
