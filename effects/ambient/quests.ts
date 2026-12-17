import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { exclamation } from '../../shapes/ambient-exclamation.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'bobHeight' | 'bobs' | 'glowPulse' | 'near' | 'tilt' | 'markSize' | 'thickness' | 'glints' | 'haloSize';

// Two seconds: 30 drawings in toon and 24 in pixel art, so the loop never stutters. Every layer lasts one period
// (hover and pulse turn a whole number of times in it), so all of them close at the same moment.
const PERIOD = 2;
// The mark's quad half-size in units at markSize 1: the mark is 1.9 of them tall, a little over one unit.
const QUAD = 0.65;
const DEG = Math.PI / 180;

/** Both versions share one builder; `calm` is the reduced-motion one: the mark holds still and only glows. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const near = fx.p.near;
  const bobs = Math.max(1, Math.round(fx.p.bobs));
  const pulse = fx.p.glowPulse;
  // How far the player is "in range" brightens and leans the mark: the glow swells, the highlight floods the body.
  const lift = 1 + 0.6 * near;
  // Over a light background the hot core colour is drawn deep, which turned a golden mark grey: use gold.
  const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
  const quad = QUAD * fx.p.markSize;
  const halo = fx.p.haloSize;

  // One bob per `bobs`, sine over the period, so the loop closes. Calm holds still at the middle.
  const wave = (u: number): number => (calm ? 0 : Math.sin(TAU * bobs * u));
  const place = (u: number): [number, number] => [0, fx.p.bobHeight * wave(u)];
  // It sways a few degrees about upright all the time, and leans toward the player (to the right for a positive
  // tilt) as near grows. Turning clockwise leans the top to the right, so the lean is negative.
  const lean = -fx.p.tilt * DEG * near;
  const turn = (u: number): number => lean + (calm ? 0 : 4 * DEG * Math.cos(TAU * bobs * u));
  // The glow breathes in step with the bob and is strongest as the mark tops out (calm: once a period).
  const beat = (u: number): number => (calm ? Math.sin(TAU * u) : wave(u));
  const breathe = (u: number): number => 1 + pulse * 0.45 * beat(u);

  // ---- The halo: a soft pool of light round the mark (soft themes), or a thin steady ring that breathes (flat
  // themes, where a soft light could only be a beige patch or a checkerboard).
  if (flat) {
    fx.shape(solidRing, {
      name: 'halo', dur: PERIOD, size: 1.15 * halo * lift, pos: place, color: 'gold', color2: 'accent', glow: 0,
      p: { radius: (u) => 0.72 + 0.08 * pulse * beat(u), width: pixel ? 0.07 : 0.04 },
      close: { size: ramp(1, 0, ease.in) },
    });
  } else {
    fx.shape(glow, {
      name: 'halo', dur: PERIOD, size: 1.25 * halo * lift, pos: place, color: 'gold', color2: hot, glow: 1,
      alpha: (u) => Math.min(1, 0.4 * lift * breathe(u)), p: { power: 1.6 },
      close: { alpha: fall(0) },
    });
    fx.light({ name: 'halo', dur: PERIOD, color: 'gold', intensity: (u) => 0.5 * lift * breathe(u), radius: 2.4 * halo, pos: [0, 0] });
  }

  // ---- The ping: a ring that opens from the mark once a period and thins away.
  const reach = 1.2 * halo * lift;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ping', dur: PERIOD, size: reach, pos: place, color: 'secondary', color2: 'accent', glow: 0,
      p: { radius: ramp(0.3, 0.95, ease.outCubic), width: keys([0, 0], [0.04, 0.06 + 0.03 * near], [0.7, 0.03], [0.76, 0]) },
      close: { size: ramp(1, 0, ease.in) },
    });
  } else {
    fx.shape(ring, {
      name: 'ping', dur: PERIOD, size: reach, pos: place, color: 'secondary', color2: 'accent', glow: 0.8,
      alpha: (u) => (0.35 + 0.6 * near) * keys([0, 0], [0.06, 1], [0.55, 0.6], [0.75, 0])(u),
      p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.1, 0.02, ease.out) },
    });
  }

  // ---- The mark itself: a shape, so it stays on its bob whatever wind blows.
  fx.shape(exclamation, {
    name: 'mark', dur: PERIOD, size: quad, pos: place, rot: turn, color: 'gold', color2: hot, color3: 'secondary', glow: 0.6,
    p: { width: 0.26 * fx.p.thickness * (pixel ? 1.3 : flat ? 1.12 : 1), taper: pixel ? 0.7 : 0.55, gap: pixel ? 1 : 0, dot: 1, tone: 0.18 + 0.5 * near, bloom: 1 },
    close: { size: ramp(1, 0, ease.in) },
  });

  // ---- Glints: small stars that come up off the mark and wink out. Lives are at most half a period.
  const rate = fx.p.glints * (1 + 2 * near) * fx.intensity * (calm ? 0.5 : 1);
  fx.sprites({
    name: 'glints', sprite: 'flare', rate, life: [0.5, 1], from: { shape: 'disc', r: 0.5 * fx.p.markSize + 0.15 }, speed: [0.1, 0.5],
    gravity: -0.7, drag: 1, size: [0.07 * (pixel ? 1.2 : 1), 0.13], sizeOver: flat ? keys([0, 0.5], [0.3, 1], [0.8, 0.6], [0.801, 0]) : bump(0.35),
    spin: calm || pixel ? 0 : [-2, 2], color: [hot, 'accent', 'gold'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.sound('sparkle', { volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.quests',
  title: 'Quest marker',
  category: 'ambient',
  kind: 'glyph',
  objects: ['mark'],
  use: 'A giver of tasks or a goal in the world: a golden exclamation mark hovers and bobs over its head. Play it on the character, and raise `near` as the player walks within range.',
  find: {
    en: ['quest marker', 'exclamation mark', 'quest giver', 'objective marker', 'available quest', 'hovering mark', 'npc marker', 'task icon'],
    zh: ['任务标记', '感叹号', '任务提示', '目标标记', '任务发布者', '悬浮图标'],
  },
  source: 'quests/hovering-exclamation',
  events: ['objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.4,
  extent: 1.8,
  // Halo 1.6 x near 1 x its 1.25 quad, with the bob at 0.5.
  extentMax: 3.2,
  params: {
    bobHeight: { default: 0.2, min: 0.04, max: 0.5, about: 'How far the mark rises and sinks, in units each way; 0.5 is a big bob.' },
    bobs: { default: 1, min: 1, max: 4, about: 'How many times it bobs every 2 s: 1 is a slow float, 4 a quick bounce. Rounded to a whole number.' },
    glowPulse: { default: 0.5, min: 0.1, max: 1.5, about: 'How deeply the halo and the light breathe with the bob; 1.5 swells and dims strongly.' },
    near: { default: 0.35, min: 0, max: 1, about: 'How near the player is: 0 far away, 1 right beside. Brighter, bigger glow, more glints, and it leans over.' },
    tilt: { default: 25, min: -40, max: 40, about: 'Degrees the mark leans at near 1; positive leans toward the right, negative toward the left.' },
    markSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the mark; 1 is a little under one unit tall.' },
    thickness: { default: 1, min: 0.6, max: 1.5, about: 'How fat the bar and the dot are; 1.5 is a bold mark, 0.6 a slim one.' },
    glints: { default: 4, min: 0, max: 10, about: 'Glints a second drifting up off the mark; 0 for none.' },
    haloSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the halo and the ring that opens from the mark.' },
  },
  variants: {
    available: {
      about: 'A calm golden mark that bobs slowly with a soft halo and no glints, for a quest nobody is near yet.',
      params: { near: 0, glints: 0, bobHeight: 0.14, glowPulse: 0.3 }, volume: 0.5,
    },
    ready: {
      about: 'Bright and leaning in, with a quick bounce, a big halo and plenty of glints, for a player in range.',
      params: { near: 1, bobs: 2, glowPulse: 1.2, glints: 8, haloSize: 1.3, tilt: 30 },
    },
    urgent: {
      about: 'A red, jittery alarm: a big fast mark with a wide halo, for a timed or dangerous task.',
      colors: ['#ff4a3d', '#a0121c', '#ffd2a8'], params: { bobs: 4, bobHeight: 0.3, markSize: 1.3, glowPulse: 1.4, near: 0.8, haloSize: 1.4 }, speed: 1.1,
    },
    done: {
      about: 'A slim, quiet green mark with no ring, for a finished task that waits to be handed in.',
      colors: ['#4dd47b', '#1e8a4c', '#d6ffd9'], params: { thickness: 0.7, glints: 2, near: 0.2, bobHeight: 0.1 }, parts: { ping: { off: true } },
    },
    tiny: {
      about: 'A small marker for a crowded map or a far-off giver.',
      params: { markSize: 0.8, haloSize: 0.8, bobHeight: 0.08, glints: 1, thickness: 1.25 }, volume: 0.3, scale: 0.9,
    },
    scatterGlow: {
      about: 'An upright bouncing marker that scatters bright glowing sparks all around in a wide pulsing halo.',
      colors: ['#47e8ff', '#1c78e8', '#fff0a8'],
      params: { bobs: 3, bobHeight: 0.48, tilt: 0, near: 1, markSize: 1.15, glints: 10, glowPulse: 1.5, haloSize: 1.05, thickness: 1.1 },
      gravity: 0, glow: 1.35, density: 1.5,
      parts: { glints: { size: 1.15, glow: 1.5 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
