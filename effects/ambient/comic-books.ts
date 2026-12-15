import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dawnScreen } from '../../shapes/ambient-dawn-screen.ts';

type Params = 'dotPitch' | 'angleShift' | 'toneRamp' | 'width' | 'height' | 'screenAngle' | 'sunSize' | 'rise' | 'spikes' | 'specks';

/** Room round the panel, in units, inside its quad. */
const MARGIN = 0.2;
/** Where the sun sits across the panel, as a share of its half-width. */
const SUN_X = 0.3;
/** Dawn held still by the reduced-motion version: the sun well up, the dots half flipped. */
const CALM = 0.6;

/** Both versions share one builder; `calm` is the reduced-motion one: the dawn holds still and nothing drifts. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { dotPitch, angleShift, toneRamp, width, height, screenAngle, sunSize, rise } = fx.p;
  const quad: [number, number] = [width / 2 + MARGIN, height / 2 + MARGIN];
  const geometry = {
    pitch: dotPitch, rot: (screenAngle * Math.PI) / 180, tone: toneRamp, shift: angleShift, rise,
    fx: width / 2 / quad[0], fy: height / 2 / quad[1], sx: SUN_X, rad: sunSize, spikes: Math.round(fx.p.spikes), still: calm ? CALM : 0,
  };
  const closing = { size: keys([0, 1], [0.5, 1], [0.88, 0]) };

  fx.shape(dawnScreen, { name: 'sky', size: quad, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ...geometry, mode: 0 }, close: closing });
  fx.shape(dawnScreen, { name: 'rays', size: quad, color: 'core', glow: 0, p: { ...geometry, mode: 3 }, close: closing });
  fx.shape(dawnScreen, { name: 'sun', size: quad, color: 'core', color2: 'primary', glow: 0, p: { ...geometry, mode: 4 }, close: closing });
  fx.shape(dawnScreen, { name: 'hills', size: quad, color: 'accent', color2: 'secondary', glow: 0, p: { ...geometry, mode: 2 }, close: closing });
  fx.shape(dawnScreen, { name: 'frame', size: quad, color: 'secondary', glow: 0, p: { ...geometry, mode: 1 }, close: closing });

  if (!calm) {
    // Flecks of ink and paper drifting across the panel. Lives divide the 8 s period, so the loop closes.
    fx.sprites({
      name: 'specks', sprite: 'mote', rate: fx.p.specks * fx.intensity, life: [2, 4], dir: 0, spread: 1.2, speed: [0.1, 0.3], gravity: -0.03,
      from: { shape: 'box', w: width * 0.9, h: height * 0.6, at: [0, height * 0.12] }, size: [0.03, 0.06],
      sizeOver: keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]), color: ['secondary', 'core', 'accent'], glow: 0, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.sound('sweep', { loop: true, volume: 0.15 });
}

export default defineEffect({
  id: 'ambient.comic-books',
  title: 'Halftone dawn sky',
  category: 'ambient',
  use: 'A comic-book panel of sky: halftone dots swell toward a rising sun and flip from dark ink to colour, ring by ring, as the dawn comes up. Place it as a backdrop or a title panel.',
  find: {
    en: ['halftone', 'comic book', 'dot screen', 'ben-day dots', 'dawn', 'sunrise', 'comic panel', 'printed sky'],
    zh: ['半调', '漫画', '网点', '日出', '黎明', '漫画分格', '印刷'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: 8,
  release: 0.6,
  attack: 0.4,
  extent: 2.4,
  extentMax: 3.4,
  params: {
    dotPitch: { default: 0.24, min: 0.14, max: 0.5, about: 'Spacing of the dots in units: small is a fine screen, large bold comic dots.' },
    angleShift: { default: 0.5, min: 0, max: 1, about: 'How the flip travels: 0 clears the rings one after another outward from the sun, 1 sweeps round the sun like a clock hand.' },
    toneRamp: { default: 1, min: 0.4, max: 2.2, about: 'How fast the dots swell toward the sun: low swells them far out, high keeps them tiny until close to the sun.' },
    width: { default: 4, min: 2.4, max: 6, about: 'Width of the panel in units.' },
    height: { default: 2.4, min: 1.4, max: 3.6, about: 'Height of the panel in units.' },
    screenAngle: { default: 45, min: 15, max: 75, about: 'Angle of the dot screen in degrees.' },
    sunSize: { default: 0.35, min: 0.2, max: 0.7, about: 'Radius of the sun in units; the sunburst grows with it.' },
    rise: { default: 1, min: 0.4, max: 1.4, about: 'How high the sun climbs up the panel; low keeps it near the hills.' },
    spikes: { default: 12, min: 6, max: 20, about: 'Number of wedges in the sunburst. Rounded to a whole number.' },
    specks: { default: 4, min: 0, max: 10, about: 'Flecks drifting across the panel each second; 0 for none.' },
  },
  variants: {
    pulp: {
      about: 'Big coarse dots in the red and yellow of a cheap newsprint page, for a pulp cover.',
      colors: ['#f4e2b0', '#b3262b', '#f0b429', '#fff7dc'], params: { dotPitch: 0.4, toneRamp: 0.7, screenAngle: 30 },
    },
    fine: {
      about: 'A fine, delicate screen of tiny dots with a wide sunburst, for a glossy graphic-novel page.',
      params: { dotPitch: 0.14, spikes: 18, sunSize: 0.3 },
    },
    noir: {
      about: 'A pale, cold panel with a low sun that never climbs far, for a quiet night-to-dawn scene.',
      colors: ['#dfe6ee', '#1d2433', '#7f95b8', '#ffffff'], params: { rise: 0.5, angleShift: 0, specks: 8 },
    },
    poster: {
      about: 'A tall, bold panel with a huge sun and a sweeping clock-hand flip, for a title card.',
      params: { width: 3, height: 3.4, sunSize: 0.65, angleShift: 1, spikes: 8, dotPitch: 0.32 },
    },
  },
  source: 'comic-books/dot-dawn-sky',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
