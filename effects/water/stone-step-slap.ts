import { defineEffect, ease, keys } from '../../core/index.ts';
import { quaySteps, quaySurge } from '../../shapes/stone-step-slap.ts';

const duration = 1.5;

function surge(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { rise, height, arrival, sinking, foam, count, throwSpeed, width } = fx.p as Record<'rise' | 'height' | 'arrival' | 'sinking' | 'foam' | 'count' | 'throwSpeed' | 'width', number>;
  const hit = arrival / duration;
  const crest = height * (calm ? 0.65 : 1);
  const force = throwSpeed * (calm ? 0.58 : 1);
  const settle = (u: number) => {
    const t = Math.max(0, Math.min(1, (u - hit) / (0.79 - hit)));
    return t * t * (3 - 2 * t);
  };
  const size = (u: number) => width * Math.min(1, 0.35 + 8 * u, Math.max(0, Math.min(1, (0.94 - u) / 0.22)) ** 1.4);
  const splash = keys([0, 0], [hit - 0.04, 0], [hit + 0.075, 1], [hit + 0.17, 0.33], [hit + 0.32, 0]);
  fx.shape(quaySteps, {
    name: 'steps', dur: duration, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: { rise, drop: u => sinking * (2.52 * rise + 0.14) * settle(u) },
  });
  fx.shape(quaySurge, {
    name: 'water', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: {
      front: u => u < hit ? -(calm ? 0.35 : 0.83) * (1 - u / hit) : -0.68 * settle(u) * (1 - sinking),
      crest: u => crest * (1 - 0.92 * settle(u)), surge: splash,
      flood: u => sinking * ease.outCubic(settle(u)), froth: foam,
      travel: u => (calm ? 4 : 12) * (u - 1.45 * Math.max(0, u - hit)),
    },
  });

  // Short sheets peel back from the riser, then break into free droplets.
  for (let i = 0; i < 3; ++i) {
    const lean = (i - 1.35) * 0.24;
    const high = width * crest * (i === 1 ? 2.75 : 1.95);
    fx.ribbon({
      name: 'foam', at: arrival + i * 0.023, dur: 0.36 + i * 0.035,
      path: (s, u) => [width * (lean * s * s - 0.075 * s ** 3) * (0.5 + u),
        high * (2.12 * s - (1.36 + 0.23 * u) * s * s) * (1 - 0.52 * u) + width * (crest - 0.09)],
      head: u => ease.outCubic(Math.min(1, u * 2.6)), tail: u => u * u,
      width: u => width * foam * (2.7 - 2.65 * u), taper: s => 1 - 0.36 * s,
      color: ['primary', 'accent', 'core'], glow: 0.1,
    });
  }
  fx.sprites({
    name: 'spray', at: arrival, sprite: 'mote', count: count * fx.intensity, emit: 0.14,
    life: [0.32, 0.64], dir: 1.88, spread: 0.94, speed: [force * 0.62, force], gravity: 13,
    size: [0.046, 0.091], aspect: [1, 1.65], sizeOver: keys([0, 0.6], [0.2, 1], [0.6, 0.81], [1, 0]),
    color: ['core', 'primary', 'accent'], glow: 0.25,
  });
  fx.feel({ at: arrival, shake: 0.09 });
  fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: arrival });
}

export default defineEffect({
  id: 'water.stone-step-slap',
  title: 'Wave hitting stone steps',
  category: 'water',
  use: 'Place at the foot of a stone stair where a wave from the left strikes the first riser and throws spray back.',
  find: {
    en: ['water front slaps stone step', 'wave hitting stairs', 'surf on quay steps', 'water splashing against masonry'],
    zh: ['水浪拍打石阶', '海浪冲击台阶', '码头浪花', '石阶溅水'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.4, extentMax: 3.1, elemental: true,
  kind: 'liquid', objects: ['steps'],
  params: {
    width: { default: 2.24, min: 1.7, max: 2.8, about: 'Half span of the water and the stone landing.' },
    rise: { default: 0.2, min: 0.14, max: 0.28, about: 'Height of each successive course of stone relative to the span.' },
    height: { default: 0.21, min: 0.13, max: 0.29, about: 'Height of the incoming breaker relative to the span.' },
    arrival: { default: 0.43, min: 0.26, max: 0.59, about: 'Seconds until the crest hits the step.' },
    foam: { default: 0.045, min: 0.024, max: 0.073, about: 'Thickness of the foam lip and the sheets of splash.' },
    sinking: { default: 0, min: 0, max: 1, about: 'Fraction of the staircase submerged after impact, 0 for a fixed stair.' },
    count: { default: 22, min: 8, max: 42, about: 'Number of droplets flung from the first riser.' },
    throwSpeed: { default: 5.9, min: 4.2, max: 7.1, about: 'Launch speed of the loose spray.' },
  },
  variants: {
    sinkingSteps: {
      about: 'The stone stair sinks tread by tread under a spreading flood.',
      speed: 0.72, params: { sinking: 1, height: 0.14, arrival: 0.3, count: 12, throwSpeed: 4.4 },
      colors: ['#218ca8', '#154469', '#8ec2d1', '#e4fcff'], parts: { steps: { colors: ['#434355', '#948d8a', '#d6c5af'] } },
    },
    stormTide: {
      about: 'A tall green breaker smashes into the landing with a dense burst of foam.',
      params: { height: 0.29, foam: 0.065, count: 40, throwSpeed: 6.9, arrival: 0.32 },
      colors: ['#1db59f', '#163955', '#93e9cd', '#e7fffa'],
    },
    gentleLap: {
      about: 'A thin wash laps against low steps with only a few droplets.',
      params: { height: 0.13, rise: 0.15, foam: 0.025, count: 8, throwSpeed: 4.2, arrival: 0.57 },
      speed: 0.85, parts: { foam: { off: true } },
    },
  },
  build(fx) { surge(fx, false); },
  reduced(fx) { surge(fx, true); },
});
