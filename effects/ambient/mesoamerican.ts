import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { steppedTemple } from '../../shapes/ambient-temple.ts';

type Params = 'size' | 'tiers' | 'stepDepth' | 'shadowSpeed' | 'ledge' | 'crestGlow' | 'sunSize' | 'motes' | 'haze';

/** One dusk and one dawn. 6 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 6;
// Seconds the ending takes after stop().
const RELEASE = 0.7;
// The shadow starts to climb this far into the period (a share of it) and the light is back at the end of it.
const START = 0.04;
const DAWN = 0.8 / PERIOD;
// Seconds the shadow takes to climb all the terraces at shadowSpeed 1.
const CLIMB = 3.6;
// Where the shrine's light sits on the temple, as a share of its size.
const CREST_Y = 0.64;

/** Both versions share one builder; `calm` is the reduced-motion one: nothing drifts, the light only breathes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const Q = fx.p.size;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  // The share of the period the climb takes, so a faster shadow leaves a longer hold with only the crest lit.
  const climb = Math.min(0.8, CLIMB / fx.p.shadowSpeed / PERIOD);
  const dusk = (u: number): number => clamp01((u - START) / climb);
  const dawn = (u: number): number => clamp01((u - (1 - DAWN)) / DAWN);
  // 0 in full light, 1 when only the crest is lit.
  const dim = (u: number): number => ease.inOut(dusk(u)) - ease.inOut(dawn(u));

  // ---- The sun, behind the temple: it sinks behind the stair as the shadow climbs and comes back at dawn.
  const sunQuad = 0.34 * Q * fx.p.sunSize;
  fx.shape(disc, {
    name: 'sun', size: (u) => sunQuad * (1 - 0.8 * ease.in(dim(u))), pos: (u) => [Q * (0.8 - 0.3 * dim(u)), Q * (0.64 - 1.0 * dim(u))],
    color: 'accent', color2: 'core', glow: 0.8, p: { radius: 0.55, bloom: 1 },
    close: { size: keys([0, 1], [0.6, 0]) },
  });

  // ---- The temple: terraces that darken in turn from the foot, a stair, and a crest that keeps the last light.
  fx.shape(steppedTemple, {
    name: 'temple', size: Q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
    p: { tiers: () => Math.round(fx.p.tiers), depth: () => fx.p.stepDepth, lip: () => fx.p.ledge * (flat ? chunk * 0.8 : 1), dusk, dawn },
    close: { size: keys([0, 1], [0.15, 1.03], [0.85, 0]) },
  });

  // ---- The crest light: grows as everything below it goes dark, and breathes a little.
  const lamp = (u: number): number => 0.82 + 0.3 * dim(u) + (calm ? 0 : 0.05 * Math.sin(TAU * 12 * u));
  const lampQuad = 0.36 * Q * fx.p.crestGlow;
  if (flat) {
    fx.shape(disc, {
      name: 'crest', size: (u) => lampQuad * 0.55 * lamp(u), pos: [0, Q * CREST_Y], color: 'accent', color2: 'core', glow: 0.5,
      p: { radius: 0.55, bloom: 0 }, close: { size: keys([0, 1], [0.5, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'crest', size: (u) => lampQuad * lamp(u), pos: [0, Q * CREST_Y], color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => clamp01(0.55 + 0.45 * dim(u)), p: { radius: 1, power: 1.6 },
    });
  }
  fx.light({ name: 'crest', pos: [0, Q * CREST_Y], color: 'accent', intensity: (u) => 0.35 + 0.9 * dim(u), radius: 2.5 * Q + 1 });

  // ---- Motes of warm dust lifted off the crest, rising and thinning out.
  const mote = fx.p.motes * fx.intensity;
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: mote, life: [0.75, 1.5], from: { shape: 'box', w: Q * 0.5, h: Q * 0.08, at: [0, Q * CREST_Y] },
    dir: Math.PI / 2, spread: 0.5, speed: calm ? [0.02 * Q, 0.06 * Q] : [0.08 * Q, 0.2 * Q], gravity: -0.05 * Q, drag: 0.5,
    size: [0.04, 0.08], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), alphaOver: keys([0, 0], [0.2, 1], [0.7, 0.7], [1, 0]),
    color: ['core', 'accent'], glow: 1,
  });

  // ---- Low dusk haze creeping along the foot of the stair.
  fx.sprites({
    name: 'haze', sprite: 'puff', rate: fx.p.haze * k * (flat ? 0.6 : 1), life: [1.2, 3], from: { shape: 'box', w: Q * 1.7, h: Q * 0.06, at: [0, -0.7 * Q] },
    dir: Math.PI / 2, spread: 0.6, speed: calm ? [0, 0.02 * Q] : [0.02 * Q, 0.08 * Q], gravity: -0.02 * Q, drag: 0.8,
    size: [0.06 * Q, 0.12 * Q], sizeOver: keys([0, 0.3], [0.35, 1], [1, 0]), alphaOver: keys([0, 0], [0.35, 0.5], [1, 0]),
    color: ['secondary', 'primary'], glow: 0.1,
  });

  fx.sound('rise', { volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.mesoamerican',
  title: 'Temple dusk',
  category: 'ambient',
  use: 'A stepped temple at dusk: shadow climbs it one terrace at a time until only the crest keeps the last light, then dawn lights it again. Place it at the temple\'s foot, centred on it, as a landmark, a level backdrop or an objective marker.',
  find: {
    en: ['temple', 'pyramid', 'stepped pyramid', 'ziggurat', 'maya', 'aztec', 'mesoamerican', 'terrace shadow', 'dusk', 'sunset', 'ruins', 'landmark', 'objective'],
    zh: ['神庙', '金字塔', '阶梯金字塔', '玛雅', '阿兹特克', '黄昏', '日落', '遗迹', '地标'],
  },
  events: ['objective', 'ambient.dust'],
  source: 'mesoamerican/terrace-shadow-climb',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 2.3,
  // Size 2.8 puts the sun's bloom and the crest's motes at 1.25 times it.
  extentMax: 3.6,
  params: {
    size: { default: 1.8, min: 1, max: 2.8, about: 'Half the width of the temple\'s foot, in units, almost; 1.8 is a temple about 3.3 units wide.' },
    tiers: { default: 5, min: 3, max: 8, about: 'Number of terraces in the stair of the temple. Rounded to a whole number.' },
    stepDepth: { default: 0.7, min: 0.25, max: 1, about: 'How far each terrace steps back: 0.25 is a steep, narrow pile, 1 a broad stair with a small crest.' },
    shadowSpeed: { default: 1, min: 0.8, max: 3, about: 'How fast the shadow climbs the terraces: 3 is a quick dusk, 0.8 a slow one. The rest of the cycle waits for the light.' },
    ledge: { default: 1, min: 0.4, max: 2.5, about: 'Thickness of the bright lip on every terrace edge, the last light on each tread.' },
    crestGlow: { default: 1, min: 0.4, max: 1.6, about: 'Size of the light on the crest of the temple, which grows as the shadow rises.' },
    sunSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the sinking sun behind the temple.' },
    motes: { default: 6, min: 0, max: 16, about: 'Warm motes lifted off the crest each second; 0 for none.' },
    haze: { default: 4, min: 0, max: 12, about: 'Puffs of dusk haze at the foot of the stair each second; 0 for none.' },
  },
  variants: {
    jade: {
      about: 'A jungle temple in green dusk light with a deep, narrow stair and thick lit lips.',
      colors: ['#2fbf7a', '#0f6b4f', '#c9ff9a', '#fff3b0'], params: { tiers: 7, stepDepth: 0.45, ledge: 1.6 },
    },
    ember: {
      about: 'A fast, hot sunset on a broad stair: orange light, a big sun, and a strong crest fire with many motes.',
      colors: ['#ff8a2b', '#8f2a1c', '#ffd166', '#fff0c8'], params: { shadowSpeed: 2.5, sunSize: 1.5, crestGlow: 1.4, motes: 14, stepDepth: 0.9 },
    },
    mini: {
      about: 'A small temple of three terraces, for a map marker or a far-off landmark.',
      params: { size: 1, tiers: 3, motes: 3, haze: 2 }, volume: 0.6,
    },
    still: {
      about: 'A quiet temple that does not draw the eye: no sun, haze or motes, a slow shadow and a dim crest.',
      params: { shadowSpeed: 0.8, crestGlow: 0.5 }, parts: { sun: { off: true }, haze: { off: true }, motes: { off: true } }, volume: 0.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
