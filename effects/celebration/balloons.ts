import { bump, defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { balloonBodies, balloonHighlights, balloonStrings } from '../../shapes/balloons.ts';

type Params = 'count' | 'riseSpeed' | 'sway' | 'spread' | 'balloonSize' | 'stringLen' | 'highlight' | 'sparkles';

const UP = Math.PI / 2;
const DURATION = 4;
const CENTER_Y = 1.3;
// Every balloon finishes drifting out by u = 0.91 (3.64 s); closing the empty quad right after keeps stepped themes
// cleanly empty before the final drawing.
const quadClose = keys([0, 1], [0.915, 1], [0.935, 0]);

/** Shared builder for full and reduced-motion versions (`calm` softens sway, halves sparkles and drops camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const count = Math.max(4, Math.min(16, Math.round(fx.p.count * (calm ? 0.65 : 1) * k)));
  const batches = Math.ceil(count / 8);
  const sway = fx.p.sway * (calm ? 0.3 : 1);
  const wind = Math.max(-1.2, Math.min(1.2, fx.look.wind * 0.08));
  const grav = Math.max(-2, Math.min(2, fx.look.gravity));

  // Square quad centred at (0, CENTER_Y) keeps 1:1 balloon proportions and full margin around every balloon and string.
  const qx = (1.65 * fx.p.spread + 0.55 * sway + 0.55 * fx.p.balloonSize + Math.min(0.8, Math.abs(fx.look.wind) * 0.15)) * 1.12;
  const qy = (2.25 * (0.65 + 0.35 * fx.p.riseSpeed) + 0.65 * fx.p.balloonSize + 0.45 * fx.p.stringLen) * 1.05;
  const quad = Math.max(qx, qy);
  const sizeCurve = (u: number): number => quad * quadClose(u);

  const uRadius = (0.53 * fx.p.balloonSize) / quad;
  const uSpread = (1.95 * fx.p.spread) / quad;
  const uRise = (5.35 * (0.55 + 0.45 * fx.p.riseSpeed)) / quad;
  const uSway = (0.54 * sway) / quad;
  const uWind = (wind * 2.2) / quad;
  const pix = fx.look.theme.pixel > 0;
  const bloom = fx.look.backdrop === 'light' ? 0.16 : 0.32;

  const shared = {
    count,
    radius: uRadius,
    spread: uSpread,
    rise: uRise,
    sway: uSway,
    grav,
    wind: uWind,
    solid: flat ? 1 : 0,
  };

  // Thin wavy strings hanging beneath every balloon knot, drawn behind the balloon bodies.
  if (fx.p.stringLen > 0) {
    for (let b = 0; b < batches; b += 1) {
      fx.shape(balloonStrings, {
        name: 'strings',
        pos: [0, CENTER_Y],
        size: sizeCurve,
        color: 'secondary',
        color2: 'primary',
        glow: 0.2,
        p: { ...shared, batch: b, stringLen: (pix ? 1.4 : 1.75) * fx.p.stringLen },
      });
    }
  }

  // Plump party balloons cycling across primary, secondary and accent roles, paired per batch with their glossy
  // highlights so nearer batches naturally occlude highlights on balloons behind them.
  for (let b = 0; b < batches; b += 1) {
    fx.shape(balloonBodies, {
      name: 'balloons',
      pos: [0, CENTER_Y],
      size: sizeCurve,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0.22,
      p: { ...shared, batch: b, bloom },
    });
    if (fx.p.highlight > 0) {
      fx.shape(balloonHighlights, {
        name: 'highlights',
        pos: [0, CENTER_Y],
        size: sizeCurve,
        color: 'core',
        color2: 'accent',
        glow: 0.55,
        p: { ...shared, batch: b, strength: fx.p.highlight },
      });
    }
  }

  // Buoyant celebration sparkles drifting upward alongside the balloons under real negative gravity.
  if (fx.p.sparkles > 0) {
    const sparkCount = Math.round(14 * fx.p.sparkles * (calm ? 0.5 : 1) * fx.intensity);
    const lift = 0.65 + 0.35 * fx.p.riseSpeed;
    fx.sprites({
      name: 'sparkles',
      at: 0.08,
      sprite: 'flare',
      count: sparkCount,
      emit: 2,
      life: [0.9, 1.5],
      from: { shape: 'box', w: 2.6 * fx.p.spread, h: 1.2, at: [0, -0.3] },
      dir: UP,
      spread: 0.32,
      speed: [0.35 * lift, 0.75 * lift],
      gravity: -1.45 * lift,
      drag: 0.35,
      wobble: { amp: 0.14 * sway, freq: 1.4 },
      size: [0.08, 0.135],
      sizeOver: flat ? keys([0, 0.45], [0.18, 1], [0.75, 0.8], [1, 0]) : bump(0.32),
      alpha: flat ? 1 : 0.88,
      alphaOver: flat ? 1 : fade(0.15, 0.45),
      color: ['core', 'accent', 'primary'],
      glow: 0.75,
    });
  }

  // Warm celebratory glow rising gently with the bunch.
  fx.light({
    name: 'light',
    pos: [0, CENTER_Y],
    color: 'primary',
    intensity: (u) => 0.65 * bump(0.35)(u) * k,
    radius: quad * 1.4,
  });

  if (!calm) {
    fx.feel({ at: 0.06, zoom: 0.025 });
  }
  fx.sound('rise', { at: 0.04, volume: 0.55, pitch: 1.05 });
  fx.sound('pop', { at: 0.24, volume: 0.32, pitch: 1.3 });
  fx.sound('sparkle', { at: 0.7, volume: 0.42, pitch: 1.1 });
}

export default defineEffect({
  id: 'celebration.balloons',
  title: 'Balloons',
  category: 'celebration',
  use: 'A bunch of colourful party balloons floats upward to celebrate a win or cleared stage: play it below the centre of the celebration.',
  find: {
    en: ['balloons', 'party balloons', 'floating balloons', 'celebration balloons', 'victory balloons', 'helium balloons', 'level complete'],
    zh: ['气球', '彩色气球', '庆祝气球', '漂浮气球', '胜利气球', '通关庆祝'],
  },
  events: ['victory', 'level.complete'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  center: [0, CENTER_Y],
  // At max spread (1.8), sway (2.2), balloonSize (1.5), riseSpeed (1.8) and stringLen (2), quad half-size is 5.61.
  extentMax: 6,
  params: {
    count: {
      default: 8,
      min: 4,
      max: 16,
      about: 'Number of balloons floating up in the bunch; rounded to a whole number.',
    },
    riseSpeed: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'How briskly the balloons float upward: 0.5 is a languid drift, 1.8 a quick lift.',
    },
    sway: {
      default: 1,
      min: 0,
      max: 2.2,
      about: 'How wide the balloons weave from side to side as they rise; 0 floats straight up.',
    },
    spread: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Horizontal width of the bunch, from a tight bouquet to a wide release.',
    },
    balloonSize: {
      default: 1,
      min: 0.55,
      max: 1.5,
      about: 'Size of each balloon and its knot, as a share of the usual size.',
    },
    stringLen: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Length of the thin wavy string hanging beneath each balloon; 0 for none.',
    },
    highlight: {
      default: 1,
      min: 0,
      max: 1.8,
      about: 'Size and brilliance of the glossy highlight on each balloon; 0 for none.',
    },
    sparkles: {
      default: 1,
      min: 0,
      max: 2.5,
      about: 'Festive celebration sparkles drifting up around the balloons; 0 for none.',
    },
  },
  variants: {
    pastel: {
      about: 'Soft pastel party balloons floating gently upward with long wavy ribbons.',
      colors: ['#ff9ec4', '#8cd4ff', '#ffe478'],
      speed: 0.85,
      params: { sway: 1.3, stringLen: 1.45, sparkles: 1.5 },
    },
    bouquet: {
      about: 'A tight festive bouquet of twelve plump balloons jostling close together.',
      params: { count: 12, spread: 0.5, balloonSize: 1.15, sway: 0.7 },
    },
    golden: {
      about: 'Triumphant gold-and-ivory victory balloons with bold glossy highlights and rich sparkles.',
      colors: ['#ffd23f', '#f08a24', '#fff5c2'],
      glow: 1.25,
      params: { count: 10, highlight: 1.6, sparkles: 2.2 },
    },
    sparse: {
      about: 'A few big, calm balloons drifting slowly upward with no celebration sparkles.',
      speed: 0.75,
      params: { count: 5, balloonSize: 1.35, riseSpeed: 0.8, sway: 1.4, sparkles: 0 },
    },
    neonParty: {
      about: 'Vibrant magenta, electric violet and lime balloons rising briskly for an arcade win.',
      colors: ['#ff2d95', '#7a3cff', '#5cff6b'],
      glow: 1.35,
      params: { count: 12, riseSpeed: 1.35, spread: 1.3, sparkles: 1.8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
