#!/usr/bin/env node
// The picture-change alarm: what every effect draws, as one short fingerprint per effect, made without a browser.
//
//   node tools/digest.mjs make [--out file] [--only id,id]   write one digest line per effect (default: print them)
//   node tools/digest.mjs compare <file> [--only id,id]      list the effects whose drawn output differs from <file>
//   node tools/digest.mjs diff <git ref> [--only id,id]      the same against another commit (a temporary export)
//
// Each effect is played by the core, as a game would, at 12 sample times of its standard run, in each of the three
// themes, seed 1; when its record lists object parts, once more with those parts off. A frame's fingerprint covers
// every particle, ribbon vertex, shape, text and light it would draw. A line reads:
//   <id> <all> neon=<h> toon=<h> pixel=<h> [off=<h>]        or    <id> error=<h>  (it threw)
// compare and diff exit 1 when anything differs, 0 when nothing does.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
export const SAMPLES = 12;
export const THEME_IDS = ['neon', 'toon', 'pixel'];
export const EXPORT_DIRS = ['core', 'render', 'shapes', 'blocks', 'paths', 'sheets', 'themes', 'elements', 'events', 'effects'];
const HEADER = `# openvfx digest v1 samples=${SAMPLES} seed=1 themes=${THEME_IDS.join(',')}`;
const MARK = 20;
const VERT = 12;

const short = (h) => h.slice(0, 16);
const f32 = (array, count) => Buffer.from(array.buffer, array.byteOffset, count * 4);

/** A fingerprint of everything a frame would draw. */
export function frameDigest(frame, h = createHash('sha1')) {
  h.update(f32(frame.marks, frame.markCount * MARK));
  h.update(f32(frame.verts, frame.vertCount * VERT));
  for (const item of frame.items) {
    if (item.kind === 'shape') {
      h.update(`s:${item.def.name}:${item.screen}:${item.add}:${item.aspect}:${item.anchor?.join(',') ?? ''}`);
      h.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.t]).buffer));
      h.update(f32(item.p, item.p.length));
      h.update(f32(item.c, item.c.length));
    } else if (item.kind === 'field') {
      h.update(`field:${item.count}`);
      h.update(f32(item.data, item.data.length));
    } else if (item.kind === 'mesh') {
      h.update(`mesh:${item.geometry}:${item.colors}:${item.alpha}:${item.add}:${item.rim}:${item.erode}:${item.age}:${item.seed}:${item.firstLight}:${item.lightCount}`);
      h.update(f32(item.instances, item.instances.length));
    } else if (item.kind === 'text') {
      h.update(`t:${item.text}:${item.family}:${item.weight}:${item.outline}`);
      h.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.rgba]).buffer));
    } else h.update(`${item.kind}:${item.first}:${item.count}`);
  }
  for (const l of frame.lights ?? []) h.update(`l:${l.x},${l.y},${l.z},${l.r},${l.g},${l.b},${l.intensity},${l.radius}`);
  return h;
}

const cyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/** Play one effect in one theme and fingerprint its 12 samples (the standard run of tools/lib/behave.mjs). */
export function runDigest(createVfx, def, theme, style = {}) {
  const vfx = createVfx({ theme, element: null, effects: [def], seed: 7, unit: 1, yDown: false, density: 1, reducedMotion: false, flashSafe: true, backdrop: 'dark', sceneImage: false, lights: true, on: { warn() {} } });
  const handle = vfx.play(def, { ...style, x: 0, y: 0, seed: 1, intensity: 1, params: {}, text: '+25' });
  const stopAt = cyclic(def) ? Math.max(def.duration * 2, 1.2) : Infinity;
  const total = cyclic(def) ? stopAt + (def.release ?? 0.3) : def.duration;
  const h = createHash('sha1');
  let stopped = false;
  for (let i = 0; i < SAMPLES; i += 1) {
    const t = 0.004 + ((total - 0.012) * i) / (SAMPLES - 1);
    if (t >= stopAt && !stopped) { vfx.setTime(stopAt); handle.stop(); stopped = true; }
    vfx.setTime(t);
    frameDigest(vfx.frame(), h);
  }
  return short(h.digest('hex'));
}

/** The object parts each effect's record lists: registry/index.json `objects`, else registry/tags/<id>.json. */
export function objectLists(root = ROOT) {
  const out = new Map();
  try {
    for (const e of JSON.parse(readFileSync(join(root, 'registry', 'index.json'), 'utf8')).effects) if (e.objects?.length) out.set(e.id, e.objects);
  } catch {}
  const dir = join(root, 'registry', 'tags');
  if (existsSync(dir)) {
    for (const n of readdirSync(dir)) {
      const id = n.slice(0, -5);
      if (!n.endsWith('.json') || out.has(id)) continue;
      try { const t = JSON.parse(readFileSync(join(dir, n), 'utf8')); if (t.objects?.length) out.set(id, t.objects); } catch {}
    }
  }
  return out;
}

/** Effect ids in a tree, from its effect files. */
export function effectIds(root) {
  const ids = [];
  const dir = join(root, 'effects');
  for (const c of readdirSync(dir, { withFileTypes: true })) {
    if (!c.isDirectory()) continue;
    for (const n of readdirSync(join(dir, c.name))) if (n.endsWith('.ts') && !n.endsWith('.test.ts')) ids.push(`${c.name}.${n.slice(0, -3)}`);
  }
  return ids.sort();
}

/**
 * Digest every effect of the tree at `tree` (a checkout or an export). `objects` maps id -> object part names.
 * Returns Map<id, line>.
 */
export async function makeDigests(tree, { objects = new Map(), only = null } = {}) {
  const url = (p) => pathToFileURL(join(tree, p)).href;
  const { createVfx } = await import(url('core/index.ts'));
  const { THEMES } = await import(url('themes/index.ts'));
  const themes = THEME_IDS.map((id) => THEMES.find((t) => t.id === id));
  const lines = new Map();
  for (const id of effectIds(tree)) {
    if (only && !only.has(id)) continue;
    const [cat, name] = id.split('.');
    try {
      const def = (await import(url(`effects/${cat}/${name}.ts`))).default;
      const parts = themes.map((theme, i) => `${THEME_IDS[i]}=${runDigest(createVfx, def, theme)}`);
      const obj = objects.get(id);
      if (obj?.length) parts.push(`off=${runDigest(createVfx, def, themes[0], { parts: Object.fromEntries(obj.map((o) => [o, { off: true }])) })}`);
      lines.set(id, `${id} ${short(createHash('sha1').update(parts.join(' ')).digest('hex'))} ${parts.join(' ')}`);
    } catch (error) {
      lines.set(id, `${id} error=${short(createHash('sha1').update(String(error?.message ?? error).split('\n')[0]).digest('hex'))}`);
    }
  }
  return lines;
}

export const digestText = (lines) => `${HEADER}\n${[...lines.values()].join('\n')}\n`;

export function parseDigests(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    out.set(line.slice(0, line.indexOf(' ')), line);
  }
  return out;
}

/** What differs between two digest maps: [{ id, how }] where how is changed (with the parts), added or removed. */
export function compareDigests(before, after, only = null) {
  const out = [];
  const fields = (line) => Object.fromEntries(line.split(' ').slice(1).filter((x) => x.includes('=')).map((x) => x.split('=')));
  for (const [id, line] of after) {
    if (only && !only.has(id)) continue;
    const old = before.get(id);
    if (old === undefined) out.push({ id, how: 'added' });
    else if (old !== line) {
      const a = fields(old), b = fields(line);
      const which = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);
      out.push({ id, how: `changed (${which.join(', ')})` });
    }
  }
  for (const id of before.keys()) if (!after.has(id) && (!only || only.has(id))) out.push({ id, how: 'removed' });
  return out.sort((x, y) => (x.id < y.id ? -1 : 1));
}

/** Export a commit's drawing sources into a temporary folder; returns its path (remove it when done). */
export function exportRef(ref, root = ROOT) {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-digest-'));
  const tar = join(dir, 'tree.tar');
  const present = EXPORT_DIRS.filter((d) => { try { execFileSync('git', ['-C', root, 'cat-file', '-e', `${ref}:${d}`], { stdio: 'ignore' }); return true; } catch { return false; } });
  execFileSync('git', ['-C', root, 'archive', '--format=tar', '-o', tar, ref, ...present], { stdio: ['ignore', 'ignore', 'pipe'] });
  execFileSync('tar', ['-xf', 'tree.tar'], { cwd: dir, stdio: ['ignore', 'ignore', 'pipe'] });
  rmSync(tar, { force: true });
  // The export is ESM like the checkout: the package file says so.
  if (existsSync(join(root, 'package.json'))) cpSync(join(root, 'package.json'), join(dir, 'package.json'));
  return dir;
}

/** Digest the current tree and the tree at `ref`; returns { changed, seconds, count }. */
export async function diffRef(ref, { root = ROOT, only = null } = {}) {
  const t0 = performance.now();
  const objects = objectLists(root);
  const now = await makeDigests(root, { objects, only });
  const dir = exportRef(ref, root);
  try {
    const then = await makeDigests(dir, { objects, only });
    return { changed: compareDigests(then, now, only), seconds: (performance.now() - t0) / 1000, count: now.size };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

async function main(argv) {
  const [cmd, arg] = argv;
  const flag = (n) => { const i = argv.indexOf(n); return i === -1 ? null : argv[i + 1]; };
  const only = flag('--only') ? new Set(flag('--only').split(',')) : null;
  const t0 = performance.now();
  const secs = () => ((performance.now() - t0) / 1000).toFixed(1);
  if (cmd === 'make') {
    const lines = await makeDigests(ROOT, { objects: objectLists(ROOT), only });
    const out = flag('--out');
    if (out) {
      writeFileSync(resolve(out), digestText(lines));
      const errors = [...lines.values()].filter((l) => l.includes(' error=')).length;
      console.log(`${lines.size} effects digested (${errors} threw) in ${secs()} s -> ${out}`);
    } else process.stdout.write(digestText(lines));
    return 0;
  }
  if (cmd === 'compare' && arg) {
    const before = parseDigests(readFileSync(resolve(arg), 'utf8'));
    const now = await makeDigests(ROOT, { objects: objectLists(ROOT), only });
    const changed = compareDigests(before, now, only);
    for (const c of changed) console.log(`${c.id} ${c.how}`);
    console.log(`${now.size} effects, ${changed.length} differ from ${arg}; ${secs()} s`);
    return changed.length ? 1 : 0;
  }
  if (cmd === 'diff' && arg) {
    const r = await diffRef(arg, { only });
    for (const c of r.changed) console.log(`${c.id} ${c.how}`);
    console.log(`${r.count} effects, ${r.changed.length} draw differently from ${arg}; ${r.seconds.toFixed(1)} s`);
    return r.changed.length ? 1 : 0;
  }
  console.error('usage: node tools/digest.mjs make [--out file] | compare <file> | diff <git ref>   [--only id,id]');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
