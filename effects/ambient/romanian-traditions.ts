import { bump, clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { eaveShadow, ochreWall } from '../../shapes/ambient-ochre-wall.ts';

type Params = 'bands' | 'washDepth' | 'sunAngle' | 'wallWidth' | 'wallHeight' | 'sunrise' | 'shadow' | 'flare' | 'dust';

// Three seconds: the standing wall is still, so the period only has to divide the dust's lives.
const PERIOD = 3;
// How far past its band count the front must run for the last band to have settled (see the wall shape).
const SETTLED = 1.7;
// Share of the wall that the standing quad leaves round it, as the shapes draw the wall in 0.96 of their quad.
const QUAD = 0.96;
// Seconds the wall takes to come away after stop().
const RELEASE = 1.2;

/** Both versions share one builder; `calm` is the reduced-motion one: the wall is washed and settled at once. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const bands = Math.round(fx.p.bands);
  const W = fx.p.wallWidth;
  const H = fx.p.wallHeight;
  const rise = calm ? 0.4 : fx.p.sunrise;
  const last = bands + SETTLED;
  const shear = fx.p.sunAngle;
  const size: [number, number] = [W / 2 / QUAD, H / 2 / QUAD];
  const pos: [number, number] = [0, H / 2];
  const wall = { bands, depth: fx.p.washDepth, flare: fx.p.flare, shear, grain: 0.1 };
  const eaves = { strip: 0.07, shear };
  // The eave shadow reaches down about this share of the wall when the sun is low, and shortens as it climbs.
  const low = Math.min(0.9, fx.p.shadow * 2.2);

  // ---- The dawn: the wall comes up from its base in its night tone, then the sun warms it band by band. The copy
  // that stands afterwards starts exactly where this ends, with every band settled and the shadow at its last length.
  const arrive = ramp(0, 1, ease.outCubic);
  const upTo = (u: number): number => arrive(clamp01(u / 0.12));
  const sunFront = calm ? last : undefined;
  fx.shape(ochreWall, {
    name: 'wall', loop: false, dur: rise, pos, size, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
    p: { ...wall, front: sunFront ?? ((u) => last * ease.smooth(clamp01((u - 0.1) / 0.9))), keep: upTo },
  });
  fx.shape(eaveShadow, {
    name: 'eaves', loop: false, dur: rise, pos, size, color: 'dark', glow: 0,
    p: { ...eaves, len: (u) => (calm ? fx.p.shadow : fx.p.shadow + (low - fx.p.shadow) * (1 - ease.smooth(clamp01((u - 0.1) / 0.9)))), keep: upTo },
  });
  if (soft && !calm) {
    // A warm bloom rides the band the sun has reached.
    fx.shape(glow, {
      name: 'bloom', loop: false, dur: rise, size: [W / 2 + 0.4, 0.5 + H / bands], color: 'accent', color2: 'core', glow: 1,
      pos: (u) => [0, H * clamp01(ease.smooth(clamp01((u - 0.1) / 0.9)) * (last / bands) - 0.5 / bands)],
      alpha: (u) => 0.7 * bump(0.5)(u), p: { radius: 1, power: 1.8 },
    });
  }

  // ---- Standing: the settled wall and its shadow, until stop(): the sunlight leaves from the top down.
  const shut = { alpha: keys([0, 1], [0.9, 1], [1, 0]) };
  fx.shape(ochreWall, {
    name: 'wall', at: rise, pos, size, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
    p: { ...wall, front: last, keep: 1 }, close: { ...shut, p: { keep: ramp(1, 0, ease.in) } },
  });
  fx.shape(eaveShadow, {
    name: 'eaves', at: rise, pos, size, color: 'dark', glow: 0,
    p: { ...eaves, len: fx.p.shadow, keep: 1 }, close: { ...shut, p: { keep: ramp(1, 0, ease.in) } },
  });

  // Dust turning gold in the light, drifting up the wall. Lives divide the period.
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity * (calm ? 0.5 : 1), life: [0.9, 1.5],
    from: { shape: 'box', w: W * 0.9, h: H * 0.9, at: [0, H / 2] }, dir: Math.PI / 2 - shear, spread: 1, speed: [0.05, 0.25],
    gravity: -0.12, size: [0.04, 0.09], sizeOver: flat ? keys([0, 0.6], [0.2, 1], [0.7, 0.8], [0.85, 0]) : keys([0, 0.3], [0.25, 1], [1, 0]),
    color: ['core', 'accent', 'primary'], alphaOver: flat ? undefined : fade(0.25, 0.4), glow: 0.9,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('rise', { volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.romanian-traditions',
  title: 'Ochre wall at dawn',
  category: 'ambient',
  kind: 'wash',
  objects: ['wall', 'eaves'],
  use: 'A plastered ochre wall warms band by band at sunrise and settles into its day tone under its eaves; play it as a backdrop, its base at the point you place it, and stop it to let the light leave.',
  find: {
    en: ['sunrise', 'dawn light', 'ochre wall', 'plaster wall', 'village wall', 'morning sun', 'warm wall', 'golden hour', 'folk architecture'],
    zh: ['日出', '黎明', '赭石墙', '抹灰墙', '乡村', '晨光', '金色时刻'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 3,
  center: [0, 1.6],
  extentMax: 4.4,
  params: {
    bands: { default: 6, min: 3, max: 10, about: 'How many bands the wall warms in, from base to eaves; rounded to a whole number.' },
    washDepth: { default: 0.6, min: 0.15, max: 1, about: 'How deep the settled tone is: 1 is the full deep tone, 0.15 barely deeper than the lit ochre.' },
    sunAngle: { default: 0.2, min: -0.5, max: 0.5, about: 'The slant of the sun: the bands and the eave shadow lean this much, negative to the other side.' },
    wallWidth: { default: 5, min: 3, max: 7, about: 'Width of the wall in units.' },
    wallHeight: { default: 3.2, min: 2, max: 4.5, about: 'Height of the wall in units.' },
    sunrise: { default: 3.6, min: 1.5, max: 6, about: 'Seconds the sunrise takes to climb the wall.' },
    shadow: { default: 0.22, min: 0, max: 0.4, about: 'How far down the wall the eave shadow settles, as a share of its height; 0 leaves only the overhang.' },
    flare: { default: 1, min: 0.3, max: 1.5, about: 'How brightly each band flares as the sun reaches it before it settles.' },
    dust: { default: 8, min: 0, max: 24, about: 'Specks of dust catching the light each second; 0 for none.' },
  },
  variants: {
    goldenWash: {
      about: 'In soft lighting a golden wash rises and fades, leaving motes of dust in the air.',
      colors: ['#ffca38', '#e39c36', '#ffcf10'], glow: 1.45,
      params: { wallWidth: 5, wallHeight: 3, sunrise: 5, dust: 14, bands: 3 },
      parts: {
        wall: { off: true }, eaves: { off: true }, bloom: { size: 1.8 },
        dust: { size: 2.5, colors: ['#f6a526', '#bb6515', '#fabe3a'] },
      },
    },
    blushDawn: {
      about: 'A rosy first light, slow to climb, with a deep wine tone settling into the wall.',
      colors: ['#ff9a7a', '#7a2f3a', '#ffe0cf'], params: { sunrise: 5, washDepth: 0.9 }, speed: 0.9,
    },
    midday: {
      about: 'A short, bright wash: a fast sunrise, a pale tone and almost no eave shadow.',
      colors: ['#f2d27a', '#b88a2c', '#fff4cf'], params: { sunrise: 1.8, washDepth: 0.2, shadow: 0.04, flare: 0.5 },
    },
    longEaves: {
      about: 'Deep eaves throw a long shadow down a tall wall in many narrow bands.',
      params: { bands: 9, wallHeight: 4.2, shadow: 0.4, sunAngle: -0.35 },
    },
    cottage: {
      about: 'A small, wide cottage wall with a few broad bands and plenty of dust in the light.',
      params: { bands: 4, wallWidth: 6.5, wallHeight: 2.2, dust: 18 },
    },
    morningFade: {
      about: 'A broad warm gold morning light wash swells gently across the scene and fades out with shimmering sunlit motes.',
      colors: ['#ffd700', '#d97706', '#ffb703'], glow: 1.55,
      params: { wallWidth: 4.6, wallHeight: 2.6, sunrise: 5.8, dust: 22, bands: 3 },
      parts: {
        wall: { off: true }, eaves: { off: true },
        bloom: { size: 1.9, stretch: [1, 1.3], colors: ['#d97706', '#ffb703'], saturation: 1.35, alpha: 1.45 },
        dust: { size: 1.9, colors: ['#f59e0b', '#c26900', '#ffd000'] },
      },
    },
    softWallLight: {
      about: 'Soft warm-white light slowly creeps across a plain plaster wall with a gentle delayed glow.',
      colors: ['#d8cbb8', '#524b44', '#f2e6d0'], glow: 0.85, speed: 0.7,
      params: { bands: 3, washDepth: 0.2, sunAngle: 0.15, sunrise: 6, shadow: 0, flare: 0.3, dust: 0 },
      parts: {
        eaves: { off: true },
        bloom: { size: 1.6, alpha: 0.55 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
