import { defineEffect, ease, keys, type Fx } from '../../core/index.ts';
import { stageDeck, stageLamps, stageWave } from '../../shapes/stage-circles.ts';

type Params = 'radius' | 'count' | 'width' | 'depth' | 'shine' | 'lamps' | 'spacing' | 'perspective' | 'seams';

function project(fx: Fx<Params>, calm: boolean) {
  const { radius, count, width, depth, shine, lamps, spacing, perspective } = fx.p;
  const scale = radius * Math.sqrt(fx.intensity);
  const lift = keys([0, 0], [0.1, 1], [0.81, 1], [0.96, 0]);
  const size = [(u: number) => scale * lift(u), (u: number) => scale * perspective * lift(u)] as const;
  const side = fx.rand.sign();
  fx.shape(stageDeck, {
    name: 'stage', space: 'ground', dur: 1.8, size, color: 'secondary', color2: 'primary', color3: 'accent',
    p: { depth, shine, seams: fx.p.seams, sweep: u => side * (calm ? 0.2 : 1) * (1.7 * u - 0.85) },
  });
  fx.shape(stageLamps, {
    name: 'footlights', space: 'ground', at: 0.18, dur: 1.27,
    size: [scale, scale * perspective], color: 'accent', color2: 'core', glow: 0.7,
    p: { depth, count: 2 * Math.round(lamps) + 1, chase: u => side * (calm ? 0 : 6) * u },
  });

  const waves = Math.round(count);
  const life = 1.27 - (waves - 1) * spacing;
  for (let i = 0; i < waves; i++) {
    const start = 0.18 + i * spacing;
    const resting = 0.73 - 0.53 * i / waves;
    const reach = (u: number) => calm ? resting * (0.88 + 0.12 * u) : 0.04 + 0.71 * (0.55 * u + 0.45 * ease.out(u));
    const taper = keys([0, 0.33], [0.17, 1], [0.74, 0.95], [1, 0.25]);
    const arc = keys([0, 0.15], [0.12, 1], [0.75, 1], [1, 0]);
    fx.shape(stageWave, {
      name: 'circles', space: 'ground', at: start, dur: life, size: [scale, scale * perspective],
      color: i % 2 ? 'accent' : 'secondary', color2: i % 2 ? 'secondary' : 'primary',
      color3: 'core', glow: 0.62,
      p: { reach, band: u => width * taper(u), arc, angle: u => side * (i * 1.3 + (calm ? 0 : 2.4 * u)) },
    });
  }
  fx.sound('sweep', { at: 0.18, volume: 0.45 });
  fx.sound('sparkle', { at: 0.18 + (waves - 1) * spacing, volume: 0.33 });
}

export default defineEffect({
  id: 'light.stage-circles',
  title: 'Expanding stage lights',
  category: 'light',
  use: 'Play at the feet of a performer to send concentric circles of light across a raised stage.',
  find: {
    en: ['expanding light circles on stage', 'concert floor lighting', 'stage light rings', 'footlights'],
    zh: ['舞台扩散光圈', '演唱会灯光', '舞台脚灯'],
  },
  events: ['reward.big', 'victory'],
  timing: 'once',
  duration: 1.8,
  extent: 3.1,
  extentMax: 4,
  kind: 'rings',
  objects: ['stage', 'footlights'],
  params: {
    radius: { default: 3.1, min: 2, max: 4, about: 'Scale of the whole stage and its light circles.' },
    count: { default: 3, min: 1, max: 4, about: 'Number of projected light circles.' },
    width: { default: 0.085, min: 0.045, max: 0.14, about: 'Width of each band of light.' },
    depth: { default: 0.14, min: 0.09, max: 0.18, about: 'Height of the stage fascia and its lamps.' },
    shine: { default: 0.54, min: 0.12, max: 1, about: 'Strength of the reflection on the floor.' },
    seams: { default: 0.75, min: 0, max: 1, about: 'Floorboard joint contrast, 0 for a seamless metal surface.' },
    lamps: { default: 5, min: 2, max: 8, about: 'Footlights to each side of the centre lamp.' },
    spacing: { default: 0.21, min: 0.14, max: 0.26, about: 'Seconds between consecutive circles.' },
    perspective: { default: 0.58, min: 0.38, max: 0.94, about: 'Floor depth relative to its width.' },
  },
  variants: {
    steel: {
      about: 'A single icy light circle spreads over polished steel.',
      colors: ['#b7ccda', '#60778d', '#dcebf5', '#ffffff'],
      params: { count: 1, shine: 1, seams: 0, width: 0.12, perspective: 0.8, depth: 0.09 },
      parts: { footlights: { off: true } },
    },
    encore: {
      about: 'Four narrow gold and pink circles follow one another across a wide concert stage.',
      colors: ['#ffba37', '#f43174', '#ff9824'], params: { count: 4, lamps: 8, width: 0.05, perspective: 0.43 },
    },
    watchEcho: {
      about: 'A fine brass ring expands from a watch face followed by a ghostly green echo.',
      objects: false, colors: ['#98501b', '#ffc457', '#14cb96', '#fff5cb'],
      params: { count: 2, perspective: 0.94, width: 0.05, spacing: 0.25, radius: 2.7 },
      glow: 0.55,
    },
    cratePulse: {
      about: 'A single gold ring of light spreads across the ground from the base of an existing crate.',
      objects: false, colors: ['#ffad29', '#ff7621', '#ffdb68', '#fff9dc'],
      params: { count: 1, radius: 3.6, perspective: 0.56, width: 0.085 },
      speed: 1.5, glow: 0.9,
    },
    overhead: {
      about: 'Two broad circles of light seen from above on an existing floor.',
      objects: false, params: { perspective: 0.94, count: 2, width: 0.14, spacing: 0.26 },
    },
  },
  build(fx) { project(fx, false); },
  reduced(fx) { project(fx, true); },
});
