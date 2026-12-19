import { defineEffect, ease, fade, fall, ramp, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { tappingAnt } from '../../shapes/tapping-ant.ts';

const first = 0.42;
const duration = 1.65;

function contact(seconds: number, beat: number): number {
  const dt = seconds - beat;
  return ease.smooth(Math.max(0, 1 - Math.abs(dt) / (dt < 0 ? 0.19 : 0.16)));
}

export default defineEffect({
  id: 'ambient.ant-taps', title: 'Ants tapping antennae', category: 'ambient',
  use: 'Play between two foragers as they touch feelers twice and scatter pale specks of scent.',
  find: {
    en: ['ants tapping with pale specks', 'ant antenna tap', 'ants greeting', 'touching feelers', 'ant communication', 'pheromone specks'],
    zh: ['蚂蚁触角轻碰', '蚂蚁打招呼', '蚂蚁交流', '触须相碰', '浅色微粒', '信息素光点'],
  },
  kind: 'spray', objects: ['workers'], events: ['hit.light'], timing: 'once', duration,
  extent: 2.65, extentMax: 3.55,
  params: {
    workerSize: { default: 1.03, min: 0.78, max: 1.3, about: 'Half-size of each forager in units.' },
    approach: { default: 0.48, min: 0.18, max: 0.84, about: 'Distance each worker steps in before the greeting.' },
    fan: { default: 0.4, min: 0.26, max: 0.62, about: 'How far the feelers spread between taps, in worker radii.' },
    interval: { default: 0.45, min: 0.34, max: 0.6, about: 'Seconds between the two antenna taps.' },
    count: { default: 9, min: 4, max: 18, about: 'Specks released from each pair of tips on contact.' },
    grain: { default: 0.083, min: 0.055, max: 0.13, about: 'Radius of the largest pollen-like specks in units.' },
    scatter: { default: 4.3, min: 2.4, max: 6.4, about: 'Top speed of the pale spray in units per second.' },
  },
  variants: {
    scouts: { about: 'Small scouts hurry together and trade two quick, sparse signals.', speed: 1.25,
      params: { workerSize: 0.8, approach: 0.8, interval: 0.34, count: 4, fan: 0.55 } },
    honey: { about: 'Amber workers pass large grains of sugar in a close, slow greeting.',
      colors: ['#ffad32', '#773522', '#ffdf85', '#fff6cf'], params: { workerSize: 1.2, interval: 0.58, grain: 0.128, scatter: 2.7 } },
    alarm: { about: 'Red ants send a dense fan of fast scent flecks in both directions.',
      colors: ['#f44e35', '#8a163e', '#ffae44', '#fff4dc'], params: { count: 17, scatter: 6.3, fan: 0.6, interval: 0.36 } },
  },
  build(fx) {
    const { workerSize, approach, fan, interval, count, grain, scatter } = fx.p as Record<
      'workerSize' | 'approach' | 'fan' | 'interval' | 'count' | 'grain' | 'scatter', number>;
    const second = first + interval;
    const radius = grain / Math.sqrt(fx.look.chunk);
    const motion = fx.reduced ? 0.22 : 1;
    const tilt = 0.24 * Math.sin(fx.rand.angle());
    const dx = Math.cos(tilt), dy = Math.sin(tilt);
    const arrive = fade(0.16, 0.26);
    const reach = (u: number) => Math.max(contact(u * duration, first), contact(u * duration, second));
    const size = (u: number) => workerSize * ease.smooth(arrive(Math.min(1, u / 0.94)));
    for (const side of [-1, 1]) {
      const phase = fx.rand.angle();
      fx.shape(tappingAnt, {
        name: 'workers', space: 'ground', dur: duration, size, rot: tilt + (side > 0 ? Math.PI : 0),
        pos: u => {
          const t = u * duration;
          const away = Math.max(0, 1 - t / first, (t - second) / (duration - second));
          const distance = side * (0.9 * workerSize + motion * (approach * ease.smooth(away) + 0.14 * (1 - reach(u))));
          return [distance * dx, distance * dy];
        },
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { stepPhase: u => motion * Math.sin(phase + u * TAU * 6) * (1 - 0.82 * reach(u)),
          touch: u => 1 - motion * (1 - reach(u)), fan },
      });
    }

    // One small pressure bead and a spray at each of the two mirrored points of contact.
    for (const at of [first, second]) {
      for (const side of [-1, 1]) {
        const offset = side * workerSize * 0.13;
        const pos: [number, number] = [-dy * offset, dx * offset];
        fx.shape(disc, { name: 'taps', space: 'ground', at, dur: 0.19, pos,
          size: ramp(grain * 3.3, 0, ease.in), color: 'accent', color2: 'core', glow: 0.4,
          p: { hole: -0.1, radius: 0.52, bloom: 0.35 } });
        const speed = scatter * (fx.reduced ? 0.42 : 1);
        fx.sprites({ name: 'specks', space: 'ground', at, sprite: 'mote', count: count * fx.intensity,
          from: { shape: 'point', at: pos }, emit: 0.055, life: [0.28, 0.52], dir: tilt + side * Math.PI / 2,
          spread: 1.82, speed: [speed * 0.24, speed], drag: 2.55, gravity: 1.2,
          size: [radius * 0.56, radius], sizeOver: fall(0.29, ease.in), color: ['core', 'core', 'accent'], glow: 0.54 });
      }
      fx.sound('hit', { at, volume: 0.12, pitch: at === first ? 1.65 : 1.9 });
    }
  },
});
