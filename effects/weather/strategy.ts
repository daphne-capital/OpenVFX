import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { fogReveal } from '../../shapes/weather-strategy.ts';

// One scouting pass every 3 s (a whole number of drawings at 12 and 15 a second): the circle opens, the scout walks
// across the patch peeling the veil off, holds, then the memory goes and the circle closes, and the dark is whole
// again where the next pass starts. Everything is zero at both ends of the period, so the loop is seamless.
const PERIOD = 3;
const WALK_AT = 0.05;
const WALK = 0.7;

const smooth = (u: number): number => u * u * (3 - 2 * u);

/** How far the scout has walked along its path, 0 to 1, at loop time u. */
function walked(u: number): number {
  return ease.inOut(Math.min(1, Math.max(0, (u - WALK_AT) / WALK)));
}

/** The loop time at which the scout has walked a share s of the way: the inverse of `walked`. */
function whenWalked(s: number): number {
  const v = Math.min(1, Math.max(0, s));
  const x = v < 0.5 ? Math.sqrt(v / 2) : 1 - Math.sqrt((1 - v) / 2);
  return WALK_AT + x * WALK;
}

/** Size of the lit circle, as a share of the full radius, over loop time: opens fast, breathes, closes at the end. */
function opening(u: number): number {
  if (u < 0.1) return ease.outCubic(u / 0.1);
  if (u > 0.88) return 1 - ease.in((u - 0.88) / 0.12);
  return 1 + 0.035 * Math.sin(u * 6.283185307179586 * 3);
}

/** How much of the ground already walked over is remembered, as a share of the memory setting. */
function remembered(u: number): number {
  return u < 0.78 ? 1 : 1 - smooth(Math.min(1, (u - 0.78) / 0.12));
}

export default defineEffect({
  id: 'weather.strategy',
  title: 'Fog of war',
  category: 'weather',
  kind: 'fog',
  objects: ['scout'],
  use: 'A map or battlefield with unexplored ground: play it where a scout or unit explores to lift the dark in a moving circle that leaves dim, remembered ground behind it. Stop it when the area is revealed.',
  find: {
    en: ['fog of war', 'scout', 'reveal', 'unexplored', 'map reveal', 'vision', 'exploration', 'shroud', 'strategy map'],
    zh: ['战争迷雾', '侦察', '探索', '视野', '地图揭示', '未探索区域'],
  },
  events: ['weather.fog', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  extent: 2.1,
  extentMax: 2.85,
  source: 'strategy/scout-sweep',
  params: {
    radius: { default: 1, min: 0.6, max: 1.5, about: 'Radius of the scout\'s lit circle, in units.' },
    softness: { default: 0.35, min: 0.08, max: 0.8, about: 'How wide and grey the edge of the reveal is: low is a crisp rim, high a long fade into the dark.' },
    memory: { default: 0.55, min: 0.15, max: 1, about: 'How much of the ground the scout has already crossed is still shown: 1 is as clear as the lit circle.' },
    darkness: { default: 0.85, min: 0.4, max: 1, about: 'How dark the unexplored veil is; 1 is nearly black.' },
    reach: { default: 1, min: 0.5, max: 1.5, about: 'How far across the patch the scout walks.' },
    heading: { default: 30, min: -60, max: 120, about: 'Direction the scout walks, in degrees above horizontal.' },
    patch: { default: 1, min: 0.7, max: 1.35, about: 'Size of the whole patch of unexplored ground; 1.35 is about a third wider.' },
    terrain: { default: 3, min: 1.5, max: 6, about: 'How many contour lines of land show through the lifted dark.' },
    sprinkle: { default: 3, min: 0, max: 8, about: 'How many motes the scout stirs up at each point on its path; 0 for none.' },
  },
  variants: {
    night: {
      about: 'A deep blue night map with a tight, cold circle and little memory, for stealth and dark levels.',
      colors: ['#1f3a8a', '#060b24', '#6ea8ff'], params: { darkness: 1, memory: 0.3, radius: 0.8 },
    },
    parchment: {
      about: 'An old paper map in sepia that keeps almost everything it has seen, for historical and board-style games.',
      colors: ['#d9b56b', '#6b4a22', '#fff0c2'], params: { memory: 0.95, darkness: 0.7, softness: 0.2, terrain: 5 },
    },
    mist: {
      about: 'A huge, slow, soft clearing in pale mist with a wide grey edge, for foggy moors and gentle exploration.',
      colors: ['#cfe0e8', '#7e98a6', '#ffffff'], params: { softness: 0.8, radius: 1.4, darkness: 0.55, memory: 0.4, patch: 1.25 }, speed: 0.8,
    },
    keen: {
      about: 'A small, sharp-edged beam that walks a long way, for scouts, snipers and search lights.',
      params: { radius: 0.65, softness: 0.1, reach: 1.5, memory: 0.8, sprinkle: 6 },
    },
    frostTrail: {
      about: 'A glowing cyan frost ring glides across a pale icy sheet, clearing a crisp trail of cold motes behind it.',
      colors: ['#4ae0ff', '#9fd6f2', '#ebfbff'],
      params: { radius: 0.72, softness: 0.12, memory: 1, darkness: 0.75, reach: 1.45, heading: 12, patch: 1.1, sprinkle: 7 },
      parts: { land: { off: true }, scout: { off: true } },
    },
    shadowClearing: {
      about: 'A soft clearing moves through a pool of dark fog, leaving a fringe of shadow around it.',
      colors: ['#85909e', '#41485c', '#aebac4'],
      params: { radius: 1.08, softness: 0.68, memory: 1, darkness: 0.97, reach: 0.66, heading: 10, patch: 1.25, sprinkle: 0 },
      parts: { land: { off: true }, scout: { off: true }, rim: { off: true } },
      speed: 0.7,
    },
    greyRingTrail: {
      about: 'A silver-grey ring glides forward, leaving a trail of grey specks that fade behind it.',
      colors: ['#797979', '#666666', '#656565'], glow: 0.1,
      params: { radius: 0.64, softness: 0.42, darkness: 0.4, memory: 0.9, reach: 1.5, heading: 20, patch: 1.06, sprinkle: 8 },
      parts: { land: { off: true }, scout: { off: true }, motes: { size: 2.5 } },
    },
    fadingMapTrail: {
      about: 'A golden point crosses a midnight map, leaving a trail of pale sparks that fades over the contours.',
      colors: ['#ffb634', '#091431', '#52abc7'],
      params: { radius: 0.6, softness: 0.6, memory: 0.58, darkness: 0.96, reach: 1.5, heading: 22, patch: 1.27, terrain: 5, sprinkle: 8 },
      parts: { rim: { off: true }, scout: { size: 1.35 }, motes: { size: 2.5 } },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const S = 2.1 * fx.p.patch;
    const R = Math.min(0.46, fx.p.radius / S);
    const heading = (fx.p.heading * Math.PI) / 180;
    const half = Math.max(0.05, Math.min(0.42 * fx.p.reach, 0.9 - R));
    const cx = Math.cos(heading);
    const cy = Math.sin(heading);
    const ax = -half * cx;
    const ay = -half * cy;
    const bx = half * cx;
    const by = half * cy;
    const salt = fx.rand.next();
    const at = (s: number): [number, number] => [ax + (bx - ax) * s, ay + (by - ay) * s];

    const shared = {
      ax, ay, radius: (u: number) => R * opening(u), soft: fx.p.softness, mem: (u: number) => fx.p.memory * remembered(u),
      fog: fx.p.darkness, grid: fx.p.terrain, salt, solid: flat ? 1 : 0, patch: 0.94,
      px: (u: number) => at(walked(u))[0], py: (u: number) => at(walked(u))[1],
    };
    const close = flat ? { size: fall(0, ease.in) } : { size: fall(0.2, ease.in), alpha: fall(0, ease.in) };

    // The veil over ground nobody has seen, with the scout's circle cut out of it and the remembered ground behind.
    fx.shape(fogReveal, { name: 'fog', size: S, space: 'ground', color: 'secondary', glow: 0, alpha: 1, close, p: { ...shared, mode: 0 } });
    // The land that shows through the cleared and remembered parts: bright where the scout is, dim behind it.
    fx.shape(fogReveal, { name: 'land', size: S, space: 'ground', color: 'accent', glow: 0.3, alpha: 1, close, p: { ...shared, mode: 1 } });
    // The lit rim of the circle, brightest on the leading side.
    fx.shape(fogReveal, { name: 'rim', size: S, space: 'ground', color: 'primary', color2: 'core', glow: 0.8, alpha: 1, close, p: { ...shared, mode: 2 } });
    // The scout itself.
    fx.shape(disc, {
      name: 'scout', color: 'core', color2: 'primary', glow: 1, alpha: 1,
      size: (u) => 0.3 * opening(u) * (flat ? 1 : 1 + 0.15 * Math.sin(u * 37.699111843)),
      pos: (u) => { const [x, y] = at(walked(u)); return [x * S, y * S]; },
      p: { radius: 0.5, hole: 0, bloom: 1 }, close: { size: fall(0, ease.in) },
    });

    // Motes it stirs up on the way: one small group at a time, where the scout is when it passes.
    const groups = 6;
    for (let g = 0; g < groups; g++) {
      const s = 0.12 + (0.8 * g) / (groups - 1);
      const [px, py] = at(s);
      fx.sprites({
        name: 'motes', sprite: 'mote', at: whenWalked(s) * PERIOD, count: fx.p.sprinkle * fx.intensity * (flat ? 0.7 : 1), life: [0.5, 1],
        from: { shape: 'disc', r: R * S * 0.6, at: [px * S, py * S] }, speed: [0.1, 0.5], drag: 1.5, gravity: -0.25,
        wobble: { amp: 0.2, freq: 3 }, size: [0.04, 0.08], sizeOver: flat ? keys([0, 0.8], [0.6, 0.7], [0.61, 0]) : bump(0.3),
        color: ['core', 'accent', 'primary'], glow: 1, alphaOver: flat ? fade(0, 0) : fade(0.1, 0.5), close: { size: fall(0, ease.in) },
      });
    }
    fx.sound('sweep', { volume: 0.35 });
  },
});
