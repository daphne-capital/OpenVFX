import { defineEffect, keys, fall } from '../../core/index.ts';

type Context = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function strike(fx: Context, calm: boolean) {
  const p = fx.p;
  // Leave the last fraction of the play to the free-falling cinders.
  const duration = 1.04;
  const hit = 0.22;
  const skip = 0.56;
  const power = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const emerge = keys([0, 0.12], [0.1, 1], [0.78, 1], [1, 0]);
  const rail = (x0: number, x1: number, y: number, w: number, color: 'primary' | 'secondary' | 'accent' | 'core') => {
    fx.ribbon({
      name: 'rail', dur: duration, color, glow: 0,
      path: (s, u): [number, number] => [p.span! * (x0 + (x1 - x0) * s), y * p.depth! * emerge(u)],
      width: u => w * p.depth! * 1.48 * emerge(u), head: 1, tail: 0, taper: () => 1,
    });
  };
  // The foot and two clips sit behind the bright running surface.
  for (const side of [-1, 1]) {
    rail(side * 0.66, side * 0.82, -1.47, 0.95, 'secondary');
    rail(side * 0.61, side * 0.87, -1.93, 0.24, 'accent');
    rail(side * 0.69, side * 0.73, -1.55, 0.32, 'primary');
  }
  rail(-0.96, 0.96, -0.84, 0.76, 'secondary');
  rail(-0.99, 0.99, -1.18, 0.2, 'primary');
  rail(-1, 1, -0.3, 0.58, 'accent');
  rail(-1, 1, -0.08, 0.16, 'core');

  // A travelling bend runs out to the stripped end; it hits the same point on the rebound.
  const sweep = keys([0, 0.44], [0.105, 0.86], [hit / duration, 0], [0.33, -0.47],
    [skip / duration, 0], [0.66, 0.42], [0.91, -0.25], [1, -0.35]);
  const lift = keys([0, 1.14], [0.09, 0.93], [hit / duration, 0], [0.23, 0.02], [0.34, 0.5],
    [skip / duration, 0], [0.58, 0.04], [0.75, 0.65], [0.94, 1.12], [1, 1.18]);
  const wire = (s: number, u: number): [number, number] => {
    const whip = p.swing! * (calm ? 0.14 : 1);
    const flex = Math.sin(Math.PI * s) * Math.sin(6.1 * s - (calm ? 2 : 13) * u + 1.2);
    return [
      -1.52 * (1 - s) + whip * (s * sweep(u) + 0.59 * flex),
      (1 - s) * (1.47 + 0.38 * Math.sin(4.7 * s)) + s * whip * lift(u) - 0.18 * whip * flex,
    ];
  };
  const jacket = (start: number, end: number, width: number, color: 'primary' | 'secondary' | 'accent' | 'core', bevel = 0) => {
    fx.ribbon({
      name: 'cable', dur: duration, color, glow: 0, head: 1, tail: 0,
      path: (s, u): [number, number] => {
        const [x, y] = wire(start + (end - start) * s, u);
        return [x + bevel * p.gauge!, y + bevel * p.gauge!];
      },
      width: u => p.gauge! * width * emerge(u),
    });
  };
  jacket(0, 0.91, 1, 'secondary');
  jacket(0, 0.9, 0.26, 'primary', 0.18);
  jacket(0.89, 1, 0.44, 'core');
  jacket(0.8, 0.91, 1.12, 'accent');
  jacket(0.83, 0.865, 1.16, 'primary');

  for (const at of [hit, skip]) {
    const k = (at === hit ? 1 : 0.72) * power;
    const hot = p.flare! * k * (calm ? 0.65 : 1);
    // The seam heats outward from the point of contact, then contracts as it cools.
    fx.ribbon({
      name: 'heat', at, dur: 0.41, color: ['secondary', 'primary', 'core', 'primary', 'secondary'],
      path: (s): [number, number] => [(2 * s - 1) * p.span!, 0],
      width: u => p.depth! * keys([0, 0.25], [0.16, 0.62], [1, 0])(u),
      head: keys([0, 0.53], [0.31, 1], [1, 0.5]), tail: keys([0, 0.47], [0.31, 0], [1, 0.5]),
      glow: 0.78,
    });
    for (const angle of [0.19, 1.27, 2.44]) {
      const length = hot * (angle < 1 ? 1 : 0.68);
      fx.ribbon({
        name: 'arc', at, dur: 0.17, color: ['accent', 'core', 'accent'], glow: 0.75,
        path: (s): [number, number] => [Math.cos(angle) * (2 * s - 1) * length, Math.sin(angle) * (2 * s - 1) * length],
        head: 1, tail: 0, taper: s => 1 - Math.abs(2 * s - 1),
        width: u => hot * keys([0, 0.13], [0.2, 0.37], [1, 0])(u),
      });
    }
    const throwSpeed = p.speed! * (calm ? 0.42 : 1);
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'sparks', at, sprite: 'spark', count: p.count! * k * 0.5, emit: 0.065,
        life: [0.21, 0.43], dir: Math.PI / 2 - side * p.fan!, spread: 0.57,
        speed: [throwSpeed * 0.52, throwSpeed], gravity: 15, drag: 2.2,
        size: [0.046, 0.083], aspect: [1.9, 3.8], sizeOver: fall(0.32),
        color: ['core', 'accent', 'primary'], glow: flat ? 0 : 0.86,
      });
    }
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'cinders', at: at + (side === 1 ? 0.035 : 0), sprite: 'spark', count: p.count! * k * 0.4, emit: 0.105,
        life: [0.27, 0.44], dir: -Math.PI / 2 + side * 0.73, spread: 1.24,
        speed: [0.26 * throwSpeed, throwSpeed * 0.79], gravity: 12, drag: 2.4,
        size: [0.05, 0.085], aspect: [1.6, 3.2],
        sizeOver: keys([0, 0.74], [0.46, 1], [0.77, 0.65], [1, 0]),
        color: ['core', 'primary', 'secondary'], glow: 0.74,
      });
    }
    fx.sound('hit', { at, volume: at === hit ? 0.61 : 0.35 });
  }
  fx.feel({ at: hit, shake: 0.09 });
}

export default defineEffect({
  id: 'tech.cable-rail-strike',
  title: 'Whipping cable sparks on rail',
  category: 'tech',
  use: 'Place at the contact point where a loose live cable lashes a metal rail twice and showers sparks below it.',
  find: {
    en: ['whipping cable sparks on rail', 'loose wire hits track', 'sparking power cable', 'live wire rail strike'],
    zh: ['甩动的电缆撞击铁轨冒火花', '带电断线抽打钢轨', '导轨短路火星'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.16, extent: 2, extentMax: 2.48,
  kind: 'spray', objects: ['cable', 'rail'],
  params: {
    span: { default: 1.8, min: 1.1, max: 2.35, about: 'Half the length of the rail and its heated edge.' },
    depth: { default: 0.18, min: 0.12, max: 0.27, about: 'Thickness of the rail section and its mounting clips.' },
    swing: { default: 1, min: 0.48, max: 1.38, about: 'Travel of the loose end and the wave in the cable.' },
    gauge: { default: 0.16, min: 0.105, max: 0.24, about: 'Diameter of the insulated cable.' },
    flare: { default: 0.68, min: 0.33, max: 1.02, about: 'Reach of the star at each short circuit.' },
    count: { default: 22, min: 9, max: 39, about: 'Number of sparks in the first upward spray.' },
    speed: { default: 6.4, min: 3.5, max: 7.8, about: 'Launch speed of the hot fragments.' },
    fan: { default: 0.84, min: 0.36, max: 1.24, about: 'Angle of the spark fans away from vertical in radians.' },
  },
  variants: {
    glowingRail: {
      about: 'A glowing orange rail sheds falling sparks without the cable or upward spray.',
      colors: ['#ff8825', '#c43314', '#ffc546', '#fff4aa'],
      parts: { cable: { off: true }, sparks: { off: true }, arc: { off: true } },
      params: { count: 39, speed: 7.2, depth: 0.22 },
    },
    highVoltage: {
      about: 'A thin blue lead snaps hard and throws tall white forks of sparks.',
      colors: ['#55dbff', '#3743c3', '#bc93ff'],
      params: { gauge: 0.11, swing: 1.32, flare: 0.99, fan: 0.42, speed: 7.7, count: 32 },
    },
    heavyLead: {
      about: 'A thick slow cable grinds across a short rail with a low scatter of copper sparks.',
      colors: ['#ffc466', '#843e29', '#ff672c'], speed: 0.77,
      params: { span: 1.29, gauge: 0.235, swing: 0.61, fan: 1.21, count: 13, flare: 0.45 },
    },
  },
  build(fx) { strike(fx, false); },
  reduced(fx) { strike(fx, true); },
});
