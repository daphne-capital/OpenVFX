// Per-player limits. The player keeps its clocks, draw order and handles; only the number of marks an emitter
// may draw changes. In particular, a quality change never rebuilds an effect or replays a running simulation.
import { maxOf } from './curve.ts';
import type { Frame } from './frame.ts';
import { MARK_FLOATS, RIBBON_FLOATS } from './glsl.ts';
import { hash } from './rng.ts';
import type { EffectDef, Handle, SpritesSpec, VfxOptions } from './types.ts';

/** One emitter's normal and current capacity. A custom simulation has no declared count. */
export class ParticleSlots {
  readonly count: number;
  limit: number;
  level = 1;

  readonly at: number;
  readonly onStop: boolean;

  constructor(count: number, at = 0, onStop = false) {
    this.at = at;
    this.onStop = onStop;
    this.count = this.limit = count;
  }
  private order?: number[];
  private swaps?: Map<number, number>;

  /** A lazy seeded shuffle. Take the same prefix at every age and limit, with no collisions or count-sized
   * allocation for a large burst. At full density keep the original draw order, including for alpha blending. */
  index(rank: number, seed: number, layer: number): number {
    if (this.limit >= this.count) return rank;
    const order = this.order ??= [];
    if (rank < order.length) return order[rank]!;
    const swaps = this.swaps ??= new Map();
    const pick = rank + hash(seed, layer, rank, 0x51ed) % (this.count - rank);
    const i = swaps.get(pick) ?? pick;
    swaps.set(pick, swaps.get(rank) ?? rank);
    swaps.delete(rank);
    order.push(i);
    return i;
  }
}

/** The full emission schedule is independent of the number of slots available this frame. */
export function spriteSchedule(spec: SpritesSpec, density: number, clock: { at: number; stop: boolean; loop: boolean; dur: number }, delay: number) {
  const byRate = spec.rate !== undefined;
  const period = byRate ? maxOf(spec.life) : clock.loop ? clock.dur : Infinity;
  const wanted = byRate ? (spec.rate ?? 0) * period : (spec.count ?? 1);
  const count = wanted > 0 && density > 0 ? Math.max(1, Math.round(wanted * density)) : 0;
  const particles = new ParticleSlots(count, clock.at + delay, clock.stop);
  const emit = byRate ? period : Math.min(spec.emit ?? 0, period);
  const window = !clock.loop && byRate ? clock.dur : Infinity;
  return { particles, period, emit, window };
}

interface Play {
  readonly alive: boolean;
  readonly age: number;
  readonly stopAge: number;
  readonly cyclic: boolean;
  readonly def: EffectDef;
  kill(): void;
  readonly layers: readonly { particles?: ParticleSlots }[];
}

const limit = (n?: number): number => typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : Infinity;

export class Budget {
  readonly effects: number;
  readonly particles: number;
  private readonly brightness: number;
  private readonly target: number;
  private average = 0;
  private streak = 0;
  private trial = 0;
  private trialCost = 0;
  private recovery = 45;
  level = 1;
  private readonly hits: ParticleSlots[] = [];
  private readonly background: ParticleSlots[] = [];

  constructor(options: NonNullable<VfxOptions['budget']>) {
    this.effects = Math.floor(limit(options.effects));
    this.particles = Math.floor(limit(options.particles));
    this.brightness = limit(options.brightness);
    this.target = limit(options.frameMs) || Infinity;
  }

  private building = 0;

  /** Reserve before a build can re-enter play. Only a successful short one-shot can replace an existing play. */
  admit(plays: readonly Play[], def: EffectDef | undefined, build: () => Handle): Handle | undefined {
    const free = this.effects - this.building;
    let victim: Play | undefined;
    if (plays.length >= free && this.active(plays) >= free) {
      if (this.building || !def || def.timing !== 'once' || def.category === 'ambient' || def.duration > 1) return;
      for (const play of plays) {
        if (!play.alive) continue;
        if (play.cyclic || play.def.category === 'ambient') { victim = play; break; }
        if (play.def.timing === 'once' && play.def.duration > 1) victim ??= play;
      }
      if (!victim) return;
    }
    this.building++;
    try {
      const handle = build();
      if (handle.alive && victim && this.active(plays) > this.effects) victim.kill();
      return handle;
    } finally {
      this.building--;
    }
  }

  active(plays: readonly Play[]): number {
    if (this.effects === Infinity) return plays.length;
    let live = 0;
    for (const play of plays) if (play.alive) live++;
    return live;
  }

  /** update() receives seconds. Bound the effect of long pauses and never use wall time in a replay. */
  step(dt: number): void {
    if (this.target === Infinity || !(dt > 0) || !Number.isFinite(dt)) return;
    const ratio = Math.min(2, dt * 1000 / this.target);
    this.average += (ratio - this.average) * (this.average === 0 ? 1 : 0.125);
    if (this.average > 1.05) this.streak = Math.max(0, this.streak) + 1;
    else if (this.average < 0.9) this.streak = Math.min(0, this.streak) - 1;
    else this.streak = 0;
    // A raise is a trial: if it quickly forces a drop, the low cost at the old level was not spare
    // capacity. Back off retries until the load really drops, or the higher level proves sustainable.
    if (this.trial > 0 && --this.trial === 0) this.recovery = 45;
    if (this.average < this.trialCost * 0.85) this.recovery = 45;
    if (this.level > 0.25 && this.streak >= 6) {
      this.recovery = this.trial > 0 ? Math.min(2880, this.recovery * 4) : 45;
      this.trial = 0;
      this.level -= 0.25;
      this.streak = 0;
    } else if (this.level < 1 && this.streak <= -this.recovery) {
      this.trialCost = this.average;
      this.trial = 45;
      this.level += 0.25;
      this.streak = 0;
    }
  }

  /** Split the available slots before drawing, independently of camera depth, art style and layer batching. */
  prepare(plays: readonly Play[]): void {
    if (this.particles === Infinity && this.target === Infinity) return;
    const { hits, background, level } = this;
    // Scale the ceiling too. If demand is far above the hard limit, scaling demand alone would save no work.
    const capacity = this.particles === 0 ? 0 : Math.max(1, Math.floor(this.particles * level));
    let known = 0;
    let sims = 0;
    for (const play of plays) {
      const group = play.cyclic || play.def.category === 'ambient' ? background : hits;
      for (const layer of play.layers) {
        const p = layer.particles;
        if (!p || !p.count) continue;
        if (play.age + 1e-9 < p.at + (p.onStop ? play.stopAge : 0)) {
          p.limit = 0;
          continue;
        }
        p.level = level;
        p.limit = Math.max(1, Math.round(p.count * level));
        if (capacity === Infinity) continue;
        if (p.count === Infinity) sims++;
        else known += p.limit;
        group.push(p);
      }
    }
    // Reserve a fair share for opaque sims, or all the spare room if that is more. The pen enforces the limit
    // even for a sim that ignores density. No guesses based on a previous draw: a second camera gets the same marks.
    const emitters = hits.length + background.length;
    if (sims) {
      const share = Math.max(1, Math.floor(capacity / emitters), Math.floor((capacity - known) / sims));
      for (const group of [hits, background]) {
        for (const p of group) if (p.count === Infinity) p.limit = share;
      }
      known += share * sims;
    }
    if (known > capacity) {
      // Keep a mark in each layer if possible. Spend the rest on hits first, proportionally within each tier.
      const floor = capacity >= emitters ? 1 : 0;
      let left = capacity - emitters * floor;
      left = this.divide(hits, left, floor);
      this.divide(background, left, floor);
    }
    hits.length = background.length = 0;
  }

  private divide(group: ParticleSlots[], left: number, floor: number): number {
    let demand = 0;
    for (const p of group) demand += p.limit - floor;
    if (left >= demand) return left - demand;
    // Round cumulative shares, not each emitter's independently. Remainders go to later emitters first.
    let sum = 0;
    let spent = 0;
    for (const p of group) {
      sum += p.limit - floor;
      const next = Math.floor(sum * left / demand);
      p.limit = floor + next - spent;
      spent = next;
    }
    return 0;
  }

  /** Measure only submitted light, before projection. All renderers consume the same attenuated frame. */
  finish(frame: Frame): Frame {
    if (this.brightness === Infinity) return frame;
    const { marks, verts, lights, items } = frame;
    let total = 0;
    for (const light of lights) total += light.intensity;
    for (const item of items) {
      if (item.kind === 'shape' && item.add > 0) total += item.t[3] * item.add;
    }
    for (let i = 0; i < frame.markCount * MARK_FLOATS; i += MARK_FLOATS) {
      if (marks[i + 16]! > 0) total += marks[i + 15]! * marks[i + 16]!;
    }
    // Ribbon strips are emitted as four triangles (12 vertices) per segment, all at the same alpha and add.
    for (let i = 0; i < frame.vertCount * RIBBON_FLOATS; i += 12 * RIBBON_FLOATS) {
      if (verts[i + 3]! > 0) total += verts[i + 11]! * verts[i + 3]!;
    }
    if (total <= this.brightness) return frame;
    const gain = this.brightness / total;
    for (const light of lights) light.intensity *= gain;
    for (const item of items) if (item.kind === 'shape' && item.add > 0) item.t[3] *= gain;
    for (let i = 0; i < frame.markCount * MARK_FLOATS; i += MARK_FLOATS) {
      if (marks[i + 16]! > 0) marks[i + 15] = marks[i + 15]! * gain;
    }
    for (let i = 0; i < frame.vertCount * RIBBON_FLOATS; i += RIBBON_FLOATS) {
      if (verts[i + 3]! > 0) verts[i + 11] = verts[i + 11]! * gain;
    }
    return frame;
  }
}
