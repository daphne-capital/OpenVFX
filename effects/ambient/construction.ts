import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { frame, slab, truss } from '../../shapes/ambient-construction.ts';

type Params = 'boomReach' | 'swingSpeed' | 'mastHeight' | 'swingAngle' | 'hookDrop' | 'floors' | 'dust';

/** One loop: a whole number of steps at both 15 fps (toon) and 12 fps (pixel), so stepped themes repeat exactly. */
const PERIOD = 4;
/** Seconds the crane takes to settle once stopped: the swing eases to a stop, the beacon stops and dust clears. */
const RELEASE = 0.7;
/** The counterweight end of the jib, as a share of the reach the hook side gets. */
const COUNTER = 0.36;
/** How much of one swing (there and back) is spent paused at each end, above the pad and over the building. */
const DWELL = 0.14;

/** 0 at the dwell at one end, 1 at the dwell at the other, eased between: one back-and-forth swing, 0..1 in and 0..1 out. */
function swingShape(u: number): number {
  const seg = (1 - 2 * DWELL) / 2;
  if (u < DWELL) return 0;
  if (u < DWELL + seg) return ease.smooth((u - DWELL) / seg);
  if (u < DWELL + seg + DWELL) return 1;
  if (u < 1 - 1e-9) return 1 - ease.smooth((u - DWELL - seg - DWELL) / seg);
  return 0;
}

/** Shares the swing's geometry between the jib, the shadow it casts and the hook that hangs from its tip. */
function geometry(fx: Fx<Params>, calm: boolean) {
  const mastHeight = fx.p.mastHeight;
  const boomReach = fx.p.boomReach;
  const counterReach = boomReach * COUNTER;
  const swingAngle = fx.p.swingAngle;
  const cycles = Math.max(1, Math.round(fx.p.swingSpeed));
  const pivot: readonly [number, number] = [0, mastHeight];
  // A held, still pose in reduced motion: parked at the centre of its swing, over neither extreme.
  const angle = (u: number): number => (calm ? 0 : swingAngle * (2 * swingShape((u * cycles) % 1) - 1));
  const tip = (u: number): readonly [number, number] => {
    const a = angle(u);
    return [pivot[0] + boomReach * Math.cos(a), pivot[1] + boomReach * Math.sin(a)];
  };
  const hook = (u: number): readonly [number, number] => {
    const [tx, ty] = tip(u);
    const settle = calm ? 0 : 0.05 * Math.sin(angle(u) * 6 * Math.PI);
    return [tx + settle * fx.p.hookDrop, ty - fx.p.hookDrop];
  };
  return { mastHeight, boomReach, counterReach, pivot, angle, tip, hook };
}

function build(fx: Fx<Params>, calm: boolean): void {
  const { mastHeight, boomReach, counterReach, pivot, angle, tip, hook } = geometry(fx, calm);
  const floors = Math.round(fx.p.floors);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const n = fx.intensity;

  // The half-built block the crane stands beside: floor slabs on columns, bare rebar above the last one.
  const floorH = 0.5;
  const bH = floors * floorH;
  const bW = 1.9;
  const bx = -(boomReach * 0.42 + bW * 0.5 + 0.4);
  fx.shape(frame, {
    name: 'building', pos: [bx, bH / 2], size: [bW, bH / 2], color: 'secondary', color2: 'core', color3: 'accent',
    p: { floors, cols: 4, slab: 0.045 * chunk, post: 0.03 * chunk },
    close: { size: keys([0, 1], [1, 0]) },
  });

  // The jib's shadow sliding over the unfinished floors as it swings: a soft dark band in soft themes, a solid one
  // in flat themes (their fades would otherwise leave a grey or checkered ghost on the wall).
  const shadowX = (u: number): number => tip(u)[0] * 0.55;
  const shadowBand = Math.max(0.35, boomReach * 0.16);
  fx.shape(soft ? glow : slab, {
    name: 'shadow', pos: (u) => [shadowX(u), bH / 2], size: soft ? [shadowBand * 1.6, bH / 2 + 0.2] : [shadowBand, bH / 2],
    color: 'dark', color2: 'dark', glow: 0,
    alpha: 0.4, p: soft ? { power: 1.4 } : { w: 1, h: 1, round: 0.02 },
    close: { size: keys([0, 1], [1, 0]) },
  });

  // The mast: a vertical lattice truss planted on the ground.
  fx.shape(truss, {
    name: 'mast', pos: [0, mastHeight / 2], size: [mastHeight / 2, 0.22], rot: Math.PI / 2,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.35,
    p: { cells: Math.max(3, Math.round(mastHeight * 2.2)), chord: 0.18, brace: 0.26 },
    close: { size: keys([0, 1], [1, 0]) },
  });
  // The beacon atop the mast, blinking steadily through the loop.
  fx.shape(slab, {
    name: 'beacon', pos: [0, mastHeight + 0.12], size: 0.11, color: 'core', color2: 'core',
    alpha: calm ? 0.8 : keys([0, 0.2], [0.08, 1], [0.16, 0.2], [0.5, 0.2], [0.58, 1], [0.66, 0.2], [1, 0.2]),
    p: { w: 1, h: 1, round: 0.5 },
    close: { size: keys([0, 1], [1, 0]) },
  });
  fx.light({
    name: 'beacon', pos: [0, mastHeight + 0.1], color: 'core', radius: 1.4,
    intensity: calm ? 0.4 : keys([0, 0.1], [0.08, 0.6], [0.16, 0.1], [0.5, 0.1], [0.58, 0.6], [0.66, 0.1], [1, 0.1]),
  });

  // The jib riding the mast top, a lattice beam reaching out over the site with a short counterweight tail,
  // turning slowly between the building and the empty pad.
  const half = (boomReach + counterReach) / 2;
  const centreOffset = (boomReach - counterReach) / 2;
  fx.shape(truss, {
    name: 'jib', pos: (u) => {
      const a = angle(u);
      return [pivot[0] + centreOffset * Math.cos(a), pivot[1] + centreOffset * Math.sin(a)];
    },
    rot: (u) => angle(u), size: [half, 0.2], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.25,
    p: { cells: Math.max(4, Math.round(boomReach * 2.2)), chord: 0.16, brace: 0.24 },
    close: { size: keys([0, 1], [1, 0]) },
  });
  // The counterweight block at the jib's short tail.
  fx.shape(slab, {
    name: 'jib', pos: (u) => {
      const a = angle(u);
      return [pivot[0] - (counterReach * 0.78) * Math.cos(a), pivot[1] - (counterReach * 0.78) * Math.sin(a) - 0.02];
    },
    rot: (u) => angle(u), size: [counterReach * 0.26, 0.17], color: 'accent', color2: 'secondary', glow: 0,
    p: { w: 1, h: 1, round: 0.1, band: 3 }, close: { size: keys([0, 1], [1, 0]) },
  });

  // The cable and the hook block it rides, hanging from the jib's tip and swaying a little as the boom settles.
  fx.ribbon({
    name: 'hook', path: (s, u) => {
      const [tx, ty] = tip(u);
      const [hx, hy] = hook(u);
      return [tx + (hx - tx) * s, ty + (hy - ty) * s];
    },
    width: 0.07, color: 'secondary', glow: 0.4, segments: 6,
    close: { size: keys([0, 1], [1, 0]), alpha: keys([0, 1], [1, 0]) },
  });
  fx.shape(slab, {
    name: 'hook', pos: (u) => hook(u), size: [0.1, 0.09], color: 'accent', color2: 'core', glow: 0.3,
    p: { w: 1, h: 1, round: 0.25 }, close: { size: keys([0, 1], [1, 0]) },
  });

  // Dust and chips drifting up off the site, buoyant on the game's own gravity and wind.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [1.4, 2.6], from: { shape: 'box', w: bW * 1.3, h: 0.15, at: [bx, 0] },
      dir: Math.PI / 2, spread: 0.35, speed: [0.15, 0.45], gravity: -0.12, drag: 0.4, size: [0.025, 0.05],
      sizeOver: keys([0, 0], [0.15, 1], [0.8, 0.8], [1, 0]), alphaOver: fall(0.6), color: ['secondary', 'core'], glow: 0.2,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  fx.sound('sweep', { loop: true, volume: 0.6 });
}

export default defineEffect<Params>({
  id: 'ambient.construction',
  title: 'Construction crane',
  category: 'ambient',
  kind: 'shadow',
  objects: ['building', 'mast', 'jib', 'hook', 'beacon'],
  use: 'A half-built area in the background: a tower crane turns slowly, its jib casting a moving shadow on the unfinished floors. Play it behind a building-site or work-zone scene and stop it when the scene ends.',
  find: {
    en: ['construction site', 'tower crane', 'building site', 'crane swinging', 'under construction', 'scaffolding', 'work in progress', 'unfinished building'],
    zh: ['建筑工地', '塔吊', '施工现场', '吊车', '在建建筑', '工地背景'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.9,
  center: [-0.3, 1.9],
  // At boomReach, mastHeight, hookDrop and floors all at their largest together, the jib's tip, the hook below it
  // and the taller block all reach furthest from the origin.
  extentMax: 7.6,
  params: {
    boomReach: { default: 3, min: 1.8, max: 4.5, about: 'Reach of the jib from the mast to its tip, in units; the counterweight tail scales with it.' },
    swingSpeed: { default: 1, min: 1, max: 3, about: 'How many full back-and-forth swings happen in one loop; higher swings quicker. Rounded to a whole number.' },
    mastHeight: { default: 2.4, min: 1.4, max: 3.4, about: 'Height of the tower the jib turns on, in units.' },
    swingAngle: { default: 0.5, min: 0.15, max: 0.9, about: 'How far the jib swings to each side, in radians; wide sweeps a long arc, narrow barely turns.' },
    hookDrop: { default: 1, min: 0.4, max: 1.8, about: 'How far the hook hangs below the jib\'s tip, in units.' },
    floors: { default: 4, min: 2, max: 7, about: 'Floors in the unfinished building beside the crane. Rounded to a whole number.' },
    dust: { default: 10, min: 0, max: 30, about: 'Dust motes drifting up off the site per second; 0 for none.' },
  },
  variants: {
    idle: {
      about: 'A quiet site before the day starts: a slow, narrow sweep and no dust in the air.',
      params: { swingSpeed: 1, swingAngle: 0.2, dust: 0 },
    },
    busy: {
      about: 'A working site in full swing: a fast, wide sweep and the air thick with dust.',
      params: { swingSpeed: 3, swingAngle: 0.9, dust: 30 },
    },
    highRise: {
      about: 'A much taller job: a tall mast, a long reach and a building already many floors up.',
      params: { mastHeight: 3.4, boomReach: 4.3, floors: 7, hookDrop: 1.5 },
    },
    rusted: {
      about: 'An old, rust-streaked crane in faded, weathered steel tones.',
      colors: ['#c97b3d', '#6b4a2f', '#e8c097'],
    },
    mini: {
      about: 'A small crane for a distant or background placement.',
      scale: 0.85, glow: 1.6, params: { floors: 3 },
    },
  },
  source: 'construction/tower-crane-pivot',
  build(fx) {
    build(fx, false);
  },
  // The idea is motion itself (the swing, the shadow it casts): held calm, the crane parks mid-span instead of
  // swinging, with its beacon steady and its dust gentler, so a site that stays still still reads as one.
  reduced(fx) {
    build(fx, true);
  },
});
