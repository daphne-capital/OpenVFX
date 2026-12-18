import { TAU, clamp01, defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bladeRotor, bladeShadows, hedgerow, towerMast, turf } from '../../shapes/energy-blades.ts';

type Params = 'bladeLength' | 'sweep' | 'blades' | 'penumbra' | 'dusk' | 'needle' | 'field' | 'hedge' | 'pollen';

/** One loop. 3 s is a whole number of drawings at 12 and 15 a second, and a blade step turns a whole number of times. */
const PERIOD = 3;
const RELEASE = 0.5;
/** The turf's radius as a share of its quad, so the hedge and the ragged edge stay inside it. */
const PATCH = 0.78;
/** The furthest a needle shadow reaches, as a share of the quad: just into the hedge at the turf's far edge. */
const REACH = 0.86;
/** Blade length, in units, at bladeLength 1; the rotor's quad is a little bigger so the tips and their edges are kept. */
const BLADE = 1.1;
const UP = Math.PI / 2;

/** What a standing part does as the loop ends: it shrinks shut, solid, and is gone before the release is over. */
const shut = { size: (e: number): number => 1 - ease.smooth(clamp01(e / 0.85)) };

function scene(fx: Fx<Params>, calm: boolean): void {
  const bl = fx.p.bladeLength;
  const n = Math.round(fx.p.blades);
  const steps = Math.round(fx.p.sweep);
  const R = fx.p.field;
  const G = R / PATCH;
  const soft = fx.look.edge > 0.2;
  // Where the rotor stands in its turn when the loop starts: a different one for each play.
  const phase = fx.rand.range(0, TAU / n);
  // One blade step per `sweep` over the loop, so the picture after a loop is the picture before it. A turbine turns
  // clockwise seen from the front, which is the negative way round.
  const turn = (u: number): number => phase - (steps * TAU / n) * u;
  // Height of the hub above the foot of the tower.
  const H = 1.5 + 1.2 * bl;
  const K = 1.45 * bl;
  // Everything the game can recolour is a role; with no colours of its own given, a field is the field's green, and the
  // rotor red-tipped, as the meaning asks (`good` and `bad` keep it in every theme).
  const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
  // The sun drops over the loop and rises again, so the shadows stretch to needles and draw back.
  const swell = pulse(1);
  const stretch = (u: number): number => 1 + 1.5 * fx.p.dusk * swell(u);
  const reach = (u: number): number => Math.min(REACH, (BLADE * bl * stretch(u)) / G);

  fx.shape(turf, {
    name: 'grass', space: 'ground', size: G, color: 'good', color2: own('grass', 'secondary', 'good'), color3: own('grass', 'accent', 'gold'),
    alpha: soft ? 0.8 : 1, glow: 0.4, p: { radius: PATCH, stripes: 4 + Math.round(R) }, close: shut,
  });
  fx.shape(hedgerow, {
    name: 'hedge', space: 'ground', size: G, color: own('hedge', 'accent', 'good'), color2: own('hedge', 'secondary', 'good'),
    color3: own('hedge', 'core', 'light'), glow: 0.3, alpha: 1,
    p: { radius: PATCH + 0.02, height: 0.13 * fx.p.hedge, bumps: 5 + Math.round(R * 2), arc: 1.15 }, close: shut,
  });
  fx.shape(bladeShadows, {
    name: 'shadows', space: 'ground', size: G, color: own('shadows', 'secondary', 'good'), alpha: soft ? 0.88 : 1,
    p: {
      turn: (u) => turn(u) + 0.35, n, len: reach, pen: fx.p.penumbra, foot: 0.2 / G,
      width: (u) => (0.22 * fx.p.needle * Math.sqrt(bl)) / G / Math.sqrt(stretch(u)), dark: 0.38,
    },
    close: shut,
  });
  if (!calm && fx.p.pollen > 0) {
    fx.sprites({
      name: 'pollen', sprite: 'mote', rate: fx.p.pollen * fx.intensity, life: [0.75, 1.5],
      from: { shape: 'box', w: 1.5 * R, h: 0.5 * R, at: [0, -0.1 * R] }, dir: UP, spread: 0.7, speed: [0.1, 0.45], gravity: -0.3,
      size: [0.05, 0.09], alphaOver: fade(0.2, 0.4), wobble: { amp: 0.1, freq: 1 },
      color: fx.recoloured('pollen') ? ['core', 'accent', 'primary'] : ['core', 'gold'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  fx.shape(towerMast, {
    name: 'tower', pos: [0, H / 2], size: [0.2, H / 2 / 0.92], color: 'core', color2: own('tower', 'accent', 'gold'), alpha: 1,
    p: { width: 0.5, glint: (u) => u }, close: shut,
  });
  fx.shape(bladeRotor, {
    name: 'rotor', pos: [0, H], size: K, color: 'core', color2: own('rotor', 'secondary', 'primary'), color3: own('rotor', 'accent', 'bad'), glow: 0.5,
    p: { turn, n, len: 0.86, width: 0.13 + 0.015 * Math.max(0, 3 - n), hub: 0.12, tip: 0.2 }, close: shut,
  });
  fx.light({ name: 'sun', pos: [0, H], color: 'core', intensity: (u) => 0.4 + 0.25 * swell(u), radius: 3.5 * Math.max(1, bl) });
  fx.sound('whoosh', { loop: true, volume: calm ? 0.12 : 0.2 });
}

export default defineEffect({
  id: 'energy.energy',
  title: 'Blade shadow sweep',
  category: 'energy',
  kind: 'shadow',
  objects: ['grass', 'hedge', 'tower', 'rotor'],
  use: 'A wind farm on a green ridge: play it at the tower\'s foot for turning blades whose long shadows sweep the grass; stop it when the wind drops.',
  find: {
    en: ['wind turbine', 'blade shadow', 'wind farm', 'turbine shadow', 'shadow flicker', 'clean energy', 'wind power', 'sunset shadows'],
    zh: ['风力发电', '风车阴影', '风电场', '叶片阴影', '清洁能源'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.4,
  center: [0, 0.3],
  extentMax: 4.9,
  params: {
    bladeLength: { default: 1, min: 0.6, max: 1.6, about: 'Length of each blade, and of its shadow, as a share of the usual; the tower grows with it.' },
    sweep: { default: 1, min: -3, max: 3, about: 'Blade spacings the rotor turns each three seconds, rounded to a whole number; negative turns it the other way, 0 holds it still.' },
    blades: { default: 3, min: 2, max: 5, about: 'Number of blades, rounded to a whole number.' },
    penumbra: { default: 0.6, min: 0, max: 1.6, about: 'Softness of the shadows\' edges, widening toward their tips: 0 a hard knife edge, 1.6 a wide blur.' },
    dusk: { default: 1, min: 0, max: 2, about: 'How far the low sun stretches the shadows into needles at the loop\'s middle; 0 keeps them short all the time.' },
    needle: { default: 1, min: 0.4, max: 2, about: 'Width of the shadows at the tower: 0.4 hairlines, 2 broad bars.' },
    field: { default: 2.4, min: 1.4, max: 3.6, about: 'Radius of the patch of grass and its hedgerow, in units.' },
    hedge: { default: 1, min: 0.3, max: 1.5, about: 'Height of the hedgerow on the far edge of the grass, as a share of the usual.' },
    pollen: { default: 8, min: 0, max: 30, about: 'Specks of pollen drifting up through the light each second; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A low red sun: long thin needle shadows, soft edges and a warm field.',
      colors: ['#e8a23a', '#8a3a1e', '#ffd27a', '#fff0c8'], params: { dusk: 2, penumbra: 1.1, needle: 0.6 },
    },
    gale: {
      about: 'A hard wind: the rotor races, the shadows are crisp and the pollen streams.',
      params: { sweep: 3, penumbra: 0.2, pollen: 24 }, speed: 1,
    },
    mini: {
      about: 'A small turbine on a small patch of grass, with no hedgerow.',
      scale: 0.7, params: { bladeLength: 0.8, field: 1.8, blades: 3 }, parts: { hedge: { off: true } },
    },
    shrinkingShadow: {
      about: 'A long shadow stretches across a patch of grass and shrinks back toward its centre.',
      colors: ['#9bbe55', '#639371', '#cee581', '#fff6c0'], glow: 0,
      params: { blades: 2, sweep: 0, bladeLength: 0.65, field: 3.2, dusk: 1.7, needle: 1.75, penumbra: 0.9, pollen: 0 },
      parts: { tower: { off: true }, rotor: { off: true }, hedge: { off: true }, sun: { off: true } },
    },
    tiltingGrassShadow: {
      about: 'Long thin shadows slowly tilt and swing across a green patch of grass, with no tower in sight.',
      colors: ['#8fbf4a', '#4f7f3a', '#d4e88a', '#fff6c0'], glow: 0,
      params: { blades: 2, sweep: 1, bladeLength: 1.2, field: 3, dusk: 1.5, needle: 0.7, penumbra: 0.8, pollen: 0 },
      parts: { tower: { off: true }, rotor: { off: true }, hedge: { off: true }, sun: { off: true } },
    },
    frost: {
      about: 'A cold, pale field under a slow rotor: icy blue, two blades, no pollen.',
      colors: ['#9fd8ff', '#3d6fa8', '#d6f1ff', '#ffffff'], params: { sweep: 1, blades: 2, pollen: 0, penumbra: 1.2 },
    },
  },
  build(fx) {
    scene(fx, false);
  },
  // Reduced motion: no pollen drifts and the hum is quieter, so only the slow sweep of the shadows is left.
  reduced(fx) {
    scene(fx, true);
  },
});
