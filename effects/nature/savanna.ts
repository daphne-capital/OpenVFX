import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { acaciaCrown, acaciaRim, sunHaze } from '../../shapes/nature-acacia.ts';

type Params =
  | 'crownWidth' | 'sunAngle' | 'sunSize' | 'sinkTime' | 'rim' | 'haze' | 'ragged' | 'thickness' | 'lean' | 'motes' | 'glints';

// The tree is drawn in one square quad, centred on the effect's origin. In its own units (uv, -1..1) the crown is
// CROWN_W wide each way, stands CROWN_Y above the middle and the ground is at -0.8; one uv unit is `S` effect units.
const CROWN_W = 0.68;
const CROWN_H = 0.13;
const CROWN_Y = 0.3;
/** The sun's half-size in uv units at sunSize 1. */
const SUN_R = 0.13;
/** How long the standing layers last: the sun sinks in the first `sinkTime` seconds, then the scene holds until the stop. */
const LIFE = 900;

/** Both versions share one builder; `calm` is the reduced-motion one: the specks hold still and the sun does not sink. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.crownWidth / CROWN_W;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const h = CROWN_H * fx.p.thickness;
  const el = (fx.p.sunAngle * Math.PI) / 180;
  const sink = calm ? 0.01 : fx.p.sinkTime;
  // How far the sun has sunk, 0 high and 1 low, at layer time u.
  const t = (u: number): number => ease.inOut(Math.min(1, (u * LIFE) / sink));
  // The sun starts up and to the side, then drops behind and below the canopy and ends under it, low over the grass.
  const x0 = 0.5 * Math.cos(el);
  const y0 = CROWN_Y + 0.62 * Math.sin(el);
  const sunX = (u: number): number => x0 + (x0 * 0.55 - x0) * t(u);
  const sunY = (u: number): number => y0 + (CROWN_Y - 0.36 - y0) * t(u);
  const sunR = (u: number): number => SUN_R * fx.p.sunSize * (1 + 0.35 * t(u));
  const lean = fx.p.lean;
  const tree = { w: CROWN_W, h, cy: CROWN_Y, lean, rag: fx.p.ragged };
  const where = { sx: sunX, sy: sunY };
  // At the stop the sun is gone first, then the light on the tree, the haze goes with it, and the tree itself
  // sinks last: every part is size 0 by the end of the release, so nothing is left as a flat ghost.
  const goes = (until: number) => ({ size: keys([0, 1], [until, 0]), alpha: keys([0, 1], [Math.min(1, until + 0.05), 0]) });

  // ---- The sky: haze round the sun (two clean rings in flat themes), and the sun disc itself behind the tree.
  fx.shape(sunHaze, {
    name: 'haze', loop: false, dur: LIFE, size: S, color: 'accent', color2: 'secondary', glow: 0.8,
    alpha: (u) => Math.min(1, fx.p.haze * (flat ? 1 : 0.25 + 0.55 * t(u))),
    p: { ...where, radius: (u) => (flat ? 0.4 + 0.2 * t(u) : 0.55 + 0.3 * t(u)) * Math.min(1.25, 0.6 + 0.4 * fx.p.haze), squash: 0.7, ring: 0.03 },
    close: goes(0.75),
  });
  fx.shape(disc, {
    name: 'sun', loop: false, dur: LIFE, size: (u) => (sunR(u) * S) / 0.8, color: 'accent', color2: 'core', glow: 1,
    pos: (u) => [sunX(u) * S, sunY(u) * S],
    p: { radius: 0.8, hole: -1, bloom: 1 },
    close: goes(0.55),
  });

  // ---- The tree. First the light wrapping its edge, thin and pale while the sun is high and spreading into a warm
  // orange glow as the sun sinks; then the black shape itself, which only gets a thin hot line on its sunward edge.
  fx.shape(acaciaRim, {
    name: 'rim', loop: false, dur: LIFE, size: S, color: 'core', color2: 'primary', color3: 'accent', glow: 0.9,
    p: {
      ...tree, ...where,
      rim: (u) => 0.012 + 0.058 * fx.p.rim * ease.out(t(u)),
      heat: (u) => t(u),
      bloom: (u) => 0.3 + 0.7 * t(u),
    },
    close: { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: keys([0, 1], [0.9, 1], [1, 0]), p: { rim: keys([0, 1], [0.6, 0]) } },
  });
  fx.shape(acaciaCrown, {
    name: 'crown', loop: false, dur: LIFE, size: S, color: 'secondary', color2: 'core', glow: 0,
    p: { ...tree, ...where, lit: (u) => 0.35 + 0.65 * t(u), edge: (u) => 0.018 + 0.02 * t(u), dim: fx.recoloured('crown') ? 0.5 : 0.1 },
    close: { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: keys([0, 1], [0.9, 1], [1, 0]) },
  });

  // ---- In the light: dust and pollen drifting up through the glow, and glints of sun on the leaves along the top
  // of the canopy. Every life divides the 6 s period, so the loop closes.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [1.5, 3], from: { shape: 'box', w: fx.p.crownWidth * 1.3, h: S * 0.5, at: [0, S * 0.1] },
    dir: Math.PI * 0.55, spread: 1.2, speed: calm ? 0 : [0.08, 0.3], gravity: -0.12, size: [0.03, 0.07], sizeOver: bump(0.5),
    alphaOver: fade(0.25, 0.4), color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  const topY = (CROWN_Y + h) * S;
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: fx.p.glints * fx.intensity, life: [0.5, 1], speed: 0,
    from: { shape: 'line', from: [-fx.p.crownWidth * 0.8 + lean * S * 0.5, topY], to: [fx.p.crownWidth * 0.8 + lean * S * 0.5, topY] },
    size: [0.1 * k, 0.2 * k], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: calm ? 0 : [-2, 2], color: ['core', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('sweep', { volume: 0.35 });
  fx.sound('sparkle', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'nature.savanna',
  title: 'Savanna dusk crown',
  category: 'nature',
  kind: 'sky',
  objects: ['crown'],
  use: 'A flat-topped acacia stands as a black silhouette while a low sun sinks behind it and its edges melt into a glowing orange rim; place it at the middle of the scene it sets, and stop it when dusk ends.',
  find: {
    en: ['acacia', 'savanna sunset', 'tree silhouette', 'dusk', 'sunset', 'rim light', 'african plains', 'golden hour', 'backlit tree'],
    zh: ['金合欢', '稀树草原日落', '树影', '黄昏', '日落', '逆光', '边缘光'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: 6,
  release: 1.2,
  attack: 0.6,
  extent: 2.7,
  extentMax: 4.8,
  source: 'savanna/flat-crown-silhouette',
  params: {
    crownWidth: { default: 1.8, min: 1, max: 2.8, about: 'Half the width of the flat canopy in units; the whole tree and sky grow with it.' },
    sunAngle: { default: 38, min: 15, max: 60, about: 'Degrees above the horizon where the sun starts; higher begins with a harder, whiter edge.' },
    sunSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the sun disc; 1.6 is a swollen evening sun, 0.5 a small hard one.' },
    sinkTime: { default: 6, min: 2, max: 12, about: 'Seconds the sun takes to sink from its start to the low glow, where it then holds.' },
    rim: { default: 1, min: 0.4, max: 2, about: 'How far the orange glow spreads round the edge of the tree when the sun is low.' },
    haze: { default: 1, min: 0.3, max: 2, about: 'Strength and reach of the warm haze round the sun; in flat styles the weight of its two rings.' },
    ragged: { default: 0.5, min: 0, max: 1, about: 'How scalloped the edge of the canopy is; 0 is a smooth edge, 1 deep tufts of leaves.' },
    thickness: { default: 1, min: 0.6, max: 1.5, about: 'Thickness of the flat canopy; 1.5 a dense heavy crown, 0.6 a thin airy layer.' },
    lean: { default: 0.12, min: -0.3, max: 0.3, about: 'Which way the trunk leans and the crown shifts; negative leans left, positive right.' },
    motes: { default: 10, min: 0, max: 30, about: 'Specks of dust and pollen lit by the sun, per second; 0 for none.' },
    glints: { default: 2, min: 0, max: 6, about: 'Glints of sunlight on the leaves along the top of the canopy, per second; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A deep red-orange evening with a swollen sun and a wide burning rim, for a fiery sunset.',
      colors: ['#ff5a1f', '#c4200f', '#ffd08a'], params: { sunSize: 1.4, rim: 1.7, haze: 1.5, sunAngle: 25 },
    },
    dusty: {
      about: 'A hazy golden afternoon thick with floating dust and no sharp glints, for the dry season.',
      colors: ['#e8b86b', '#a8672a', '#fff0c0'], params: { haze: 1.8, motes: 28, glints: 0, rim: 0.7, ragged: 0.8 },
    },
    stark: {
      about: 'Only the black tree and the sun: no haze, specks or glints, with a thin crisp rim, for a clean graphic cut-out.',
      params: { rim: 0.45, ragged: 0.2, thickness: 0.8 },
      parts: { haze: { off: true }, motes: { off: true }, glints: { off: true } },
    },
    twilight: {
      about: 'A slow violet-pink dusk: the sun takes ten seconds to sink and the canopy is wide and heavy.',
      colors: ['#ff7ab8', '#6a2c9c', '#ffe6a0'], params: { sinkTime: 10, crownWidth: 2.4, thickness: 1.4, sunAngle: 55 },
    },
    redRim: {
      about: 'A red rim light traces the trunk and ragged canopy of a dark acacia against a clear sky.',
      colors: ['#ff1020', '#180e1b', '#cd0012', '#ff3023'],
      params: { rim: 0.85, ragged: 0.65, sunAngle: 20, sinkTime: 2.5 },
      parts: { sun: { off: true }, haze: { off: true }, motes: { off: true }, glints: { off: true } },
    },
    sapling: {
      about: 'A small slim tree with a leaning trunk and a tiny sun, for a distant or young acacia.',
      params: { crownWidth: 1.1, thickness: 0.7, lean: -0.3, sunSize: 0.6, motes: 4 }, volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
