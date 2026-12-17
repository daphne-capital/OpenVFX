// Scheduled game cues, separate from an effect's own signals (which can also drive a sequence).
import { at, clamp01, ease, fall, pick } from './curve.ts';
import { MAX_FADE } from './define.ts';
import { Builder, clockOf } from './layers.ts';
import type { Layer, Run, Timed } from './layers.ts';
import { resolveLook, resolveParams } from './resolve.ts';
import type { Style } from './style.ts';
import type { EffectDef, LayerTiming, StandardEvent } from './types.ts';

// Audited authored names. In particular, 'end' in a bouncing projectile ends its travel, not the play.
const names = {
  hit: 'impact', impact: 'impact', land: 'impact', landed: 'impact', strike: 'impact', bounce: 'impact',
  bite: 'impact', break: 'impact', crash: 'impact', detonate: 'impact', plunge: 'impact', splash: 'impact', pop: 'impact',
  arrive: 'arrive', arrived: 'arrive', appeared: 'reveal', emerge: 'reveal', reveal: 'reveal',
  gone: 'vanish', vanish: 'vanish', snap: 'snap', snapped: 'snap', catch: 'lit', lit: 'lit', end: 'travel-end',
  apart: 'apart', apex: 'apex', beat: 'beat', begin: 'begin', caught: 'caught', checked: 'checked', chord: 'chord',
  cleared: 'cleared', coiled: 'coiled', collect: 'collect', covered: 'covered', crest: 'crest', dark: 'dark',
  dried: 'dried', drop: 'drop', erupt: 'erupt', full: 'full', go: 'go', latch: 'latch', launch: 'launch',
  locked: 'locked', open: 'open', peak: 'peak', pulse: 'pulse', release: 'release', resume: 'resume', return: 'return',
  revived: 'revived', settled: 'settled', shrunk: 'shrunk', stacked: 'stacked', swap: 'swap', tick: 'tick', tied: 'tied',
  tuck: 'tuck', zero: 'zero',
} as const;

interface Play extends Run {
  id: number; start: number; prevAge: number; cyclic: boolean; st: Style; layers: Layer[]; timed: Timed[];
}
interface Cue { name: string; at: number; stop: boolean }
interface Schedule { timed: Timed[]; cues: Cue[]; peak: number }
const schedules = new WeakMap<Play, Schedule>();
const referencePeaks = new WeakMap<EffectDef, number>();

const contacts = new Set(['hit.light', 'hit.heavy', 'hit.crit', 'hit.blocked', 'bullet.impact', 'shield.hit', 'land', 'land.heavy']);

/** A hit marked by the author wins over hit-pause, then impact sounds and finally an impact's camera cue. */
function cuesOf(play: Play): Cue[] {
  const cues: Cue[] = [];
  for (const t of play.timed) {
    if (t.kind !== 'signal' || !t.name || !Object.hasOwn(names, t.name)) continue;
    const name = names[t.name as keyof typeof names];
    if (!cues.some(c => c.name === name && c.at === t.at && c.stop === (t.when === 'stop'))) {
      cues.push({ name, at: t.at, stop: t.when === 'stop' });
    }
  }
  // A hit sample alone may be a drum or a button click. Require a second indication of contact.
  const contact = play.def.category === 'impact' || play.def.events.some(name => contacts.has(name));
  for (const stop of [false, true]) {
    if (cues.some(c => c.name === 'impact' && c.stop === stop)) continue;
    const timed = play.timed.filter(t => (t.when === 'stop') === stop);
    let hits = timed.filter(t => (t.feel?.hitstop ?? 0) > 0);
    if (!hits.length && contact) hits = timed.filter(t => t.kind === 'sound' && !t.sound?.loop && (t.name === 'hit' || t.name === 'heavy'));
    if (!hits.length && play.def.category === 'impact') hits = timed.filter(t => t.kind === 'feel');
    for (const at of new Set(hits.map(t => t.at))) cues.push({ name: 'impact', at, stop });
  }
  return cues;
}

/** Find the first maximum, refining just its neighbourhood for narrow light pulses. A flat curve says nothing. */
function strongest(duration: number, count: number, read: (age: number) => number, refine = false): number | undefined {
  let best = 0; let low = Infinity; let peak = 0;
  const step = duration / count;
  const sample = (age: number): void => {
    const value = read(age);
    if (value > best) { best = value; peak = age; }
    low = Math.min(low, value);
  };
  for (let i = 0; i < count; i++) sample(i * step);
  if (refine && best > 0) {
    const centre = peak;
    for (let i = -7; i <= 7; i++) {
      const age = centre + i * step / 8;
      if (i !== 0 && age >= 0 && age < duration) sample(age);
    }
  }
  return best > low ? peak : undefined;
}

/**
 * Estimate the frame's alpha-weighted area from its declared curves. A separate fixed-seed build keeps this
 * repeatable and cheap: no renderer, individual particles, simulation steps or calls to the live play's each().
 */
function referencePeak({ def, look, cyclic }: Play): number | undefined {
  const b = new Builder({
    def, look: resolveLook(look.theme, null), params: resolveParams(def), seed: 1, intensity: 1, density: 1,
    reduced: false, text: '', inputs: new Map(), aim: { target: null },
  });
  const weights: ((age: number, rise: number) => number)[] = [];
  const layer = (spec: LayerTiming, area: (u: number, elapsed: number) => number): void => {
    const clock = clockOf(spec, def);
    if (clock.stop) return;
    weights.push((age, rise) => {
      const t = age - clock.at;
      if (t < 0 || (!clock.loop && t > clock.dur)) return 0;
      const elapsed = clock.loop ? t % clock.dur : t;
      return Math.max(0, area(elapsed / clock.dur, elapsed)) * (clock.loop ? rise : 1);
    });
  };
  b.shape = (_shape, s) => {
    const [x, y] = typeof s.size === 'object' ? s.size : [s.size, s.size];
    layer(s, u => at(x, u) * at(y, u) * at(s.alpha, u));
  };
  b.text = s => layer(s, u => at(s.size, u) ** 2 * at(s.alpha, u));
  b.post = (_shape, s) => layer(s, u => at(s.alpha, u));
  b.ribbon = s => layer(s, u => at(s.width, u) * (at(s.head, u) - at(s.tail, u, 0)) * at(s.alpha, u));
  b.trail = s => layer(s, u => at(s.width, u) * at(s.alpha, u));
  b.sprites = s => {
    const life = Math.max(1e-4, pick(s.life, 0.5));
    const size = pick(s.size, 0.5) ** 2 * pick(s.aspect, 0.5, 1) * (s.alpha ?? 1);
    const fade = s.alphaOver ?? fall(0.6);
    layer(s, (_u, elapsed) => {
      // One representative particle at the mean age of the visible emission window.
      const window = s.rate === undefined ? (s.emit ?? 0) : Infinity;
      const first = Math.max(0, elapsed - life); const last = Math.min(elapsed, window);
      if (last < first) return 0;
      const count = s.rate !== undefined ? s.rate * (last - first) : (s.count ?? 1) * (window ? (last - first) / window : 1);
      const u = (elapsed - (first + last) / 2) / life;
      return count * size * at(s.sizeOver, u) ** 2 * at(fade, u);
    });
  };
  def.build(b);
  const attack = cyclic ? (def.attack ?? 0.2) : 0;
  return strongest(def.duration, 16, age => {
    const rise = attack > 0 ? ease.smooth(clamp01(age / attack)) : 1;
    let sum = 0;
    for (const read of weights) sum += read(age, rise);
    return sum;
  });
}

function peakOf(play: Play): number {
  const { def, cyclic } = play;
  const fallback = def.duration * 0.3;
  try {
    const lights = play.layers.filter(layer => layer.lightAt);
    if (lights.length && play.lightGain * play.opacity > 0) {
      const attack = cyclic ? Math.min(MAX_FADE, def.attack ?? 0.2) : 0;
      const clock = { age: 0, rise: 1, stopAge: Infinity };
      const peak = strongest(def.duration, 64, age => {
        clock.age = age;
        clock.rise = attack > 0 ? ease.smooth(clamp01(age / attack)) : 1;
        let sum = 0;
        for (const light of lights) sum += Math.max(0, light.lightAt!(clock));
        return sum;
      }, true);
      if (peak !== undefined) return peak;
    }
    // Only a reference play: never advance a live sim, spend the game's flash allowance or fire its callbacks.
    const cached = referencePeaks.get(def);
    if (cached !== undefined) return cached;
    const result = referencePeak(play) ?? fallback;
    referencePeaks.set(def, result);
    return result;
  } catch {
    // An optional probe must not break a play, even for a faulty custom curve.
    return fallback;
  }
}

/** Collect in the player's normal (previous age, current age] window; send only after the player has stepped. */
export class StandardBatch {
  private readonly events: StandardEvent[] = [];

  collect(play: Play, previousTime: number, fresh: boolean): void {
    const { def, id, start, prevAge, rawAge: to, cyclic, stopAge, timed } = play;
    if (to < 0 || !Number.isFinite(to)) return;
    const release = Number.isFinite(def.release) ? Math.min(MAX_FADE, def.release!) : 0.3;
    const end = cyclic ? stopAge + release : def.duration;
    // A positive play offset starts on the first visible frame, not at a negative game time. No backlog of peaks.
    const offset = prevAge < 0 && previousTime > start + 1e-9 ? (previousTime - start) * play.st.speed : 0;
    const from = offset > 0 ? offset : prevAge;
    const add = (name: string, age: number, includeFrom = false): void => {
      if ((age > from || (includeFrom && age === from)) && age <= to && age >= 0 && age <= end) {
        this.events.push({ name, age, time: start + age / play.st.speed, effect: def.id, id });
      }
    };
    add('start', offset, offset > 0);
    let plan = schedules.get(play);
    if (!plan || plan.timed !== timed) {
      const cues = cuesOf(play);
      // A restyle can change future hits, but must not reschedule an already promised peak.
      const peak = plan?.peak ?? cues.find(c => c.name === 'peak' && !c.stop)?.at ?? peakOf(play);
      plan = { timed, cues, peak };
      schedules.set(play, plan);
    }
    for (const c of plan.cues) {
      if (c.name !== 'peak') add(c.name, c.at + (c.stop ? stopAge : 0), fresh && c.stop);
    }
    const { peak } = plan;
    if (!cyclic) add('peak', peak);
    else if (def.duration > 0) {
      // Don't replay periods skipped by setTime. A stop cuts the repeating section off before release.
      if (stopAge <= peak) add('peak', stopAge, fresh && stopAge < peak);
      // Bound the backlog even for a pathological update or sub-microsecond custom period.
      const last = Math.floor((Math.min(to, stopAge) - peak) / def.duration);
      const first = Math.max(0, Math.floor((from - peak) / def.duration), last - 4095);
      for (let k = first; k <= Number.MAX_SAFE_INTEGER; k++) {
        const age = peak + k * def.duration;
        if (!(age <= to && age < stopAge)) break;
        add('peak', age);
      }
    }
    add('end', end);
  }

  send(callback: (e: StandardEvent) => void, warn: (message: string) => void): void {
    this.events.sort((a, b) => a.time - b.time || a.id - b.id);
    for (const e of this.events) {
      try {
        callback(e);
      } catch (error) {
        warn(`OpenVFX: the onStandard callback of "${e.effect}" threw: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
}
