// Shared by tools/bake.mjs (in Node) and the bake stages (in the browser): how an effect is played for a sprite sheet.
//
// A sheet shows what the library draws, with two changes that a cell of pixels forces, both made by wrapping the
// effect definition instead of touching the core:
//  1. Screen layers (fx.post: tints, flashes, wipes) cover the whole screen, so a cell cannot hold them. They are kept
//     as layers but drawn at alpha 0, which keeps every later layer's index and therefore its random numbers.
//  2. Cyclic effects are drawn in the player's seamless mode (frame(view, true)), where every loop period repeats
//     exactly. That mode also draws particles "from before the start" so a loop is full at once; the wrapper hides
//     those, so the intro starts empty like the live effect and flows into a loop that repeats exactly.
import { maxOf } from '../../core/curve.ts';
import type { Builder } from '../../core/layers.ts';
import type { EffectDef, Fx, Particle, ShapeDef, SpritesSpec } from '../../core/types.ts';

/** Only for isolated sheets and portable sampling. Indices include disabled layers but not motion. */
export interface SheetCapture {
  layer?: number;
  /** Let isolated six-way marks see their emitters, without exporting extra light tracks. */
  sheetLighting?: boolean;
  built?: (builder: Builder) => void;
  sprite?: (spec: SpritesSpec) => void;
  particle?: (p: Particle) => void;
}

/**
 * What the wrapper needs to know at draw time: the run's age (as the player holds it) and when stop() was called.
 * `parts`: the parts a style puts on their own clock (PartStyle.delay, speed), by name, as the play merges them: a
 * part's layers start `delay` seconds of the effect's time later and run `rate` times as fast (core/layers.ts).
 */
export interface SheetClock { age: number; stopAge: number; parts?: Readonly<Record<string, { delay: number; rate: number }>> }

/** One declared layer or timed event, as the sheet planner sees it. */
export interface LayerRecord {
  kind: 'sprites' | 'ribbon' | 'trail' | 'mesh' | 'volume' | 'shape' | 'post' | 'text' | 'light' | 'sim' | 'motion';
  at: number;
  when: 'start' | 'stop';
  /** Seconds, resolved the way core/layers.ts resolves a layer clock. */
  dur: number;
  loop: boolean;
  /** Sprites: particles repeat every `period` seconds (Infinity when they do not). */
  period?: number;
  /** Sprites: births are spread over this many seconds of each period. */
  emit?: number;
  path?: import('../../core/field-paths.ts').FieldPathName;
  lifeMax?: number;
  byRate?: boolean;
  /** Posts: the shape name and whether it is a flash or a scene warp. Lights: the colour role and reach. */
  shape?: string;
  flash?: boolean;
  warp?: boolean;
  color?: string;
  radius?: number;
}

const isCyclic = (def: EffectDef): boolean => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/** The layer clock of core/layers.ts clockOf(), repeated here because the planner needs its numbers. */
function clockOf(def: EffectDef, spec: { at?: number; dur?: number; loop?: boolean; when?: 'start' | 'stop' }): { at: number; dur: number; loop: boolean; stop: boolean } {
  const at = spec.at ?? 0;
  const stop = spec.when === 'stop';
  const loop = spec.loop ?? (isCyclic(def) && !stop);
  const dur = spec.dur ?? (loop ? def.duration : stop ? (def.release ?? def.duration) - at : def.duration - at);
  return { at, dur: Math.max(1e-4, dur), loop, stop };
}

/**
 * The age the player holds at raw time `raw`: stepped themes hold each drawing for 1/fps and show the middle of the
 * step (core/player.ts, Inst.tick). The wrapper must know the held age to tell a pre-start particle from a real one.
 */
export function heldAge(raw: number, fps: number): number {
  return fps > 0 ? (Math.floor(raw * fps + 1e-6) + 0.5) / fps : raw;
}

function spritesRecord(def: EffectDef, spec: SpritesSpec): LayerRecord {
  const c = clockOf(def, spec);
  const lifeMax = maxOf(spec.life);
  const byRate = spec.rate !== undefined;
  const period = byRate ? lifeMax : c.loop ? c.dur : Infinity;
  const emit = byRate ? period : Math.min(spec.emit ?? 0, period);
  return { kind: 'sprites', at: c.at, when: c.stop ? 'stop' : 'start', dur: c.dur, loop: c.loop, period, emit, lifeMax, byRate };
}

/** A record on its part's own clock: `delay` effect seconds later, its own seconds `rate` times as fast. */
function onPartClock(r: LayerRecord, mods: { delay: number; rate: number } | undefined): LayerRecord {
  if (!mods || (mods.delay === 0 && mods.rate === 1)) return r;
  const out: LayerRecord = { ...r, at: r.at + mods.delay, dur: r.dur / mods.rate };
  if (r.period !== undefined) out.period = r.period / mods.rate;
  if (r.emit !== undefined) out.emit = r.emit / mods.rate;
  if (r.lifeMax !== undefined) out.lifeMax = r.lifeMax / mods.rate;
  return out;
}

/** Wrap an Fx so the effect's own build runs unchanged, but recorded, with screen layers hidden and pre-start particles hidden. */
function wrapFx(fx: Fx, def: EffectDef, clock: SheetClock, record: LayerRecord[], capture?: SheetCapture): Fx {
  const modsOf = (name: string | undefined): { delay: number; rate: number } | undefined => (name === undefined ? undefined : clock.parts?.[name]);
  const hidePrewarm = (spec: SpritesSpec): SpritesSpec => {
    const own = spec.each;
    const start = spec.at ?? 0;
    const stop = spec.when === 'stop';
    const mods = modsOf(spec.name);
    // In seamless mode a particle slot whose first birth is still ahead is drawn from the previous period, with an
    // age larger than the layer's own age. Such a particle did not exist yet in the live effect: hide it. A part on
    // its own clock counts its layer's age as core/layers.ts does.
    const each = (p: Particle): void => {
      if (own) own(p);
      capture?.particle?.(p);
      const lt = (clock.age - (stop ? clock.stopAge : 0) - start - (mods?.delay ?? 0)) * (mods?.rate ?? 1);
      if (p.age > lt + 1e-9) p.alpha = 0;
    };
    return { ...spec, each };
  };
  const timed = (kind: LayerRecord['kind'], spec: { at?: number; dur?: number; loop?: boolean; when?: 'start' | 'stop'; name?: string }, extra: Partial<LayerRecord> = {}): void => {
    const c = clockOf(def, spec);
    record.push(onPartClock({ kind, at: c.at, when: c.stop ? 'stop' : 'start', dur: c.dur, loop: c.loop, ...extra }, modsOf(spec.name)));
  };
  return {
    get p() { return fx.p; },
    get intensity() { return fx.intensity; },
    get duration() { return fx.duration; },
    get label() { return fx.label; },
    get look() { return fx.look; },
    get rand() { return fx.rand; },
    get target() { return fx.target; },
    input: (name, fallback) => fx.input(name, fallback),
    // The wrapped Fx is the core's own Builder for this play, so it answers for the style being baked.
    recoloured: (part) => fx.recoloured(part),
    field(spec) {
      const r = spritesRecord(def, spec);
      if (spec.path) r.path = spec.path;
      record.push(onPartClock(r, modsOf(spec.name)));
      fx.field({ ...spec, prewarm: false });
    },
    sprites(spec) {
      capture?.sprite?.(spec);
      record.push(onPartClock(spritesRecord(def, spec), modsOf(spec.name)));
      fx.sprites(hidePrewarm(spec));
    },
    ribbon(spec) {
      timed('ribbon', spec);
      fx.ribbon(spec);
    },
    trail(spec) {
      timed('trail', spec);
      fx.trail(spec);
    },
    volume(spec) {
      timed('volume', spec, { shape: spec.fallback.name });
      fx.volume(spec);
    },
    mesh(spec) {
      timed('mesh', spec);
      fx.mesh(spec);
    },
    shape(shape, spec) {
      timed('shape', spec, { shape: shape.name });
      fx.shape(shape, spec);
    },
    post(shape: ShapeDef, spec) {
      timed('post', spec, { shape: shape.name, flash: spec.flash === true || shape.flash === true, warp: shape.warp === true, color: spec.color ?? 'primary' });
      // Kept as a layer (so later layers keep their index and random numbers) but drawn at alpha 0. A scene warp
      // still draws its declared fallback shape, which is an ordinary shape inside the effect's square.
      fx.post(shape, capture?.layer === undefined ? { ...spec, alpha: 0 } : spec);
    },
    text(spec) {
      timed('text', spec);
      fx.text(spec);
    },
    light(spec) {
      timed('light', spec, { color: spec.color, radius: spec.radius });
      fx.light(spec);
    },
    sim(spec) {
      record.push({ kind: 'sim', at: spec.at ?? 0, when: 'start', dur: Infinity, loop: false });
      fx.sim(spec);
    },
    feel: (spec) => fx.feel(spec),
    sound: (name, spec) => fx.sound(name, spec),
    signal: (name, at) => fx.signal(name, at),
    motion(fn) {
      record.push({ kind: 'motion', at: 0, when: 'start', dur: Infinity, loop: false });
      fx.motion(fn);
    },
  };
}

/**
 * The effect as a sheet draws it. `record` is filled each time the wrapped effect is built (once per play), so clear
 * it before a play when you read it.
 */
export function wrapForSheet(def: EffectDef, clock: SheetClock, record: LayerRecord[], capture?: SheetCapture): EffectDef {
  function finish(fx: Fx): void {
    if (!capture) return;
    // The player always passes its Builder. Replace entries, not draw methods: disabled layers share one object.
    const builder = fx as Builder;
    if (capture.layer !== undefined) {
      // Light layers emit no marks. Keep them as illumination inputs when the
      // isolated layer is baked from directional matter instead of live data.
      builder.layers.forEach((_, i) => {
        if (capture.sheetLighting && builder.uses[i]?.kind === 'light') return;
        if (i !== capture.layer) builder.layers[i] = { draw() {} };
      });
    }
    capture.built?.(builder);
  }
  const wrapped: EffectDef = {
    ...def,
    build(fx) {
      def.build(wrapFx(fx, def, clock, record, capture));
      finish(fx);
    },
  };
  if (def.reduced) {
    const reduced = def.reduced;
    wrapped.reduced = (fx) => {
      reduced(wrapFx(fx, def, clock, record, capture));
      finish(fx);
    };
  }
  return wrapped;
}

export interface LoopPlan {
  /** Earliest age from which every drawn layer repeats with the period: the end of the intro. */
  start: number;
  /** False when something can never repeat exactly (a simulation, built-in travel): the loop then has a seam. */
  periodic: boolean;
  /** Why the intro is as long as it is, and what stops the loop from closing exactly. */
  reasons: string[];
}

/** When a cyclic effect's loop can start: after the attack, after every one-off start layer, once every stream is full. */
export function planLoop(def: EffectDef, record: readonly LayerRecord[], lights = false): LoopPlan {
  const reasons: string[] = [];
  let start = def.attack ?? 0.2;
  reasons.push(`attack ${start.toFixed(3)}s`);
  let periodic = true;
  const later = (t: number, why: string): void => {
    if (t > start + 1e-9) {
      start = t;
      reasons.push(why);
    }
  };
  for (const r of record) {
    if (r.when === 'stop') continue;
    // Only exported lights affect the loop: a one-off light belongs entirely in the intro.
    if ((r.kind === 'light' && !lights) || r.kind === 'post') continue;
    if (r.kind === 'sim') {
      periodic = false;
      reasons.push('a simulation layer never repeats exactly');
      continue;
    }
    if (r.kind === 'motion') {
      periodic = false;
      reasons.push('built-in travel moves the effect, so frames do not repeat');
      continue;
    }
    if (r.kind === 'sprites') {
      const period = r.period ?? Infinity;
      const life = r.lifeMax ?? 0;
      if (period !== Infinity && r.loop) {
        later(r.at + (r.emit ?? 0), `particle stream at ${r.at.toFixed(2)}s is full at ${(r.at + (r.emit ?? 0)).toFixed(3)}s`);
        if (Math.abs(def.duration / period - Math.round(def.duration / period)) > 1e-6) {
          periodic = false;
          reasons.push(`a particle stream repeats every ${period.toFixed(3)}s, which does not divide the ${def.duration}s period`);
        }
      } else if (r.byRate) later(r.at + r.dur + life, `one-off particle stream ends at ${(r.at + r.dur + life).toFixed(3)}s`);
      else later(r.at + (r.emit ?? 0) + life, `one-off particle burst ends at ${(r.at + (r.emit ?? 0) + life).toFixed(3)}s`);
      continue;
    }
    if (r.loop) {
      if (Math.abs(def.duration / r.dur - Math.round(def.duration / r.dur)) > 1e-6) {
        periodic = false;
        reasons.push(`a ${r.kind} layer repeats every ${r.dur.toFixed(3)}s, which does not divide the ${def.duration}s period`);
      }
      later(r.at, `looping ${r.kind} starts at ${r.at.toFixed(3)}s`);
    } else later(r.at + r.dur, `one-off ${r.kind}${r.shape ? ` (${r.shape})` : ''} ends at ${(r.at + r.dur).toFixed(3)}s`);
  }
  return { start, periodic, reasons };
}

/** True when everything the effect draws is a whole-screen layer: no cell can hold it. */
export function screenOnly(record: readonly LayerRecord[]): boolean {
  const drawn = record.filter((r) => r.kind !== 'light' && r.kind !== 'motion');
  return drawn.length > 0 && drawn.every((r) => r.kind === 'post' && r.warp !== true);
}
