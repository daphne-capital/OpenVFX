// What an effect draws, part by part, and what is left when its object parts are switched off. No browser: the
// effect's real build runs in the core player. Shared by tools/tags.mjs, tools/migrate.mjs and the work queue's
// effect job types (tag, migrate, lead, build, review).
//
// A tags record (registry/tags/<id>.json, one file per effect):
//   { v: 1, id, src: { <effect file>: sha256 }, kind, kind2, objects: [part], bare: 'y'|'c'|'n',
//     cats: { y: [category], c: [category] }, themes?: { neon, toon, pixel: 'y'|'c'|'n' }, by, at,
//     (kind is 'other' for a one-off, with kindWords saying what it is)
//     passes, note?, kindWords?, fixes?: [what code changed], flags?: [what code found doubtful] }
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { kindIds as listKinds } from './kinds.mjs';

export const ROOT = resolve(import.meta.dirname, '..', '..');

// ---------------------------------------------------------------- paths, hashes, files

export const effectFile = (id) => { const [cat, name] = id.split('.'); return `effects/${cat}/${name}.ts`; };
export const tagsFile = (id) => `registry/tags/${id}.json`;
export const sha256 = (text) => createHash('sha256').update(text).digest('hex');
export const fileHash = (root, file) => sha256(readFileSync(join(root, file)));
export const readJsonOr = (path, fallback = null) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return fallback; } };
/** Stable JSON for a committed record: two-space indent, one trailing newline. */
export const recordText = (rec) => `${JSON.stringify(rec, null, 2)}\n`;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isEffectId = (id) => typeof id === 'string' && ID.test(id);

/** Every effect id in the library, from the files under effects/. */
export function effectIds(root = ROOT) {
  const out = [];
  const dir = join(root, 'effects');
  for (const cat of readdirSync(dir, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const f of readdirSync(join(dir, cat.name))) if (f.endsWith('.ts') && !f.endsWith('.test.ts')) out.push(`${cat.name}.${f.slice(0, -3)}`);
  }
  return out.sort();
}
/** The categories: one folder each under effects/. */
export function categories(root = ROOT) {
  const dirs = (r) => readdirSync(join(r, 'effects'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  return [...new Set([...dirs(ROOT), ...(resolve(root) === ROOT ? [] : dirs(root))])].sort();
}
/** The kind ids (kinds/<kind>.json, read by tools/lib/kinds.mjs) of `root`, or of this checkout when it has none. */
export function kindIds(root = ROOT) {
  return new Set(listKinds(existsSync(join(root, 'kinds')) ? root : ROOT));
}
export const isKind = (k, kinds) => typeof k === 'string' && kinds.has(k);
/**
 * A kind a tags record may hold: a kind id, or 'other' for a one-off (with kindWords saying what it is). An effect
 * file never declares 'other' (the gate's kind-known check fails it): migrate writes no kind for it.
 */
export const isTagKind = (k, kinds) => k === 'other' || isKind(k, kinds);

/** The work folder: --work, else OPENVFX_WORK, else `git config openvfx.work`; null when none is set. */
export function workDir(args = [], root = ROOT) {
  const i = args.indexOf('--work');
  if (i !== -1 && args[i + 1]) return resolve(args[i + 1]);
  if (process.env.OPENVFX_WORK) return resolve(process.env.OPENVFX_WORK);
  try {
    const v = execFileSync('git', ['config', 'openvfx.work'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return v ? resolve(v) : null;
  } catch { return null; }
}

// ---------------------------------------------------------------- the engine, loaded once

let engine = null;
let rec = null;
/** The core player and the recording hooks on every layer call (the originals still run). */
export async function loadEngine(root = ROOT) {
  if (engine) return engine;
  if (!existsSync(join(root, 'tools', 'lib', 'behave.mjs'))) root = ROOT;
  const url = (p) => pathToFileURL(join(root, p)).href;
  const behave = await import(url('tools/lib/behave.mjs'));
  const { Builder } = await import(url('core/layers.ts'));
  const { THEMES } = await import(url('themes/index.ts'));
  for (const kind of ['sprites', 'ribbon', 'trail', 'text', 'light', 'sim', 'mesh', 'volume']) {
    const orig = Builder.prototype[kind];
    Builder.prototype[kind] = function (spec) { rec?.push({ kind, spec, def: null, stack: rec.stacks ? new Error().stack : null }); return orig.call(this, spec); };
  }
  for (const kind of ['shape', 'post']) {
    const orig = Builder.prototype[kind];
    Builder.prototype[kind] = function (def, spec) { rec?.push({ kind, spec, def, stack: rec.stacks ? new Error().stack : null }); return orig.call(this, def, spec); };
  }
  engine = { root, behave, THEMES, url };
  return engine;
}

/** Runs fn while every layer call is recorded; returns the calls. With stacks, each call keeps where it was made. */
export function recording(fn, { stacks = false } = {}) {
  rec = [];
  rec.stacks = stacks;
  try { fn(); return rec; } finally { rec = null; }
}

/** The effect's definition, imported from its file in the library. */
export async function loadDef(id, root = ROOT) {
  const file = join(root, effectFile(id));
  if (resolve(root) !== ROOT) return (await loadDefFromSource(readFileSync(file, 'utf8'), file, { root })).def;
  await loadEngine(root);
  return (await import(pathToFileURL(file).href)).default;
}

let loads = 0;
/**
 * A definition from source text that is not (or not yet) in its place: written to a temporary file whose relative
 * imports point at real files, `home` being where the file would sit. An import is found under `root` first, then
 * under `engineRoot` (so a throwaway library root can hold only effect files). Returns { def, url, file }.
 */
export async function loadDefFromSource(src, home, { root = ROOT, engineRoot = ROOT } = {}) {
  await loadEngine(engineRoot);
  const fromHome = (spec) => {
    const rel = join(dirname(home), spec).slice(resolve(root).length);
    const a = join(root, rel);
    const b = join(engineRoot, rel);
    return pathToFileURL(existsSync(a) ? a : b).href;
  };
  const text = src.replace(/(\bfrom\s*|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (_, pre, q, spec) => `${pre}${q}${fromHome(spec)}${q}`);
  // Beside the tools, in their scratch folder (ignored by git), so nothing is written outside the checkout.
  const dir = join(ROOT, '.work', 'defs');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${process.pid}-${(loads += 1)}-${home.split(/[\\/]/).pop()}`);
  writeFileSync(file, text);
  try {
    const url = pathToFileURL(file).href;
    return { def: (await import(url)).default, url, file };
  } finally {
    rmSync(file, { force: true });
  }
}

// ---------------------------------------------------------------- per-part evidence

const US = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1];
const EPS = 1e-4;
/** 'const', 'anim' (varies over u), 'code' (could not be evaluated) or undefined when absent. */
function curveState(c) {
  if (c === undefined || c === null) return undefined;
  if (typeof c === 'number') return 'const';
  if (Array.isArray(c)) { const s = c.map(curveState); return s.includes('anim') ? 'anim' : s.includes('code') ? 'code' : 'const'; }
  if (typeof c !== 'function') return 'const';
  try {
    const v = US.map((u) => c(u));
    const flat = v.flat(2).map(Number);
    if (flat.some((x) => !Number.isFinite(x))) return 'code';
    const n = Array.isArray(v[0]) ? v[0].flat().length : 1;
    for (let k = 0; k < n; k += 1) {
      const col = v.map((x) => (Array.isArray(x) ? x.flat()[k] : x));
      if (Math.max(...col) - Math.min(...col) > EPS) return 'anim';
    }
    return 'const';
  } catch { return 'code'; }
}
const rangeMax = (r) => (r === undefined ? 0 : typeof r === 'number' ? Math.abs(r) : Array.isArray(r) ? Math.max(Math.abs(r[0]), Math.abs(r[1])) : 0);
function rolesOf(paints) {
  const out = new Set();
  let code = false;
  for (const p of paints) {
    if (p === undefined || p === null) continue;
    if (typeof p === 'function') code = true;
    else for (const r of typeof p === 'string' ? [p] : p) out.add(r);
  }
  return { roles: [...out], code };
}

/** Motion and look facts for one recorded layer call. */
function facts(r) {
  const s = r.spec ?? {};
  const f = { kind: r.kind, draw: null, move: [], anim: [], roles: [], code: false, flags: [] };
  const note = (arr, label, st) => { if (st === 'anim') arr.push(label); else if (st === 'code') arr.push(`${label}?`); };
  let paints = [];
  if (r.kind === 'shape' || r.kind === 'post') {
    f.draw = r.def?.name ?? '?';
    note(f.move, 'pos', curveState(s.pos));
    note(f.move, 'rot', curveState(s.rot));
    note(f.anim, 'size', curveState(s.size));
    note(f.anim, 'alpha', curveState(s.alpha));
    const ps = Object.entries(s.p ?? {}).filter(([, v]) => curveState(v) !== 'const').map(([k, v]) => k + (curveState(v) === 'code' ? '?' : ''));
    if (ps.length) f.anim.push(`p:${ps.slice(0, 4).join(',')}`);
    // A shared shape often draws different things by a constant selector parameter: show it.
    f.flags = Object.entries(s.p ?? {}).filter(([k, v]) => /^(mode|part|kind|layer|which|piece|pass)$/.test(k) && typeof v === 'number').map(([k, v]) => `p.${k}=${v}`);
    if (r.kind === 'post') f.flags.push(s.anchored ? 'anchored' : 'fullscreen', ...(s.flash ? ['flash'] : []), ...(r.def?.warp ? ['warp'] : []));
    paints = [s.color ?? (r.kind === 'post' ? 'primary' : undefined), s.color2, s.color3];
  } else if (r.kind === 'sprites') {
    f.draw = typeof s.sprite === 'string' ? s.sprite : '?';
    const grav = typeof s.gravity === 'number' ? Math.abs(s.gravity) : Array.isArray(s.gravity) ? Math.hypot(...s.gravity) : 0;
    if (rangeMax(s.speed) > 0) f.move.push('speed');
    if (grav > 0) f.move.push('gravity');
    if (rangeMax(s.orbit) > 0) f.move.push('orbit');
    if (s.pull) f.move.push('pull');
    if (s.wobble?.amp) f.move.push('wobble');
    if (typeof s.each === 'function') f.move.push('each()?');
    if (rangeMax(s.spin) > 0) f.move.push('spin');
    note(f.anim, 'size', curveState(s.sizeOver));
    note(f.anim, 'alpha', curveState(s.alphaOver));
    if (s.from?.shape) f.flags.push(`from ${s.from.shape}`);
    paints = [s.color];
  } else if (r.kind === 'ribbon') {
    f.draw = 'ribbon';
    try {
      const a = s.path(1, 0), b = s.path(1, 0.5), c = s.path(1, 1);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) + Math.hypot(a[0] - c[0], a[1] - c[1]) > EPS) f.move.push('path');
    } catch { f.move.push('path?'); }
    note(f.move, 'head', curveState(s.head));
    note(f.move, 'tail', curveState(s.tail));
    note(f.anim, 'width', curveState(s.width));
    note(f.anim, 'alpha', curveState(s.alpha));
    paints = [s.color];
  } else if (r.kind === 'trail') {
    f.draw = 'trail';
    f.move.push('follows effect motion');
    note(f.anim, 'width', curveState(s.width));
    paints = [s.color];
  } else if (r.kind === 'text') {
    f.draw = 'text';
    note(f.move, 'pos', curveState(s.pos));
    note(f.anim, 'size', curveState(s.size));
    note(f.anim, 'alpha', curveState(s.alpha));
    paints = [s.color];
  } else if (r.kind === 'light') {
    f.draw = 'light';
    note(f.anim, 'intensity', curveState(s.intensity));
    paints = [s.color];
  } else if (r.kind === 'sim') {
    f.draw = 'sim';
    f.move.push('simulated');
    f.code = true;
  }
  const ro = rolesOf(paints);
  f.roles = ro.roles;
  f.code = f.code || ro.code;
  if (s.space === 'ground') f.flags.push('ground');
  if (s.when === 'stop') f.flags.push('on stop');
  return f;
}

// The author's comment for a part, read from the source text.
const clean = (t) => t.replace(/^\s*(\/\/+|\/\*+|\*+\/?|\*)\s?/gm, '').replace(/-{2,}/g, '').replace(/\s+/g, ' ').trim();
const trim120 = (t) => (t.length > 120 ? `${t.slice(0, 117).trimEnd()}...` : t);
const CALL = /\b(fx|f|b)\.(shape|sprites|ribbon|trail|post|text|light|sim|mesh|volume)\s*\(|\bdefineEffect\s*\(/;
function commentAbove(lines, i) {
  const got = [];
  let j = i - 1;
  let inBlock = false;
  while (j >= 0) {
    const l = lines[j].trim();
    if (l.endsWith('*/')) inBlock = true;
    if (inBlock || l.startsWith('//')) { got.unshift(l); if (l.startsWith('/*')) inBlock = false; j -= 1; continue; }
    break;
  }
  return clean(got.join('\n'));
}
function trailing(line) {
  const m = line.match(/\/\/\s*(.+)$/);
  return m && !/['"`]/.test(m[1].slice(0, 1)) ? clean(m[1]) : '';
}
function sourceFor(src, lines, part) {
  const esc = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let how = 'name';
  let m = new RegExp(`name\\s*:\\s*(['"\`])${esc}\\1`).exec(src);
  if (!m) { m = new RegExp(`(['"\`])${esc}\\1`).exec(src); how = 'literal'; }
  if (!m) return { found: false, comment: '' };
  const lineNo = src.slice(0, m.index).split('\n').length - 1;
  let call = -1;
  if (how === 'literal') call = lineNo;
  else for (let k = lineNo; k >= Math.max(0, lineNo - 30); k -= 1) if (CALL.test(lines[k])) { call = k; break; }
  const parts = [];
  if (call >= 0 && !/defineEffect/.test(lines[call])) {
    let c = commentAbove(lines, call);
    for (let k = call - 1; !c && k >= Math.max(0, call - 15); k -= 1) {
      const l = lines[k].trim();
      if (CALL.test(l) || (how === 'literal' && /['"`]\w+['"`]\s*,/.test(l)) || /^(export\s+)?(async\s+)?function\b/.test(l)) break;
      if (l.startsWith('//') || l.endsWith('*/')) c = commentAbove(lines, k + 1);
    }
    if (c) parts.push(c);
  }
  if (call !== lineNo) { const c = commentAbove(lines, lineNo); if (c && !parts.includes(c)) parts.push(c); }
  const tr = trailing(lines[lineNo]);
  if (tr) parts.push(tr);
  return { found: true, how, line: lineNo + 1, comment: trim120(parts.join(' / ')) };
}

/** Shape objects to '<shapes file>#<export>', from the effect's own imports of shapes/. */
const shapeNames = new Map();
async function shapeIndex(src, root) {
  for (const m of src.matchAll(/from\s+['"]\.\.\/\.\.\/shapes\/([\w.-]+)\.ts['"]/g)) {
    const file = m[1];
    const key = `file:${root}:${file}`;
    if (shapeNames.has(key)) continue;
    shapeNames.set(key, true);
    try {
      const at = join(root, 'shapes', `${file}.ts`);
      const mod = await import(pathToFileURL(existsSync(at) ? at : join(ROOT, 'shapes', `${file}.ts`)).href);
      for (const [k, v] of Object.entries(mod)) if (v && typeof v === 'object' && typeof v.glsl === 'string' && !shapeNames.has(v)) shapeNames.set(v, `${file}#${k}`);
    } catch { /* the shape's own name is used instead */ }
  }
}

/** Part names the gate saw (its record), for parts a default build does not reach. */
export function gateParts(id, root = ROOT) {
  return readJsonOr(join(root, 'registry', 'gate', `${id}.json`))?.numbers?.parts ?? [];
}

/**
 * Evidence for every named part of an effect: { id, parts: { <name>: { line, kind[], draw[], motion, anim[], roles[],
 * code, layers, comment, srcLine, level } }, sameShape: [{ by, parts }], sameSprite, unnamed, errors, level }.
 * `def` and `src` default to the effect's file in the library.
 */
export async function partEvidence(id, { root = ROOT, def, src } = {}) {
  const { behave } = await loadEngine(root);
  src ??= readFileSync(join(root, effectFile(id)), 'utf8');
  const lines = src.split('\n');
  const eff = { id, parts: {}, sameShape: [], sameSprite: [], unnamed: 0, errors: [] };
  const calls = [];
  try {
    await shapeIndex(src, root);
    def ??= await loadDef(id, root);
    const runs = [['default', {}], ['reduced', { reduced: true }]];
    for (const [vn, v] of Object.entries(def.variants ?? {})) if (v?.params) runs.push([`variant:${vn}`, { params: v.params }]);
    for (const [run, o] of runs) {
      let got = [];
      try {
        got = recording(() => { const s = behave.stage(def, o); behave.seek(s, def, 0.004); });
      } catch (e) { eff.errors.push(`${run}: ${String(e?.message ?? e).split('\n')[0]}`); }
      for (const r of got) calls.push({ ...r, run });
    }
  } catch (e) { eff.errors.push(`load: ${String(e?.message ?? e).split('\n')[0]}`); }

  const byPart = new Map();
  for (const c of calls) {
    const n = c.spec?.name;
    if (n === undefined) { if (c.run === 'default') eff.unnamed += 1; continue; }
    if (!byPart.has(n)) byPart.set(n, []);
    byPart.get(n).push(c);
  }
  const names = [...new Set([...byPart.keys(), ...gateParts(id, root)])];
  const drawKey = new Map();
  let full = 0;
  for (const part of names) {
    const cs = byPart.get(part) ?? [];
    const def0 = cs.filter((c) => c.run === 'default');
    const use = def0.length ? def0 : cs;
    const fs = use.map(facts);
    const kinds = [...new Set(fs.map((f) => f.kind))];
    const draws = [...new Set(use.map((c) => (c.def ? shapeNames.get(c.def) ?? c.def.name : facts(c).draw)))];
    const move = [...new Set(fs.flatMap((f) => f.move))];
    const anim = [...new Set(fs.flatMap((f) => f.anim))];
    const roles = [...new Set(fs.flatMap((f) => f.roles))];
    const code = fs.some((f) => f.code);
    const extra = [...new Set(fs.flatMap((f) => f.flags))];
    const s1 = sourceFor(src, lines, part);
    const motion = !cs.length ? '?' : move.length ? `moves (${move.join(',')})` : anim.length ? 'in place' : 'static';
    const level = cs.length && s1.found && s1.how === 'name' ? 'full' : cs.length || s1.found ? 'partly' : 'none';
    if (level === 'full') full += 1;
    const line = [
      `${kinds.join('+') || '?'} ${draws.join(',') || '?'}`,
      def0.length > 1 ? `x${def0.length}` : !def0.length && cs.length ? `(only in ${[...new Set(cs.map((c) => c.run))].join(',')})` : '',
      motion + (anim.length ? `; anim ${anim.join(',')}` : ''),
      `roles ${roles.join(',') || '-'}${code ? '+code' : ''}`,
      extra.join(','),
      s1.comment ? `"${s1.comment}"` : '',
    ].filter(Boolean).join(' | ');
    eff.parts[part] = { line, kind: kinds, draw: draws, flags: extra, motion, anim, roles, code, layers: def0.length, comment: s1.comment || null, srcLine: s1.line ?? null, level };
    for (const c of use) {
      const key = c.def ? `shape:${shapeNames.get(c.def) ?? c.def.name}` : c.kind === 'sprites' && typeof c.spec.sprite === 'string' ? `sprite:${c.spec.sprite}` : null;
      if (!key) continue;
      if (!drawKey.has(key)) drawKey.set(key, new Set());
      drawKey.get(key).add(part);
    }
  }
  for (const [key, set] of drawKey) {
    if (set.size < 2) continue;
    (key.startsWith('shape:') ? eff.sameShape : eff.sameSprite).push({ by: key.slice(key.indexOf(':') + 1), parts: [...set] });
  }
  eff.level = !names.length ? 'none' : full === names.length && !eff.errors.length ? 'full' : 'partly';
  return eff;
}

// ---------------------------------------------------------------- objects off: what is left

const NOTHING_LEFT = 0.05;
const PLENTY_LEFT = 0.5;
const MARK = 20;
const VERT = 12;
/** Visual weight of one frame: on-screen area times alpha (an upper bound for shapes). Lights are counted, not weighed. */
function weigh(f, extent) {
  const m = f.marks;
  let total = 0;
  for (let i = 0; i < f.markCount; i += 1) {
    const o = i * MARK;
    total += Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * Math.hypot(m[o + 8], m[o + 9], m[o + 10]) * 4 * Math.max(0, m[o + 15]);
  }
  const v = f.verts;
  for (const it of f.items) {
    if (it.kind === 'shape') {
      total += it.screen ? (2 * extent) ** 2 * Math.max(0, it.t[3]) : Math.hypot(...it.u) * Math.hypot(...it.v) * 4 * Math.max(0, it.t[3]);
    } else if (it.kind === 'text') {
      total += Math.hypot(...it.u) * Math.hypot(...it.v) * 4 * Math.max(0, it.rgba[3]);
    } else if (it.kind === 'ribbon') {
      for (let k = it.first; k + 3 < it.first + it.count; k += 2) {
        const p = (j) => [v[j * VERT], v[j * VERT + 1]];
        const [a, b, c, d] = [p(k), p(k + 1), p(k + 2), p(k + 3)];
        const area = Math.abs((d[0] - a[0]) * (c[1] - b[1]) - (d[1] - a[1]) * (c[0] - b[0])) / 2;
        const alpha = (v[k * VERT + 11] + v[(k + 1) * VERT + 11] + v[(k + 2) * VERT + 11] + v[(k + 3) * VERT + 11]) / 4;
        total += area * Math.max(0, alpha);
      }
    }
  }
  return total;
}

/** Plays the effect over `samples` times of its standard run; per sample: counts, weight and the frame digest. */
export async function sampleRun(def, { root = ROOT, style = {}, samples = 12, lights = true, theme } = {}) {
  const { behave, THEMES } = await loadEngine(root);
  const s = behave.stage(def, { style, lights, seed: 1, ...(theme ? { theme: THEMES.find((t) => t.id === theme) } : {}) });
  const extent = def.extent ?? 1;
  return behave.sampleTimes(def, samples).map((t) => {
    const f = behave.seek(s, def, t);
    return { items: f.items.length, marks: f.markCount, verts: f.vertCount, lights: f.lights.length, w: weigh(f, extent), dig: behave.digest(f) };
  });
}

/** Digests at `samples` times in every theme: equal lists mean the effect draws exactly the same. */
export async function digests(def, { root = ROOT, samples = 12, style = {} } = {}) {
  const { THEMES } = await loadEngine(root);
  const out = {};
  for (const t of THEMES) out[t.id] = (await sampleRun(def, { root, samples, style, theme: t.id })).map((r) => r.dig);
  return out;
}

const sum = (rows, k) => rows.reduce((x, r) => x + r[k], 0);
const r3 = (x) => +x.toFixed(3);
/**
 * The effect played as it is and with `objects` off (parts: { <name>: { off: true } }), in neon, seed 1.
 * Returns { share: { weight, items, marks, verts }, samplesDrawing: { base, off }, samplesChanged, flags[] }; flags:
 * 'nothing-left' (nothing drawn, or weight < 5% with no particles or ribbons left), 'little-left' (weight < 5% but
 * particles or ribbons left), 'plenty-left' (weight >= 50% and drawing in at least half the samples),
 * 'nothing-removed' (no sample changed).
 */
export async function bareCheck(def, objects, { root = ROOT, samples = 12, offStyle } = {}) {
  const res = { objects: [...objects], flags: [] };
  const base = await sampleRun(def, { root, samples });
  res.base = { items: sum(base, 'items'), marks: sum(base, 'marks'), verts: sum(base, 'verts'), weight: r3(sum(base, 'w')) };
  if (!objects.length) { res.flags.push('no-objects'); return res; }
  const style = offStyle ?? { parts: Object.fromEntries(objects.map((o) => [o, { off: true }])) };
  const off = await sampleRun(def, { root, samples, style });
  res.off = { items: sum(off, 'items'), marks: sum(off, 'marks'), verts: sum(off, 'verts'), weight: r3(sum(off, 'w')) };
  const share = (k) => (res.base[k] > 0 ? r3(res.off[k] / res.base[k]) : null);
  res.share = { weight: share('weight'), items: share('items'), marks: share('marks'), verts: share('verts') };
  res.samplesDrawing = { base: base.filter((r) => r.items + r.marks + r.verts > 0).length, off: off.filter((r) => r.items + r.marks + r.verts > 0).length };
  res.samplesChanged = off.filter((r, i) => r.dig !== base[i].dig).length;
  const left = res.share.weight ?? 0;
  const loose = res.off.marks + res.off.verts;
  const nothingLeft = res.off.items + loose === 0 || (left < NOTHING_LEFT && loose === 0);
  if (nothingLeft) res.flags.push('nothing-left');
  else if (left < NOTHING_LEFT) res.flags.push('little-left');
  else if (left >= PLENTY_LEFT && res.samplesDrawing.off >= Math.ceil(res.samplesDrawing.base / 2)) res.flags.push('plenty-left');
  if (res.samplesChanged === 0) res.flags.push('nothing-removed');
  return res;
}

// ---------------------------------------------------------------- the rules a tags record keeps

/** Layer kinds that draw effect matter, never an object (unless a strong judge says so). */
export const MATTER_LAYERS = new Set(['sprites', 'sim', 'trail']);
/** Kinds whose own moving pieces are their matter: a moving shape tagged as an object in one of these is doubtful. */
export const MATTER_KINDS = new Set(['spray', 'debris', 'motes', 'grains', 'drops', 'bubbles', 'flock', 'vapour', 'trail', 'orbit', 'vortex', 'growth', 'cord', 'strips']);
const STRONG = /^(audit|critic|user):/;

/** bare from a judge's answer and the draw check: 'y', 'c' (a person should look) or 'n'. */
export function bareGrade(said, check) {
  const s = said === true || said === 'y' ? 'y' : said === false || said === 'n' ? 'n' : said === 'c' ? 'c' : 'c';
  const f = new Set(check?.flags ?? []);
  if (f.has('no-objects')) return 'y';
  if (f.has('nothing-left')) return 'n';
  if (f.has('little-left')) return 'c';
  if (s === 'n' && f.has('plenty-left')) return 'c';
  return s;
}

/**
 * Applies the object rules to one judged answer, by code. `answer` = { objects, by }; `ev` = partEvidence().
 * Returns { objects, fixes[], flags[] }:
 *  - an object that is not a real part is dropped (fix);
 *  - a part drawn only by sprites, sims or trails is effect matter, dropped (fix), unless a strong judge named it;
 *  - a moving part drawn by an effect-specific shape that also draws parts not tagged as objects is flagged;
 *  - a moving shape part tagged as an object in a kind whose moving pieces are its matter is flagged;
 *  - a part drawn only by the basic shapes (glow, disc, ring...) is flagged: never an object by itself.
 */
export function objectRules(answer, ev, { kind } = {}) {
  const fixes = [];
  const flags = [];
  const strong = STRONG.test(answer.by ?? '');
  const out = [];
  for (const o of new Set(answer.objects ?? [])) {
    const p = ev.parts[o];
    if (!p) { fixes.push(`dropped ${o}: not a part`); continue; }
    if (!strong && p.kind.length && p.kind.every((k) => MATTER_LAYERS.has(k))) { fixes.push(`dropped ${o}: drawn by ${p.kind.join('+')}, effect matter`); continue; }
    out.push(o);
  }
  const obj = new Set(out);
  for (const g of ev.sameShape) {
    if (g.by.startsWith('basic#')) continue;
    const inn = g.parts.filter((p) => obj.has(p));
    if (!inn.length || inn.length === g.parts.length) continue;
    for (const p of inn) if (ev.parts[p].motion.startsWith('moves')) flags.push(`split-shape:${p}:${g.by}`);
  }
  for (const o of out) {
    const p = ev.parts[o];
    if (MATTER_KINDS.has(kind) && (p.kind.includes('shape') || p.kind.includes('ribbon')) && p.motion.startsWith('moves')) flags.push(`moving-matter:${o}`);
    if (p.draw.length && p.draw.every((d) => String(d).startsWith('basic#'))) flags.push(`basic-shape:${o}`);
  }
  return { objects: out, fixes, flags };
}

/** A kind answer split into kind and words: 'other:radial blast' -> { kind: 'other', words: 'radial blast' }. */
export function splitKind(k) {
  if (typeof k !== 'string') return { kind: null, words: null };
  const i = k.indexOf(':');
  return i === -1 ? { kind: k.trim(), words: null } : { kind: k.slice(0, i).trim(), words: k.slice(i + 1).trim() || null };
}

/**
 * A tags record from a judged answer, with the rules applied by code and the objects-off draw check run on the
 * effect as it is now. `answer` = { id, kind, kind2?, objects[], bare (true|false|'y'|'c'|'n'), cats: { y[], c[] }
 * | category, idCat?, note?, themes? }.
 */
export async function makeRecord(answer, { root = ROOT, by, at = new Date().toISOString(), prev = null, kinds = kindIds(root) } = {}) {
  const id = answer.id;
  const file = effectFile(id);
  const src = readFileSync(join(root, file), 'utf8');
  const hash = sha256(src);
  const def = await loadDef(id, root);
  const ev = await partEvidence(id, { root, def, src });
  const flags = [];
  const fixes = [];
  let { kind, words } = splitKind(answer.kind);
  // A one-off is 'other' with its words ('other:radial blast'); an unknown kind becomes one, flagged.
  if (!isTagKind(kind, kinds)) { flags.push(`unknown-kind:${answer.kind}`); words = answer.kind ?? null; kind = 'other'; }
  let kind2 = answer.kind2 ? splitKind(answer.kind2).kind : null;
  if (kind2 && (!isKind(kind2, kinds) || kind2 === kind)) { fixes.push(`dropped kind2 ${answer.kind2}`); kind2 = null; }
  const ruled = objectRules({ objects: answer.objects ?? [], by }, ev, { kind });
  fixes.push(...ruled.fixes);
  flags.push(...ruled.flags);
  const check = await bareCheck(def, ruled.objects, { root });
  if (check.flags.includes('nothing-removed')) flags.push('nothing-removed');
  const bare = bareGrade(answer.bare, check);
  const said = answer.bare === true ? 'y' : answer.bare === false ? 'n' : answer.bare;
  if (bare !== said && ruled.objects.length) fixes.push(`bare ${said} -> ${bare}: ${check.flags.filter((f) => f !== 'nothing-removed').join(',') || 'draw check'}`);
  const cats = answer.cats ?? { y: [answer.category].filter(Boolean), c: answer.idCat && answer.idCat !== answer.category ? [answer.idCat] : [] };
  const known = new Set(categories(root));
  for (const c of [...cats.y, ...cats.c]) if (!known.has(c)) flags.push(`unknown-category:${c}`);
  const passes = (prev && prev.src?.[file] === hash ? prev.passes ?? 1 : 0) + 1;
  const themes = answer.themes ?? (prev && prev.src?.[file] === hash ? prev.themes : undefined);
  const record = {
    v: 1, id, src: { [file]: hash }, kind, kind2, objects: ruled.objects, bare,
    cats: { y: [...new Set(cats.y)], c: [...new Set(cats.c)].filter((c) => !cats.y.includes(c)) },
    ...(themes ? { themes } : {}),
    by, at, passes,
    ...(answer.note ? { note: String(answer.note).slice(0, 160) } : {}),
    ...(words ? { kindWords: words } : {}),
    ...(fixes.length ? { fixes } : {}),
    flags,
  };
  return { record, evidence: ev, check };
}

/**
 * What is wrong with a tags record against the effect as it is now (empty when nothing): file hash, kind, real part
 * names, bare, categories, themes. `parts` defaults to the evidence part names.
 */
export function recordProblems(rec, { root = ROOT, parts, kinds = kindIds(root), cats = categories(root) } = {}) {
  const errs = [];
  if (!rec || typeof rec !== 'object') return ['no record'];
  if (rec.v !== 1) errs.push('v is not 1');
  if (!isEffectId(rec.id)) errs.push(`bad id ${rec.id}`);
  const file = effectFile(rec.id ?? '');
  if (!existsSync(join(root, file))) errs.push(`no effect file ${file}`);
  else if (rec.src?.[file] !== fileHash(root, file)) errs.push(`stale: ${file} changed since it was tagged`);
  if (!isTagKind(rec.kind, kinds)) errs.push(`unknown kind ${rec.kind}`);
  if (rec.kind === 'other' && !rec.kindWords) errs.push('kind other needs kindWords');
  if (rec.kind2 !== null && rec.kind2 !== undefined && !isKind(rec.kind2, kinds)) errs.push(`unknown kind2 ${rec.kind2}`);
  if (!Array.isArray(rec.objects)) errs.push('objects is not a list');
  else if (parts) for (const o of rec.objects) if (!parts.includes(o)) errs.push(`object ${o} is not a part`);
  if (!['y', 'c', 'n'].includes(rec.bare)) errs.push(`bare ${rec.bare} is not y, c or n`);
  const known = new Set(cats);
  if (!rec.cats || !Array.isArray(rec.cats.y) || !Array.isArray(rec.cats.c)) errs.push('cats needs y and c lists');
  else for (const c of [...rec.cats.y, ...rec.cats.c]) if (!known.has(c)) errs.push(`unknown category ${c}`);
  if (rec.themes) for (const [t, g] of Object.entries(rec.themes)) if (!['neon', 'toon', 'pixel'].includes(t) || !['y', 'c', 'n'].includes(g)) errs.push(`bad theme grade ${t}:${g}`);
  if (typeof rec.by !== 'string' || !/^[a-z]+:\S+$/.test(rec.by)) errs.push(`by ${rec.by} is not <judge>:<name>`);
  return errs;
}

/** A tags record's state against the effect now: 'missing', 'stale', 'flagged' or 'ok'. */
export function recordState(id, root = ROOT) {
  const rec = readJsonOr(join(root, tagsFile(id)));
  if (!rec) return 'missing';
  const file = effectFile(id);
  if (!existsSync(join(root, file)) || rec.src?.[file] !== fileHash(root, file)) return 'stale';
  return rec.flags?.length ? 'flagged' : 'ok';
}

// ---------------------------------------------------------------- the work queue's state, read only

/** Every job of a type the queue knows (its jobs folder holds a job in any state): [{ id, in }]. ctx is the queue's. */
export function existingJobs(ctx, type) {
  const dir = ctx?.paths?.dir?.('jobs', type) ?? (ctx?.state ? join(ctx.state, 'jobs', type) : null);
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const j = readJsonOr(join(dir, f));
    return { id: j?.id ?? f.slice(0, -5), in: j?.in ?? null };
  });
}
