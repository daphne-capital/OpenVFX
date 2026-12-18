import { defineEffect, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { waxCrescent, waxFlame, waxPool, waxWall } from '../../shapes/light-waxwell.ts';

type Params =
  | 'radius' | 'wickDepth' | 'waxOpacity' | 'poolWidth' | 'wallThickness' | 'pulses' | 'laps' | 'flameSize'
  | 'flicker' | 'embers' | 'halo';

const UP = Math.PI / 2;
// One slow breath of light. 2 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon), and the
// longest ember life (1 s) divides it, so the loop closes exactly.
const PERIOD = 2;
const RELEASE = 0.5;
// The wall's outer edge inside its quad, leaving room outside it for the light that leaks through.
const OUTER = 0.78;
// Flame quad: the flame is 1.45 tall in the quad's own units, standing on y = -0.7.
const FLAME_H = 1.45;
const FLAME_BASE = -0.7;

/** Both versions share one builder; `calm` is the reduced-motion one: nothing turns, sways or pulses. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- geometry. The cup is drawn flat on the ground (a game's view squashes it), its flame stands up out of it.
  const Q = R / OUTER;
  const wall = Math.min(0.16 * fx.p.wallThickness * Math.sqrt(chunk) * (1 + 0.4 * fx.look.edge), 0.34);
  const inner = OUTER - wall;
  const poolR = inner * fx.p.poolWidth;
  const depth = fx.p.wickDepth;
  // The flame is shorter and stands lower the deeper the wick sits, so it sinks below the rim.
  const Hu = fx.p.flameSize * R * (1.25 - 0.55 * depth);
  const baseY = -(0.25 + 0.1 * depth) * R;
  const F = Hu / FLAME_H;
  const flameY = baseY - FLAME_BASE * F;
  const tipY = baseY + Hu * 0.85;

  // ---- time. The light breathes `pulses` times a period; the crescent circles `laps` times, and the brightest part
  // of the wall follows it.
  const beats = calm ? 0 : Math.round(fx.p.pulses);
  const lit = (u: number): number => (beats === 0 ? 0.45 : 0.15 + 0.85 * Math.pow(0.5 - 0.5 * Math.cos(TAU * beats * u), 1.5));
  const laps = calm ? 0 : Math.round(fx.p.laps);
  const start = fx.rand.next() * TAU;
  const angle: Curve = (u) => start + TAU * laps * u;

  // ---- colour. Unrecoloured it is a candle: gold wax, a warm pool, a gold flame on a cool base. Given colours, the
  // wax is the second, the pool and the flame the main one, the crescent and the lip the third, the light the hot one.
  const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
  const waxPaint = own('wall', 'secondary', 'gold');
  const lipPaint = own('wall', 'accent', 'core');
  const poolPaint = own('pool', 'primary', 'bad');
  const flamePaint = own('flame', 'primary', 'gold');
  const crescentPaint = own('crescent', 'accent', 'gold');
  const emberPaint: Role | readonly Role[] = fx.recoloured('embers') ? ['core', 'secondary', 'primary'] : ['core', 'gold', 'bad'];

  // Flat styles have no see-through paint: they go out by shrinking, flame first, wall last.
  const goes = (end: number) => (flat ? { close: { size: keys([0, 1], [end * 0.6, 1], [end, 0]) } } : {});

  const cup = { space: 'ground' as const, size: Q };
  const wallP = { radius: OUTER, wall, clear: 1 - fx.p.waxOpacity, lit, angle, solid: flat ? 1 : 0 };

  // ---- the halo: the light of the whole well on the air round it (soft styles; flat ones have no soft light).
  if (!flat && fx.p.halo > 0) {
    fx.shape(glow, {
      name: 'halo', pos: [0, 0.18 * R], size: [1.75 * R, 1.35 * R], color: 'primary', color2: fx.look.backdrop === 'light' ? 'primary' : 'core', glow: 1,
      alpha: (u) => fx.p.halo * (0.08 + 0.1 * lit(u)), p: { power: 1.7 },
    });
  }

  // ---- the cup: the far half of the wall first, then the floor, the pool and the crescent.
  fx.shape(waxWall, { name: 'wall', ...cup, color: waxPaint, color2: 'core', color3: lipPaint, glow: 0.25, p: { ...wallP, half: -1 }, ...goes(0.95) });
  fx.shape(waxPool, {
    name: 'pool', ...cup, color: own('pool', 'accent', 'gold'), color2: 'core', color3: poolPaint, glow: 0.1,
    p: { radius: inner, pool: fx.p.poolWidth, lit, solid: flat ? 1 : 0 }, ...goes(0.8),
  });
  fx.shape(waxCrescent, {
    name: 'crescent', ...cup, color: crescentPaint, color2: 'core', glow: 0.4,
    p: { radius: poolR * 0.93, cres: (flat ? 0.34 : 0.28) * Math.sqrt(chunk), angle }, ...goes(0.6),
  });

  // ---- the flame, sunk in the well.
  const sway = calm ? 0 : 0.12 * fx.p.flicker;
  fx.shape(waxFlame, {
    name: 'flame', pos: [0, flameY], size: F, color: flamePaint, color2: 'core', color3: 'accent', glow: 0.45,
    p: { base: FLAME_BASE, height: FLAME_H, width: 0.34, sway, lean: 0, flick: 3 }, ...goes(0.4),
  });

  // ---- the near half of the wall, over the flame's foot.
  fx.shape(waxWall, { name: 'wall', ...cup, color: waxPaint, color2: 'core', color3: lipPaint, glow: 0.25, p: { ...wallP, half: 1 }, ...goes(0.95) });

  // ---- embers: tiny hot specks drifting up off the flame's tip. They may be blown about, so they are particles.
  fx.sprites({
    name: 'embers', sprite: 'mote', rate: fx.p.embers * n, life: [0.6, 1],
    from: { shape: 'disc', r: 0.06 * R + 0.03, at: [0, tipY] }, dir: UP, spread: 0.6, speed: [0.3, 0.8], gravity: -0.7, drag: 0.6,
    size: [0.05, 0.09], sizeOver: pix ? keys([0, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.6], [0.2, 1], [1, 0.2]),
    alphaOver: pix ? undefined : fade(0.1, 0.45), wobble: { amp: 0.06, freq: 1.2 }, color: emberPaint, glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.light({ name: 'light', pos: [0, 0.4 * R], color: flamePaint === 'gold' ? 'gold' : 'primary', intensity: (u) => 0.45 + 0.4 * lit(u), radius: 3 * R + 1 });

  fx.sound('sweep', { volume: 0.3 });
  fx.sound('pop', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'light.heat',
  title: 'Wax well',
  category: 'light',
  kind: 'glow',
  objects: ['wall', 'pool'],
  use: 'A candle burns low in a well of its own wax: a small flame sunk below the rim, light pulsing through the thin wall, a bright crescent circling the pool. Play it on a candle, a lantern or a shrine, and stop it when the flame is snuffed.',
  find: {
    en: ['candle', 'wax well', 'burning candle', 'candle flame', 'melted wax', 'wax pool', 'shrine candle', 'low flame', 'candlelight'],
    zh: ['蜡烛', '烛火', '蜡油', '烛光', '融蜡', '燃烧的蜡烛'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 1.8,
  center: [0, 0.2],
  extentMax: 2.6,
  params: {
    radius: { default: 0.9, min: 0.6, max: 1.4, about: 'Radius of the wax cup in units; 0.9 suits a candle a character could hold.' },
    wickDepth: { default: 0.6, min: 0, max: 1, about: 'How far the flame sinks below the rim: 0 stands tall and proud, 1 is a small flame deep in the well.' },
    waxOpacity: { default: 0.45, min: 0, max: 1, about: 'How opaque the wax wall is: 0 is thin and glassy so the light shows right through it, 1 thick wax.' },
    poolWidth: { default: 0.7, min: 0.3, max: 1, about: 'Width of the melted pool as a share of the well: 0.3 a small puddle round the wick, 1 melted to the wall.' },
    wallThickness: { default: 1, min: 0.5, max: 2, about: 'Thickness of the wax wall: 0.5 a thin shell, 2 a thick rim.' },
    pulses: { default: 2, min: 0, max: 4, about: 'Times the light pulses through the wall every 2 s; 0 holds it steady. Rounded to a whole number.' },
    laps: { default: 1, min: -3, max: 3, about: 'Times the bright crescent circles the pool every 2 s; negative goes the other way, 0 holds it still. Rounded to a whole number.' },
    flameSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the flame: 0.7 a small flame, 1.5 a tall one.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How far the flame sways and breathes; 0 holds it perfectly still.' },
    embers: { default: 5, min: 0, max: 16, about: 'Embers drifting off the flame each second; 0 for none.' },
    halo: { default: 1, min: 0, max: 2, about: 'Strength of the soft light round the cup; 0 for none.' },
  },
  variants: {
    blue: {
      about: 'A hard blue stove flame, steady, in a clear thin-walled cup, for a lab burner or a cold spirit light.',
      colors: ['#3a8bff', '#7fd0ff', '#6ab8ff', '#e6f6ff'], params: { flicker: 0.3, waxOpacity: 0.1, flameSize: 1.2, embers: 2 },
    },
    deep: {
      about: 'A flame nearly drowned in a deep well, its light glowing out through thin wax, for the last of a candle.',
      params: { wickDepth: 1, waxOpacity: 0.1, flameSize: 0.8, pulses: 3, embers: 1 },
    },
    tealight: {
      about: 'A small tealight whose melted pool fills its little cup, lit gently.',
      params: { radius: 0.6, poolWidth: 1, wallThickness: 0.6, embers: 2, pulses: 1 }, volume: 0.6,
    },
    ritual: {
      about: 'A cold green ritual flame that whirls its crescent the wrong way, quick and without embers.',
      colors: ['#6dff5a', '#1fa84a', '#c8ff7a', '#f0ffd8'], params: { laps: -2, pulses: 4, flicker: 1.5, embers: 0 },
    },
    lantern: {
      about: 'A wide, thick-rimmed holder with a big steady flame and a broad warm halo, for a lamp that lights a room.',
      params: { radius: 1.4, wallThickness: 1.6, flameSize: 1.15, wickDepth: 0.5, flicker: 0.4, pulses: 1, halo: 1.8 }, pitch: 0.85,
    },
    uvWax: {
      about: 'Under ultraviolet light, a violet pool glows inside a thick rim of cooling wax.',
      colors: ['#5b12df', '#9d87d5', '#9a84ff', '#dbf7ff'], speed: 0.58, glow: 0.32,
      params: { radius: 1.22, poolWidth: 1, wallThickness: 1.7, waxOpacity: 0.85, pulses: 1, laps: 0, halo: 1.8, embers: 0 },
      parts: {
        flame: { off: true },
        pool: { size: 1.32 },
        crescent: { size: 1.08, colors: ['#6852eb', '#9790ff', '#31fbff', '#ffffff'] },
      },
    },
    amberTin: {
      about: 'A golden swirl turns through melted amber wax in a thin silver tin.',
      colors: ['#9e4105', '#c0cbd5', '#d87b0a', '#ffc958'], speed: 0.72, glow: 0.15,
      params: { radius: 1.15, poolWidth: 0.95, wallThickness: 0.65, waxOpacity: 1, pulses: 0, laps: 1, halo: 0, embers: 0 },
      parts: {
        wall: { colors: ['#a6b5c3', '#c0cbd5', '#ecf4ff', '#ffffff'] },
        crescent: { size: 0.78, colors: ['#d17912', '#f4a830', '#ffb22b', '#ffe797'] },
        flame: { off: true }, light: { off: true },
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
