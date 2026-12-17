import { bump, defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { clubBeams, dancerOutlines } from '../../shapes/ambient-goth.ts';

type Params = 'density' | 'drift' | 'beams' | 'beamAngle' | 'beamWidth' | 'sweeps' | 'dancers' | 'height' | 'specks';

/** One loop. Every particle's life divides it, so the haze closes exactly; 6 s is a whole number of frames in both stepped themes. */
const PERIOD = 6;
/** Half-size of the square the effect fills, in units. The shapes' quads are this big, so 1 uv unit is 6 units. */
const Q = 6;
/** Where the floor is, in the shapes' own coordinates (-1 is the bottom of the quad). */
const FLOOR = -0.58;
/** Height of the middle of the haze above the bottom of the square, in units. */
const BASE = -3.3;

/** Both versions share one builder; `calm` is the reduced-motion one: the beams hold still and the haze barely moves. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const n = fx.intensity;
  const sweeps = calm ? 0 : Math.round(fx.p.sweeps);
  const beams = Math.round(fx.p.beams);
  const rig = {
    count: beams, angle: fx.p.beamAngle * (Math.PI / 180), width: fx.p.beamWidth * (flat ? 0.9 : 1), sweeps,
  };
  // Hard-edged themes have no see-through paint: their puffs are solid, so they are fewer and smaller, and the
  // haze reads as banks of cloud that the beams still cut through.
  const lowRate = flat ? 0.45 : 1;
  const drift = (calm ? 0.25 : 1) * fx.p.drift;
  const half = Q * 0.8;
  const band = 1.1 * fx.p.height;
  const shrink = { size: keys([0, 1], [0.35, 0]) };

  // The dancers first, so the haze rolls over them and swallows them again.
  if (fx.p.dancers > 0) {
    fx.shape(dancerOutlines, {
      name: 'outlines', size: Q, color: 'accent', color2: 'secondary', glow: 0.5,
      close: { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) },
      p: { ...rig, dancers: Math.round(fx.p.dancers), size: 1.3, sway: calm ? 0 : 1, line: pixel ? 1.4 : 1.8, floor: FLOOR },
    });
  }
  const rays = (): void => {
  fx.shape(clubBeams, {
    name: 'beams', size: Q, color: 'core', color2: 'primary', glow: 1, alpha: 0.9,
    close: { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) },
    p: { ...rig, floor: FLOOR },
  });
  };
  // Soft themes lay the haze over the beams; flat ones have only solid puffs, which would hide them, so there the
  // beams are drawn last.
  if (!flat) rays();

  // The fog itself: big slow puffs born across the floor, rolling one way, in and out of sight.
  // Two banks, one in the second colour going pale and one in the third, so a list of colours shows in the fog.
  const banks: readonly (readonly Role[])[] = flat ? [['accent', 'secondary'], ['secondary', 'accent']] : [['secondary', 'core'], ['accent', 'secondary']];
  for (const color of banks) {
    fx.sprites({
      name: 'haze', sprite: 'puff', rate: 2.5 * fx.p.density * lowRate * n, life: [3, 6],
      from: { shape: 'box', w: half * 2, h: band * 1.4, at: [0, BASE + band * 0.3] }, dir: 0, spread: 0.2, speed: [0.3 * drift, 0.6 * drift],
      size: flat ? [1.1, 1.8] : [1.6, 2.8], sizeOver: flat ? keys([0, 0.4], [0.3, 1], [0.7, 1], [1, 0.3]) : ramp(0.8, 1.2),
      rot: [0, 6.28], spin: [-0.1, 0.1], color, glow: 0.5, alphaOver: fade(0.3, 0.4), alpha: flat ? 1 : 0.45,
      close: shrink,
    });
  }
  // Thinner wisps in front, quicker and lower, so the bank has depth.
  fx.sprites({
    name: 'wisps', sprite: 'puff', rate: 1.4 * fx.p.density * lowRate * n, life: [2, 3],
    from: { shape: 'box', w: half * 2, h: band * 0.8, at: [0, BASE - band * 0.1] }, dir: 0, spread: 0.2, speed: [0.5 * drift, 0.9 * drift],
    size: flat ? [0.6, 1] : [0.9, 1.5], aspect: [1.6, 2.4], rot: 0, sizeOver: flat ? keys([0, 0.4], [0.3, 1], [0.7, 1], [1, 0.3]) : 1,
    color: ['secondary', 'accent'], glow: 0.4, alphaOver: fade(0.3, 0.4), alpha: flat ? 1 : 0.35,
    close: shrink,
  });
  // Specks of dust turning in the light above the haze.
  fx.sprites({
    name: 'specks', sprite: 'mote', rate: fx.p.specks * n, life: [1.5, 3],
    from: { shape: 'box', w: half * 1.6, h: 5, at: [0, -1] }, dir: 0, spread: 6.28, speed: [0.05, 0.25 * (calm ? 0.3 : 1)],
    size: [0.04, 0.08], sizeOver: bump(0.5), alphaOver: bump(0.5), color: ['core', 'accent'], glow: 1,
    close: shrink,
  });
  if (flat) rays();
  fx.sound('whoosh', { volume: 0.25, loop: true });
}

export default defineEffect({
  id: 'ambient.goth',
  title: 'Club haze',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['outlines'],
  use: 'A dark club or dance floor: low fog rolls across it while narrow white beams sweep through and pick dancers out as dim outlines. Play it over the whole room and stop it when the night ends.',
  find: {
    en: ['fog', 'haze', 'fog machine', 'dance floor', 'club', 'goth club', 'beams', 'searchlights', 'smoky room', 'nightclub', 'stage lights'],
    zh: ['雾气', '烟雾', '舞池', '夜店', '光束', '哥特', '雾机'],
  },
  events: ['weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.9,
  attack: 0.6,
  extent: 8,
  source: 'goth/curtain-of-haze',
  params: {
    density: { default: 1, min: 0.3, max: 2, about: 'How thick the haze lies: 0.3 a thin veil, 2 a bank you cannot see through.' },
    drift: { default: 1, min: 0.2, max: 1.5, about: 'How fast the haze rolls across the floor.' },
    beams: { default: 4, min: 1, max: 6, about: 'Beams in the rig. Rounded to a whole number.' },
    beamAngle: { default: 22, min: 5, max: 45, about: 'How far each beam swings either side of straight down, in degrees.' },
    beamWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the beams: 0.5 slivers, 2 broad shafts.' },
    sweeps: { default: 1, min: 0, max: 3, about: 'Swings each beam makes every 6 s; 0 holds the beams still. Rounded to a whole number.' },
    dancers: { default: 5, min: 0, max: 8, about: 'Dancers the beams pick out; 0 for none. Rounded to a whole number.' },
    height: { default: 1, min: 0.5, max: 1.6, about: 'How tall the haze bank stands above the floor.' },
    specks: { default: 6, min: 0, max: 20, about: 'Specks of dust turning in the light each second; 0 for none.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green fog under pale green beams, thick and slow, for a lab or a swamp rave.',
      colors: ['#8dff5a', '#2e8f3c', '#d8ff9a'], params: { density: 1.6, drift: 0.5 },
    },
    blood: {
      about: 'A crimson haze with a few wide, slow red beams, for a vampire club.',
      colors: ['#ff2a4d', '#7a0a22', '#ffd0d8'], params: { beams: 2, beamWidth: 1.6, sweeps: 1, density: 1.2 },
    },
    rave: {
      about: 'Six fast, wide-swinging beams over a thin haze, for a packed floor at full tilt.',
      params: { beams: 6, beamAngle: 40, sweeps: 3, density: 0.5, dancers: 8, drift: 1.5 },
    },
    mist: {
      about: 'A thick, slow, tall bank of mist with one thin beam and no dancers, for a graveyard or a quiet scene.',
      colors: ['#bcd4ff', '#5d7fb8', '#ffffff'], params: { density: 1.8, drift: 0.3, beams: 1, beamWidth: 0.6, height: 1.5 }, parts: { outlines: { off: true } },
    },
    searchlightMist: {
      about: 'Three wide searchlight beams sweeping slowly across a cool bank of rolling valley mist, with no dancers.',
      colors: ['#ffdf85', '#426b85', '#92bdd6', '#ffffff'],
      glow: 1.2,
      params: { density: 1.65, drift: 0.4, beams: 3, beamAngle: 32, beamWidth: 2, sweeps: 1, height: 1.3, specks: 10 },
      parts: { outlines: { off: true }, beams: { brightness: 1.3 } },
    },
    settlingHaze: {
      about: 'A low, slow floor bank of pale haze filled with shimmering settling particles, without beams or dancers.',
      colors: ['#f5e6d3', '#6e738c', '#c8d0e0', '#fffaf0'],
      speed: 0.75,
      params: { density: 1.7, drift: 0.2, height: 0.65, specks: 20 },
      parts: {
        outlines: { off: true },
        beams: { off: true },
        haze: { stretch: [1.05, 0.8] },
        wisps: { stretch: [1.05, 0.8] },
        specks: { size: 2.5, offset: [0, -1.0], speed: 0.6, colors: ['#fff4d6', '#ffffff'] },
      },
    },
    carnivalHaze: {
      about: 'Dim, warm carnival lights glowing in many colours through a thick, slow, smoky haze, with no dancers.',
      colors: ['#ff9a3c', '#6a3a78', '#38d6c4', '#ffe9a8'],
      params: { density: 1.5, drift: 0.35, beams: 6, beamAngle: 28, beamWidth: 0.7, sweeps: 1, height: 1.2, specks: 14 },
      parts: { outlines: { off: true }, beams: { brightness: 0.7 } },
    },
    warehouseHaze: {
      about: 'Steady broad orange light shafts cutting down through thick, slow, dusty warehouse haze with drifting specks and no dancers.',
      colors: ['#ff7b1c', '#5e4535', '#b8763e', '#ffd28a'],
      glow: 1.15,
      params: { density: 1.5, drift: 0.35, beams: 4, beamAngle: 16, beamWidth: 1.7, sweeps: 0, dancers: 0, height: 1.4, specks: 12 },
      parts: { outlines: { off: true }, beams: { brightness: 1.1 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
