import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Paint, Vec2 } from '../../core/index.ts';
import { lensedStar } from '../../shapes/starlight-mirage.ts';

type Params = 'span' | 'width' | 'amplitude' | 'waves' | 'bend' | 'stars' | 'starSize' | 'cycles';

function mirage(fx: Fx<Params>, calm: boolean) {
  const { span, width, amplitude, waves, bend, stars, starSize, cycles } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.angle();
  const flat = fx.look.solid > 0;
  const clock = (u: number) => calm ? 0.14 * Math.sin(TAU * u) : TAU * u * Math.round(cycles);
  const taper = (s: number) => Math.pow(Math.max(0, Math.sin(s * Math.PI)), 0.68);
  // The long wave and a shorter counterwave change the curvature at each crest.
  function ridge(s: number, u: number) {
    const t = clock(u);
    const a = TAU * waves * s + phase;
    return amplitude * taper(s) * (Math.sin(a - t) + 0.26 * Math.sin(1.76 * a + t));
  }
  const closeBand = { size: keys([0, 1], [0.45, 0.48], [0.78, 0]), alpha: keys([0, 1], [0.54, 1], [0.78, 0]) };
  const closeStar = { size: keys([0, 1], [0.25, 0.9], [0.63, 0]), alpha: keys([0, 1], [0.46, 1], [0.63, 0]) };
  function strand(offset: number, thickness: number, name: string, color: Paint, alpha: number) {
    fx.ribbon({
      name, color, segments: name === 'haze' ? 32 : 40, alpha, glow: flat ? 0 : 0.65,
      path: (s, u) => {
        const split = 0.68 + 0.5 * Math.cos(TAU * s * 2.6 + clock(u) + phase);
        return [(s - 0.5) * span, ridge(s, u) + offset * width * taper(s) * split];
      },
      width: width * thickness * k, taper,
      close: closeBand,
    });
  }
  if (!flat) strand(0, 2.8, 'haze', ['secondary', 'primary', 'secondary'], 0.19);
  strand(-0.23, 0.98, 'haze', ['primary', 'secondary', 'primary', 'secondary'], flat ? 1 : 0.58);
  strand(0.61, 0.17, 'fringe', ['secondary', 'accent', 'primary', 'accent'], 1);
  strand(-0.98, 0.11, 'fringe', ['accent', 'primary', 'accent'], 1);
  strand(0, 0.48, 'band', ['accent', 'primary', 'accent', 'primary'], 1);
  strand(0.04, 0.14, 'band', ['primary', 'core', 'core', 'accent'], 1);

  // Stars have fixed sky coordinates. Only the optical image moves: smoothly
  // pull it towards the ridge, stretching it along the local tangent near focus.
  const count = Math.round(stars * fx.intensity);
  const foreground: (() => void)[] = [];
  for (let i = 0; i < count; i++) {
    const near = i % 4 === 0;
    const s = near
      ? 0.1 + 0.8 * (i / 4 + fx.rand.range(0.24, 0.76)) / Math.ceil(count / 4)
      : 0.055 + 0.89 * ((i * 0.618034 + fx.rand.range(0, 0.065)) % 1);
    const y = fx.rand.sign() * (near ? fx.rand.range(0.08, 0.74) : fx.rand.range(0.72, 1.92)) * (0.52 + 0.48 * taper(s));
    const r = starSize * fx.rand.range(0.74, 1.2) * (near ? 1.43 : 1.01) * (flat ? 1.13 : 1);
    const twinkle = fx.rand.angle();
    const delta = (u: number) => ridge(s, u) - y;
    const focus = (u: number) => Math.exp(-Math.pow(delta(u) / (0.48 + width), 2)) * taper(s);
    const slope = (u: number) => Math.atan((ridge(s + 0.004, u) - ridge(s - 0.004, u)) / (0.008 * span));
    const pos = (u: number): Vec2 => {
      const shift = bend * delta(u) * focus(u);
      return [(s - 0.5) * span - shift * Math.sin(slope(u)), y + shift];
    };
    const radius = (u: number) => r * (1 + (calm ? 0.03 : 0.17) * Math.sin(TAU * u + twinkle));
    if (near) {
      foreground.push(() => fx.shape(lensedStar, {
        name: 'stars', pos, rot: u => slope(u) * focus(u),
        size: [u => radius(u) * 1.28 * (1 + 1.48 * Math.tanh(bend * focus(u))), u => radius(u) * 1.28],
        color: 'accent', color2: 'core', glow: 0.57,
        p: { focus, bend: u => -0.53 * focus(u) * Math.sin(TAU * s * waves + phase - clock(u)) },
        close: closeStar,
      }));
    } else {
      // Crossed, tapered rays share the band's ribbon batch. Keep their
      // positions on the same refracted sky, independent of wind and lift.
      for (const vertical of [false, true]) {
        fx.ribbon({
          name: 'stars', segments: 2, glow: 0.55, close: closeStar,
          color: i % 2 ? ['primary', 'core', 'primary'] : ['secondary', 'primary', 'secondary'],
          path: (v, u) => {
            const [x0, y0] = pos(u);
            const arm = (v - 0.5) * radius(u);
            return vertical ? [x0, y0 + arm * 1.75] : [x0 + arm * (1.3 + bend * focus(u)), y0];
          },
          width: u => radius(u) * (vertical ? 0.47 : 0.54),
          taper: v => Math.pow(1 - Math.abs(2 * v - 1), 1.65),
        });
      }
    }
  }
  for (const draw of foreground) draw();
  fx.sound('portal', { loop: true, volume: 0.16, pitch: 1.25 });
}

export default defineEffect({
  id: 'cosmic.starlight-mirage',
  title: 'Starlight mirage',
  category: 'cosmic',
  kind: 'shimmer',
  objects: ['stars'],
  use: 'Place across a patch of sky where a passing gravitational fold bends the image of the stars.',
  find: {
    en: ['wavering light band bending stars', 'gravitational lensing', 'rippling starfield', 'stellar mirage', 'space distortion ribbon'],
    zh: ['扭曲星光的波动光带', '引力透镜', '星空折射', '空间扭曲波纹'],
  },
  events: ['portal.open'],
  timing: 'loop', duration: 3, attack: 0.3, release: 0.58,
  extent: 3.3, extentMax: 4.25,
  params: {
    span: { default: 6, min: 4.4, max: 7.6, about: 'Distance between the two tips of the light band.' },
    width: { default: 0.32, min: 0.18, max: 0.55, about: 'Breadth of the lens and its split fringes.' },
    amplitude: { default: 0.54, min: 0.2, max: 0.82, about: 'Height of the travelling crests.' },
    waves: { default: 1.56, min: 0.78, max: 2.45, about: 'Number of long waves across the band.' },
    bend: { default: 0.87, min: 0.24, max: 1.25, about: 'How far each star is pulled and stretched by the lens.' },
    stars: { default: 31, min: 14, max: 46, about: 'Number of star images scattered around the band.' },
    starSize: { default: 0.15, min: 0.1, max: 0.22, about: 'Radius of individual diffraction flares.' },
    cycles: { default: 1, min: 1, max: 3, about: 'Whole wave cycles in a three-second loop.' },
  },
  variants: {
    solarWind: { about: 'A fast copper ripple crosses a sparse sky during a solar storm.', colors: ['#ff8138', '#b73156', '#ffe683'], params: { cycles: 2, waves: 2.3, stars: 16, width: 0.22 } },
    deepLens: { about: 'A broad violet fold pulls a dense cluster into bright arcs near a rift.', colors: ['#9274ff', '#5534bb', '#5fffea'], params: { waves: 0.95, width: 0.49, bend: 1.23, stars: 43 } },
    iceThread: { about: 'A fine icy filament barely disturbs the large guide stars of a navigation chart.', colors: ['#6dcfff', '#5062ba', '#c3fff7'], params: { amplitude: 0.23, width: 0.18, stars: 18, starSize: 0.21, bend: 0.42 }, parts: { fringe: { off: true } } },
  },
  build(fx) { mirage(fx, false); },
  reduced(fx) { mirage(fx, true); },
});
