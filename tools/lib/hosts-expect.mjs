// What a game should hear from OpenVFX: the same core, run in Node with the same theme, options, clock base and
// steps as the game in the browser, records every sound, soundStop, feel and signal call. The checker compares the
// game's own record with this one, so a host or game that drops, delays or changes a callback is caught.
import { createVfx } from '../../core/player.ts';
import { EFFECTS } from '../../effects/index.ts';
import { THEMES } from '../../themes/index.ts';

export const cyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
export const effectDef = (id) => {
  const def = EFFECTS.find((e) => e.id === id);
  if (!def) throw new Error(`No effect ${id}`);
  return def;
};

/**
 * The step plan for one effect: a one-shot runs to its end and a little more; a cyclic effect runs one second, is
 * stopped, and runs through its release.
 */
export function stepPlan(id, dt = 1 / 60) {
  const def = effectDef(id);
  if (!cyclic(def)) return { dt, first: Math.ceil((def.duration + 0.1) / dt), stop: false, after: 0 };
  return { dt, first: 60, stop: true, after: Math.ceil(((def.release ?? 0.3) + 0.2) / dt) };
}

/** Run the plan in Node. `where` is the play position in the game's own coordinates. */
export function expectCallbacks({ effect, theme, options, reduced, base, where, plan }) {
  const log = [];
  const th = THEMES.find((t) => t.id === theme);
  if (!th) throw new Error(`No theme ${theme}`);
  let vfx = null;
  const t = () => vfx.time - base;
  vfx = createVfx({
    theme: th, effects: EFFECTS, unit: options.unit, yDown: options.yDown, groundSquash: options.groundSquash,
    reducedMotion: reduced, seed: 7,
    on: {
      sound: (e) => log.push({ kind: 'sound', t: t(), name: e.name, id: e.id, loop: e.loop, pitch: e.pitch, volume: e.volume, x: e.x, y: e.y, z: e.z }),
      soundStop: (id) => log.push({ kind: 'soundStop', t: t(), name: '', id }),
      feel: (e) => log.push({ kind: 'feel', t: t(), name: 'feel', id: 0, shake: e.shake, hitstop: e.hitstop, zoom: e.zoom, x: e.x, y: e.y, z: e.z }),
      signal: (e) => log.push({ kind: 'signal', t: t(), name: e.name, id: e.id }),
    },
  });
  vfx.setTime(base);
  const h = vfx.play(effect, where);
  for (let i = 0; i < plan.first; i += 1) vfx.update(plan.dt);
  if (plan.stop) {
    h.stop();
    for (let i = 0; i < plan.after; i += 1) vfx.update(plan.dt);
  }
  return { log, id: h.id };
}

const NUMERIC = ['t', 'pitch', 'volume', 'shake', 'hitstop', 'zoom', 'x', 'y', 'z'];

/**
 * Compare the game's record with the expected one. Ids are compared relative to each side's own handle id (the
 * game's player has played other effects before). Returns a list of human-readable differences; empty is a match.
 */
export function compareLogs(got, gotId, want, wantId) {
  const problems = [];
  if (got.length !== want.length) problems.push(`${got.length} calls, expected ${want.length}: got [${got.map((e) => `${e.kind}:${e.name}@${e.t.toFixed(3)}`).join(', ')}] want [${want.map((e) => `${e.kind}:${e.name}@${e.t.toFixed(3)}`).join(', ')}]`);
  const n = Math.min(got.length, want.length);
  for (let i = 0; i < n; i += 1) {
    const g = got[i];
    const w = want[i];
    if (g.kind !== w.kind || g.name !== w.name) problems.push(`#${i}: ${g.kind}:${g.name}, expected ${w.kind}:${w.name}`);
    if (w.kind !== 'feel' && (g.id === gotId) !== (w.id === wantId)) problems.push(`#${i} ${w.kind}:${w.name}: id ${g.id} vs handle ${gotId}`);
    if ((g.loop ?? null) !== (w.loop ?? null)) problems.push(`#${i} ${w.kind}:${w.name}: loop ${g.loop} expected ${w.loop}`);
    for (const k of NUMERIC) {
      const a = g[k];
      const b = w[k];
      if (a === undefined && b === undefined) continue;
      const tol = k === 'x' || k === 'y' || k === 'z' ? 1e-6 : 1e-9;
      if (typeof a !== 'number' || typeof b !== 'number' || Math.abs(a - b) > tol) problems.push(`#${i} ${w.kind}:${w.name}: ${k} ${a} expected ${b}`);
    }
  }
  return problems;
}
