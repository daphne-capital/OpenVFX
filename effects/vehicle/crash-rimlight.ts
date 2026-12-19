import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { crashProfile } from '../../shapes/crash-rimlight.ts';

export default defineEffect({
  id: 'vehicle.crash-rimlight', category: 'vehicle', title: 'Slow-motion car crash rim light',
  use: 'Place at the front bumper of a right-facing car on impact to hold the collision while light races back over its roof and wheels.',
  find: {
    en: ['car impact slowdown with rimlight', 'slow motion car crash', 'collision hit stop', 'vehicle rim light', 'bumper impact', 'car outline flash'],
    zh: ['汽车撞击慢动作', '撞车轮廓光', '碰撞顿帧', '车身边缘高光', '车头撞击火花'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1, center: [-0.94, 0.06], extent: 2.58, extentMax: 3.42,
  kind: 'glow', objects: ['car'], elemental: true,
  params: {
    length: { default: 2.96, min: 2.3, max: 3.48, about: 'Overall length of the lit car from tail to bumper.' },
    roof: { default: 0.326, min: 0.269, max: 0.391, about: 'Height of the cabin above the beltline in profile space.' },
    band: { default: 0.038, min: 0.018, max: 0.069, about: 'Thickness of the travelling rim light relative to the car.' },
    slowdown: { default: 0.46, min: 0.24, max: 0.57, about: 'Seconds the collision hangs before the sparks break loose.' },
    recoil: { default: 0.19, min: 0.06, max: 0.34, about: 'Distance the bumper kicks back from the strike.' },
    count: { default: 13, min: 6, max: 22, about: 'Number of splinters of light hanging at the bumper.' },
    reach: { default: 1.32, min: 0.79, max: 1.84, about: 'Distance the longest impact streak can travel.' },
    spread: { default: 3.94, min: 2.1, max: 5.1, about: 'Opening angle of the fan of impact streaks in radians.' },
    flash: { default: 0.76, min: 0.41, max: 1.04, about: 'Radius of the star at first contact.' },
  },
  variants: {
    fenderTap: { about: 'A brief amber glint with a handful of short sparks for a light bump.', colors: ['#ffac45', '#a83d33', '#fff598'], params: { count: 6, reach: 0.84, flash: 0.48, slowdown: 0.25, recoil: 0.07 }, hitstop: 0.4 },
    freezeFrame: { about: 'A broad ice-blue outline holds the car in a long pause before a shower of glass.', colors: ['#49d6fb', '#314fa8', '#96ffda'], params: { slowdown: 0.56, band: 0.063, count: 21, spread: 4.9 }, speed: 0.78 },
    headOn: { about: 'A low sports car recoils sharply behind a narrow lance of long sparks.', params: { roof: 0.27, recoil: 0.34, reach: 1.8, spread: 2.15, flash: 1.03 }, shake: 1.4 },
  },
  build(fx) {
    const { length, roof, band, slowdown, recoil, count, reach, spread, flash } = fx.p as Record<'length' | 'roof' | 'band' | 'slowdown' | 'recoil' | 'count' | 'reach' | 'spread' | 'flash', number>;
    const k = Math.sqrt(fx.intensity), calm = fx.reduced;
    const radius = k * length / 1.78, duration = slowdown + 0.36;
    const hold = slowdown / duration;
    const kick = keys([0, 0], [0.12, 0.63], [hold, 0.75], [0.87, 1], [1, 1]);
    const bank = keys([0, 0], [0.14, -0.064], [hold, -0.051], [0.9, 0], [1, 0]);
    const turn = fx.rand.range(-0.21, 0.21);
    const travel = (u: number) => calm ? 0 : k * recoil * kick(u);
    const tilt = (u: number) => calm ? 0 : bank(u) * recoil / 0.19;
    // Pivot at the struck bumper, so both passes stay registered through the nose dive.
    const profile = {
      dur: duration, rot: tilt, size: [radius, radius * 0.55] as const,
      pos: (u: number) => [-0.89 * radius * Math.cos(tilt(u)) - travel(u), -0.89 * radius * Math.sin(tilt(u))] as const,
    };
    const wipe = (u: number) => 1 - Math.max(0, (u - hold) / (1 - hold));
    fx.shape(crashProfile, {
      ...profile, name: 'car', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { roof, erase: wipe, roll: u => turn + travel(u) / (0.155 * radius), glint: u => 0.62 - 1.3 * u },
    });
    fx.shape(crashProfile, {
      ...profile, name: 'rimLight', color: 'accent', color2: 'primary', color3: 'core', glow: 0.86,
      p: { roof, trace: 1, band, front: u => calm ? 1.3 : -0.73 + 2.06 * ease.outCubic(Math.min(1, u / hold)), erase: wipe },
    });
    fx.shape(burst, {
      name: 'contact', dur: 0.26, rot: turn, color: 'accent', color2: 'core', glow: 0.88,
      size: u => flash * k * (calm ? 0.6 : 1) * (0.51 + 0.49 * ease.outCubic(Math.min(1, u * 4))) * (1 - u * u),
      p: { spikes: 9, inner: 0.21, sharp: 2.6, jitter: 0.37 }, alpha: fall(0.42),
    });
    // Streak tips stop just outside the flash. Their tails catch up only when time resumes.
    const n = Math.max(3, Math.round(count * fx.intensity * (calm ? 0.55 : 1)));
    for (let i = 0; i < n; i++) {
      const a = turn + spread * ((i + fx.rand.range(0.06, 0.94)) / n - 0.5);
      const span = k * reach * fx.rand.range(0.48, 1) * (calm ? 0.45 : 1);
      const width = k * fx.rand.range(0.076, 0.153);
      const life = slowdown + fx.rand.range(0.16, 0.35);
      const pause = slowdown / life;
      const head = keys([0, 0.05], [0.12, 0.48], [pause, 0.6], [1, 1]);
      const tail = keys([0, 0], [0.12, 0.1], [pause, 0.37], [1, 1]);
      fx.ribbon({
        name: 'splinters', dur: life, segments: 4, glow: 0.84, color: i % 2 ? ['secondary', 'primary', 'core'] : ['primary', 'accent', 'core'],
        width: u => width * (1 - u ** 3), taper: s => 1 - Math.abs(s * 2 - 1),
        path(s, u) {
          const d = span * (tail(u) * (1 - s) + head(u) * s);
          return [Math.cos(a) * d, Math.sin(a) * d];
        },
      });
    }
    // Fragments leave the bumper only as the time hold lifts, then tumble under gravity.
    const speed = reach * (calm ? 1.4 : 2.8);
    fx.sprites({
      name: 'chips', at: slowdown, sprite: 'shard', count: Math.round(count * 0.75 * fx.intensity),
      life: [0.21, 0.38], from: { shape: 'point', at: [-travel(hold), 0] },
      speed: [speed * 0.52, speed], gravity: 9, drag: 1.5, dir: 0.67, spread: spread * 0.76,
      size: [0.05, 0.089], aspect: [1.2, 2.1], spin: [-9, 9], sizeOver: fall(0.35),
      color: ['accent', 'primary', 'secondary'], glow: 0.28,
    });
    fx.feel({ hitstop: Math.round(180 * slowdown), shake: 0.23, zoom: 0.043 });
    fx.sound('hit');
  },
});
