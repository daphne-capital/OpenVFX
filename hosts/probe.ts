// Host for a game's own tests in plain Node, with no canvas, no browser and no GPU.
// It plays effects exactly as the other hosts do and draws nothing: the test reads what would have been drawn, where
// and in which colours, and which sounds, camera feel and signals were sent. Hand `probe.vfx` to the game code under
// test in place of `host.vfx`, step the clock yourself, then assert.
//
//   import assert from 'node:assert/strict';
//   import { test } from 'node:test';
//   import { createProbe } from './vfx/hosts/probe.ts';
//   import { neon } from './vfx/themes/neon.ts';
//   import { BINDINGS } from './vfx/events/bindings.ts';
//   import { EFFECTS } from './vfx/effects/index.ts';
//
//   test('a heavy hit sparks where it lands, is heard, and ends by itself', () => {
//     const probe = createProbe({ theme: neon, effects: EFFECTS, events: BINDINGS });
//     const fx = probe.vfx;                                    // give this to the game code under test
//     fx.cue('hit.heavy', { x: 320, y: 180 });                 // or call the game function that cues it
//     probe.advance(0.1);                                      // seconds, in steps of 1/60 s, as a game loop would
//     const seen = probe.look();                               // what this frame draws, as plain data
//     assert.ok(seen.drawn && probe.drawnNear(320, 180, 48));
//     assert.deepEqual(probe.sounds.map((s) => s.name), ['hit']);
//     assert.ok(probe.settle(5), `still playing: ${probe.playing}`);
//     assert.deepEqual(probe.warnings, []);                    // an unknown event or effect name is reported here
//   });
//
// Run it with `node --test`: Node 22.18 or newer runs the TypeScript as it is, with no build step. Give the probe the
// options the game gives its real host (`events`, `styles`, `combos`, `reducedMotion`). `unit` is 48 and `yDown` true
// unless given, as the 2D hosts have them; a three.js game passes `unit: 1, yDown: false`. The same seed gives the
// same answers and every number is rounded to three decimals, so `probe.look()` can be kept as a snapshot. The probe
// sees the frame data a renderer is handed, not pixels: a shader shape is reported by its name, its quad and its
// numbers, not by its picture, and a text by its place and its height. docs/TESTING.md has more.
import type { Frame } from '../core/frame.ts';
import { MARK_FLOATS, RIBBON_FLOATS } from '../core/glsl.ts';
import { createVfx } from '../core/player.ts';
import type { VfxPlayer } from '../core/player.ts';
import type { FeelEvent, Handle, HostCallbacks, PlayOptions, SignalEvent, SoundEvent, Step, VfxOptions, View } from '../core/types.ts';

export interface ProbeOptions extends VfxOptions {
  /** Seconds in one step of `advance`, `watch` and `settle`: the frame time of the game's own loop. Default 1/60. */
  step?: number;
  /** How many main colours `look` and `watch` report at most. Default 4. */
  colors?: number;
  /** The game's own callbacks, if it has any (a synth's, its camera's): each is still called, after the probe has noted the event. */
  on?: HostCallbacks;
}

/** A box round what is drawn, in the game's own coordinates. In a flat 2D game minZ and maxZ are 0. */
export interface Bounds { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }

/** One shader shape drawn on a quad: a ring, a glow, a starburst. */
export interface SeenShape {
  /** The shape's name, such as 'ring' or 'burst' (ShapeDef.name). */
  shape: string;
  /** The middle of its quad, in the game's own coordinates. */
  x: number; y: number; z: number;
  /** Half the size of the box round its quad, along x, y and z. */
  halfWidth: number; halfHeight: number; halfDepth: number;
  /** Its opacity at this moment, 0 to 1. */
  alpha: number;
  /** The colours it is given, as '#rrggbb', each once. How much of each it shows is the shader's business. */
  colors: string[];
  /** The shape's own numbers at this moment, by name. */
  p: Record<string, number>;
}

/** One layer that covers the whole screen: a flash, a tint, a transition, or a warp that bends the game's picture. */
export interface SeenScreen {
  /** The shape's name, such as 'screen-tint' or 'iris' (ShapeDef.name). */
  shape: string;
  /** True for a warp. A warp is in the frame only when the probe was given `sceneImage: true`. */
  warp: boolean;
  /** Its opacity at this moment, 0 to 1. */
  alpha: number;
  /** The colours it is given, as '#rrggbb', each once. */
  colors: string[];
  /** The shape's own numbers at this moment, by name. */
  p: Record<string, number>;
}

/** One word or number an effect writes, such as '+25'. */
export interface SeenText {
  text: string;
  /** Its middle, in the game's own coordinates. */
  x: number; y: number; z: number;
  /** Its height. Its width depends on the font, which only a browser can measure. */
  height: number;
  /** Its colour as '#rrggbb', and its opacity, 0 to 1. */
  color: string; alpha: number;
}

/** One light an effect casts. Lights are in the frame only when the probe was given `lights: true`. */
export interface SeenLight { x: number; y: number; z: number; color: string; intensity: number; radius: number }

/** What one frame draws, as plain data. Every number is rounded to three decimals. */
export interface Seen {
  /** True when the frame draws anything: a particle, a ribbon, a shape, a whole-screen layer or a text. Lights alone do not count. */
  drawn: boolean;
  /** How many particles and other marks it holds. */
  marks: number;
  /** How many ribbon and trail vertices it holds: twelve for each segment of a ribbon. */
  ribbonVerts: number;
  /**
   * The shader shapes drawn on a quad (a ring, a glow, a starburst), in draw order, each as
   * `{ shape, x, y, z, halfWidth, halfHeight, halfDepth, alpha, colors, p }`: its name, the middle and the half sizes
   * of the box round its quad, its opacity, the colours it is given and its own numbers by name.
   */
  shapes: SeenShape[];
  /**
   * The layers that cover the whole screen (a flash, a tint, a transition, a warp), in draw order, each as
   * `{ shape, warp, alpha, colors, p }`. They are everywhere, so `bounds` and `colors` leave them out.
   */
  screens: SeenScreen[];
  /** The words and numbers written, in draw order, each as `{ text, x, y, z, height, color, alpha }`. */
  texts: SeenText[];
  /** The lights cast, each as `{ x, y, z, color, intensity, radius }`: none unless the probe was given `lights: true`. */
  lights: SeenLight[];
  /**
   * The box round everything placed in the game's world, as `{ minX, minY, minZ, maxX, maxY, maxZ }` in the game's own
   * coordinates, each particle and shape counted with its own size; null when nothing is placed.
   */
  bounds: Bounds | null;
  /** The main colours as '#rrggbb', the one that covers most first: similar colours count as one, by area and opacity. */
  colors: string[];
}

/** Everything drawn over a stretch of time, from `probe.watch(seconds)`. */
export interface Watched {
  /** Steps taken, and how many of them drew something. */
  frames: number; drawnFrames: number;
  /** The clock at the first and the last step that drew something; null when none did. */
  firstDrawn: number | null; lastDrawn: number | null;
  /** The most particles, and the most ribbon vertices, in any one step. */
  peakMarks: number; peakRibbonVerts: number;
  /** The box round everything drawn in any step; null when nothing was. */
  bounds: Bounds | null;
  /** The main colours over the whole time, the one that covered most first. */
  colors: string[];
  /** The names of the shapes and of the whole-screen layers drawn, and the words written, each once, in order of first showing. */
  shapes: string[]; screens: string[]; texts: string[];
}

/** One call the game made on the player. */
export interface ProbeCall {
  /** The probe's clock when the call was made. */
  t: number;
  call: 'play' | 'cue' | 'sequence' | 'compose';
  /** The effect id, combo name or game event; for a chain its steps joined by ' > ', for a group by ' + '. */
  name: string;
  /** Where it was asked for, in the game's own coordinates (0 where the call gave none). */
  x: number; y: number; z: number;
  /** False when nothing started: the name is unknown or the effect failed to build. `warnings` says which. */
  started: boolean;
}

export interface Probe {
  /**
   * The player, as a host hands it to a game: give it to the code under test. It is the player from createVfx with
   * every play, cue, sequence and compose made through it noted in `calls`.
   */
  readonly vfx: VfxPlayer;
  /**
   * Advance the clock by this many seconds, in steps of `step` (and one shorter step for what is left over), so
   * sounds, camera feel and signals are sent as they are in a running game.
   */
  advance(seconds: number): void;
  /**
   * What the frame at this moment draws: counts, the box round it, its main colours, and each shape, whole-screen
   * layer, text and light. A 3D game passes the camera frame its host would (viewFromCamera in hosts/three.ts); it
   * stays in use until another is given.
   */
  look(view?: View): Seen;
  /**
   * True when something is drawn within `radius` of a point, in the game's own coordinates: a particle or a shape
   * counts with its own size, a text by its middle and height. Give `z` in a 3D game; without it depth is ignored.
   * Whole-screen layers are everywhere and do not count.
   */
  drawnNear(x: number, y: number, radius: number, z?: number): boolean;
  /**
   * Advance by this many seconds and look at every step, so a short effect cannot fall between two looks. Returns
   * `{ frames, drawnFrames, firstDrawn, lastDrawn, peakMarks, peakRibbonVerts, bounds, colors, shapes, screens, texts }`:
   * how many steps there were and how many drew something, the clock at the first and the last that did, the most
   * particles in one step, the box round all of it, its main colours, and the names of the shapes and whole-screen
   * layers drawn and the words written, each once.
   */
  watch(seconds: number): Watched;
  /**
   * Run on until nothing is playing, for at most `maxSeconds` (default 10). True when everything has ended and the
   * frame is empty; false when something is still playing, such as a looping effect the game never stopped:
   * `playing` then names it.
   */
  settle(maxSeconds?: number): boolean;
  /** What the game started that is still going, by the name it was started with. Empty when all of it has ended. */
  readonly playing: readonly string[];
  /**
   * Every play, cue, sequence and compose the game made, in order, each as `{ t, call, name, x, y, z, started }`:
   * the clock, which call, the effect or event named, where, and whether anything started. The steps a chain or a
   * combo starts by itself are not listed.
   */
  readonly calls: readonly ProbeCall[];
  /** Every sound sent, in order, each with `t`: the clock at the end of the step it was sent in. */
  readonly sounds: readonly (SoundEvent & { t: number })[];
  /** Every time the looping sounds of a play were ended: the play's id, and when. */
  readonly soundStops: readonly { id: number; t: number }[];
  /** Every camera shake, zoom punch and hit-stop asked for, in order, each with `t`. */
  readonly feel: readonly (FeelEvent & { t: number })[];
  /** Every signal sent, such as 'covered' from a screen transition, in order, each with `t`. */
  readonly signals: readonly (SignalEvent & { t: number })[];
  /** Every warning the player gave, each once: an unknown effect or event name, an effect that failed to build or threw. */
  readonly warnings: readonly string[];
}

/** Rounded to `d` decimals, and never -0, so that two equal summaries compare equal. */
const round = (n: number, d = 3): number => {
  const k = 10 ** d;
  return Math.round(n * k) / k + 0;
};
const unit01 = (v: number): number => (v > 0 ? (v < 1 ? v : 1) : 0);
const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((c) => Math.round(unit01(c) * 255).toString(16).padStart(2, '0')).join('')}`;

/** The box round everything added to it. */
class Reach {
  private x0 = Infinity; private y0 = Infinity; private z0 = Infinity;
  private x1 = -Infinity; private y1 = -Infinity; private z1 = -Infinity;

  /** A box by its middle and half sizes. */
  add(x: number, y: number, z: number, hx: number, hy: number, hz: number): void {
    if (x - hx < this.x0) this.x0 = x - hx;
    if (y - hy < this.y0) this.y0 = y - hy;
    if (z - hz < this.z0) this.z0 = z - hz;
    if (x + hx > this.x1) this.x1 = x + hx;
    if (y + hy > this.y1) this.y1 = y + hy;
    if (z + hz > this.z1) this.z1 = z + hz;
  }

  box(): Bounds | null {
    if (!(this.x1 >= this.x0)) return null;
    return { minX: round(this.x0), minY: round(this.y0), minZ: round(this.z0), maxX: round(this.x1), maxY: round(this.y1), maxZ: round(this.z1) };
  }
}

/** Steps per colour channel that colours are sorted into: colours in one cell count as one colour. */
const LEVELS = 3;

/** How much of each colour is drawn, by area and opacity. */
class Tally {
  private readonly cells = new Map<number, [number, number, number, number]>();

  add(r: number, g: number, b: number, weight: number): void {
    if (!(weight > 0)) return;
    const key = (Math.round(unit01(r) * LEVELS) * 16 + Math.round(unit01(g) * LEVELS)) * 16 + Math.round(unit01(b) * LEVELS);
    const cell = this.cells.get(key);
    if (cell) {
      cell[0] += weight; cell[1] += r * weight; cell[2] += g * weight; cell[3] += b * weight;
    } else this.cells.set(key, [weight, r * weight, g * weight, b * weight]);
  }

  /** The `n` colours that cover most, each the average of its cell. Cells of equal weight keep one fixed order. */
  top(n: number): string[] {
    return [...this.cells.entries()].sort((a, b) => b[1][0] - a[1][0] || a[0] - b[0]).slice(0, Math.max(0, n))
      .map(([, c]) => hex(c[1] / c[0], c[2] / c[0], c[3] / c[0]));
  }
}

interface Lists { shapes: SeenShape[]; screens: SeenScreen[]; texts: SeenText[]; lights: SeenLight[] }

/** The distinct colours of a shape item, and its named numbers. */
function shapeFacts(c: Float32Array, p: Float32Array, params: Record<string, number>): { colors: string[]; p: Record<string, number> } {
  const colors: string[] = [];
  for (const o of [0, 4, 8]) {
    const colour = hex(c[o] ?? 0, c[o + 1] ?? 0, c[o + 2] ?? 0);
    if (!colors.includes(colour)) colors.push(colour);
  }
  const named: Record<string, number> = {};
  let slot = 0;
  for (const name in params) {
    if (slot >= 16) break;
    named[name] = round(p[slot] ?? 0);
    slot += 1;
  }
  return { colors, p: named };
}

/**
 * Go through a frame once: every box it places in the world goes to `reach`, every colour to `tally`, and its
 * shapes, whole-screen layers, texts and lights come back as lists.
 */
function scan(frame: Frame, reach: Reach, tally: Tally): Lists {
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK_FLOATS;
    const ux = m[o + 4] ?? 0; const uy = m[o + 5] ?? 0; const uz = m[o + 6] ?? 0;
    const vx = m[o + 8] ?? 0; const vy = m[o + 9] ?? 0; const vz = m[o + 10] ?? 0;
    reach.add(m[o] ?? 0, m[o + 1] ?? 0, m[o + 2] ?? 0, Math.abs(ux) + Math.abs(vx), Math.abs(uy) + Math.abs(vy), Math.abs(uz) + Math.abs(vz));
    tally.add(m[o + 12] ?? 0, m[o + 13] ?? 0, m[o + 14] ?? 0, Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) * 4 * (m[o + 15] ?? 0));
  }
  // Ribbons and trails are triangles: each counts by its area and the opacity and colour of its corners.
  const v = frame.verts;
  for (let i = 0; i + 2 < frame.vertCount; i += 3) {
    const a = i * RIBBON_FLOATS; const b = a + RIBBON_FLOATS; const c = b + RIBBON_FLOATS;
    const ax = v[a] ?? 0; const ay = v[a + 1] ?? 0; const az = v[a + 2] ?? 0;
    const e1x = (v[b] ?? 0) - ax; const e1y = (v[b + 1] ?? 0) - ay; const e1z = (v[b + 2] ?? 0) - az;
    const e2x = (v[c] ?? 0) - ax; const e2y = (v[c + 1] ?? 0) - ay; const e2z = (v[c + 2] ?? 0) - az;
    const area = 0.5 * Math.hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x);
    const alpha = ((v[a + 11] ?? 0) + (v[b + 11] ?? 0) + (v[c + 11] ?? 0)) / 3;
    tally.add(((v[a + 8] ?? 0) + (v[b + 8] ?? 0) + (v[c + 8] ?? 0)) / 3, ((v[a + 9] ?? 0) + (v[b + 9] ?? 0) + (v[c + 9] ?? 0)) / 3,
      ((v[a + 10] ?? 0) + (v[b + 10] ?? 0) + (v[c + 10] ?? 0)) / 3, area * alpha);
  }
  for (let i = 0; i < frame.vertCount; i += 1) {
    const o = i * RIBBON_FLOATS;
    reach.add(v[o] ?? 0, v[o + 1] ?? 0, v[o + 2] ?? 0, 0, 0, 0);
  }
  const lists: Lists = { shapes: [], screens: [], texts: [], lights: [] };
  for (const item of frame.items) {
    if (item.kind === 'shape') {
      const facts = shapeFacts(item.c, item.p, item.def.params);
      const alpha = item.t[3];
      if (item.screen) {
        lists.screens.push({ shape: item.def.name, warp: item.def.warp === true, alpha: round(alpha), colors: facts.colors, p: facts.p });
        continue;
      }
      const hx = Math.abs(item.u[0]) + Math.abs(item.v[0]);
      const hy = Math.abs(item.u[1]) + Math.abs(item.v[1]);
      const hz = Math.abs(item.u[2]) + Math.abs(item.v[2]);
      reach.add(item.pos[0], item.pos[1], item.pos[2], hx, hy, hz);
      // A shape's colours share its area equally: how much of each it shows is decided in its shader.
      const share = (Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * alpha) / 3;
      for (const o of [0, 4, 8]) tally.add(item.c[o] ?? 0, item.c[o + 1] ?? 0, item.c[o + 2] ?? 0, share);
      lists.shapes.push({
        shape: item.def.name, x: round(item.pos[0]), y: round(item.pos[1]), z: round(item.pos[2]),
        halfWidth: round(hx), halfHeight: round(hy), halfDepth: round(hz), alpha: round(alpha), colors: facts.colors, p: facts.p,
      });
    } else if (item.kind === 'text') {
      // `v` is half the text's height. Its width needs the font measured, so it counts as wide as it is high.
      const half = Math.hypot(...item.v);
      reach.add(item.pos[0], item.pos[1], item.pos[2], Math.abs(item.u[0]) + Math.abs(item.v[0]), Math.abs(item.u[1]) + Math.abs(item.v[1]), Math.abs(item.u[2]) + Math.abs(item.v[2]));
      tally.add(item.rgba[0], item.rgba[1], item.rgba[2], half * half * 4 * item.rgba[3]);
      lists.texts.push({
        text: item.text, x: round(item.pos[0]), y: round(item.pos[1]), z: round(item.pos[2]), height: round(half * 2),
        color: hex(item.rgba[0], item.rgba[1], item.rgba[2]), alpha: round(item.rgba[3]),
      });
    }
  }
  for (const l of frame.lights) {
    lists.lights.push({ x: round(l.x), y: round(l.y), z: round(l.z), color: hex(l.r, l.g, l.b), intensity: round(l.intensity), radius: round(l.radius) });
  }
  return lists;
}

/** Whether a frame places anything within `radius` of a point. Without `z`, depth is ignored. */
function near(frame: Frame, x: number, y: number, radius: number, z: number | undefined): boolean {
  const flat = z === undefined;
  const pz = z ?? 0;
  const r2 = radius * radius;
  // The distance from the point to a box, by its middle and half sizes.
  const hit = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number): boolean => {
    const dx = Math.max(0, Math.abs(x - cx) - hx);
    const dy = Math.max(0, Math.abs(y - cy) - hy);
    const dz = flat ? 0 : Math.max(0, Math.abs(pz - cz) - hz);
    return dx * dx + dy * dy + dz * dz <= r2;
  };
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK_FLOATS;
    if (hit(m[o] ?? 0, m[o + 1] ?? 0, m[o + 2] ?? 0, Math.abs(m[o + 4] ?? 0) + Math.abs(m[o + 8] ?? 0), Math.abs(m[o + 5] ?? 0) + Math.abs(m[o + 9] ?? 0), Math.abs(m[o + 6] ?? 0) + Math.abs(m[o + 10] ?? 0))) return true;
  }
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) {
    const o = i * RIBBON_FLOATS;
    if (hit(v[o] ?? 0, v[o + 1] ?? 0, v[o + 2] ?? 0, 0, 0, 0)) return true;
  }
  for (const item of frame.items) {
    if (item.kind !== 'text' && (item.kind !== 'shape' || item.screen)) continue;
    if (hit(item.pos[0], item.pos[1], item.pos[2], Math.abs(item.u[0]) + Math.abs(item.v[0]), Math.abs(item.u[1]) + Math.abs(item.v[1]), Math.abs(item.u[2]) + Math.abs(item.v[2]))) return true;
  }
  return false;
}

/** The names of a chain's or a group's steps, joined: what `calls` shows for it. */
function stepNames(steps: readonly Step[], between: string): string {
  return steps.map((s) => (s.effect !== undefined ? (typeof s.effect === 'string' ? s.effect : s.effect.id) : (s.event ?? '?'))).join(between);
}

export function createProbe(options: ProbeOptions): Probe {
  const { step: stepOption, colors: colorsOption, ...vfxOptions } = options;
  const step = typeof stepOption === 'number' && stepOption > 0 && Number.isFinite(stepOption) ? stepOption : 1 / 60;
  const colors = typeof colorsOption === 'number' && colorsOption >= 0 ? Math.floor(colorsOption) : 4;
  const sounds: (SoundEvent & { t: number })[] = [];
  const soundStops: { id: number; t: number }[] = [];
  const feel: (FeelEvent & { t: number })[] = [];
  const signals: (SignalEvent & { t: number })[] = [];
  const warnings: string[] = [];
  const calls: ProbeCall[] = [];
  let live: { name: string; handle: Handle }[] = [];
  // The game's own callbacks still hear everything, after the probe has noted it.
  const own = options.on;
  const now = (): number => round(inner.time, 4);
  const inner = createVfx({
    unit: 48, yDown: true, ...vfxOptions,
    on: {
      sound(e) {
        sounds.push({ ...e, pitch: round(e.pitch), volume: round(e.volume), bright: round(e.bright), x: round(e.x), y: round(e.y), z: round(e.z), t: now() });
        own?.sound?.(e);
      },
      soundStop(id) {
        soundStops.push({ id, t: now() });
        own?.soundStop?.(id);
      },
      feel(e) {
        feel.push({ shake: round(e.shake), hitstop: round(e.hitstop), zoom: round(e.zoom), x: round(e.x), y: round(e.y), z: round(e.z), t: now() });
        own?.feel?.(e);
      },
      signal(e) {
        signals.push({ ...e, t: now() });
        own?.signal?.(e);
      },
      warn(message) {
        warnings.push(message);
        own?.warn?.(message);
      },
    },
  });
  const note = (call: ProbeCall['call'], name: string, o: PlayOptions | undefined, handle: Handle): Handle => {
    const at = (n: number | undefined): number => (typeof n === 'number' && Number.isFinite(n) ? round(n) : 0);
    calls.push({ t: now(), call, name, x: at(o?.x), y: at(o?.y), z: at(o?.z), started: handle.alive });
    // Only what is still going is kept, so a long test that plays thousands of effects holds on to none of them.
    if (live.length >= 256) live = live.filter((l) => l.handle.alive);
    if (handle.alive) live.push({ name, handle });
    return handle;
  };
  const vfx: VfxPlayer = {
    play: (effect, o) => note('play', typeof effect === 'string' ? effect : effect.id, o, inner.play(effect, o)),
    cue: (event, o) => note('cue', event, o, inner.cue(event, o)),
    sequence: (steps, shared) => note('sequence', stepNames(steps, ' > '), shared, inner.sequence(steps, shared)),
    compose: (steps, shared) => note('compose', stepNames(steps, ' + '), shared, inner.compose(steps, shared)),
    update: (dt) => inner.update(dt),
    setTime: (t) => inner.setTime(t),
    frame: (view, seamless) => inner.frame(view, seamless),
    clear: () => inner.clear(),
    setOptions: (o) => inner.setOptions(o),
    has: (effect) => inner.has(effect),
    add: (defs) => inner.add(defs),
    get time() { return inner.time; },
    get active() { return inner.active; },
    get budgetLevel() { return inner.budgetLevel ?? 1; },
    get look() { return inner.look; },
    get options() { return inner.options; },
  };
  /** Advance by `seconds` in whole steps and one shorter last step, calling `each` after every one. */
  const run = (seconds: number, each?: () => void): void => {
    if (!(seconds > 0) || !Number.isFinite(seconds)) return;
    const whole = Math.floor(seconds / step + 1e-9);
    for (let i = 0; i < whole; i += 1) {
      inner.update(step);
      each?.();
    }
    const rest = seconds - whole * step;
    if (rest > 1e-9) {
      inner.update(rest);
      each?.();
    }
  };
  return {
    vfx,
    advance: (seconds) => run(seconds),
    look: (view) => describeFrame(inner.frame(view), colors),
    drawnNear: (x, y, radius, z) => near(inner.frame(), x, y, radius, z),
    watch(seconds) {
      const reach = new Reach();
      const tally = new Tally();
      const out: Watched = {
        frames: 0, drawnFrames: 0, firstDrawn: null, lastDrawn: null, peakMarks: 0, peakRibbonVerts: 0,
        bounds: null, colors: [], shapes: [], screens: [], texts: [],
      };
      const once = (list: string[], name: string): void => {
        if (!list.includes(name)) list.push(name);
      };
      run(seconds, () => {
        const frame = inner.frame();
        const lists = scan(frame, reach, tally);
        out.frames += 1;
        if (frame.items.length > 0) {
          out.drawnFrames += 1;
          out.firstDrawn ??= now();
          out.lastDrawn = now();
        }
        out.peakMarks = Math.max(out.peakMarks, frame.markCount);
        out.peakRibbonVerts = Math.max(out.peakRibbonVerts, frame.vertCount);
        for (const s of lists.shapes) once(out.shapes, s.shape);
        for (const s of lists.screens) once(out.screens, s.shape);
        for (const t of lists.texts) once(out.texts, t.text);
      });
      out.bounds = reach.box();
      out.colors = tally.top(colors);
      return out;
    },
    settle(maxSeconds = 10) {
      const end = inner.time + (Number.isFinite(maxSeconds) && maxSeconds >= 0 ? maxSeconds : 10);
      while (inner.active > 0 && end - inner.time > 1e-9) inner.update(Math.min(step, end - inner.time));
      return inner.active === 0 && inner.frame().items.length === 0;
    },
    get playing() {
      live = live.filter((l) => l.handle.alive);
      return live.map((l) => l.name);
    },
    calls, sounds, soundStops, feel, signals, warnings,
  };
}

/**
 * What a frame draws, as plain data: for a frame from any player, a host's `vfx.frame()` included. `colors` is how
 * many main colours to report at most.
 */
export function describeFrame(frame: Frame, colors = 4): Seen {
  const reach = new Reach();
  const tally = new Tally();
  const lists = scan(frame, reach, tally);
  return {
    drawn: frame.items.length > 0, marks: frame.markCount, ribbonVerts: frame.vertCount,
    shapes: lists.shapes, screens: lists.screens, texts: lists.texts, lights: lists.lights,
    bounds: reach.box(), colors: tally.top(colors),
  };
}
