import { defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { zigguratCourt, zigguratRamp, zigguratShadow, zigguratSun, zigguratTower } from '../../shapes/ambient-ziggurat.ts';

type Params = 'terraces' | 'sunHeight' | 'rampAngle' | 'width' | 'shadowDepth' | 'courses' | 'shrine' | 'rays' | 'dust';

// The shadow and the sun are one clock: the sun rises over the first CLIMB seconds, from just above the horizon to its
// height at midday, and the shadows shorten with it. Then the day holds at midday, in a loop of one PERIOD.
// 2 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon).
const PERIOD = 2;
const CLIMB = 2;
const RELEASE = 0.6;
// One terrace is this high, in units. The ramp climbs exactly one terrace.
const RISE = 0.36;
// The sun's circle: it climbs on an arc this far from the tower's middle, centred this high.
const ARC = 2.2;
const ARC_Y = 0.55;
const DAWN = 16;
// Where the scene's square is centred, in units.
const CX = 0;
const CY = 1.15;
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Half-size of the square that holds the whole scene with these settings. */
function reach(width: number, terraces: number, rampAngle: number, sunHeight: number, shrine: number): number {
  const run = RISE / Math.tan(rad(rampAngle));
  const xmax = width + run + 0.65;
  const xmin = Math.max(width + 0.9, ARC * Math.cos(rad(DAWN)) + 0.55);
  const top = terraces * RISE + 0.8 * RISE * shrine + 0.3;
  const sunTop = ARC_Y + ARC * Math.sin(rad(Math.max(sunHeight, DAWN))) + 0.55;
  const ymax = Math.max(top, sunTop);
  const ymin = -0.45 * (0.62 * width + 0.55) - 0.16;
  return Math.max(Math.abs(xmax - CX), Math.abs(xmin + CX), Math.abs(ymax - CY), Math.abs(ymin - CY)) + 0.1;
}

/** Both versions share one builder; `calm` is the reduced-motion one: the sun is already high, nothing climbs or turns. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const N = Math.round(fx.p.terraces);
  const noon = fx.p.sunHeight;
  const run = RISE / Math.tan(rad(fx.p.rampAngle));
  const q = reach(W, N, fx.p.rampAngle, noon, fx.p.shrine);
  const chunk = fx.look.chunk;
  const pix = fx.look.theme.pixel > 0;
  const flat = fx.look.solid > 0;

  // Terraces tall and narrow in flat themes get thicker lines so the brick still reads.
  const geo = { q, ox: CX, oy: CY, width: W, terr: N, rise: RISE, run, depth: fx.p.shadowDepth, course: Math.round(fx.p.courses), shrine: fx.p.shrine, mark: chunk };
  const tanAt = (deg: number): number => Math.tan(rad(deg));
  const noonTan = tanAt(noon);
  // The sun's height as the climb goes: it rises quickly at first, then eases to the top of the sky.
  const climbDeg = (u: number): number => lerp(DAWN, noon, ease.inOut(u));
  const sunPos = (deg: number): [number, number] => [-ARC * Math.cos(rad(deg)), ARC_Y + ARC * Math.sin(rad(deg))];
  const sunSize = 0.85;

  // The whole scene closes by drawing in on itself, solid, so no theme shows a ghost of it: a flat theme has no fade to
  // hide behind. The sun and its shadow go first, the ground last.
  const draw = { size: keys([0, 1], [0.55, 1], [1, 0]) };
  const sunClose = { size: keys([0, 1], [0.5, 0]) };
  // Opening: it grows in with the first breath of the loop. The climb's layers are not looped, so they fade in by hand
  // over the same time as the loop's own rise.
  const rise = keys([0, 0], [0.15, 1]);

  // ---- the ground: the court, the ramp that climbs the tower's side, and the tower, all standing for the whole play
  fx.shape(zigguratCourt, { name: 'court', size: q, pos: [CX, CY], color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: geo, close: draw });
  fx.shape(zigguratRamp, { name: 'ramp', size: q, pos: [CX, CY], color: 'gold', color2: 'accent', color3: 'core', glow: 0, p: geo, close: draw });

  // ---- the shadow: the sun climbs, and the shadow of every terrace shortens, slides in up the ramp and settles on the court
  const shadow = { size: q, pos: [CX, CY] as [number, number], color: 'gold' as const, color2: 'secondary' as const, color3: 'accent' as const, glow: 0 };
  if (calm) {
    fx.shape(zigguratTower, { name: 'tower', size: q, pos: [CX, CY], color: 'gold', color2: 'accent', color3: 'core', glow: 0.3, p: geo, close: draw });
    fx.shape(zigguratShadow, { name: 'shadow', ...shadow, p: { ...geo, tan: noonTan }, close: draw });
  } else {
    fx.shape(zigguratTower, { name: 'tower', size: q, pos: [CX, CY], color: 'gold', color2: 'accent', color3: 'core', glow: 0.3, p: geo, close: draw });
    fx.shape(zigguratShadow, { name: 'shadow', ...shadow, loop: false, dur: CLIMB, alpha: rise, p: { ...geo, tan: (u) => tanAt(climbDeg(u)) } });
    fx.shape(zigguratShadow, { name: 'shadow', ...shadow, at: CLIMB, p: { ...geo, tan: noonTan }, close: draw });
  }

  // ---- the sun: it climbs its arc from the left and holds high, its rays turning slowly
  const rays = Math.max(0, Math.round(fx.p.rays));
  const sun = { size: sunSize, color: 'core' as const, color2: 'gold' as const, color3: 'secondary' as const, glow: 1 };
  const sunLook = { rays, bloom: 1, turn: calm ? 0 : 1, radius: 0.26, len: rays > 0 ? 0.26 : 0 };
  if (calm) {
    fx.shape(zigguratSun, { name: 'sun', ...sun, pos: sunPos(noon), p: sunLook, close: sunClose });
  } else {
    fx.shape(zigguratSun, { name: 'sun', ...sun, loop: false, dur: CLIMB, alpha: rise, pos: (u) => sunPos(climbDeg(u)), p: sunLook });
    fx.shape(zigguratSun, { name: 'sun', ...sun, at: CLIMB, pos: sunPos(noon), p: sunLook, close: sunClose });
  }
  fx.light({ name: 'sun', pos: sunPos(noon), color: 'gold', intensity: 0.8, radius: 4.5 });

  // ---- warm dust hanging in the sunlight over the court, drifting up and across. A stream repeats every longest life,
  // so that is one period.
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity * (calm ? 0.5 : 1), life: [1, PERIOD],
    from: { shape: 'box', w: 2 * (W + 0.7), h: 1.1, at: [0.3, 0.55] }, dir: 0.5, spread: 1, speed: [0.05, 0.25], gravity: -0.05,
    size: [0.035, 0.07], sizeOver: keys([0, 0.3], [0.25, 1], [0.8, 1], [1, 0.2]), alphaOver: pix ? undefined : keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]),
    wobble: { amp: 0.04, freq: 0.7 }, color: ['core', 'gold', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  fx.sound('sweep', { volume: 0.35 });
  fx.sound('sweep', { when: 'stop', volume: 0.3, pitch: 0.7 });
  void flat;
}

export default defineEffect({
  id: 'ambient.mesopotamia',
  title: 'Shadow stair',
  category: 'ambient',
  use: 'A temple or desert-city set-piece: a stepped brick tower on a court while the sun climbs and terrace shadows slide down the ramp. Play it where the tower stands.',
  find: {
    en: ['ziggurat', 'shadow stair', 'temple shadow', 'sun and shadow', 'stepped tower', 'ancient city', 'mesopotamia', 'sundial', 'terrace shadows', 'sunrise'],
    zh: ['金字形神塔', '阶梯阴影', '美索不达米亚', '日影', '神庙', '古城', '日出'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.8,
  center: [CX, CY],
  extentMax: 3.7,
  params: {
    terraces: { default: 4, min: 2, max: 6, about: 'Number of set-back terraces in the tower. Rounded to a whole number.' },
    sunHeight: { default: 54, min: 30, max: 80, about: 'How high the sun climbs, in degrees above the horizon: low suns throw long shadows, a high one a short band.' },
    rampAngle: { default: 24, min: 14, max: 40, about: 'Slope of the ramp beside the tower, in degrees: gentle ramps run long, steep ones short.' },
    width: { default: 1.2, min: 0.8, max: 1.5, about: 'Half-width of the tower\'s lowest terrace, in units.' },
    shadowDepth: { default: 0.7, min: 0.25, max: 1, about: 'How dark the shadow is: 0.25 a pale shade, 1 nearly black.' },
    courses: { default: 3, min: 0, max: 5, about: 'Rows of brick on each terrace wall; 0 for plain walls. Rounded to a whole number.' },
    shrine: { default: 1, min: 0, max: 1.5, about: 'Height of the small shrine on the top terrace, as a share of a terrace; 0 for none.' },
    rays: { default: 10, min: 0, max: 16, about: 'Rays round the sun; 0 for a plain disc. Rounded to a whole number.' },
    dust: { default: 8, min: 0, max: 20, about: 'Specks of dust drifting in the sunlight each second; 0 for none.' },
  },
  variants: {
    dawn: {
      about: 'A low red sun throwing long, deep shadows over the ramp and the whole court.',
      colors: ['#ffb066', '#c2502e', '#7a3a6b', '#fff0c8'], params: { sunHeight: 38, shadowDepth: 0.85, rays: 7 },
    },
    noon: {
      about: 'The sun straight overhead: a pale, high sun and only a thin band of shade under each terrace.',
      params: { sunHeight: 80, shadowDepth: 0.35, rays: 14, dust: 14 },
    },
    grand: {
      about: 'A tall tower of six terraces with a big shrine, bold brick courses and a gentle ramp.',
      params: { terraces: 6, width: 1.45, courses: 5, shrine: 1.5, rampAngle: 16 },
    },
    ruin: {
      about: 'A low worn mound with two terraces, no shrine, a steep ramp, no rays and drifting dust.',
      colors: ['#c9a36a', '#7a5a3a', '#a68b6a', '#efe0c0'], params: { terraces: 2, shrine: 0, courses: 1, rays: 0, rampAngle: 36, dust: 18 },
    },
    moonlit: {
      about: 'A pale moon over a blue-silver tower with hard dark shadows and no dust.',
      colors: ['#a9c4ff', '#3f55a8', '#6f86d6', '#eaf2ff'], params: { sunHeight: 52, shadowDepth: 0.9, rays: 0, dust: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
