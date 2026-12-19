import { bump, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { alpenglowBand, cirrusBands, horizonGlow, twilightGradient } from '../../shapes/ambient-twilight-sky.ts';

type Param =
  | 'horizon'
  | 'deepen'
  | 'alpenglow'
  | 'afterglow'
  | 'sunOffset'
  | 'clouds'
  | 'cloudDrift'
  | 'stars'
  | 'softness';

/** Half-size of the effect's square in world units, used to frame the emerging zenith stars. */
const EXTENT = 5;
/** Seconds the twilight transition takes: warm golden-amber sky deepening smoothly into evening violet, then clearing. */
const DURATION = 6;

/**
 * Smooth amber-to-violet twilight sky. Shared by the normal and reduced-motion versions: in `calm` mode, the sky
 * holds a serene mid-twilight balance without sweeping motion, drifting clouds, or twinkling stars, fading gently in
 * and out.
 *
 * Colours: `primary` paints the warm amber lower sky and sunlit cloud undersides, `secondary` paints the deepening
 * violet zenith and cloud shadows, `accent` paints the luminous mid-sky alpenglow belt and backlit cirrus strata,
 * and `core` paints the radiant horizon solar heart and the first evening stars.
 */
function buildSky(fx: Fx<Param>, calm: boolean): void {
  const { horizon, deepen, alpenglow, afterglow, sunOffset, clouds, cloudDrift, stars, softness } = fx.p;
  const px = fx.look.theme.pixel;
  const flat = fx.look.solid > 0;
  const seed = fx.rand.next();

  // Gentle overall intensity lift, kept modest on full-screen post layers so nothing blows out or flashes.
  const strength = Math.min(1.12, 0.78 + 0.22 * fx.intensity);
  // In reduced motion, keep opacity gentle so brightness never swings by more than a tenth (zero flash transitions).
  const calmScale = calm ? 0.24 : 1;

  // How far twilight has deepened across the sky (0..1): starts warm amber and sweeps smoothly downward into violet.
  const startDepth = 0.08;
  const endDepth = Math.min(0.92, startDepth + 0.82 * deepen);
  const progress = calm
    ? (): number => startDepth + (endDepth - startDepth) * 0.55
    : (u: number): number => startDepth + (endDepth - startDepth) * ease.inOut(Math.min(1, Math.max(0, (u - 0.06) / 0.74)));

  // Smooth fade-in and fade-out envelopes reaching exact zero before the end (no ghosts or tail pops).
  const fadeIn = calm ? 0.24 : 0.12;
  const fadeOut = calm ? 0.66 : 0.78;
  const skyAlpha = keys([0, 0], [fadeIn, 0.84 * strength * calmScale], [fadeOut, 0.86 * strength * calmScale], [0.96, 0], [1, 0]);

  // 1. Main vertical twilight sky gradient (amber lower sky -> rose-magenta mid-sky -> deepening violet zenith).
  fx.post(twilightGradient, {
    name: 'sky',
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: skyAlpha,
    p: { horizon, progress, soften: softness, sunX: sunOffset, px },
  });

  // 2. Solar afterglow resting on the horizon, warm and broad at first, settling low as violet deepens.
  if (afterglow > 0) {
    const heartRole = fx.recoloured('afterglow', true) ? 'primary' : 'core';
    const glowScale = calm ? 0.14 : 1;
    const sink = calm
      ? (): number => 0.45
      : (u: number): number => ease.inOut(Math.min(1, Math.max(0, (u - 0.08) / 0.74)));
    fx.post(horizonGlow, {
      name: 'afterglow',
      color: heartRole,
      color2: 'primary',
      alpha: keys(
        [0, 0],
        [fadeIn + 0.02, 0.68 * afterglow * strength * glowScale],
        [0.45, 0.60 * afterglow * strength * glowScale],
        [fadeOut, 0.34 * afterglow * strength * glowScale],
        [0.95, 0],
        [1, 0],
      ),
      p: { horizon, sunX: sunOffset, reach: 0.35 + 0.65 * afterglow, sink, soften: softness, px },
    });
  }

  // 3. Luminous mid-sky alpenglow belt riding the descending frontier between amber and violet.
  fx.post(alpenglowBand, {
    name: 'alpenglow',
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    alpha: keys(
      [0, 0],
      [fadeIn + 0.04, 0.34 * alpenglow * strength * calmScale],
      [0.48, 0.62 * alpenglow * strength * calmScale],
      [fadeOut, 0.42 * alpenglow * strength * calmScale],
      [0.95, 0],
      [1, 0],
    ),
    p: { horizon, progress, width: 0.20 + 0.28 * alpenglow, sunX: sunOffset, soften: softness, px },
  });

  // 4. Drifting high-altitude cirrus cloud strata catching the warm amber underside and deepening violet tops.
  if (clouds > 0) {
    fx.post(cirrusBands, {
      name: 'clouds',
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      alpha: keys(
        [0, 0],
        [fadeIn + 0.02, 0.56 * clouds * strength * calmScale],
        [fadeOut, 0.52 * clouds * strength * calmScale],
        [0.94, 0],
        [1, 0],
      ),
      p: { horizon, progress, density: clouds, drift: calm ? 0 : cloudDrift, seed, sunX: sunOffset, px },
    });
  }

  // 5. First evening stars emerging in the deep violet zenith once dusk settles in.
  if (!calm && stars > 0) {
    const starColors = fx.recoloured('stars', true)
      ? (['primary', 'accent'] as const)
      : (['core', 'accent', 'primary'] as const);
    fx.sprites({
      name: 'stars',
      sprite: 'mote',
      at: DURATION * 0.38,
      emit: DURATION * 0.26,
      count: Math.round(stars * fx.intensity),
      life: [1.4, 1.8],
      from: { shape: 'box', w: 8.8, h: 3.0, at: [0, 2.7] },
      speed: 0,
      size: flat ? [0.06, 0.11] : [0.085, 0.16],
      sizeOver: bump(0.45),
      alphaOver: flat ? undefined : bump(0.45),
      color: starColors,
      glow: flat ? 0 : 0.9,
    });
  }

  fx.sound('rise', { volume: 0.3, pitch: 0.65 });
}

export default defineEffect({
  id: 'ambient.twilight-sky',
  title: 'Twilight sky',
  category: 'ambient',
  use: 'A smooth full-screen sky gradient that deepens from warm golden amber at the horizon into rich twilight violet overhead, with sunlit cirrus wisps and emerging stars. Play it once over the whole screen as dusk falls.',
  find: {
    en: [
      'amber sky deepening to violet',
      'amber to violet sky',
      'twilight sky',
      'dusk gradient',
      'sunset sky gradient',
      'golden hour to dusk',
      'evening sky',
      'alpenglow sky',
      'amber sunset',
      'violet dusk',
    ],
    zh: ['黄昏天空', '暮色渐变', '琥珀紫罗兰天空', '日落晚霞', '暮光天空', '傍晚天空'],
  },
  events: ['level.start', 'scene.change', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: EXTENT,
  kind: 'wash',
  objects: [],
  params: {
    horizon: {
      default: -0.78,
      min: -1,
      max: 0,
      about: 'Height of the horizon line on screen, from -1 at the bottom edge to 0 the vertical middle.',
    },
    deepen: {
      default: 0.72,
      min: 0.25,
      max: 1,
      about: 'How far down the twilight violet descends across the sky by dusk: 0.25 leaves a broad amber sky, 1 deepens nearly to the horizon.',
    },
    alpenglow: {
      default: 0.65,
      min: 0.15,
      max: 1,
      about: 'Strength and breadth of the luminous mid-sky twilight band glowing between the amber horizon and the violet zenith.',
    },
    afterglow: {
      default: 0.75,
      min: 0,
      max: 1,
      about: 'Brightness and reach of the warm solar afterglow resting on the horizon; 0 for none.',
    },
    sunOffset: {
      default: 0,
      min: -0.75,
      max: 0.75,
      about: 'Horizontal position of the setting sun afterglow along the horizon, from -0.75 left to 0.75 right.',
    },
    clouds: {
      default: 0.6,
      min: 0,
      max: 1,
      about: 'Density of high wispy cirrus cloud bands catching the twilight light; 0 for none.',
    },
    cloudDrift: {
      default: 0.5,
      min: 0.1,
      max: 1.5,
      about: 'Speed at which the high cirrus cloud wisps drift across the twilight sky.',
    },
    stars: {
      default: 28,
      min: 0,
      max: 70,
      about: 'Evening stars emerging in the deep violet zenith as twilight settles; 0 for none. Rounded to a whole number.',
    },
    softness: {
      default: 1,
      min: 0.25,
      max: 2.2,
      about: 'Smoothness of the vertical sky gradient in soft themes and number of stepped bands in flat themes.',
    },
  },
  variants: {
    amberViolet: {
      about: 'The classic dusk gradient: warm golden-amber horizon deepening smoothly through rose alpenglow into rich twilight violet overhead.',
      colors: ['#ffaa2b', '#2e1163', '#e0487f', '#ffe8a3'],
      params: { deepen: 0.78, alpenglow: 0.75, afterglow: 0.85, clouds: 0.55, stars: 32 },
    },
    clearDusk: {
      about: 'A pure, cloudless full-bleed twilight sky gradient with silky blending and a broad golden afterglow.',
      colors: ['#ffb833', '#3b1578', '#ff6e7a', '#fff1b8'],
      params: { clouds: 0, stars: 16, softness: 2.0, horizon: -1, afterglow: 0.9 },
    },
    bloodSunset: {
      about: 'A dramatic crimson-and-indigo desert sunset with heavy backlit cirrus bands and an off-centre blazing horizon.',
      colors: ['#ff5a1f', '#1c0f47', '#d92662', '#ffd27a'],
      params: { clouds: 1, cloudDrift: 1.1, sunOffset: -0.5, deepen: 0.9, stars: 0 },
    },
    nordicTwilight: {
      about: 'A cool, lingering arctic dusk: pale honey gold melting slowly into deep sapphire-violet under a crowded starfield.',
      colors: ['#e8c36b', '#12184a', '#7868c8', '#eef6ff'],
      speed: 0.65,
      params: { deepen: 0.95, stars: 65, afterglow: 0.45, clouds: 0.35, horizon: -0.45 },
    },
    goldenHour: {
      about: 'A lingering warm amber sky where violet barely crowns the zenith and a bright sun afterglow fills the lower sky.',
      colors: ['#ffbe3b', '#52227a', '#ff7b54', '#fff5cc'],
      params: { deepen: 0.32, afterglow: 1, alpenglow: 0.85, sunOffset: 0.45, stars: 8 },
    },
    darkeningCloudSky: {
      about: 'A bright blue sky deepening into dark cobalt between drifting white clouds.',
      colors: ['#6ec4ff', '#051747', '#1a5cc4', '#ffffff'],
      intensity: 1.55,
      params: { horizon: -1, deepen: 1, afterglow: 0, clouds: 0.92, cloudDrift: 0.35, stars: 0, softness: 1.4 },
      parts: {
        alpenglow: { off: true },
        clouds: { colors: ['#ffffff', '#ffffff', '#ffffff'] },
      },
    },
    greyToGold: {
      about: 'An overcast grey sky warming smoothly into luminous dawn gold with soft drifting cloud wisps.',
      colors: ['#7c848f', '#ffd238', '#f2bd52', '#fff3bd'],
      intensity: 1.4,
      params: { horizon: -1, deepen: 1, alpenglow: 0.45, afterglow: 0, clouds: 0.4, cloudDrift: 0.4, stars: 0, softness: 0.78 },
      parts: {
        clouds: { colors: ['#e5dec9', '#99a2ad', '#ffe170'] },
      },
    },
    tanToBurnt: {
      about: 'A sandy tan sky deepens to burnt orange from overhead down to the horizon.',
      colors: ['#ddbd90', '#9d390f', '#c88c54', '#ffe0ad'],
      intensity: 1.5,
      params: { horizon: -1, deepen: 1, alpenglow: 0.24, afterglow: 0.18, clouds: 0.58, cloudDrift: 0.3, stars: 0, softness: 0.74 },
    },
  },
  build(fx) {
    buildSky(fx, false);
  },
  // Reduced motion: serene mid-twilight sky balance fading gently in and out with no sweeping motion, drift or twinkling stars.
  reduced(fx) {
    buildSky(fx, true);
  },
});
