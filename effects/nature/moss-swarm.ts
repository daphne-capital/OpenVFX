import { defineEffect, keys } from '../../core/index.ts';
import { mossGnat, mossTassel } from '../../shapes/moss-swarm.ts';

const tau = Math.PI * 2;
const period = 3;
const close = { size: keys([0, 1], [0.12, 0.92], [0.48, 0], [1, 0]), alpha: keys([0, 1], [0.37, 1], [0.48, 0], [1, 0]) };

function canopy(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { count, radius, length, girth, shake, bugSize, strands } = fx.p as Record<'count' | 'radius' | 'length' | 'girth' | 'shake' | 'bugSize' | 'strands', number>;
  const seed = fx.rand.range(0, 1) * tau;
  const surge = (u: number) => Math.pow(0.5 + 0.5 * Math.cos(tau * 2 * u + seed), 3);
  const span = 1.37;
  const bark = (x: number, u: number) => 1.21 + 0.09*x + 0.062*Math.sin(4.3*x + seed)
    + (calm ? 0.008 : 0.045) * Math.sin(4*tau*u + x + seed) * (1 + x/span);
  fx.ribbon({
    name: 'bough', dur: period, color: ['secondary', 'primary', 'secondary'],
    width: 0.21, taper: s => 0.16 + 0.89 * Math.pow(1-s, 0.55),
    path: (s, u) => { const x = (2*s-1)*span; return [x, bark(x,u)]; },
    head: 1, tail: 0, close: { size: keys([0, 1], [0.4, 1], [0.69, 0], [1, 0]), alpha: keys([0, 1], [0.6, 1], [0.69, 0], [1, 0]) },
  });
  for (let j = 0; j < Math.round(strands); j++) {
    const t = (j + 0.5) / Math.round(strands);
    const x = (t - 0.5) * 2.28;
    const drop = length * (0.46 + 0.22 * Math.sin(Math.PI*t) + 0.32 * fx.rand.range(0, 1));
    const phase = fx.rand.range(0, 1) * tau;
    const back = j % 3 === 1;
    fx.shape(mossTassel, {
      name: 'moss', dur: period, size: [0.53, drop/1.79],
      pos: u => [x, bark(x,u) - 0.92 * drop/1.79],
      color: back ? 'secondary' : 'primary', color2: back ? 'primary' : 'secondary', color3: 'accent',
      p: {
        phase, girth: girth * (back ? 0.78 : 1),
        bend: u => shake * (calm ? 0.055 * Math.sin(tau*u + phase) :
          0.09 * Math.sin(2*tau*u + phase) + (0.09 + 0.24*surge(u)) * Math.sin(9*tau*u - 2*x + seed)),
        curl: u => calm ? 0.05 : 0.07 + shake * 0.115 * Math.sin(tau*6*u + phase),
      }, close: { alpha: keys([0, 1], [0.45, 1], [0.56, 0], [1, 0]), p: { reach: keys([0, 1], [0.17, 0.9], [0.56, 0], [1, 0]) } },
    });
  }
  const bugs = Math.max(2, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.68 : 1)));
  for (let i = 0; i < bugs; i++) {
    const angle = i * 2.4 + seed;
    const phase = fx.rand.range(0, 1) * tau;
    const depth = 0.48 + fx.rand.range(0, 1) * 0.52;
    const size = bugSize * (1.93 + 0.48 * fx.rand.range(0, 1));
    const lap = (u: number) => angle + (calm ? 0.12 * Math.sin(tau*u) : tau*u * (i%3 === 0 ? -1 : 1));
    fx.shape(mossGnat, {
      name: 'swarm', dur: period, size, close,
      pos: u => {
        const a = lap(u);
        const r = depth * radius * (calm ? 0.88 : 1 - 0.55 * surge(u));
        const dart = calm ? 0.023 : 0.135;
        return [r*Math.cos(a) + dart*Math.cos(5*tau*u + phase),
          -0.36 + 0.73*depth*Math.sin(a + 0.48*Math.cos(phase)) + dart*Math.sin(tau*7*u + phase)];
      },
      rot: u => 0.7*Math.sin(lap(u)) + (calm ? 0.05 : 0.27)*Math.sin(5*tau*u+phase),
      color: 'accent', color2: 'core', color3: 'primary',
      p: {
        phase: u => phase + (calm ? 0.1*Math.sin(tau*u) : 2*tau*u),
        spread: u => 0.93 + (calm ? 0.01 : 0.07)*Math.sin(3*tau*u + phase),
        beat: u => 0.8 + (calm ? 0.06 : 0.24) * Math.cos((calm ? 2 : 23)*tau*u + phase),
      },
    });
  }
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.16, pitch: 1.6 });
}

export default defineEffect({
  id: 'nature.moss-swarm',
  title: 'Bug swarm shaking hanging moss',
  category: 'nature',
  use: 'Place the swarm centre below a forest bough where insects repeatedly dart through trailing moss and shake it loose.',
  find: {
    en: ['bug swarm shaking hanging moss', 'gnats swarming under a branch', 'insects disturbing Spanish moss', 'quivering forest tassels'],
    zh: ['虫群摇动悬垂的苔藓', '树枝下的飞虫', '蚊群穿梭松萝', '颤动的垂苔'],
  },
  events: [],
  timing: 'loop', duration: period, release: 0.56,
  extent: 1.8, extentMax: 2.32,
  kind: 'flock', objects: ['bough', 'moss'],
  params: {
    count: { default: 6, min: 3, max: 7, about: 'Number of small flights, each with three insects.' },
    radius: { default: 1.47, min: 0.84, max: 1.92, about: 'How far the swarm spreads between rushes.' },
    length: { default: 2.32, min: 1.46, max: 2.92, about: 'Length of the longest moss tassels.' },
    strands: { default: 7, min: 4, max: 8, about: 'How many clumps hang from the bough.' },
    girth: { default: 1, min: 0.64, max: 1.32, about: 'Width of the fronds and their side shoots.' },
    shake: { default: 1, min: 0.25, max: 1.45, about: 'Sideways whip of the fronds as the swarm closes in.' },
    bugSize: { default: 0.19, min: 0.11, max: 0.24, about: 'Size of the individual flying insects.' },
  },
  variants: {
    bayou: { about: 'Long olive moss with a few large amber fireflies for a quiet swamp.', colors: ['#95bb50','#305440','#ffb932','#fffab3'], speed: 0.7, params: { count: 3, bugSize: 0.22, length: 2.82, shake: 0.45 } },
    startled: { about: 'A dense cloud scatters wide and sends the short fronds whipping.', speed: 1.38, params: { count: 7, radius: 1.89, shake: 1.43, length: 1.78 } },
    frost: { about: 'Fine pale lichen trembles around a tight knot of blue midges.', colors: ['#80dedc','#4361ab','#497dff','#cffaff'], params: { strands: 8, girth: 0.68, radius: 0.89, bugSize: 0.112 } },
  },
  build(fx) { canopy(fx, false); },
  reduced(fx) { canopy(fx, true); },
});
