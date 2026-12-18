import { defineEffect, keys } from '../../core/index.ts';

const duration = 2.4;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const tau = Math.PI * 2;

function takeoff(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { count, span, height, spread, beats, sweep, grit } = fx.p as Record<'count' | 'span' | 'height' | 'spread' | 'beats' | 'sweep' | 'grit', number>;
  const birds = Math.max(3, Math.round(count * Math.sqrt(fx.intensity)));
  const width = spread * (calm ? 0.83 : 1);
  const travel = calm ? 0.52 : 1;

  // The pressure front runs down the verge before the last few birds leave it.
  for (let j = 0; j < 3; j++) {
    const bend = j === 1 ? -0.06 : 0.09;
    fx.ribbon({
      name: 'slipstream', segments: 12, dur: sweep + 0.42 + j * 0.09,
      path: (s, u) => [(s * 2 - 1) * (width + 0.48),
        0.04 + j * 0.105 + bend * Math.sin(s * 5 + j) + u * u * 0.21 * travel],
      head: u => clamp((u - j * 0.055) * 1.8), tail: u => clamp((u - 0.27 - j * 0.04) * 1.65),
      width: keys([0, 0], [0.22, j === 0 ? 0.105 : 0.054], [0.6, 0.043], [1, 0]),
      taper: s => Math.sin(Math.PI * s), color: j === 0 ? 'secondary' : 'primary',
    });
  }
  const wisps = Math.max(4, Math.round(grit * Math.sqrt(fx.intensity) / 3));
  for (let j = 0; j < wisps; j++) {
    const lane = j / wisps;
    const curl = (j * 0.618 + 0.38) % 1;
    const at = sweep * lane;
    const life = 0.38 + 0.31 * curl;
    fx.ribbon({
      name: 'slipstream', segments: 5, at, dur: life,
      path: s => [width * (lane * 2 - 1) + s * (0.46 + 0.51 * curl) * travel,
        0.03 + (0.13 + 0.39 * curl) * travel * Math.sin(s * 2.4) + 0.09 * s],
      head: u => u, tail: u => clamp(u - 0.34),
      width: u => 0.075 * Math.sin(Math.PI * u),
      taper: s => Math.sin(Math.PI * s), color: j % 2 ? 'accent' : 'secondary',
    });
  }
  fx.sprites({
    name: 'ballast', at: sweep * 0.32, emit: 0.31, count: grit * fx.intensity * 0.55,
    sprite: 'shard', life: [0.32, 0.68], dir: 0.49, spread: 0.48,
    speed: [1.4 * travel, 4.4 * travel], drag: 2.8, gravity: 2.2,
    size: [0.035, 0.073], aspect: [1.2, 2.2],
    sizeOver: keys([0, 0.25], [0.13, 1], [0.52, 0.74], [1, 0]), color: ['accent', 'secondary'],
  });

  for (let i = 0; i < birds; i++) {
    const lane = i / (birds - 1);
    const depth = (i * 0.618 + 0.29) % 1;
    const phase = (i * 0.382 + 0.06) * tau;
    const start = lane * sweep + 0.055 * depth;
    const life = (duration - start - 0.1) * (0.77 + 0.23 * depth);
    const size = span * (0.69 + 0.38 * depth);
    const rise = height * (0.58 + depth * 0.45) * (calm ? 0.7 : 1);
    const radius = (t: number) => size * Math.min(1, t * 9, (1 - t) * 3.2) * (1 - 0.24 * t);
    const angle = (t: number) => phase + tau * beats * (calm ? 0.23 : 1) * (t * 1.32 - t * t * 0.32);
    const x = (t: number) => width * (lane * 2 - 1) * (0.83 + t * 0.19)
      + travel * (0.34 * Math.sin(t * 4 + phase) + 0.37 * Math.sin(t * Math.PI));
    const y = (t: number) => 0.16 + rise * (t * 1.54 - 0.54 * t * t)
      + 0.053 * travel * Math.cos(angle(t));
    const bank = (t: number) => 0.32 * Math.cos(t * 4 + phase) * travel;
    const plumage = (['primary', 'accent', 'secondary'] as const)[i % 3]!;
    fx.ribbon({
      name: i % 2 === 0 ? 'leaders' : 'followers', at: start, dur: life, segments: 16,
      path: (s, t) => {
        const f = s * 2 - 1;
        const a = Math.abs(f);
        const beat = Math.sin(angle(t)) * travel;
        const r = radius(t);
        return [x(t) + r * f * (1 - 0.19 * beat * beat),
          y(t) + r * (f * bank(t) + a * (0.12 + 0.59 * beat) + 1.32 * a * (1 - a))];
      },
      width: u => 0.36 * radius(u),
      taper: s => { const a = Math.abs(2 * s - 1); return (1 - a) * (0.68 + 2.86 * a); },
      color: plumage,
    });
    fx.ribbon({
      name: i % 2 === 0 ? 'leaders' : 'followers', at: start, dur: life, segments: 4,
      path: (s, t) => {
        const r = radius(t);
        return [x(t) - r * bank(t) * (s - 0.5), y(t) + r * (0.52 * s - 0.33)];
      },
      width: u => 0.225 * radius(u), taper: s => s < 0.3 ? 1 - 1.75 * s : Math.sin((1 - s) * 3.72),
      color: [plumage, 'core', plumage],
    });
  }
  fx.sound('whoosh');
}

export default defineEffect({
  id: 'nature.train-wake-birds',
  title: 'Birds rising in a train wake',
  category: 'nature',
  use: 'Place at track level just behind a passing train to send a startled flock climbing out of its slipstream from left to right.',
  find: {
    en: ['birds rising in train wake', 'railside flock taking flight', 'startled birds scattering', 'birds flushed by a passing train'],
    zh: ['列车驶过惊起鸟群', '铁轨旁群鸟起飞', '火车尾流惊鸟'],
  },
  events: [],
  timing: 'once', duration, center: [0, 1.8], extent: 3.05, extentMax: 4,
  kind: 'flock', objects: [],
  params: {
    count: { default: 10, min: 5, max: 16, about: 'How many birds leave the verge.' },
    span: { default: 0.51, min: 0.35, max: 0.62, about: 'Half the wingspan of a near bird.' },
    height: { default: 4.1, min: 2.6, max: 5.1, about: 'Height reached by the leading birds.' },
    spread: { default: 2.16, min: 1.45, max: 2.85, about: 'Half the length of the launch strip beside the track.' },
    beats: { default: 5, min: 2, max: 7, about: 'Number of wing beats before the birds recede.' },
    sweep: { default: 0.58, min: 0.32, max: 0.85, about: 'Seconds for the wake to cross the flock.' },
    grit: { default: 32, min: 12, max: 60, about: 'Amount of loose grit kicked up by the gust.' },
  },
  variants: {
    express: { about: 'A fast, wide pass sends many small birds into a steep climb.', speed: 1.32, params: { count: 15, span: 0.36, sweep: 0.33, spread: 2.7, height: 4.9 } },
    doves: { about: 'A handful of broad wings beat slowly above a quiet siding.', colors: ['#8494bc', '#536384', '#ac93ae'], speed: 0.85, params: { count: 8, span: 0.6, beats: 3, grit: 13 } },
    lowPass: { about: 'A tight flock skims low over a dusty embankment.', params: { spread: 1.6, height: 2.65, grit: 59, sweep: 0.82 }, colors: ['#f8ad52', '#ad614a', '#ffe896'] },
  },
  build(fx) { takeoff(fx, false); },
  reduced(fx) { takeoff(fx, true); },
});
