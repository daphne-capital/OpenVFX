import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { pegFlare, tuningKey } from '../../shapes/tuning-peg-glints.ts';

type Param = 'count' | 'spacing' | 'radius' | 'turns' | 'reach' | 'breadth' | 'sweep' | 'tilt';

function winding(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { count, spacing, radius, turns, reach, breadth, sweep, tilt } = fx.p as Record<Param, number>;
    const n = Math.round(count);
    const scale = Math.sqrt(fx.intensity);
    const pitch = spacing * scale;
    const key = radius * scale / 0.332;
    const span = pitch * (n - 1);
    const ca = Math.cos(tilt), sa = Math.sin(tilt);
    const opening = keys([0, 0], [0.11, 1], [0.72, 1], [0.87, 0], [1, 0]);
    const envelope = keys([0, 0], [0.17, 0.52], [0.32, 1], [0.52, 0.66], [0.73, 0.84], [0.96, 0], [1, 0]);
    const drift = fx.rand.range(-0.42, 0.42);
    const dur = 0.75;
    const delay = 0.32 / (n - 1);
    const base = -0.16 * key;
    const point = (x: number, y: number): [number, number] => [ca * x - sa * y, sa * x + ca * y];

    // The strings leave successively lower grooves so each runs clear of the next post.
    for (let i = 0; i < n; ++i) {
      const x = pitch * i - span / 2;
      const drop = (n - i - 1) * 0.09 * key;
      const stringSize = (u: number) => opening(u * 0.87);
      fx.ribbon({
        name: 'strings', dur: fx.duration * 0.87, segments: 10, color: ['accent', 'primary', 'secondary'],
        width: u => (fx.look.theme.pixel > 0 ? 0.076 : 0.052) * key * stringSize(u), taper: s => 1 - s ** 8,
        path: (s, u) => {
          const run = (span / 2 + 0.66 * key - x) * s * stringSize(u);
          return point(x + run, base - (0.25 * key + drop * ease.out(Math.min(1, run / pitch))) * stringSize(u));
        },
      });
    }
    for (let i = 0; i < n; ++i) {
      const x = pitch * i - span / 2;
      const centre = point(x, base);
      const phase = drift + fx.rand.range(-0.6, 0.6) + i * 0.52;
      const start = 0.055 + delay * i;
      const advance = (u: number) => calm ? 0 : TAU * turns * (0.75 * u + 0.25 * ease.out(u));
      const angle = (u: number) => tilt + phase + 1.1 - advance(u);
      const rim = (u: number, a: number): [number, number] => {
        const r = radius * scale * 0.92 * opening((start + u * dur) / fx.duration);
        return [centre[0] + r * Math.cos(a), centre[1] + r * Math.sin(a)];
      };
      fx.shape(tuningKey, {
        name: 'pegs', pos: centre, size: u => key * opening(u), rot: tilt,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: {
          angle: u => phase - advance(Math.min(1, Math.max(0, (u * fx.duration - start) / dur))) * 0.32,
          face: u => calm ? 1 : 0.5 + 0.5 * Math.abs(Math.cos(phase + advance(Math.min(1, Math.max(0, (u * fx.duration - start) / dur))) * 0.5)),
        },
      });
      fx.ribbon({
        name: 'rimSweep', at: start, dur, segments: 24, color: ['secondary', 'accent', 'core'],
        path: (s, u) => rim(u, angle(u) + (1 - s) * sweep),
        width: u => 0.115 * key * envelope(u), taper: s => Math.sqrt(s), glow: 0.52,
      });
      const flare = (u: number) => reach * scale * envelope(u);
      fx.shape(pegFlare, {
        name: 'glints', at: start, dur, pos: u => rim(u, angle(u)),
        size: [flare, u => 0.77 * flare(u)], rot: u => phase - advance(u) * 0.46,
        color: 'primary', color2: 'accent', color3: fx.recoloured('glints', true) ? 'primary' : 'core',
        p: { breadth }, glow: 0.68,
      });
    }
    fx.sound('sparkle', { at: 0.13, pitch: 1.25, volume: 0.42 });
  };
}

export default defineEffect({
  id: 'light.tuning-peg-glints',
  title: 'Tuning peg glints',
  category: 'light',
  use: 'Place at the middle of a row of guitar tuners to send spinning reflections down the strings as they come into tune.',
  find: {
    en: ['spinning glints on tuning pegs', 'guitar headstock sparkle', 'rotating tuner reflections', 'string winding key shine'],
    zh: ['弦钮旋转闪光', '吉他琴头弦轴反光', '调音旋钮闪烁', '琴弦调音亮光'],
  },
  events: ['ui.ready'],
  timing: 'once', duration: 1.25, extent: 1.85, extentMax: 2.95,
  kind: 'glow', objects: ['pegs', 'strings'],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of tuning keys in the row.' },
    spacing: { default: 1.02, min: 0.88, max: 1.22, about: 'Distance between neighbouring posts.' },
    radius: { default: 0.31, min: 0.23, max: 0.37, about: 'Radius of each winding post and its reflection path.' },
    turns: { default: 1.12, min: 0.45, max: 1.65, about: 'Revolutions of light around each cap.' },
    reach: { default: 0.72, min: 0.42, max: 0.83, about: 'Length of the longest ray of each glint.' },
    breadth: { default: 0.21, min: 0.12, max: 0.34, about: 'Width of the rays where they meet.' },
    sweep: { default: 2.55, min: 1.2, max: 4.6, about: 'Length of the following rim highlight in radians.' },
    tilt: { default: 0.38, min: -0.55, max: 0.78, about: 'Angle of the row of tuners in radians.' },
  },
  variants: {
    brass: { about: 'Broad warm reflections on an antique pair of brass keys.', colors: ['#ffbf50', '#9d4621', '#fff191'], params: { count: 2, radius: 0.37, turns: 0.64, breadth: 0.3 } },
    concert: { about: 'Four closely spaced steel keys catch a fast pass of blue stage light.', colors: ['#85ceff', '#474fac', '#acfff6'], params: { count: 4, spacing: 0.89, tilt: -0.46, turns: 1.5, reach: 0.47 } },
    reflections: { about: 'Long slender glints for a headstock already drawn by the game.', objects: false, params: { reach: 0.78, breadth: 0.15, sweep: 3.7, tilt: 0 } },
  },
  build: winding(false),
  reduced: winding(true),
});
