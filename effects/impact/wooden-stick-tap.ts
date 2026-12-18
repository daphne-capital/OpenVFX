import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { claveGlint, turnedStick } from '../../shapes/wooden-stick-tap.ts';

export default defineEffect({
  id: 'impact.wooden-stick-tap',
  title: 'Wooden sticks tapping with a glint',
  category: 'impact',
  use: 'Play at the crossing of two rhythm sticks to count in a song or mark a pair of light hits.',
  find: {
    en: ['wooden sticks tapping with glint', 'claves', 'drumsticks clicking together', 'rhythm sticks', 'wood clack', 'count in', 'double tap sparkle'],
    zh: ['木棒敲击闪光', '节奏棒互击', '响棒', '鼓棒碰撞', '木棍轻敲', '两拍起奏'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.94,
  extent: 1.64,
  extentMax: 2.18,
  center: [0, -0.32],
  kind: 'glow',
  objects: ['leftStick', 'rightStick'],
  params: {
    length: { default: 1.12, min: 0.82, max: 1.34, about: 'Half length of each stick in units before turning the ends.' },
    thickness: { default: 0.145, min: 0.105, max: 0.205, about: 'Radius of the wood before bevelling.' },
    swing: { default: 0.55, min: 0.35, max: 0.77, about: 'Angle in radians each wrist opens between the taps.' },
    interval: { default: 0.3, min: 0.23, max: 0.38, about: 'Seconds between the first click and the answering beat.' },
    glint: { default: 0.78, min: 0.45, max: 1.07, about: 'Reach of the four points of reflected light.' },
    flecks: { default: 7, min: 3, max: 14, about: 'Number of tiny bright flecks flicked off at each tap.' },
    speed: { default: 5.2, min: 3.2, max: 7.5, about: 'Launch speed of the fastest escaping fleck in units per second.' },
  },
  variants: {
    rosewood: {
      about: 'Broad rosewood claves strike a slower beat with a warm amber glint.',
      colors: ['#c66739', '#682636', '#ffbf67', '#ffefd2'],
      params: { length: 1.04, thickness: 0.199, interval: 0.38, swing: 0.42, flecks: 4 },
    },
    countIn: {
      about: 'Long, slender maple sticks make a quick count-in with just the point of light.',
      colors: ['#e7ad60', '#985a25', '#ffe599', '#fffce5'],
      params: { length: 1.3, thickness: 0.11, interval: 0.23, glint: 0.5 }, speed: 1.2,
      parts: { flecks: { off: true } },
    },
    perfectBeat: {
      about: 'A wide swing throws a shower of cool sparks for a perfectly timed note.',
      params: { swing: 0.74, flecks: 14, glint: 1.05, speed: 7.2 },
      parts: { glint: { colors: ['#7ae8ff', '#3271ff', '#f7ffff'] }, flecks: { colors: '#57d7ff' } },
    },
  },
  build: play(false),
  reduced: play(true),
});

type Param = 'length' | 'thickness' | 'swing' | 'interval' | 'glint' | 'flecks' | 'speed';

function play(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { length, thickness, swing, interval, glint, flecks, speed } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const first = 0.16;
    const second = first + interval;
    const tilt = 0.68 + 0.045 * Math.sin(fx.rand.angle());
    const open = keys([0, 0.58], [0.09, 1], [second + 0.1, 1], [0.81, 0.12], [0.85, 0]);
    const stroke = (t: number) => {
      if (t < first) return 1 - ease.inCubic(t / first);
      const hold = 0.084;
      const phase = clamp01((t - first - hold) / (interval - hold));
      if (phase < 0.47) return 0.96 * ease.outCubic(phase / 0.47);
      if (t < second) return 0.96 * (1 - ease.in((phase - 0.47) / 0.53));
      return ease.outCubic(clamp01((t - second - hold) / 0.16));
    };
    // Two opposed pivots: the same point on both shafts arrives at the origin on each beat.
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'leftStick' : 'rightStick';
      const stained = fx.recoloured(name);
      const grain = 0.5 + 0.5 * Math.sin(fx.rand.angle());
      const angle = (u: number) => tilt + stroke(u * fx.duration) * swing * (calm ? 0.35 : 0.92 + grain * 0.14);
      const scale = (u: number) => k * open(u * fx.duration);
      fx.shape(turnedStick, {
        name, dur: fx.duration,
        size: [u => 1.24 * length * scale(u), u => 1.7 * thickness * scale(u)],
        pos: u => {
          const a = angle(u);
          const span = length * scale(u);
          const gap = (calm ? 0.22 : 0.11) * stroke(u * fx.duration);
          return [side * span * (1.24 * Math.cos(tilt) - 0.65 * Math.cos(a) + gap),
            span * (0.65 * Math.sin(a) - 1.24 * Math.sin(tilt))];
        },
        rot: u => side < 0 ? angle(u) : Math.PI - angle(u),
        color: !stained ? 'gold' : side < 0 || fx.recoloured(name, true) ? 'primary' : 'secondary',
        color2: !stained ? 'gold' : side < 0 ? 'secondary' : 'primary',
        color3: stained ? 'accent' : 'core', glow: 0,
        p: { grain, side: -side, shine: u => 0.42 * Math.max(0, 1 - stroke(u * fx.duration) * 3) },
      });
    }
    for (const at of [first, second]) {
      const strength = at === first ? 0.87 : 1;
      const radius = glint * k * strength;
      const roll = Math.sin(fx.rand.angle()) * 0.21;
      const gleam = keys([0, 0.38], [0.12, 1], [0.38, 0.74], [0.78, 0.16], [1, 0]);
      fx.shape(claveGlint, {
        name: 'glint', at, dur: 0.16,
        size: [u => 0.84 * radius * gleam(u), u => radius * gleam(u)],
        rot: u => roll + 0.32 * ease.out(u), color: 'accent', color2: 'primary', color3: 'core', glow: 0.74,
      });
      fx.sprites({
        name: 'flecks', at, sprite: 'spark', count: Math.round(flecks * fx.intensity),
        from: { shape: 'ring', r: 0.11 * k }, life: [0.14, 0.27],
        speed: [speed * 0.6, speed], drag: 3.7, gravity: 2.2,
        size: [0.038, 0.061], sizeOver: fall(0.24, ease.in), aspect: [1.3, 2.5],
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.85,
      });
      fx.sound('hit', { at, pitch: 1.65 * strength, volume: 0.46 * strength });
    }
  };
}
