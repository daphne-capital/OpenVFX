import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { chapterRing, dialPointer, hourCrown } from '../../shapes/hourly-dial-flare.ts';

const turn = Math.PI * 2;
const hours = 12;
const strike = 0.24;

function clock(calm: boolean) {
  return (fx: Fx) => {
    const { radius, bezel, indices, hand, rays, reach, linger, startHour } = fx.p as Record<
      'radius' | 'bezel' | 'indices' | 'hand' | 'rays' | 'reach' | 'linger' | 'startHour', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const shine = fx.rand.range(0, Math.PI);
    const phase = fx.rand.range(0, turn);
    const start = Math.round(startHour);
    const close = { size: keys([0, 1], [0.15, 1.04], [0.62, 0], [1, 0]) };
    const time = (u: number) => u * hours - strike;
    const elapsed = (u: number) => time(u) - Math.floor(time(u));
    const heat = (u: number) => {
      const t = Math.min(1, elapsed(u) / linger);
      return ease.smooth(Math.min(1, t * 7)) * (1 - ease.smooth(Math.max(0, (t - 0.14) / 0.86)));
    };
    const face = (u: number) => size * (1 + (calm ? 0 : 0.028) * heat(u));
    const hour = (u: number) => (start + Math.floor(time(u))) * turn / hours;
    const minute = (u: number) => calm ? 0 : turn * ease.smooth(Math.max(0, (elapsed(u) - 0.15) / 0.85));

    fx.shape(disc, {
      name: 'enamel', size: face, color: 'secondary', color2: 'secondary', glow: 0,
      p: { radius: 0.88, hole: -0.1, bloom: 0 }, close,
    });
    fx.shape(chapterRing, {
      name: 'dial', size: face, color: 'primary', color2: 'accent', color3: 'core', glow: 0.08,
      p: { band: bezel, index: indices, shine, heat }, close,
    });
    fx.shape(dialPointer, {
      name: 'hourHand', size: face, color: 'accent', color2: 'core', color3: 'primary', glow: 0.1, close,
      p: { angle: u => hour(u) + (calm ? 0 : turn / hours * ease.smooth(elapsed(u))), reach: hand, breadth: 0.083 },
    });
    fx.shape(dialPointer, {
      name: 'minuteHand', size: face, color: 'core', color2: 'primary', color3: 'accent', glow: 0.12, close,
      p: { angle: minute, reach: 0.753, breadth: 0.043 },
    });
    fx.shape(disc, {
      name: 'pivot', size: u => face(u) * 0.132, color: 'primary', color2: 'core',
      p: { radius: 0.8, hole: -0.1 }, close,
    });

    // Keep the fan fixed to the struck index while both hands move on.
    fx.shape(hourCrown, {
      name: 'flare', size: u => face(u) * 1.64,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.75, close,
      p: { bearing: hour, rays: Math.round(rays) * 2 + 1, phase, heat: u => heat(u) * (calm ? 0.6 : 1),
        reach: u => reach * (calm ? 0.46 : 1) * (0.5 + 0.5 * ease.outCubic(Math.min(1, elapsed(u) * 6))) },
    });
    fx.shape(ring, {
      name: 'echo', size: size * (calm ? 1.14 : 1.48), color: 'accent', color2: 'primary',
      alpha: heat, glow: 0.4, close,
      p: { radius: u => calm ? 0.87 : 0.61 + 0.3 * ease.outCubic(Math.min(1, elapsed(u) / linger)),
        width: u => 0.019 + 0.034 * heat(u), bloom: 0.5 },
    });
    for (let i = 0; i < hours; i++) {
      const at = (i + strike) * fx.duration / hours;
      fx.sound('sparkle', { at, volume: 0.24, pitch: (start + i) % 3 === 0 ? 1.2 : 0.9 });
    }
  };
}

export default defineEffect({
  id: 'ui.hourly-dial-flare', title: 'Hourly clock flare', category: 'ui',
  use: 'Place at the centre of a game clock to flare at each new hour, with one game hour per second at normal speed.',
  find: {
    en: ['round dial flaring every hour', 'clock face lights up on the hour', 'hourly chime', 'analog time lapse', 'twelve hour clock hands'],
    zh: ['圆形钟盘整点闪光', '时钟报时', '整点光芒', '指针时钟', '时间流逝'],
  },
  events: ['objective'], timing: 'loop', duration: 12, release: 0.5,
  extent: 2.25, extentMax: 3.1, kind: 'hud',
  objects: [],
  params: {
    radius: { default: 1.45, min: 1, max: 1.85, about: 'Size of the round clock and its surrounding light.' },
    bezel: { default: 0.068, min: 0.034, max: 0.1, about: 'Thickness of the outer metal band.' },
    indices: { default: 0.145, min: 0.09, max: 0.22, about: 'Length of the inset hour markers.' },
    hand: { default: 0.55, min: 0.38, max: 0.67, about: 'Length of the short hour hand relative to the face.' },
    rays: { default: 4, min: 2, max: 7, about: 'Pairs of light rays around the central spire.' },
    reach: { default: 0.31, min: 0.17, max: 0.41, about: 'How far the crown of light extends beyond the dial.' },
    linger: { default: 0.63, min: 0.36, max: 0.75, about: 'Fraction of each hour taken by the flare and its echo.' },
    startHour: { default: 2, min: 1, max: 12, about: 'First hour to chime after the dial appears.' },
  },
  variants: {
    midnight: { about: 'A slow blue clock with a long silver flare starting at midnight.', speed: 0.65,
      colors: ['#70b6ff', '#182944', '#c2b6ff'], params: { startHour: 12, linger: 0.75, reach: 0.4 } },
    pocketWatch: { about: 'A small brass watch with a heavy rim and a short glint.', scale: 0.75,
      colors: ['#ffc154', '#482735', '#e58a40'], params: { bezel: 0.1, rays: 2, reach: 0.19, linger: 0.4 } },
    sundial: { about: 'An open clock with long spokes and a bright fan for a daylight timer.',
      parts: { enamel: { off: true }, echo: { off: true } }, params: { indices: 0.22, rays: 7, hand: 0.66 },
      colors: ['#ffad41', '#bd5639', '#ffe97c'] },
    temperatureWarning: { about: 'A single needle sweeps a dark temperature gauge as the rim flashes amber.',
      colors: ['#754327', '#131c24', '#ffac09'], speed: 1.25,
      parts: { minuteHand: { off: true }, flare: { off: true },
        hourHand: { colors: ['#d1370c', '#ef671a', '#ff5416'] },
        echo: { size: 0.87, colors: ['#ff9100', '#ffbd29', '#ffbf20'] } },
      params: { bezel: 0.1, indices: 0.19, hand: 0.67, linger: 0.58, startHour: 2 } },
  },
  build: clock(false), reduced: clock(true),
});
