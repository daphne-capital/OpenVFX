import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { kickflipBoard } from '../../shapes/kickflip-board.ts';
import { burst } from '../../shapes/basic.ts';

type Controls = 'radius' | 'height' | 'pitch' | 'flipTime' | 'wheel' | 'kick' | 'width' | 'hang' | 'count';

function flight(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { radius, height, pitch, flipTime, wheel, kick, width, hang, count } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const span = radius * (0.8 + 0.2 * k);
    const drift = fx.rand.range(0.18, 0.38);
    const lean = fx.rand.range(-0.06, 0.06);
    const dur = fx.duration;
    const size = keys([0, 0], [0.085, 1], [0.17, 1.035], [0.25, 1], [0.73, 1], [0.8, 0.9], [0.94, 0]);
    const climb = (u: number) => {
      const t = Math.min(1, Math.max(0, (u - 0.055) / 0.8));
      return t * (2 - t);
    };
    const center = (u: number): [number, number] => {
      const t = climb(u);
      return [drift * t * t, 0.24 + height * (calm ? 0.3 + 0.35 * t : t)];
    };
    const tilt = (u: number) => {
      const t = Math.min(1, u / 0.82);
      return lean + pitch * (calm ? 0.24 : Math.sin(2 * Math.PI * t) * (1 - 0.55 * t) + 0.14);
    };
    const roll = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.105) / flipTime));
      return -0.28 + (calm ? 0.48 * Math.sin(t * Math.PI) : Math.PI * 2 * t * t * (3 - 2 * t));
    };

    // Scatter grit from the tail contact, behind the direction of takeoff.
    const pop = 0.085;
    const [px, py] = center(pop);
    const a = tilt(pop);
    const tail = 0.87 * span;
    const force = calm ? 0.36 : 1;
    fx.sprites({
      name: 'popSparks', at: dur * pop, emit: 0.045, count: count * fx.intensity, sprite: 'spark',
      from: { shape: 'point', at: [px - tail * Math.cos(a), py - tail * Math.sin(a) + kick * span] },
      dir: 2.12, spread: 2.36, speed: [1.2 * force, 4.5 * force], drag: 4.8, gravity: 6.8,
      life: [0.16, 0.36], size: [0.028, 0.058], aspect: [1.4, 3.4], sizeOver: u => (1 - u) ** 1.4,
      color: ['core', 'accent', 'primary'], glow: 0.66,
    });

    // Sample the two truck paths at successively older poses, not the current centre line.
    const trailEnd = 0.88;
    const wake = keys([0, 0], [0.09, 0], [0.24, 1], [0.54, 0.95], [0.78, 0.55], [trailEnd, 0]);
    for (const side of [-1, 1]) {
      const path = (s: number, age: number): [number, number] => {
        const u = age * trailEnd;
        const t = u - (1 - s) * Math.min(hang, Math.max(0, u - 0.09));
        const [x, y] = center(t);
        const a = tilt(t);
        const arm = side * 0.566 * span * size(t);
        const dip = -0.13 * Math.cos(roll(t)) * span * size(t);
        return [x + arm * Math.cos(a) - dip * Math.sin(a), y + arm * Math.sin(a) + dip * Math.cos(a)];
      };
      const band = { name: 'wheelTrails', dur: dur * trailEnd, path, head: 1, tail: 0, segments: 30,
        taper: (s: number) => s ** 0.62, alpha: (u: number) => Math.min(1, (1 - u) * 7) };
      const weight = width * k * (calm ? 0.74 : 1.35);
      fx.ribbon({ ...band, width: u => weight * wake(u * trailEnd), color: ['secondary', 'primary', 'primary'], glow: 0.18 });
      fx.ribbon({ ...band, width: u => 0.52 * weight * wake(u * trailEnd), color: ['primary', 'accent', 'core'], glow: 0.58 });
    }
    fx.shape(kickflipBoard, {
      name: 'board', dur, pos: center, size: u => span * size(u), rot: tilt, color: 'primary',
      color2: 'secondary', color3: 'accent', p: { roll, kick, wheel }, glow: 0.03,
    });

    // Catch the raised nose just as the grip comes back into view.
    const catchAt = 0.085 + flipTime * 0.94;
    const glint = (u: number) => Math.sin(Math.PI * Math.sqrt(u));
    fx.shape(burst, {
      name: 'noseGlint', at: dur * catchAt, dur: 0.19, size: u => span * 0.29 * glint(u),
      pos: u => {
        const t = catchAt + u * 0.19 / dur;
        const [x, y] = center(t);
        const a = tilt(t);
        return [x + size(t) * span * (0.88 * Math.cos(a) - kick * Math.sin(a)),
          y + size(t) * span * (0.88 * Math.sin(a) + kick * Math.cos(a))];
      },
      rot: u => lean + 0.38 * u, color: 'core', color2: 'accent', glow: 0.8,
      p: { spikes: 4, inner: 0.16, sharp: 2.4, radius: 0.9, jitter: 0 },
    });
    fx.sound('hit', { at: dur * pop, volume: 0.52, pitch: 1.38 });
    fx.sound('hit', { at: dur * catchAt, volume: 0.26, pitch: 1.85 });
    fx.feel({ shake: 0.055 });
  };
}

export default defineEffect({
  id: 'trail.skateboard-kickflip', title: 'Skateboard kickflip', category: 'trail',
  use: 'Play at the launch point when a skateboard pops up, flips along its length and leaves twin wheel trails.',
  find: {
    en: ['flipping skateboard rising with trail', 'skateboard kickflip', 'skate trick jump', 'board flip with wheel streaks'],
    zh: ['滑板翻转上升拖尾', '滑板尖翻', '滑板腾空特技', '滑板轮光轨'],
  },
  events: ['jump'], timing: 'once', duration: 1.18, extent: 2.8, extentMax: 3.9, center: [0, 1.4],
  kind: 'trail', objects: ['board'], elemental: true,
  params: {
    radius: { default: 1.29, min: 0.92, max: 1.58, about: 'Half length of the board and spacing of the wheel trails.' },
    height: { default: 2.35, min: 1.54, max: 3.05, about: 'Height gained between takeoff and the catch.' },
    pitch: { default: 0.63, min: 0.22, max: 0.96, about: 'Pitch of the nose in radians as the tail pops.' },
    flipTime: { default: 0.56, min: 0.39, max: 0.66, about: 'Fraction of the jump spent rolling the board over.' },
    wheel: { default: 0.096, min: 0.075, max: 0.133, about: 'Wheel radius relative to the half length.' },
    kick: { default: 0.118, min: 0.06, max: 0.2, about: 'Upturn of the nose and tail relative to the half length.' },
    width: { default: 0.155, min: 0.072, max: 0.27, about: 'Width of each streak tracing the trucks.' },
    hang: { default: 0.36, min: 0.18, max: 0.54, about: 'Fraction of the jump remembered in the trails.' },
    count: { default: 14, min: 5, max: 27, about: 'Number of sparks kicked out at takeoff.' },
  },
  variants: {
    street: { about: 'A low quick street flick with short pencil trails.', speed: 1.23,
      params: { height: 1.62, hang: 0.2, width: 0.08, count: 6, flipTime: 0.42 } },
    vert: { about: 'A high ramp launch with a steep nose and long fiery tracks.', colors: ['#ff6933', '#ac2265', '#ffde56'],
      params: { height: 2.94, pitch: 0.92, hang: 0.5, width: 0.235, count: 24 } },
    cruiser: { about: 'A broad slow roll on big wheels with a cool turquoise deck.', speed: 0.8,
      colors: ['#23eac6', '#23409a', '#dbff68'], params: { radius: 1.52, wheel: 0.13, flipTime: 0.65, pitch: 0.27 } },
  },
  build: flight(false), reduced: flight(true),
});
