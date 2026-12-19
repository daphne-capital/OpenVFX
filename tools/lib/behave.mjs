// Behaviour checks that need no browser: the core turns an effect into plain frame data, so determinism, seeking,
// bounds, endings, loop seams, reduced motion and cost are all measured here, in Node, in a few milliseconds.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createVfx, describeEffect } from '../../core/index.ts';
import { ELEMENTS } from '../../elements/index.ts';
import { BINDINGS } from '../../events/bindings.ts';
import { EVENTS, EVENT_NAMES } from '../../events/vocabulary.ts';
import { THEMES } from '../../themes/index.ts';
import {
  blendKept, clipKept, declared, floorKept, forcesKept, partsPlaced, picturesKept, playEqualsGame, restyleLive, styleKept, toneKept,
} from './custom.mjs';
import { partsAtEnds } from './ends.mjs';
import { recolourEverywhere } from './light.mjs';
import { mixOffline } from './mixes.mjs';
import { TOGETHER_LEVEL, togetherWays } from './wide.mjs';
import { comboHolds, varyHolds } from './takes.mjs';
import { variantChecks } from './variants.mjs';

import { fieldPaths, fieldPoints } from './field.mjs';
import { meshBoxes } from './mesh.mjs';

const MARK = 20;
const VERT = 12;
export const STEP = 1 / 60;

/**
 * Budgets at intensity 1 and full density. Past these an effect costs more than one effect should. At intensity 3
 * an effect may cost up to twice as much (marksAtMax is that limit for particles; ribbons and items double too).
 */
export const BUDGET = { marks: 1200, verts: 6000, items: 16, marksAtMax: 2400, cpuMs: 4 };

/**
 * How much of a declared extentMax the largest measured reach must use. A suggested extentMax is the reach itself,
 * so a declared value rounded up to a whole unit (3.56 to 4, 16.75 to 20) still uses 80% or more; 60% leaves room
 * for that and warns only when the declaration is two thirds larger than anything drawn.
 */
const EXTENT_MAX_USED = 0.6;

/** Seeds tried for bounds and cost. A trick that shows on one seed in eight is still caught. */
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

const REPO = join(import.meta.dirname, '..', '..');
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The text of a tracked file that a sparse checkout left out of this worktree (git marks it skip-worktree), read
 * from the index; null for a file that is in the worktree, untracked, deleted, or outside a git checkout.
 */
function leftOutText(root, rel) {
  const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26, windowsHide: true });
  try {
    return /^[Ss] /.test(git(['ls-files', '-v', '--', rel])) ? git(['show', `:${rel}`]) : null;
  } catch {
    return null;
  }
}

/**
 * Why an effect's `source` does not name a catalogue idea ('<domain>/<idea id>', core/types.ts), or '' when it does
 * or is absent. Reads only the one domain file named; the strict form keeps the name from reaching any other path.
 * A worktree whose sparse checkout leaves the catalogue out reads the file from the index instead: it is the same
 * committed catalogue, only not written to that folder. A file that is simply absent still fails.
 */
export function sourceProblem(source, root = REPO) {
  if (source === undefined) return '';
  const parts = typeof source === 'string' ? source.split('/') : [];
  const [domain = '', idea = ''] = parts;
  if (parts.length !== 2 || !KEBAB.test(domain) || !KEBAB.test(idea)) return `source "${String(source)}" is not '<domain>/<idea id>'`;
  let data;
  try {
    data = JSON.parse(readFileSync(join(root, 'catalog', 'domains', `${domain}.json`), 'utf8'));
  } catch (error) {
    const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
    const kept = missing ? leftOutText(root, `catalog/domains/${domain}.json`) : null;
    if (kept !== null) {
      try { data = JSON.parse(kept); } catch (bad) { return `catalog/domains/${domain}.json cannot be read: ${bad instanceof Error ? bad.message : String(bad)}`; }
    } else return missing ? `catalog/domains/${domain}.json does not exist` : `catalog/domains/${domain}.json cannot be read: ${error instanceof Error ? error.message : String(error)}`;
  }
  const families = Array.isArray(data?.families) ? data.families : [];
  const found = families.some((fam) => Array.isArray(fam?.ideas) && fam.ideas.some((i) => i?.id === idea));
  return found ? '' : `no family in catalog/domains/${domain}.json holds an idea "${idea}"`;
}

const isCyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
const theme = (id) => THEMES.find((t) => t.id === id) ?? THEMES[0];

/** A system with one effect playing at the origin, in effect units (unit 1, y up). */
export function stage(def, o = {}) {
  // `audio` keeps looping-sound starts and stops in the order they happened, so a start after the last stop is seen.
  const log = { warnings: [], feel: [], sounds: [], signals: [], soundStops: 0, audio: [] };
  const vfx = createVfx({
    fieldPaths, theme: o.theme ?? theme('neon'), element: o.element ?? null, effects: [def], seed: 7, unit: 1, yDown: false,
    density: o.density ?? 1, reducedMotion: o.reduced === true, flashSafe: o.flashSafe !== false, backdrop: o.backdrop ?? 'dark',
    // With a scene image the frame holds the effect's warps; without one, their fallbacks. Both are checked.
    sceneImage: o.scene === true,
    // Lights are drawn only when asked: style-kept asks, so a part that is only a light can be switched off and seen.
    lights: o.lights === true,
    on: {
      warn: (m) => log.warnings.push(m),
      feel: (e) => log.feel.push({ ...e, t: vfx.time }),
      sound: (e) => {
        log.sounds.push({ ...e, t: vfx.time });
        if (e.loop) log.audio.push('loop');
      },
      signal: (e) => log.signals.push({ ...e, t: vfx.time }),
      soundStop: () => {
        log.soundStops += 1;
        log.audio.push('stop');
      },
    },
  });
  // o.style is a play's Styling (colours, parts, opacity, scale, speed...), as a game passes it. Its own intensity and
  // parameters are kept: o.intensity and o.params are laid over them, not put in their place.
  const style = o.style ?? {};
  const handle = vfx.play(def, {
    ...style, x: 0, y: 0, seed: o.seed ?? 1, intensity: o.intensity ?? style.intensity ?? 1, params: { ...(style.params ?? {}), ...(o.params ?? {}) },
    text: o.text ?? '+25', hold: o.hold,
  });
  return { vfx, handle, log };
}

/** When a cyclic effect is stopped in the standard run, and how long the whole run is. */
export function span(def) {
  if (!isCyclic(def)) return { stopAt: Infinity, total: def.duration };
  const stopAt = Math.max(def.duration * 2, 1.2);
  return { stopAt, total: stopAt + (def.release ?? 0.3) };
}

/** Evenly spread sample times that stay inside the run. */
export function sampleTimes(def, n = 24) {
  const { total } = span(def);
  return Array.from({ length: n }, (_, i) => 0.004 + ((total - 0.012) * i) / (n - 1));
}

/** Seek a staged effect to `t`, stopping it on the way when the standard run says so. */
export function seek(s, def, t) {
  const { stopAt } = span(def);
  if (t >= stopAt && !s.stopped) {
    s.vfx.setTime(stopAt);
    s.handle.stop();
    s.stopped = true;
  }
  s.vfx.setTime(t);
  return s.vfx.frame();
}

const f32 = (array, count) => Buffer.from(array.buffer, array.byteOffset, count * 4);

/** A fingerprint of everything a frame would draw. Equal frames have equal digests. */
export function digest(frame) {
  const h = createHash('sha1');
  h.update(f32(frame.marks, frame.markCount * MARK));
  h.update(f32(frame.verts, frame.vertCount * VERT));
  for (const item of frame.items) {
    if (item.kind === 'shape') {
      h.update(`s:${item.def.name}:${item.screen}:${item.add}:${item.aspect}:${item.anchor?.join(',') ?? ''}`);
      h.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.t]).buffer));
      h.update(f32(item.p, item.p.length));
      h.update(f32(item.c, item.c.length));
    } else if (item.kind === 'mesh') {
      h.update(`mesh:${item.geometry}:${item.colors}:${item.alpha}:${item.add}:${item.rim}:${item.erode}:${item.age}:${item.seed}`);
      h.update(f32(item.instances, item.instances.length));
    } else if (item.kind === 'text') {
      h.update(`t:${item.text}:${item.family}:${item.weight}:${item.outline}`);
      h.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.rgba]).buffer));
    } else if (item.kind === 'field') {
      h.update(`field:${item.count}`);
      h.update(f32(item.data, item.data.length));
    } else h.update(`${item.kind}:${item.first}:${item.count}`);
  }
  for (const l of frame.lights) h.update(`l:${l.x},${l.y},${l.z},${l.r},${l.g},${l.b},${l.intensity},${l.radius}`);
  return h.digest('hex');
}

/**
 * What a frame holds, in effect units. Distances are measured from `center`, the middle of the effect's declared
 * square (EffectDef.center), so an effect that stands on its origin is not judged as if it were centred on it.
 * A visible shape or text item reaches as far as its quad: its centre plus its u and v half-axes. A shape's centre
 * alone would let a glow twelve units across pass as reach 0.
 */
export function measure(frame, center = [0, 0]) {
  const m = frame.marks;
  const cx = center[0] ?? 0;
  const cy = center[1] ?? 0;
  const out = {
    marks: frame.markCount, verts: frame.vertCount, items: frame.items.length, lights: frame.lights.length,
    energy: 0, ribbon: 0, shapes: 0, posts: 0, text: 0, reach: 0, energyOutside: 0, bad: 0, alphaMax: 0, extentUsed: 0,
    // Particles a field draws on the GPU. They are not CPU marks, so they are counted apart from `marks`.
    field: 0,
    // The largest single particle (area x alpha), and how opaque it is, so one bright mark that vanishes is seen.
    markMax: 0, markMaxAlpha: 0,
  };
  const quadReach = (pos, u, v, alpha) => {
    const spread = alpha > 0.004 ? 1 : 0;
    out.reach = Math.max(
      out.reach,
      Math.abs(pos[0] - cx) + spread * (Math.abs(u[0]) + Math.abs(v[0])),
      Math.abs(pos[1] - cy) + spread * (Math.abs(u[1]) + Math.abs(v[1])),
    );
  };
  // A field's particles, as [x, y, area x alpha]: counted in the total below, so within() must count them too.
  const fieldPts = [];
  const within = (extent) => {
    let inside = 0;
    for (const [x, y, e] of fieldPts) if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= extent) inside += e;
    for (let i = 0; i < frame.markCount; i += 1) {
      const o = i * MARK;
      const area = Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * m[o + 15];
      if (Math.max(Math.abs(m[o] - cx), Math.abs(m[o + 1] - cy)) <= extent) inside += area;
    }
    return inside;
  };
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK;
    for (let k = 0; k < MARK; k += 1) if (!Number.isFinite(m[o + k])) out.bad += 1;
    const a = m[o + 15];
    if (a < 0 || a > 1.001 || m[o + 12] < -0.001 || m[o + 13] < -0.001 || m[o + 14] < -0.001) out.bad += 1;
    const e = Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * a;
    out.energy += e;
    if (e > out.markMax) {
      out.markMax = e;
      out.markMaxAlpha = a;
    }
    out.reach = Math.max(out.reach, Math.abs(m[o] - cx), Math.abs(m[o + 1] - cy));
    out.alphaMax = Math.max(out.alphaMax, a);
  }
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) {
    const o = i * VERT;
    for (let k = 0; k < VERT; k += 1) if (!Number.isFinite(v[o + k])) out.bad += 1;
    out.ribbon += v[o + 11];
    out.reach = Math.max(out.reach, Math.abs(v[o] - cx), Math.abs(v[o + 1] - cy));
  }
  for (const item of frame.items) {
    if (item.kind === 'shape') {
      const nums = [...item.pos, ...item.u, ...item.v, ...item.t, ...item.p, ...item.c];
      if (nums.some((n) => !Number.isFinite(n))) out.bad += 1;
      if (item.screen) out.posts = Math.max(out.posts, item.t[3]);
      else {
        out.shapes += Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
        quadReach(item.pos, item.u, item.v, item.t[3]);
      }
    } else if (item.kind === 'mesh') {
      out.verts += item.vertices;
      const a = item.instances;
      if (![item.alpha, item.add, item.rim, item.erode, ...item.colors.flat()].every(Number.isFinite) || !a.every(Number.isFinite)) out.bad++;
      for (const box of meshBoxes(item)) {
        out.shapes += box.energy;
        out.reach = Math.max(out.reach, Math.abs(box.x - cx) + box.w, Math.abs(box.y - cy) + box.h);
      }
    } else if (item.kind === 'field') {
      // The first particles of the stream (the Canvas fallback's own reference) stand for all of them.
      if (!item.data.every(Number.isFinite)) out.bad += 1;
      const field = fieldPoints(item);
      out.field += field.count;
      out.bad += field.bad;
      for (const p of field.points) {
        out.energy += p.energy;
        fieldPts.push([p.x, p.y, p.energy]);
        if (p.alpha > 0.004) out.reach = Math.max(out.reach, Math.abs(p.x - cx), Math.abs(p.y - cy));
        out.alphaMax = Math.max(out.alphaMax, p.alpha);
      }
    } else if (item.kind === 'text') {
      if ([...item.pos, ...item.u, ...item.v, ...item.rgba].some((n) => !Number.isFinite(n))) out.bad += 1;
      out.text = Math.max(out.text, item.rgba[3]);
      quadReach(item.pos, item.u, item.v, item.rgba[3]);
    }
  }
  out.within = within;
  return out;
}

const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;

/**
 * Play an effect as a game does, one 60 Hz step at a time, and hand each frame's measure to `visit`. A cyclic
 * effect is stopped at the standard time, or stops itself when `o.hold` is given. Every step is drawn, because a
 * check that looks at a few moments can be dodged between them.
 */
function playSteps(def, o, visit) {
  const s = stage(def, o);
  const { stopAt, total } = span(def);
  const end = o.hold === undefined ? total : o.hold + (def.release ?? 0.3) + 0.1;
  let stopped = !isCyclic(def) || o.hold !== undefined;
  while (s.vfx.time < end - 1e-9) {
    s.vfx.update(STEP);
    if (!stopped && s.vfx.time >= stopAt) {
      s.handle.stop();
      stopped = true;
    }
    visit(measure(s.vfx.frame(), def.center));
    if (s.vfx.active === 0) break;
  }
  return s;
}

/** Where a frame's particles and shapes are and how much each draws: [x, y, area x alpha], copied out of the frame. */
function points(frame) {
  const list = [];
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    const o = i * MARK;
    const e = Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * m[o + 15];
    if (e > 0) list.push([m[o], m[o + 1], e]);
  }
  for (const item of frame.items) {
    if (item.kind === 'mesh') for (const b of meshBoxes(item)) list.push([b.x, b.y, b.energy]);
    if (item.kind === 'field') for (const p of fieldPoints(item).points) if (p.energy > 0) list.push([p.x, p.y, p.energy]);
    if (item.kind !== 'shape' || item.screen) continue;
    const e = Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
    if (e > 0) list.push([item.pos[0], item.pos[1], e]);
  }
  return list;
}

/** The share of `from`'s drawing that has nothing of `to` within `r`: what vanished or jumped between two frames. */
function vanished(from, to, r) {
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / r)},${Math.floor(y / r)}`;
  for (const p of to) {
    const k = key(p[0], p[1]);
    const cell = grid.get(k);
    if (cell) cell.push(p);
    else grid.set(k, [p]);
  }
  let total = 0;
  let lost = 0;
  for (const p of from) {
    total += p[2];
    const gx = Math.floor(p[0] / r);
    const gy = Math.floor(p[1] / r);
    let near = false;
    for (let dx = -1; dx <= 1 && !near; dx += 1) {
      for (let dy = -1; dy <= 1 && !near; dy += 1) {
        near = (grid.get(`${gx + dx},${gy + dy}`) ?? []).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= r);
      }
    }
    if (!near) lost += p[2];
  }
  return total > 0 ? lost / total : 0;
}

export function looks(def) {
  const list = [];
  for (const t of THEMES) {
    list.push({ theme: t, element: null, name: t.id });
    if (def.elemental) for (const e of ELEMENTS) list.push({ theme: t, element: e, name: `${t.id}+${e.id}` });
  }
  return list;
}

/**
 * Run every behaviour check on one effect. Returns { checks: [{ id, ok, level, detail }], numbers }.
 * level 'fail' blocks the gate; 'warn' is reported and does not.
 */
export function behave(def) {
  const checks = [];
  const add = (id, ok, detail, level = 'fail') => checks.push({ id, ok, level: ok ? 'pass' : level, detail });
  const cyclic = isCyclic(def);
  const { stopAt, total } = span(def);
  const times = sampleTimes(def);
  const numbers = {};

  // 1. Builds and draws finite numbers in every theme and element, normal and reduced.
  {
    const problems = [];
    for (const look of looks(def)) {
      for (const reduced of [false, true]) {
        const s = stage(def, { theme: look.theme, element: look.element, reduced });
        if (!s.handle.alive) problems.push(`${look.name}${reduced ? ' reduced' : ''}: did not start (${s.log.warnings[0] ?? 'no reason given'})`);
        let drew = 0;
        for (const t of times) {
          let frame;
          try {
            frame = seek(s, def, t);
          } catch (error) {
            problems.push(`${look.name}${reduced ? ' reduced' : ''} at ${t.toFixed(2)}s threw: ${error instanceof Error ? error.message : String(error)}`);
            break;
          }
          const m = measure(frame);
          if (m.bad > 0) problems.push(`${look.name}${reduced ? ' reduced' : ''} at ${t.toFixed(2)}s: ${m.bad} numbers are not finite or out of range`);
          drew += m.marks + m.verts + m.items;
        }
        if (drew === 0 && s.handle.alive) problems.push(`${look.name}${reduced ? ' reduced' : ''}: drew nothing at any sampled time`);
        if (s.log.warnings.length > 0) problems.push(`${look.name}: warned "${s.log.warnings[0]}"`);
        if (problems.length > 6) break;
      }
    }
    add('builds-everywhere', problems.length === 0, problems.length === 0 ? `${looks(def).length} looks, normal and reduced motion` : problems.slice(0, 4).join('; '));
    if (problems.some((p) => p.includes('did not start') || p.includes('threw'))) return { checks, numbers };
  }

  // 2. The same call draws the same frame, on the second play and on the thousandth: an effect that counts its
  //    plays in module state behaves for the first few hundred and then changes.
  {
    const a = stage(def);
    const b = stage(def);
    for (let i = 3; i < 1000; i += 1) stage(def);
    const c = stage(def);
    const bad = [];
    const late = [];
    for (const t of times) {
      const first = digest(seek(a, def, t));
      if (first !== digest(seek(b, def, t))) bad.push(t);
      if (first !== digest(seek(c, def, t))) late.push(t);
    }
    const when = (list) => list.slice(0, 3).map((t) => `${t.toFixed(2)}s`).join(', ');
    add('deterministic', bad.length === 0 && late.length === 0, bad.length > 0 ? `two runs differ at ${when(bad)}` : late.length > 0 ? `the 1000th play differs from the first at ${when(late)}: the effect keeps state between plays` : `${times.length} moments drawn identically by the 1st, 2nd and 1000th play`);
  }

  // 3. Stepping frame by frame and jumping straight to a moment give the same frame; so does jumping back.
  {
    const stepped = stage(def);
    const marksAt = [];
    let stopTime = Infinity;
    const want = new Set([0.1, 0.25, 0.5, 0.75, 0.97].map((f) => Math.round((total * f) / STEP)));
    for (let i = 1; stepped.vfx.time < total - STEP; i += 1) {
      stepped.vfx.update(STEP);
      if (cyclic && stopTime === Infinity && stepped.vfx.time >= stopAt) {
        stepped.handle.stop();
        stopTime = stepped.vfx.time;
      }
      if (want.has(i)) marksAt.push({ t: stepped.vfx.time, d: digest(stepped.vfx.frame()) });
    }
    const jump = (t) => {
      const s = stage(def);
      if (t >= stopTime) {
        s.vfx.setTime(stopTime);
        s.handle.stop();
      }
      s.vfx.setTime(t);
      return s;
    };
    const bad = marksAt.filter((m) => digest(jump(m.t).vfx.frame()) !== m.d);
    let backOk = true;
    const early = marksAt.find((m) => m.t < stopTime);
    const late = [...marksAt].reverse().find((m) => m.t < stopTime);
    if (early && late && early !== late) {
      const s = jump(late.t);
      s.vfx.frame();
      s.vfx.setTime(early.t);
      backOk = digest(s.vfx.frame()) === early.d;
    }
    add('seek-equals-step', bad.length === 0 && backOk, bad.length > 0 ? `jumping to ${bad.map((m) => `${m.t.toFixed(2)}s`).join(', ')} differs from stepping there` : backOk ? `${marksAt.length} moments, and a jump back` : 'jumping back in time differs from playing from the start');
  }

  // 4. Bounds and cost. Every look, eight seeds and every 60 Hz step, since a spark can leave the extent between
  //    sampled moments, on a seed or in a theme the gate never drew; a long hold for cyclic effects, so a layer that
  //    starts late is seen; each parameter at both ends of its range; and intensity 3.
  //    At default parameters `extent` must hold. A parameter that scales the effect may draw past it (extent
  //    describes the default look): that is a warning with the measured reach, and a failure only past the 40-unit
  //    cap of the contract. At intensity 3 the contract's culling rule (extent x intensity) must hold.
  const cost = { params: [], hot: { marks: 0, verts: 0, items: 0 } };
  {
    const blank = () => ({ reach: 0, marks: 0, verts: 0, items: 0 });
    const into = (p, m) => {
      p.reach = Math.max(p.reach, m.reach);
      p.marks = Math.max(p.marks, m.marks);
      p.verts = Math.max(p.verts, m.verts);
      p.items = Math.max(p.items, m.items);
    };
    const base = blank();
    let outside = 0;
    let energy = 0;
    const plain = (m) => {
      into(base, m);
      energy += m.energy;
      outside += m.energy - m.within(def.extent);
    };
    for (const look of looks(def)) for (const seed of SEEDS) playSteps(def, { theme: look.theme, element: look.element, seed }, plain);
    const failures = [];
    const starts = describeEffect(def, theme('neon')).layers.filter((l) => l.when === 'start').map((l) => l.at);
    const lastStart = Math.max(0, ...starts);
    let hold = 0;
    if (cyclic) {
      hold = Math.min(60, Math.max(10, lastStart + def.duration * 2));
      for (const th of THEMES) playSteps(def, { theme: th, hold }, plain);
      if (lastStart > hold - def.duration) failures.push(`a layer starts at ${lastStart.toFixed(1)}s, past the ${hold}s the gate plays it for`);
      numbers.heldFor = hold;
    }
    const share = energy > 0 ? outside / energy : 0;
    const limit = def.extent * 1.3;
    // Written as !(x <= limit) so that a reach that is not a number fails too.
    if (!(base.reach <= limit)) failures.push(`furthest point ${base.reach.toFixed(2)} is past extent ${def.extent} x 1.3 = ${limit.toFixed(2)}`);
    if (!(share <= 0.03)) failures.push(`${(share * 100).toFixed(1)}% of what is drawn lies outside the extent (limit 3%)`);

    // A parameter may grow the effect past `extent` (which describes the default look) only as far as the declared
    // `extentMax` allows. When the default look is already out of bounds, in-bounds says so; a parameter end then
    // counts here only if it draws further still, so the advice to declare extentMax is never given for that mistake.
    const maxLimit = (def.extentMax ?? def.extent) * 1.3;
    let reachMax = base.reach;
    const wide = [];
    for (const [name, spec] of Object.entries(def.params)) {
      for (const value of [spec.min, spec.max]) {
        const p = blank();
        for (const th of THEMES) for (const seed of SEEDS.slice(0, 4)) playSteps(def, { theme: th, seed, params: { [name]: value } }, (m) => into(p, m));
        reachMax = Math.max(reachMax, p.reach);
        if (!(p.reach < 40)) failures.push(`at ${name} ${value} it reaches ${p.reach.toFixed(1)} units, past the contract's 40-unit cap`);
        else if (p.reach > maxLimit && (base.reach <= limit || p.reach > base.reach * 1.05)) wide.push(`at ${name} ${value} it draws ${p.reach.toFixed(2)} units out`);
        const over = [];
        if (p.marks > BUDGET.marks) over.push(`${p.marks} particles`);
        if (p.verts > BUDGET.verts) over.push(`${p.verts} ribbon/mesh vertices`);
        if (p.items > BUDGET.items) over.push(`${p.items} draw items`);
        if (over.length > 0) cost.params.push(`at ${name} ${value}: ${over.join(', ')}`);
      }
    }
    // And the parameters together, which one end at a time misses when they multiply each other's reach. Judged
    // against the extentMax the advice above gives when one end alone already draws too far, so the two never disagree.
    let reachTogether = 0;
    const together = [];
    const after = wide.length > 0 ? Math.max(maxLimit, (Math.ceil(reachMax * 10 - 1e-4) / 10) * 1.3) : maxLimit;
    for (const way of togetherWays(def)) {
      const p = blank();
      for (const th of THEMES) for (const seed of SEEDS.slice(0, 4)) playSteps(def, { ...way.o, theme: th, seed }, (m) => into(p, m));
      reachTogether = Math.max(reachTogether, p.reach);
      if (!(p.reach <= after) && (base.reach <= limit || !(p.reach <= base.reach * 1.05))) together.push(`at ${way.name} it draws ${p.reach.toFixed(2)} units out`);
    }

    const hot = blank();
    for (const look of looks(def)) for (const seed of SEEDS) playSteps(def, { theme: look.theme, element: look.element, seed, intensity: 3 }, (m) => into(hot, m));
    const hotLimit = def.extent * 3 * 1.3;
    if (!(hot.reach <= hotLimit)) failures.push(`at intensity 3 it reaches ${hot.reach.toFixed(2)}, past extent x 3 x 1.3 = ${hotLimit.toFixed(2)}`);
    cost.hot = hot;

    numbers.reach = base.reach;
    numbers.outsideShare = share;
    numbers.reachMax = Number(reachMax.toFixed(3));
    if (reachTogether > 0) numbers.reachTogether = Number(reachTogether.toFixed(3));
    numbers.reachAtIntensity3 = Number(hot.reach.toFixed(3));
    numbers.peakMarks = base.marks;
    numbers.peakVerts = base.verts;
    numbers.peakItems = base.items;
    numbers.peakMarksAtMax = hot.marks;
    const about = def.center ? ` around its centre (${def.center.join(', ')})` : '';
    const ran = `${looks(def).length} look(s) x ${SEEDS.length} seeds at every step${cyclic ? `, and held for ${hold}s` : ''}`;
    add('in-bounds', failures.length === 0, failures.length > 0 ? `${failures.join('; ')} (${ran})` : `furthest point ${base.reach.toFixed(2)} of extent ${def.extent}${about} (limit ${limit.toFixed(2)}) over ${ran}; ${(share * 100).toFixed(1)}% outside the extent (limit 3%); at intensity 3 ${hot.reach.toFixed(2)} (limit ${hotLimit.toFixed(2)})`);
    const declared = def.extentMax === undefined ? `extent ${def.extent}` : `extentMax ${def.extentMax}`;
    // The measured largest reach rounded up to a tenth; the tiny allowance keeps 8.7000001 from becoming 8.8.
    const suggest = Math.ceil(reachMax * 10 - 1e-4) / 10;
    // With parameters together too far out, the suggestion covers them as well.
    const most = together.length > 0 ? Math.max(reachMax, reachTogether) : reachMax;
    const suggestAll = Math.ceil(most * 10 - 1e-4) / 10;
    if (wide.length > 0 || together.length > 0) numbers.extentMaxSuggested = suggestAll;
    const fixTo = (n) => (def.extentMax === undefined ? `Declare \`extentMax: ${n}\` in the definition` : `Raise \`extentMax\` to ${n}`);
    const past = wide.length > 0 ? `the ${(after / 1.3).toFixed(1)} that advice gives, x 1.3 = ${after.toFixed(2)}` : `${declared} x 1.3 = ${maxLimit.toFixed(2)}`;
    const jointly = together.length > 0 ? `Together: ${together.join('; ')}, past ${past}, although each parameter alone stays inside${wide.length > 0 ? ' it' : ''}. ${fixTo(suggestAll)}, or keep the parameters from multiplying each other's reach` : '';
    const ways = togetherWays(def).length;
    add('param-reach', wide.length === 0 && together.length === 0,
      wide.length > 0 ? `${wide.join('; ')}, past ${declared} x 1.3 = ${maxLimit.toFixed(2)}. ${fixTo(suggestAll)} (the reach at the parameter values that make it largest), or narrow the parameter's range${jointly ? `. ${jointly}` : ''}`
        : together.length > 0 ? jointly
          : Object.keys(def.params).length === 0 ? 'no parameters'
            : base.reach > limit ? 'no parameter end draws further than its default look, which in-bounds judges'
              : `at the ends of every parameter's range${ways > 0 ? `, every parameter at its top and at its bottom together, and ${ways - 2} takes at the full amount` : ''} it stays within ${declared} x 1.3 = ${maxLimit.toFixed(2)} (largest reach ${Math.max(reachMax, reachTogether).toFixed(2)})`,
      wide.length > 0 ? 'fail' : TOGETHER_LEVEL);
    // An extentMax far above what is drawn makes previews and sheets at the parameter ends needlessly small.
    if (def.extentMax !== undefined) {
      const used = reachMax / def.extentMax;
      add('extent-max-used', used >= EXTENT_MAX_USED, used >= EXTENT_MAX_USED ? `its largest reach ${reachMax.toFixed(2)} uses ${(used * 100).toFixed(0)}% of extentMax ${def.extentMax}` : `its largest reach, ${reachMax.toFixed(2)} at the ends of its parameters' ranges, is only ${(used * 100).toFixed(0)}% of extentMax ${def.extentMax} (needs ${EXTENT_MAX_USED * 100}%): previews and sheets at those values would be mostly empty. Lower extentMax to ${Math.max(def.extent, suggest)}`, 'warn');
    }
    const screenOnly = describeEffect(def, theme('neon')).kinds.every((k) => k === 'post');
    if (!screenOnly) add('uses-extent', base.reach >= def.extent * 0.35, base.reach >= def.extent * 0.35 ? `furthest point ${base.reach.toFixed(2)} uses ${((base.reach / def.extent) * 100).toFixed(0)}% of extent ${def.extent}` : `furthest point ${base.reach.toFixed(2)} is under 35% of extent ${def.extent}: previews and sprite sheets would be mostly empty`, 'warn');
  }

  // 5. Endings. One-shots end empty and do not pop; cyclic effects end after stop() plus release, and with `hold`.
  {
    // Judged in every theme: a stepped theme (15 or 12 drawings a second) holds its last drawing for a whole step,
    // so an ending that is fine when smooth can still pop there.
    const pops = [];
    let series = [];
    for (const th of THEMES) {
      const s = stage(def, { theme: th });
      const run = [];
      for (let t = STEP; t < total; t += STEP) run.push({ t, ...measure(seek(s, def, t)) });
      if (th.id === 'neon' || series.length === 0) series = run;
      const peak = (key) => Math.max(1e-9, ...run.map((m) => m[key]));
      const last = run[run.length - 1];
      const share = { marks: last.energy / peak('energy'), ribbon: last.ribbon / peak('ribbon'), shapes: last.shapes / peak('shapes') };
      const found = [];
      if (peak('energy') > 1e-6 && share.marks > 0.15) found.push(`particles still at ${(share.marks * 100).toFixed(0)}% of their peak`);
      if (peak('ribbon') > 1e-6 && share.ribbon > 0.15) found.push(`ribbons still at ${(share.ribbon * 100).toFixed(0)}% of their peak`);
      if (peak('shapes') > 1e-6 && share.shapes > 0.2) found.push(`shapes still at ${(share.shapes * 100).toFixed(0)}% of their peak`);
      // One bright particle that vanishes is a pop even when it is a small share of the total drawn.
      const single = last.markMax / peak('markMax');
      if (peak('markMax') > 1e-6 && single >= 0.25 && last.markMaxAlpha >= 0.35) found.push(`one particle still at alpha ${last.markMaxAlpha.toFixed(2)} and ${(single * 100).toFixed(0)}% of the size of the largest particle drawn`);
      if (def.timing !== 'transition' && last.posts > 0.15) found.push(`a screen layer still at alpha ${last.posts.toFixed(2)}`);
      if (last.text > 0.2) found.push(`text still at alpha ${last.text.toFixed(2)}`);
      if (found.length > 0) pops.push(`${th.id}: ${found.join('; ')}`);
    }
    add('no-pop-at-end', pops.length === 0, pops.length === 0 ? `everything has faded by the last frame, in ${THEMES.length} themes` : `one frame before the end, ${pops.join(' | ')}`);

    const run = stage(def);
    let stopped = false;
    for (let t = 0; t < total + 0.2; t += STEP) {
      run.vfx.update(STEP);
      if (cyclic && !stopped && run.vfx.time >= stopAt) {
        run.handle.stop();
        stopped = true;
      }
    }
    add('ends-empty', run.vfx.active === 0 && !run.handle.alive, run.vfx.active === 0 ? (cyclic ? `gone ${(def.release ?? 0.3).toFixed(2)}s after stop()` : `gone at ${def.duration}s`) : 'still alive after its end');
    if (cyclic) {
      const held = stage(def, { hold: 0.5 });
      for (let t = 0; t < 0.5 + (def.release ?? 0.3) + 0.2; t += STEP) held.vfx.update(STEP);
      add('hold-ends', held.vfx.active === 0, held.vfx.active === 0 ? 'ends by itself when played with hold' : 'still running after hold + release');
      // A stop must follow the last looping sound that starts, in the stopped run and in the held one; a stop sent
      // before a late start leaves that sound playing for ever.
      const loopSounds = run.log.sounds.filter((e) => e.loop).length + held.log.sounds.filter((e) => e.loop).length;
      const unstopped = [['stopped', run], ['held', held]].filter(([, r]) => r.log.audio.lastIndexOf('loop') > r.log.audio.lastIndexOf('stop'));
      const late = unstopped[0]?.[1].log.sounds.filter((e) => e.loop).at(-1);
      add('loop-sound-stops', unstopped.length === 0, loopSounds === 0 ? 'no looping sound' : unstopped.length === 0 ? `every looping sound is followed by a stop, when stopped and when held` : `in the ${unstopped.map(([name]) => name).join(' and ')} run a looping sound${late ? ` (${late.name} at ${late.t.toFixed(2)}s)` : ''} starts after the last stop and is never stopped`);
    }
    numbers.peakAt = series.reduce((best, m) => (m.marks + m.verts / 4 > best.marks + best.verts / 4 ? m : best), series[0]).t;
  }

  // 6. A loop has no seam. Each boundary k x duration is looked at from just before to just after it, against the
  //    same small step taken at points inside the periods. Two things are compared: how much the total drawn changes,
  //    and how much of what is drawn just before has nothing near it just after (it vanished or jumped place). A loop
  //    that respawns every particle at a new place keeps the total level, so the second is what catches it. The
  //    boundary times are exact multiples of the period: stepping by 1/120 lands a step early on most periods.
  //    A whole frame cannot be compared with the frame one period later: real loops draw fresh random particles
  //    every period, so no real loop repeats exactly.
  if (cyclic) {
    const s = stage(def, { flashSafe: false });
    const d = def.duration;
    const h = 1 / 240;
    const r = 0.06;
    const first = Math.max(1, Math.ceil(((def.attack ?? 0.2) + 0.1) / d));
    const probes = [];
    for (let k = first; k < first + 3; k += 1) {
      for (let j = 0; j < 24; j += 1) probes.push({ t: k * d + ((j + 0.5) * d) / 24, edge: false });
      probes.push({ t: (k + 1) * d, edge: true });
    }
    const look = (t) => {
      s.vfx.setTime(t);
      const frame = s.vfx.frame();
      const m = measure(frame);
      return { e: m.energy + m.shapes, pts: points(frame) };
    };
    let mean = 0;
    const jumps = [];
    const seams = [];
    const moves = [];
    let moveSeam = 0;
    for (const p of probes) {
      const a = look(p.t - h);
      const b = look(p.t + h);
      mean += (a.e + b.e) / 2;
      const moved = Math.max(vanished(a.pts, b.pts, r), vanished(b.pts, a.pts, r));
      (p.edge ? seams : jumps).push(Math.abs(b.e - a.e));
      if (p.edge) moveSeam = Math.max(moveSeam, moved);
      else moves.push(moved);
    }
    mean = mean / probes.length;
    jumps.sort((a, b) => a - b);
    const usual = pct(jumps, 0.95);
    const worst = Math.max(0, ...seams);
    const limit = Math.max(mean * 0.12, usual * 4);
    const moveUsual = Math.max(0, ...moves);
    const moveLimit = Math.max(0.15, moveUsual + 0.1);
    numbers.seam = mean > 0 ? worst / mean : 0;
    // A stepped theme redraws 15 or 12 times a second. A period that is not a whole number of those steps cuts one
    // drawing short at every repeat, which shows as a stutter even when nothing jumps.
    const uneven = THEMES.filter((th) => th.fps > 0 && Math.abs(def.duration * th.fps - Math.round(def.duration * th.fps)) > 1e-6);
    add('loop-steps', uneven.length === 0, uneven.length === 0 ? `the ${def.duration}s period is a whole number of drawings in every stepped theme` : `the ${def.duration}s period is not a whole number of drawings in ${uneven.map((th) => `${th.id} (${th.fps} a second)`).join(', ')}: the loop stutters there. Use a multiple of 1/3 s`, 'warn');
    const level = mean <= 1e-9 || worst <= limit;
    const still = moveSeam <= moveLimit;
    const amounts = mean <= 1e-9 ? 'draws no particles or shapes' : `the amount drawn changes by ${((worst / mean) * 100).toFixed(1)}% of its average across a boundary (limit ${((limit / mean) * 100).toFixed(1)}%)`;
    const places = `${(moveSeam * 100).toFixed(0)}% of it vanishes or jumps place there, against at most ${(moveUsual * 100).toFixed(0)}% within a period (limit ${(moveLimit * 100).toFixed(0)}%)`;
    add('loop-seamless', level && still, `at ${seams.length} period boundaries ${amounts}; ${places}`);
  }

  // 7. Reduced motion: no shake, no zoom, hit-stop at most 60 ms, about half the particles.
  {
    const run = (reduced) => {
      const s = stage(def, { reduced });
      let peak = 0;
      let stopped = false;
      for (let t = 0; t < total; t += STEP) {
        s.vfx.update(STEP);
        if (cyclic && !stopped && s.vfx.time >= stopAt) {
          s.handle.stop();
          stopped = true;
        }
        peak = Math.max(peak, s.vfx.frame().markCount);
      }
      return { peak, feel: s.log.feel, sounds: s.log.sounds, signals: s.log.signals };
    };
    const normal = run(false);
    const calm = run(true);
    const rough = calm.feel.filter((e) => e.shake > 0 || e.zoom > 0 || e.hitstop > 60);
    const summary = describeEffect(def, theme('neon'), { reduced: true });
    const thinned = normal.peak < 24 || def.reduced !== undefined || calm.peak <= normal.peak * 0.8;
    add('reduced-motion', rough.length === 0 && thinned, rough.length > 0 ? `reduced motion still shakes, zooms or freezes: ${JSON.stringify(rough[0])}` : thinned ? `no shake or zoom; ${calm.peak} particles at most against ${normal.peak}` : `reduced motion draws ${calm.peak} particles at most against ${normal.peak}: expected clearly fewer`);
    numbers.sounds = normal.sounds.map((e) => ({ name: e.name, t: Number(e.t.toFixed(3)), loop: e.loop }));
    numbers.feel = normal.feel.map((e) => ({ t: Number(e.t.toFixed(3)), shake: e.shake, hitstop: e.hitstop, zoom: e.zoom }));
    numbers.signals = normal.signals.map((e) => ({ name: e.name, t: Number(e.t.toFixed(3)) }));
    const lost = [...new Set(normal.sounds.map((e) => e.name))].filter((name) => !calm.sounds.some((e) => e.name === name));
    add('reduced-keeps-sound', lost.length === 0, lost.length === 0 ? 'the reduced-motion version plays the same sounds' : `the reduced-motion version drops the sound(s): ${lost.join(', ')}`);
    numbers.reducedHasOwnVersion = def.reduced !== undefined;
    numbers.reducedFlashLayers = summary.flashes;
  }

  // 8. The complete-effect standard: sound, a declared flash, real parameters, known events.
  {
    const summary = describeEffect(def, theme('neon'));
    numbers.kinds = summary.kinds;
    numbers.layers = summary.layers.length;
    if (summary.kinds.includes('volume')) {
      numbers.volumeLayers = summary.layers.filter(l => l.kind === 'volume').length;
      add('volume-cost', false, 'The gate measures volume fallbacks. Profile ray marching with the game camera and depth buffer.', 'warn');
    }
    numbers.flashLayers = summary.flashes;
    numbers.moves = summary.moves;
    add('has-sound', numbers.sounds.length > 0, numbers.sounds.length > 0 ? numbers.sounds.map((e) => `${e.name}@${e.t.toFixed(2)}s`).join(', ') : 'no sound is timed to this effect: every effect ships with at least one');
    const unknown = def.events.filter((e) => !EVENT_NAMES.includes(e));
    add('events-known', unknown.length === 0, unknown.length === 0 ? (def.events.length > 0 ? def.events.join(', ') : 'answers no event') : `not in events/vocabulary.ts: ${unknown.join(', ')}`);
    // A state event (shield.on, weather.rain) starts something the game stops later, so an effect that ends by
    // itself cannot answer it. A moment event (hit.light) is fired once and nothing stops what it starts, so a loop
    // answering it runs for ever unless its binding gives a `hold`.
    const kindOf = new Map(EVENTS.map((e) => [e.name, e.kind]));
    const states = def.events.filter((e) => kindOf.get(e) === 'state');
    const moments = def.events.filter((e) => kindOf.get(e) === 'moment');
    const unheld = moments.filter((e) => BINDINGS[e]?.effect !== def.id || BINDINGS[e]?.hold === undefined);
    if (!cyclic && states.length > 0) add('events-fit', false, `a ${def.timing} effect ends by itself but lists the state event(s) ${states.join(', ')}: a state needs something that runs until the game stops it`);
    else if (cyclic && unheld.length > 0) add('events-fit', false, `a ${def.timing} effect answers the moment event(s) ${unheld.join(', ')}, which nothing stops: its binding in events/bindings.ts must give a hold`, 'warn');
    else add('events-fit', true, def.events.length === 0 ? 'answers no event' : cyclic ? (moments.length > 0 ? `state events, and moment event(s) ${moments.join(', ')} bound with a hold` : 'answers state events only, which the game stops') : 'answers moment events only, as an effect that ends by itself should');
    const sourced = sourceProblem(def.source);
    add('source-known', sourced === '', sourced === '' ? (def.source === undefined ? 'no catalogue source given' : `built from catalogue idea ${def.source}`) : `${sourced}: give source as '<domain>/<idea id>' from catalog/domains, or leave it out`);
    add('has-event', def.events.length > 0, def.events.length > 0 ? `answers ${def.events.join(', ')}` : 'answers no game event, so fx.cue() can never reach it', 'warn');
    // Counted at intensities 1, 2 and 3: an effect may add flash layers only when a game plays it harder.
    const rates = [1, 2, 3].map((intensity) => {
      const flashes = describeEffect(def, theme('neon'), { intensity }).layers.filter((l) => l.flash);
      let worst = cyclic ? flashes.length / def.duration : 0;
      if (!cyclic) for (const a of flashes) worst = Math.max(worst, flashes.filter((b) => b.at >= a.at && b.at < a.at + 1).length);
      return { intensity, layers: flashes.length, perSecond: worst };
    });
    const flashWorst = rates.reduce((w, r) => (r.perSecond > w.perSecond ? r : w), rates[0]);
    const flashLayers = Math.max(...rates.map((r) => r.layers));
    add('flash-rate', flashWorst.perSecond <= 3, flashLayers === 0 ? 'no full-screen flash at intensity 1, 2 or 3' : `up to ${flashLayers} flash layer(s); at most ${flashWorst.perSecond.toFixed(1)} in a second, at intensity ${flashWorst.intensity} (limit 3, intensities 1 to 3)`);
    const warpsBare = summary.warps - summary.warpsWithFallback;
    numbers.warps = summary.warps;
    add('warp-fallback', warpsBare === 0, warpsBare === 0 ? (summary.warps > 0 ? 'every scene warp says what hosts without a scene image draw' : 'no scene warp') : `${warpsBare} scene warp(s) without a fallback: give a shape, or 'none' when other layers already show the moment`);
    if (summary.warps > 0) {
      // The same promises with the scene image handed over, when the frame holds the warps themselves.
      const problems = [];
      const isWarp = (i) => i.kind === 'shape' && i.def.warp === true;
      const a = stage(def, { scene: true });
      const b = stage(def, { scene: true });
      let seen = 0;
      for (const t of times) {
        const fa = seek(a, def, t);
        seen = Math.max(seen, fa.items.filter(isWarp).length);
        const firstOther = fa.items.findIndex((i) => !isWarp(i));
        if (firstOther !== -1 && fa.items.slice(firstOther).some(isWarp)) problems.push(`at ${t.toFixed(2)}s a warp is not drawn first`);
        if (measure(fa).bad > 0) problems.push(`at ${t.toFixed(2)}s numbers are not finite`);
        if (digest(fa) !== digest(seek(b, def, t))) problems.push(`two runs differ at ${t.toFixed(2)}s`);
      }
      if (seen === 0) problems.push('no warp was ever in the frame');
      if (!cyclic) {
        const end = seek(a, def, def.duration + 0.05);
        if (end.items.length + end.markCount + end.vertCount > 0) problems.push('still drawing after its duration');
      }
      const reduced = stage(def, { scene: true, reduced: true });
      if (times.some((t) => seek(reduced, def, t).items.some(isWarp))) problems.push('a warp is drawn in reduced motion');
      add('warp-with-scene', problems.length === 0, problems.length === 0 ? `with a scene image: up to ${seen} warp(s) in the frame, drawn first, the same twice, none in reduced motion` : [...new Set(problems)].slice(0, 3).join('; '));
    }
    const needsScene = (def.needs ?? []).includes('scene-image');
    // A light is optional by design (hosts without lighting skip it), so only the scene image and text are needs.
    const usesText = summary.kinds.includes('text');
    add('needs-declared', (summary.warps > 0) === needsScene && usesText === (def.needs ?? []).includes('text'), `needs: [${(def.needs ?? []).join(', ')}] against what it uses: ${[summary.warps > 0 ? 'scene-image' : '', usesText ? 'text' : ''].filter(Boolean).join(', ') || 'none'}`, 'warn');
  }

  // 8b. Fully customisable (docs/AUTHORING.md): named parts, enough parameters, the play's style, tone, forces, theme and
  //     reduced motion kept, and at least three named variants that each work.
  {
    const where = declared(def, looks(def), add, numbers);
    const h = { stage, seek, measure, span, times, digest, STEP, looks: looks(def), cyclic, warps: numbers.warps ?? 0 };
    styleKept(def, where, h, add, numbers);
    toneKept(def, h, add, numbers);
    forcesKept(def, h, add);
    playEqualsGame(def, h, add);
    variantChecks(def, h, add, numbers);
    // The richer options of core/options.ts: a restyle while it plays, blends, each part's own place, time and tone,
    // the game's own pictures, a clip area and a floor.
    const names = [...where.keys()];
    restyleLive(def, h, names, add);
    blendKept(def, h, names, add);
    partsPlaced(def, h, where, add);
    // A recolour, of the whole effect and of each part, over light as over dark, and what it leaves in the theme's colours.
    recolourEverywhere(def, h, where, add, numbers);
    picturesKept(def, h, add);
    clipKept(def, h, add);
    floorKept(def, h, add);
    // A take by number (Styling.vary) and a combo with another effect under a shared style (VfxOptions.combos).
    varyHolds(def, h, add);
    comboHolds(def, h, add);
    // Every named part still draws at both ends of every parameter's range.
    partsAtEnds(def, h, where, add);
    // Mixed and generated styles and elements (core/mix.ts): the frame-data half of mix-holds. tools/check.mjs judges
    // it with the pictures, at the level it gives the newest checks.
    numbers.mixOffline = mixOffline(def, h);
  }

  // 9. Every parameter does something, and the ends of its range still draw finite frames. A parameter works when its
  //    min and max differ anywhere over the whole run: a frame at any of the sampled moments, or the sounds, feel and
  //    signals it times. So one that only changes timing, or only a sound, is not called dead.
  {
    const dead = [];
    const broken = [];
    for (const name of Object.keys(def.params)) {
      const spec = def.params[name];
      let differs = false;
      // A parameter that only tunes a warp shows in the frame only when the scene image is handed over.
      for (const scene of numbers.warps > 0 ? [false, true] : [false]) {
        const lo = stage(def, { params: { [name]: spec.min }, scene });
        const hi = stage(def, { params: { [name]: spec.max }, scene });
        for (const t of times) {
          const a = seek(lo, def, t);
          const da = digest(a);
          const ma = measure(a);
          const b = seek(hi, def, t);
          if (da !== digest(b)) differs = true;
          if (ma.bad > 0 || measure(b).bad > 0) broken.push(name);
        }
        if (lo.log.warnings.length + hi.log.warnings.length > 0) broken.push(name);
        const events = (s) => JSON.stringify([s.log.sounds, s.log.feel, s.log.signals]);
        if (events(lo) !== events(hi)) differs = true;
      }
      if (!differs) dead.push(name);
    }
    for (const intensity of [0.25, 3]) {
      const s = stage(def, { intensity });
      for (const t of times) if (measure(seek(s, def, t)).bad > 0) broken.push(`intensity ${intensity}`);
    }
    const count = Object.keys(def.params).length;
    add('params-live', broken.length === 0, broken.length > 0 ? `breaks at the end of its range: ${[...new Set(broken)].join(', ')}` : `the ends of ${count} parameter range(s), and intensity 0.25 and 3, draw cleanly`);
    add('param-works', dead.length === 0, dead.length > 0 ? `changes nothing between its min and max, in the frames at ${times.length} moments over the whole run or in its sounds, feel and signals: ${dead.join(', ')}. Read it in build(), or remove it` : count > 0 ? `each of ${count} parameter(s) changes the effect between its min and max` : 'no parameters');
    // How many parameters there are is judged by params-enough (tools/lib/custom.mjs).
    const a = stage(def, { seed: 1 });
    const b = stage(def, { seed: 2 });
    const mid = total * 0.3;
    const varies = digest(seek(a, def, mid)) !== digest(seek(b, def, mid));
    add('seed-varies', varies, varies ? `seeds 1 and 2 draw different frames at ${mid.toFixed(2)}s` : 'seeds 1 and 2 draw the same frame: repeated plays will look stamped', 'warn');
  }

  // 10. Cost at full density: at intensity 1 within the budget, at every parameter's ends within it too, and at
  //     intensity 3 within twice the budget. The peaks come from the runs of section 4.
  {
    const s = stage(def);
    seek(s, def, numbers.peakAt ?? total * 0.3);
    const runs = [];
    for (let i = 0; i < 60; i += 1) {
      const t0 = performance.now();
      s.vfx.frame();
      runs.push(performance.now() - t0);
    }
    runs.sort((x, y) => x - y);
    numbers.cpuMs = Number(pct(runs, 0.5).toFixed(3));
    const over = [];
    if (numbers.peakMarks > BUDGET.marks) over.push(`${numbers.peakMarks} particles (budget ${BUDGET.marks})`);
    if (numbers.peakVerts > BUDGET.verts) over.push(`${numbers.peakVerts} ribbon/mesh vertices (budget ${BUDGET.verts})`);
    if (numbers.peakItems > BUDGET.items) over.push(`${numbers.peakItems} draw items (budget ${BUDGET.items})`);
    const hot = cost.hot;
    if (hot.marks > BUDGET.marksAtMax) over.push(`${hot.marks} particles at intensity 3 (limit ${BUDGET.marksAtMax}, twice the budget)`);
    if (hot.verts > BUDGET.verts * 2) over.push(`${hot.verts} ribbon/mesh vertices at intensity 3 (limit ${BUDGET.verts * 2}, twice the budget)`);
    if (hot.items > BUDGET.items * 2) over.push(`${hot.items} draw items at intensity 3 (limit ${BUDGET.items * 2}, twice the budget)`);
    for (const p of cost.params) over.push(`${p} (budget ${BUDGET.marks} particles, ${BUDGET.verts} ribbon/mesh vertices, ${BUDGET.items} draw items)`);
    if (numbers.cpuMs > BUDGET.cpuMs) over.push(`${numbers.cpuMs} ms to build one frame (budget ${BUDGET.cpuMs} ms)`);
    add('within-budget', over.length === 0, over.length === 0 ? `${numbers.peakMarks} particles, ${numbers.peakVerts} ribbon/mesh vertices, ${numbers.peakItems} draw items at most (at intensity 3: ${hot.marks}, ${hot.verts}, ${hot.items}; every parameter's ends within budget); ${numbers.cpuMs} ms to build a frame` : over.join('; '));
  }

  return { checks, numbers };
}

// Started as a worker thread by tools/check.mjs: import one effect file, run behave() on it and post the result
// back. Several effects are then checked at once, and alongside the browser measurements.
if (!isMainThread && typeof workerData?.behaveFile === 'string') {
  const { default: def } = await import(pathToFileURL(workerData.behaveFile).href);
  parentPort?.postMessage(behave(def));
}
