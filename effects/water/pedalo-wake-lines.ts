import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import {
  pedaloHull,
  pedaloPaddleWheel,
  pedaloSkySheen,
  pedaloWakeVee,
} from '../../shapes/water-pedalo-wake-lines.ts';

type Params =
  | 'glossStrength'
  | 'hullHue'
  | 'sheenSweep'
  | 'hullSize'
  | 'wakeSpread'
  | 'wakeLines'
  | 'bobHeight'
  | 'sprayRate';

// Two seconds: a whole number of drawings at both 15 fps (30 in toon) and 12 fps (24 in pixel), so stepped loops never stutter.
const PERIOD = 2;
// Seconds the opening glide-in takes before handing off seamlessly into the sustained hold.
const OPEN = 0.25;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// Share of the release by which standing parts have shrunk cleanly to nothing.
const GONE = 0.78;

/** Clean solid shrink-out over the release: a gentle settle then a swift shut to 0, leaving no flat-theme ghost. */
const shut = (e: number): number => {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  if (e >= GONE) return 0;
  return 1.04 * (1 - ease.in((e - 0.14) / (GONE - 0.14)));
};

/** Slightly quicker solid withdraw for the lake wake surface so the wake dissolves cleanly under the coasting hull. */
const shutWake = (e: number): number => {
  if (e < 0.12) return 1 + 0.03 * ease.out(e / 0.12);
  if (e >= 0.64) return 0;
  return 1.03 * (1 - ease.in((e - 0.12) / (0.64 - 0.12)));
};

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.hullSize;
  const gloss = fx.p.glossStrength;
  const hue = fx.p.hullHue;
  const sweep = fx.p.sheenSweep;
  const spread = fx.p.wakeSpread;
  const lines = Math.round(fx.p.wakeLines);
  const bobAmp = calm ? 0 : fx.p.bobHeight;
  const k = Math.sqrt(fx.intensity);

  // Look traits read from the look's own numbers, never by theme id.
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0 || !soft;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';

  // Seeded phase so different seeds begin at different bob/sheen moments while every 2 s period closes cleanly.
  const phase = fx.rand.next();

  // Gentle vertical lake bob and subtle pitch rocking shared across hull, sky sheen, and stern paddle wheel.
  const bobLoop = (u: number): number => bobAmp * Math.sin((u + phase) * TAU);
  const bobIntro = (u: number): number => bobAmp * Math.sin(((u - 1) * (OPEN / PERIOD) + phase) * TAU);
  const pitchLoop = (u: number): number => (calm ? 0.02 : 0.055 * Math.cos((u + phase) * TAU));
  const pitchIntro = (u: number): number => (calm ? 0.02 : 0.055 * Math.cos(((u - 1) * (OPEN / PERIOD) + phase) * TAU));

  // Broad sky reflection band drifts smoothly along the curved side and settles near the sunny bow shoulder.
  const slideLoop = (u: number): number => (calm ? 0.22 : 0.14 + 0.72 * Math.sin((u + phase) * TAU));
  const slideIntro = (u: number): number =>
    calm ? 0.22 : 0.14 + 0.72 * Math.sin(((u - 1) * (OPEN / PERIOD) + phase) * TAU);

  // Geometry in effect units (pedalo cruises toward +x, wake fans backward toward -x).
  const hullCx = 0.24 * S;
  const hullCy = 0.08 * S;
  const hullW = 1.05 * S;
  const hullH = 0.72 * S;

  const wheelDx = -0.72 * S;
  const wheelDy = -0.10 * S;
  const wheelR = 0.31 * S;

  const wakeCx = -0.24 * S - 0.24 * spread * S;
  const wakeCy = -0.18 * S;
  const wakeW = (0.76 + 0.44 * spread) * S;
  const wakeH = (0.48 + 0.34 * spread) * S;

  // Solid opening grow-in around the boat's waterline so all parts arrive locked together with zero flat-theme fade ghost.
  const introScale = (u: number): number => 0.2 + 0.8 * ease.outCubic(u);
  const introAlpha = (u: number): number => (u < 1 ? 1 : 0);

  // ---- 1. Fanning V-shaped wake lines and trailing water ripples on the lake surface
  fx.shape(pedaloWakeVee, {
    name: 'wakeLines', loop: false, dur: OPEN, space: 'ground',
    pos: (u) => {
      const sc = introScale(u);
      return [wakeCx * sc, wakeCy * sc];
    },
    size: [(u) => wakeW * introScale(u), (u) => wakeH * introScale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.42 : 0,
    alpha: introAlpha,
    p: {
      spread, lines,
      phase: (u) => (calm ? 0.2 : (u - 1) * (OPEN / PERIOD) * 2 + phase),
      flat: flat ? 1 : 0,
    },
  });
  fx.shape(pedaloWakeVee, {
    name: 'wakeLines', at: OPEN, space: 'ground',
    pos: [wakeCx, wakeCy],
    size: [wakeW, wakeH],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.42 : 0,
    close: { size: shutWake },
    p: {
      spread, lines,
      phase: (u) => (calm ? 0.2 : u * 2 + phase),
      flat: flat ? 1 : 0,
    },
  });

  // ---- 2. Rotating stern paddle wheel tucked behind the hull
  fx.shape(pedaloPaddleWheel, {
    name: 'paddleWheel', loop: false, dur: OPEN,
    pos: (u) => {
      const sc = introScale(u);
      return [(hullCx + wheelDx) * sc, (hullCy + wheelDy + bobIntro(u)) * sc];
    },
    size: (u) => wheelR * introScale(u),
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: 0,
    alpha: introAlpha,
    p: { spin: (u) => (calm ? 0.15 : (u - 1) * (OPEN / PERIOD) * 2 + phase) },
  });
  fx.shape(pedaloPaddleWheel, {
    name: 'paddleWheel', at: OPEN,
    pos: (u) => [hullCx + wheelDx, hullCy + wheelDy + bobLoop(u)],
    size: wheelR,
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: 0,
    close: { size: shutWake },
    p: { spin: (u) => (calm ? 0.15 : u * 2 + phase) },
  });

  // ---- 3. Glossy round-nosed candy pedalo hull, twin cockpit seats and canopy rail
  fx.shape(pedaloHull, {
    name: 'hull', loop: false, dur: OPEN,
    pos: (u) => {
      const sc = introScale(u);
      return [hullCx * sc, (hullCy + bobIntro(u)) * sc];
    },
    size: [(u) => hullW * introScale(u), (u) => hullH * introScale(u)],
    rot: pitchIntro,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.18 : 0,
    alpha: introAlpha,
    p: { hullHue: hue, gloss },
  });
  fx.shape(pedaloHull, {
    name: 'hull', at: OPEN,
    pos: (u) => [hullCx, hullCy + bobLoop(u)],
    size: [hullW, hullH],
    rot: pitchLoop,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.18 : 0,
    close: { size: shut },
    p: { hullHue: hue, gloss },
  });

  // ---- 4. Broad, soft band of sky reflection sliding along the curved glossy hull side
  fx.shape(pedaloSkySheen, {
    name: 'skySheen', loop: false, dur: OPEN,
    pos: (u) => {
      const sc = introScale(u);
      return [hullCx * sc, (hullCy + bobIntro(u)) * sc];
    },
    size: [(u) => hullW * introScale(u), (u) => hullH * introScale(u)],
    rot: pitchIntro,
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.92 : 0,
    alpha: introAlpha,
    p: { gloss, slide: slideIntro, sweep, flat: flat ? 1 : 0 },
  });
  fx.shape(pedaloSkySheen, {
    name: 'skySheen', at: OPEN,
    pos: (u) => [hullCx, hullCy + bobLoop(u)],
    size: [hullW, hullH],
    rot: pitchLoop,
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.92 : 0,
    close: { size: shut },
    p: { gloss, slide: slideLoop, sweep, flat: flat ? 1 : 0 },
  });

  // ---- 5. Sunlit water spray kicked up by the stern paddle wheel under real downward gravity and wind
  // Max life 0.5 s divides the 2.0 s period evenly (4 cycles), so the stream loops seamlessly.
  const sprayRate = fx.p.sprayRate * fx.intensity;
  const sprayColors: readonly Role[] = onLight ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];
  const dropSizeOver = pix
    ? keys([0, 0.45], [0.18, 1], [0.75, 0.85], [1, 0])
    : keys([0, 0.3], [0.18, 1], [0.8, 0.75], [1, 0.15]);
  fx.sprites({
    name: 'spray',
    sprite: 'mote',
    rate: sprayRate,
    life: [0.32, 0.5],
    from: { shape: 'box', w: 0.32 * S, h: 0.22 * S, at: [hullCx + wheelDx - 0.08 * S, hullCy + wheelDy + 0.08 * S] },
    dir: Math.PI * 0.72,
    spread: 0.85,
    speed: [0.85 * S, 1.55 * S],
    gravity: 3.4,
    drag: 0.65,
    size: [0.055, 0.095],
    sizeOver: dropSizeOver,
    alphaOver: pix ? undefined : fade(0.12, 0.35),
    color: sprayColors,
    glow: soft ? 0.82 : 0,
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  if (sprayRate > 0) {
    // Gentle splash settle as the pedalo coasts to a stop.
    fx.sprites({
      name: 'spray', when: 'stop', sprite: 'mote',
      count: Math.max(4, 0.35 * sprayRate), emit: 0.12, life: [0.22, 0.32],
      from: { shape: 'box', w: 0.5 * S, h: 0.16 * S, at: [hullCx + wheelDx, hullCy + wheelDy] },
      dir: Math.PI * 0.68, spread: 1.0, speed: [0.7 * S, 1.3 * S], gravity: 3.6, drag: 0.8,
      size: [0.055, 0.09], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.25), color: sprayColors, glow: soft ? 0.8 : 0,
    });
  }

  // ---- 6. Sparkling sun glints dancing across the wake and hull curve + warm water reflection light
  const glintColors: readonly Role[] = onLight ? ['primary', 'accent', 'secondary'] : ['core', 'primary', 'accent'];
  fx.sprites({
    name: 'sunGlints',
    sprite: 'spark',
    rate: 10 * fx.intensity,
    life: [0.32, 0.5],
    from: { shape: 'box', w: (1.1 + 0.45 * spread) * S, h: (0.45 + 0.25 * spread) * S, at: [-0.25 * S, -0.14 * S] },
    dir: Math.PI,
    spread: 0.45,
    speed: [0.22 * S, 0.48 * S],
    gravity: -0.45,
    drag: 0.9,
    rot: 'velocity',
    aspect: [1.8, 3.0],
    size: [0.052, 0.082],
    sizeOver: dropSizeOver,
    alphaOver: pix ? undefined : fade(0.18, 0.35),
    color: glintColors,
    glow: soft ? 0.95 : 0,
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'sunGlints', when: 'stop', dur: RELEASE * 0.72,
      pos: [hullCx + 0.2 * S, hullCy],
      size: 0.7 * S,
      color: 'accent', color2: 'core',
      glow: 1,
      alpha: keys([0, 0.5], [0.25, 0.4], [1, 0]),
      p: { power: 1.8 },
    });
  }

  fx.light({
    name: 'sunGlints', at: OPEN,
    pos: [hullCx + 0.1 * S, hullCy],
    color: 'primary',
    intensity: (u) => 0.75 + 0.15 * Math.cos((calm ? 0 : u + phase) * TAU),
    radius: S * 2.4,
    close: { alpha: keys([0, 1], [0.15, 1.1], [GONE, 0]) },
  });

  // Subtle opening glide feel (removed automatically in reduced motion) and timed summer-lake audio.
  fx.feel({ at: 0.04, zoom: 0.015 });
  fx.sound('rain', { loop: true, volume: 0.20 * Math.min(1.4, k), pitch: 1.15 });
  fx.sound('sparkle', { at: 0.15, volume: 0.22, pitch: 1.12 });
  fx.sound('whoosh', { when: 'stop', volume: 0.30, pitch: 0.86 });
}

export default defineEffect({
  id: 'water.pedalo-wake-lines',
  title: 'Pedalo wake lines',
  category: 'water',
  objects: ['paddleWheel', 'hull'],
  source: 'pedalo-wake-lines/pedalo-candy-hull-gloss',
  use: 'A glossy round-nosed leisure pedalo glides across a calm lake, throwing a sliding sky sheen along its curved hull and fanning V-shaped wake lines behind its stern.',
  find: {
    en: ['pedalo', 'pedal boat', 'wake lines', 'candy hull', 'hull gloss', 'lake wake', 'paddle wheel', 'summer boat'],
    zh: ['脚踏船', '船尾波纹', '湖面尾迹', '糖果船壳', '船身反光'],
  },
  events: ['slide', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.15,
  center: [-0.25, -0.10],
  extentMax: 4.05,
  elemental: true,
  params: {
    glossStrength: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'Brightness and thickness of the clear-coat sky reflection band gleaming across the curved hull.',
    },
    hullHue: {
      default: 0.35, min: 0, max: 1,
      about: 'Shifts the glossy candy hull paint across the palette between primary lacquer (0) and accent trim (1).',
    },
    sheenSweep: {
      default: 0.65, min: 0.15, max: 1.2,
      about: 'How far the soft sky reflection band slides along the rounded bow and side curve as light drifts over the deck.',
    },
    hullSize: {
      default: 1.35, min: 0.85, max: 1.9,
      about: 'Overall size scale of the pedalo hull, stern paddle wheel and wake footprint in units.',
    },
    wakeSpread: {
      default: 1.0, min: 0.45, max: 1.65,
      about: 'Opening width and reach of the fanning V-shaped wake lines trailing behind the stern.',
    },
    wakeLines: {
      default: 4, min: 2, max: 6,
      about: 'Number of parallel ripple lines fanning out on each side of the wake V; rounded to a whole number.',
    },
    bobHeight: {
      default: 0.08, min: 0.02, max: 0.18,
      about: 'Gentle vertical bobbing amplitude of the pedalo riding the summer lake ripples in units.',
    },
    sprayRate: {
      default: 16, min: 0, max: 38,
      about: 'Sunlit water droplets kicked up by the stern paddle wheel per second; 0 for none.',
    },
  },
  variants: {
    cherryLake: {
      about: 'Classic glossy cherry-red pedalo with bright sky-blue sheen and crisp lake wake lines.',
      colors: ['#f02e4c', '#2979d9', '#c7f0ff'],
      params: { glossStrength: 1.45, hullHue: 0.15, sheenSweep: 0.85, wakeSpread: 1.2 },
    },
    lemonMarina: {
      about: 'Sunny citrus-yellow boat cruising over wide turquoise wake ripples with lively stern spray.',
      colors: ['#ffd22b', '#1fa6a6', '#fff8b8'],
      params: { hullHue: 0.6, wakeLines: 6, wakeSpread: 1.45, sprayRate: 30 },
    },
    mintBreeze: {
      about: 'Pastel mint-teal cruiser rocking gently on deep indigo water with a subtle satin gloss.',
      colors: ['#45e0b8', '#2a4a8c', '#d8fff4'],
      params: { glossStrength: 0.55, bobHeight: 0.15, sheenSweep: 1.1, sprayRate: 10 },
    },
    calmBerth: {
      about: 'A compact moored pedalo resting quietly with tight ripples and no paddle spray.',
      params: { hullSize: 0.92, wakeSpread: 0.5, wakeLines: 2, bobHeight: 0.03, sprayRate: 0 },
    },
    sunsetCruiser: {
      about: 'Warm coral-amber evening pedalo gliding with vivid sky gloss and its lake wake hidden.',
      colors: ['#ff6842', '#5c266e', '#ffe082'],
      params: { glossStrength: 1.7, hullHue: 0.8, sheenSweep: 0.95 },
      parts: { wakeLines: { off: true } },
    },
    silverLake: {
      about: 'Silver lines flash across the lake as bright glints skim the ripples.',
      colors: ['#bccbdc', '#415b77', '#eef6ff'],
      speed: 1.65, density: 2.5, glow: 0.7,
      params: { wakeSpread: 0.5, wakeLines: 3, hullSize: 1.75, sprayRate: 0 },
      parts: {
        hull: { off: true }, paddleWheel: { off: true }, skySheen: { off: true },
        sunGlints: { size: 1.45 },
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
