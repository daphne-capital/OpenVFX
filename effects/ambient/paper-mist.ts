import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { mistPaper, paperDew, paperVeil } from '../../shapes/ambient-paper-mist.ts';

type Param = 'width' | 'height' | 'count' | 'settle' | 'curl' | 'droplets' | 'soak' | 'fold';

function settleMist(fx: Fx<Param>, calm: boolean) {
  const { width, height, count, settle, curl, droplets, soak, fold } = fx.p;
  const flat = fx.look.solid > 0;
  const power = Math.sqrt(fx.intensity);
  const sheet = width * (0.87 + 0.13 * power);
  const high = height * (calm ? 0.36 : 1);
  const open = (u: number) => ease.smooth(clamp01(u / 0.13)) * ease.smooth(clamp01((1 - u) / 0.23));
  const pageSize = (u: number) => sheet * open(u);
  const paperTime = 2.9;
  fx.shape(mistPaper, {
    name: 'paper', dur: paperTime, size: [pageSize, u => 0.53 * pageSize(u)],
    color: 'core', color2: 'secondary', color3: 'accent', glow: 0, p: { fold },
  });

  // Keep the water in page coordinates even while the sheet closes.
  const contact = 0.2 + settle * 0.52;
  const wetTime = paperTime - contact;
  const wickSize = (u: number) => pageSize((contact + wetTime * u) / paperTime);
  fx.shape(paperDew, {
    name: 'dew', at: contact, dur: wetTime, size: [wickSize, u => 0.53 * wickSize(u)],
    color: 'secondary', color2: flat ? 'accent' : 'primary', color3: 'core', glow: 0,
    p: { count: droplets, radius: soak, wet: keys([0, 1], [0.64, 1], [0.91, 0]) },
  });

  const phase = fx.rand.next() * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const side = i === 1 ? -1 : 1;
    const spread = sheet * (i === 0 ? 0.94 : 0.70);
    const swell = keys([0, 0], [0.25, 0.91], [0.56, 1], [0.83, 0.62], [1, 0]);
    fx.shape(paperVeil, {
      name: 'mist', at: 0.08 + i * settle * 0.31, dur: settle + 0.65,
      pos: u => [side * sheet * (0.08 + (calm ? 0 : 0.11 * Math.sin(phase + 3 * u + i))),
        sheet * (0.30 - 0.15 * i)],
      size: [u => spread * (0.55 + 0.45 * ease.out(u)), u => sheet * (0.29 - 0.04 * i) * swell(u)],
      color: flat || i === 1 ? 'accent' : 'primary', color2: 'core', color3: flat ? 'primary' : 'secondary',
      alpha: flat ? 1 : fade(0.24, 0.48), glow: 0,
      p: { phase: phase + i * 2.5, depth: u => (0.42 + 0.1 * power) * swell(u), curl, travel: calm ? 0.1 : side },
    });
  }

  // Gravity carries airborne droplets into the stationary veil; wind may carry them past it.
  const life = settle * 1.12;
  const gravity = (2 * high) / (life * life);
  for (const fine of [false, true]) {
    const radius = fine ? 0.054 : flat ? 0.115 : 0.31;
    fx.sprites({
      name: fine ? 'spray' : 'mist', sprite: fine ? 'mote' : 'puff',
      at: fine ? 0.17 : 0.05, count: count * fx.intensity * (fine ? 1.6 : 1), emit: settle * 0.58,
      from: { shape: 'box', w: sheet * 1.17, h: 0.42 * high, at: [0, high + 0.16] },
      life: [life * 0.86, life * 1.08], gravity, speed: [0, (calm ? 0.04 : 0.16) * curl],
      size: [radius * 0.68, radius * 1.43], aspect: fine ? 1 : [1.5, 2.1], rot: [-0.18, 0.18],
      sizeOver: keys([0, 0], [0.24, 0.86], [0.58, 1], [0.78, 0.88], [1, 0]),
      alpha: flat ? 1 : fine ? 0.88 : 0.77, alphaOver: flat ? 1 : fade(0.25, 0.4),
      color: fine ? ['core', 'accent'] : flat ? ['core', 'accent', 'accent'] : ['primary', 'core', 'primary'], glow: 0,
    });
  }
  fx.sound('whoosh', { at: 0.07, volume: 0.18, pitch: 1.38 });
}

export default defineEffect({
  id: 'ambient.paper-mist', title: 'Cool mist settling on paper', category: 'ambient',
  use: 'Play at the centre of a note as a cold breath settles into tiny wet spots on the page.',
  find: {
    en: ['cool mist settling on paper', 'cold vapor over a page', 'condensation on a letter', 'damp notebook', 'fine spray soaking into paper'],
    zh: ['冷雾落在纸上', '纸面凝露', '潮湿的信纸', '水雾浸润书页'],
  },
  events: ['water.splash'], timing: 'once', duration: 3, extent: 2.25, extentMax: 2.9,
  center: [0, 0.5], kind: 'fog', objects: ['paper'], elemental: true,
  params: {
    width: { default: 2, min: 1.5, max: 2.55, about: 'Half-width of the sheet and its bank of mist.' },
    height: { default: 1.48, min: 0.75, max: 1.95, about: 'Height of the airborne spray above the note.' },
    count: { default: 31, min: 12, max: 58, about: 'Number of airborne wisps before they touch the sheet.' },
    settle: { default: 1.03, min: 0.7, max: 1.26, about: 'Seconds for the vapour to reach the page.' },
    curl: { default: 0.88, min: 0.22, max: 1.42, about: 'Depth of the rolling folds in the low mist.' },
    droplets: { default: 7, min: 4, max: 11, about: 'Spacing of condensation given as drops across the paper.' },
    soak: { default: 0.31, min: 0.16, max: 0.43, about: 'How far water spreads through each patch of paper fibres.' },
    fold: { default: 0.43, min: 0.21, max: 0.63, about: 'Size of the turned corner on the note.' },
  },
  variants: {
    frost: { about: 'A thick blue frost rolls slowly onto the note in large beads.', colors: ['#68cfff', '#345d95', '#95ede4'], params: { settle: 1.26, droplets: 5, soak: 0.41, count: 48 } },
    breath: { about: 'A shallow breath barely dampens the sheet with fine pinpricks.', params: { height: 0.81, count: 14, curl: 0.32, droplets: 10, soak: 0.2 }, speed: 1.26 },
    ink: { about: 'Violet spray blooms like wet ink across a smaller slip of paper.', colors: ['#9561dc', '#392164', '#eb72b2'], params: { width: 1.55, fold: 0.6, soak: 0.42, curl: 1.35 } },
  },
  build(fx) { settleMist(fx, false); },
  reduced(fx) { settleMist(fx, true); },
});
