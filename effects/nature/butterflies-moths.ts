import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { natureWing } from '../../shapes/nature-butterflies-moths.ts';

type Params =
  | 'span' | 'rows' | 'scaleTilt' | 'hueSpread' | 'ridgeDepth' | 'rolls' | 'flap' | 'flaps' | 'hindSize' | 'dust' | 'glints';

/** One beat of the sheen and of the wings. 2 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 2;
// Seconds the wings take to spread open. The standing wings, their sheen and the glints start there.
const GROW = 0.35;
const RELEASE = 0.5;

/** Both versions share one builder; `calm` is the reduced-motion one: the wings stay spread, only the sheen rolls. */
function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.span;
  const k = Math.sqrt(fx.intensity);
  // The quad's half-size in units: the wings fill about nine tenths of it.
  const Q = 1.15 * span;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  // Hard-edged themes draw bigger marks, so the same wing is drawn with fewer, bolder scales there.
  const rows = Math.max(3, Math.round(fx.p.rows / Math.sqrt(flat ? chunk : 1)));
  const seed = fx.rand.next();
  const wing = {
    rows, tilt: fx.p.scaleTilt, spread: fx.p.hueSpread, ridge: fx.p.ridgeDepth, rolls: Math.round(fx.p.rolls),
    hind: fx.p.hindSize, stria: flat ? 2 : 3, seed,
  };
  const flap = calm ? 0 : fx.p.flap;
  const flaps = Math.round(fx.p.flaps);
  // The wings beat: 1 spread flat, folding toward edge-on by `flap`, back and out again, `flaps` times a period.
  const unfold = (u: number): number => Math.max(0.2, 1 - flap * (0.5 - 0.5 * Math.cos(TAU * flaps * u)));
  // How the wings fold shut over the release (e is 0 at the stop, 1 at the end): they close up, then vanish cleanly.
  // Flat themes end by size alone so they never leave a semi-transparent ghost or pixel checkerboard.
  const closing = {
    size: keys([0, 1], [0.55, 0.85], [0.88, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.65, 1], [0.92, 0]) }),
    p: { unfold: keys([0, 1], [0.6, 0.12], [1, 0.12]) },
  };
  const bodyClose = {
    size: keys([0, 1], [0.55, 1], [0.88, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.65, 1], [0.92, 0]) }),
  };
  const bodyHalf: [number, number] = [0.117 * span, 0.517 * span];
  const headR = 0.133 * span;
  const headY = 0.29 * span;

  // ---- the wings spread open, the first sheen sweeping out along them as they do
  fx.shape(natureWing, {
    name: 'wings', loop: false, dur: GROW, size: (u) => Q * (0.55 + 0.45 * ease.outBack(u)), color: 'primary', color2: 'secondary',
    color3: 'accent', glow: 0.5, p: { ...wing, unfold: ramp(0.1, 1, ease.outBack) },
  });
  fx.shape(natureWing, {
    name: 'sheen', loop: false, dur: GROW, size: (u) => Q * (0.55 + 0.45 * ease.outBack(u)), color: 'primary', color2: 'secondary',
    color3: 'accent', glow: 0.7, p: { ...wing, rolls: 1, mode: 1, unfold: ramp(0.1, 1, ease.outBack) },
  });
  fx.shape(disc, {
    name: 'body', loop: false, dur: GROW, size: [(u) => bodyHalf[0] * (0.3 + 0.7 * u), (u) => bodyHalf[1] * (0.3 + 0.7 * u)],
    color: 'accent', color2: 'core', glow: 0.4, p: { radius: 0.48, hole: -1 },
  });
  fx.shape(disc, {
    name: 'body', loop: false, dur: GROW, pos: [0, headY], size: (u) => headR * (0.3 + 0.7 * u),
    color: 'accent', color2: 'core', glow: 0.4, p: { radius: 0.48, hole: -1 },
  });

  // ---- they hold: beating slowly, a band of light rolling out over the rows of scales
  if (soft) {
    fx.shape(glow, {
      name: 'halo', at: GROW, size: 1.3 * Q, color: 'secondary', color2: 'core', glow: 1,
      alpha: (u) => 0.12 + 0.08 * (0.5 - 0.5 * Math.cos(TAU * u)), p: { power: 1.8 },
      close: { alpha: fall(0) },
    });
  }
  fx.shape(natureWing, {
    name: 'wings', at: GROW, size: Q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
    p: { ...wing, unfold }, close: closing,
  });
  fx.shape(natureWing, {
    name: 'sheen', at: GROW, size: Q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.7,
    p: { ...wing, mode: 1, unfold }, close: closing,
  });
  fx.shape(disc, {
    name: 'body', at: GROW, size: bodyHalf, color: 'accent', color2: 'core', glow: 0.4, p: { radius: 0.48, hole: -1 },
    close: bodyClose,
  });
  fx.shape(disc, {
    name: 'body', at: GROW, pos: [0, headY], size: headR, color: 'accent', color2: 'core', glow: 0.4, p: { radius: 0.48, hole: -1 },
    close: bodyClose,
  });

  // Glints: points of light catching on scales. Their longest life divides the period, so the loop closes.
  const glintSize: [number, number] = soft
    ? [0.1 * span + 0.05, 0.17 * span + 0.06]
    : [0.065 * span + 0.03, 0.105 * span + 0.04];
  fx.sprites({
    name: 'glints', at: GROW, sprite: 'flare', rate: fx.p.glints * k, life: [0.3, 0.5], from: { shape: 'box', w: 1.3 * Q, h: 0.9 * Q, at: [0, 0.05 * span] },
    speed: 0, size: glintSize, sizeOver: bump(0.4), alphaOver: flat ? undefined : bump(0.4),
    spin: calm ? 0 : [-2, 2], color: ['core', 'secondary'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });
  // Scale dust shaken loose, falling slowly. Real gravity: the game's gravity and wind reach it.
  const dustSize: [number, number] = soft
    ? [0.055 * span + 0.01, 0.09 * span + 0.015]
    : [0.038, 0.056];
  fx.sprites({
    name: 'dust', at: GROW, sprite: 'mote', rate: fx.p.dust * k, life: [0.6, 1], from: { shape: 'box', w: 1.6 * Q, h: 0.9 * Q },
    speed: [0.05, 0.3], drag: 0.8, gravity: 0.9, size: dustSize, sizeOver: flat ? keys([0, 1], [0.8, 1], [1, 0]) : fall(0.2),
    alphaOver: flat ? undefined : bump(0.5), color: ['secondary', 'accent'], glow: 0.8, close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.light({ name: 'light', at: GROW, color: 'secondary', intensity: (u) => 0.3 + 0.15 * (0.5 - 0.5 * Math.cos(TAU * u)), radius: 2.5 * span + 1 });

  // ---- the ending: a last puff of scales as the wings fold shut (their `close` above)
  fx.sprites({
    name: 'dust', when: 'stop', sprite: 'mote', count: 10 * k * (fx.p.dust > 0 ? 1 : 0), emit: 0.08, life: [0.18, 0.3],
    from: { shape: 'box', w: 1.5 * Q, h: 0.9 * Q }, speed: [0.3, 1], drag: 2, gravity: 1.5, size: dustSize,
    sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]), color: ['secondary', 'accent'], glow: 0.8,
  });

  fx.sound('sparkle', { volume: 0.5 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35 });
}

export default defineEffect({
  id: 'nature.butterflies-moths',
  title: 'Butterfly wings',
  category: 'nature',
  kind: 'sweep',
  objects: ['wings', 'body'],
  use: 'Butterfly or moth wings spread over a character, a flower or a spot of the map, held while the magic or the creature is there; a band of coloured light rolls over the scales row by row. Stop it when it leaves.',
  find: {
    en: ['butterfly', 'butterfly wings', 'moth', 'iridescent wings', 'shimmering scales', 'morpho', 'fairy wings', 'wing sheen', 'rainbow scales'],
    zh: ['蝴蝶', '蝴蝶翅膀', '蛾', '虹彩鳞片', '闪光翅膀', '仙子翅膀', '鳞粉'],
  },
  events: ['ambient.fireflies', 'buff.luck', 'debuff.charm'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 1.5,
  // At span 1.6 the wings' quad is 1.84 units wide each way, and the dust falls on past it.
  extentMax: 2.9,
  params: {
    span: { default: 1, min: 0.5, max: 1.6, about: 'Size of the wings: 1 is about two and a half units from tip to tip.' },
    rows: { default: 7, min: 4, max: 12, about: 'Rows of overlapping scales from the wing root to its tip: fewer give bold scales, more fine ones. Rounded to a whole number.' },
    scaleTilt: { default: 1, min: 0.2, max: 2, about: 'How far each scale tilts into the light as the band passes: 0.2 a narrow flicker, 2 a broad flash that lifts its neighbours.' },
    hueSpread: { default: 0.8, min: 0, max: 1.5, about: 'How far scale colours drift from the main colour toward the third one; 0 is one flat colour.' },
    ridgeDepth: { default: 1, min: 0, max: 2, about: 'Depth of the shadow under each row and of the ridges on each scale; 0 is smooth, 2 deeply ribbed.' },
    rolls: { default: 1, min: 1, max: 4, about: 'Times the band of light rolls from the wing root to the tip each 2 s. Rounded to a whole number.' },
    flap: { default: 0.45, min: 0, max: 0.85, about: 'How far the wings fold in on each beat; 0 holds them spread open.' },
    flaps: { default: 2, min: 1, max: 4, about: 'Wing beats every 2 s. Rounded to a whole number.' },
    hindSize: { default: 1, min: 0.6, max: 1.4, about: 'Size of the lower pair of wings: 0.6 a small tail, 1.4 broad and rounded.' },
    dust: { default: 6, min: 0, max: 20, about: 'Specks of scale dust shaken off each second; 0 for none.' },
    glints: { default: 4, min: 0, max: 12, about: 'Points of light catching on the scales each second; 0 for none.' },
  },
  variants: {
    morpho: {
      about: 'Deep blue wings with a bright electric band, strongly tilting scales and little else, like the metallic blue butterflies of the rainforest.',
      colors: ['#1450ff', '#4fd8ff', '#0a1f7a'], params: { hueSpread: 0.45, scaleTilt: 1.7, ridgeDepth: 1.4, rolls: 2 },
    },
    moth: {
      about: 'Dusty brown wings held nearly still, deeply ribbed, with a faint pale band and plenty of falling scale dust.',
      colors: ['#8a7455', '#e9d9b0', '#4f3f2e'],
      params: { flap: 0.12, hindSize: 0.7, scaleTilt: 0.5, ridgeDepth: 1.8, dust: 16, glints: 0 }, pitch: 0.8,
    },
    monarch: {
      about: 'Orange wings with a dark border, fine scales and a pale gold band rolling slowly out, for a gentle, sunlit creature.',
      colors: ['#ff8a1c', '#ffe27a', '#3a1a08'], params: { rows: 10, hueSpread: 1.1, flaps: 1, scaleTilt: 0.8 },
    },
    rainbow: {
      about: 'Every scale a different colour, with three bands of light rolling at once and wings beating fast, for a magical swarm.',
      colors: ['#ff3d9a', '#3de1ff', '#ffe83d'], params: { hueSpread: 1.5, rolls: 3, flaps: 4, scaleTilt: 2, glints: 10 }, speed: 1.2,
    },
    muralWings: {
      about: 'Wide violet and pink wings stay painted flat on a wall as a turquoise glow sweeps out to the tips.',
      colors: ['#6631ff', '#14cabb', '#ff2888'], glow: 1.25, speed: 0.65,
      params: { span: 1.35, rows: 7, ridgeDepth: 0.7, hueSpread: 1.2, scaleTilt: 0.85, flap: 0, hindSize: 1.1, dust: 0, glints: 0 },
      parts: { body: { off: true }, sheen: { brightness: 0.68 } },
    },
    mini: {
      about: 'A small pair of wings with bold scales and hardly any dust, to ride a shoulder, a flower or a cursor.',
      params: { span: 0.55, rows: 5, dust: 2, glints: 2 }, volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
