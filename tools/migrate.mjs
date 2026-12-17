#!/usr/bin/env node
// One-pass migration of one effect: write its kind and objects into its definition, and optionally correct its
// category or fix the disc centre dot. Edits only that effect's file and its own records.
//   node tools/migrate.mjs <id> [--kind k] [--objects a,b | --objects -] [--category c] [--fix disc-hole]
//                                [--published <sitemap.xml>]... [--by <name>] [--write] [--json] [--root <library root>]
//   node tools/migrate.mjs auto --agent <name> --slot <n> [--limit k] [--work dir]
//                                the clean migrations (automigrate jobs), one after another in one slot, no model
// Without --kind/--objects the values come from registry/tags/<id>.json. Without --write nothing is written: the
// tool prints what it would change and proves it, the same way.
// - kind, objects (and aliases) go right after `category` in the definition, by a syntax-aware edit; a second run
//   changes nothing.
// - Proof: the effect is played before and after the edit at 12 sample times in every theme, objects on. Equal frame
//   digests: "drawn output unchanged". Only --fix disc-hole may change them, and is then reported as "drawn output
//   changed"; any other difference is a failure (exit 1) and nothing is written.
// - --fix disc-hole: every `disc` layer built with hole 0 (written or left at its default) gets `hole: -1`, which
//   draws a plain disc without the edge at its centre (shapes/basic.ts: d = max(r - radius, hole - r)).
// - --category c: moves the file to effects/<c>/<name>.ts, rewrites id and category, adds the old id to aliases and
//   moves registry/gate|review|tags/<old id>.json. Refused when the old id is published (registry/pages.lock.json,
//   or the sitemap files given with --published; with neither the move is refused) or the new id exists.
// - With --write, the tags record is brought up to date with what was written (its file hash, kind, objects).
// Exit 0 done (or would be done), 1 refused or the proof failed, 2 usage.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import ts from 'typescript';
import { writeEffectIndex } from './lib/effects.mjs';
import {
  ROOT, bareCheck, bareGrade, digests, effectFile, fileHash, isEffectId, isKind, kindIds, loadDefFromSource, loadEngine, partEvidence, readJsonOr,
  recording, recordText, sha256, tagsFile,
} from './lib/evidence.mjs';

// ---------------------------------------------------------------- syntax-aware edits (pure)

const parse = (src) => ts.createSourceFile('effect.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const propName = (p) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null);
const prop = (obj, name) => obj.properties.find((p) => ts.isPropertyAssignment(p) && propName(p) === name) ?? null;
const lit = (v) => (Array.isArray(v) ? `[${v.map(lit).join(', ')}]` : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);

/** The object literal given to defineEffect: the default export's, else the first in the file. */
export function definitionObject(sf) {
  let found = null;
  const visit = (n) => {
    if (found) return;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'defineEffect' && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) { found = n.arguments[0]; return; }
    ts.forEachChild(n, visit);
  };
  for (const st of sf.statements) if (ts.isExportAssignment(st)) visit(st);
  if (!found) visit(sf);
  return found;
}

const splice = (src, edits) => {
  let out = src;
  for (const e of [...edits].sort((a, b) => b.at - a.at || b.end - a.end)) out = out.slice(0, e.at) + e.text + out.slice(e.end ?? e.at);
  return out;
};

/** The definition's current kind, objects, aliases, id and category, as values (null when absent or not literal). */
/**
 * The definition's variants: { names, bodies, outside } where names are the variant names in order, bodies maps each
 * name to its text, and outside is the rest of the file without the variants block and without the kind, objects and
 * aliases fields a migration writes, and without whitespace or commas (equal outsides: only the variants changed,
 * and perhaps the migrated fields). Null when there is no definition or variants is not written as an object literal.
 */
export function readVariants(src) {
  const obj = definitionObject(parse(src));
  if (!obj) return null;
  const squeeze = (t) => t.replace(/[\s,]+/g, '');
  const cut = ['kind', 'objects', 'aliases'].map((name) => prop(obj, name)).filter(Boolean);
  const without = (extra) => {
    let text = src;
    for (const q of [...cut, ...extra].sort((x, y) => y.getStart() - x.getStart())) text = text.slice(0, q.getStart()) + text.slice(q.getEnd());
    return squeeze(text);
  };
  const p = prop(obj, 'variants');
  if (!p) return { names: [], bodies: {}, outside: without([]) };
  if (!ts.isObjectLiteralExpression(p.initializer)) return null;
  const names = [];
  const bodies = {};
  for (const v of p.initializer.properties) {
    const name = propName(v);
    if (!name) return null;
    names.push(name);
    bodies[name] = squeeze(v.getText());
  }
  return { names, bodies, outside: without([p]) };
}

/** True once an effect file has been through migration: it declares its objects (an empty list for none); a one-off declares no kind. */
export function isMigrated(src) {
  const f = readFields(src);
  return Boolean(f && (f.kind !== undefined || f.objects !== undefined));
}

export function readFields(src) {
  const obj = definitionObject(parse(src));
  if (!obj) return null;
  const val = (name) => {
    const p = prop(obj, name);
    if (!p) return undefined;
    const i = p.initializer;
    if (ts.isStringLiteralLike(i)) return i.text;
    if (ts.isArrayLiteralExpression(i) && i.elements.every((e) => ts.isStringLiteralLike(e))) return i.elements.map((e) => e.text);
    return null;
  };
  return { id: val('id'), category: val('category'), kind: val('kind'), objects: val('objects'), aliases: val('aliases') };
}

/**
 * Sets id, category, kind, objects and aliases in the definition (each only when given). New fields go right after
 * `category`, one per line when `category` has its own line. Returns { src, changed: [field] }; unchanged text when
 * every value is already there.
 */
export function setFields(src, values) {
  const sf = parse(src);
  const obj = definitionObject(sf);
  if (!obj) throw new Error('no defineEffect({...}) definition found');
  const cat = prop(obj, 'category');
  if (!cat) throw new Error('the definition has no category');
  const edits = [];
  const changed = [];
  const insert = [];
  for (const name of ['id', 'category', 'kind', 'objects', 'aliases']) {
    if (values[name] === undefined) continue;
    const text = lit(values[name]);
    const p = prop(obj, name);
    if (p) {
      if (p.initializer.getText(sf) !== text) { edits.push({ at: p.initializer.getStart(sf), end: p.initializer.end, text }); changed.push(name); }
    } else if (name === 'id' || name === 'category') throw new Error(`the definition has no ${name}`);
    else { insert.push(`${name}: ${text}`); changed.push(name); }
  }
  if (insert.length) {
    const lineStart = src.lastIndexOf('\n', cat.getStart(sf) - 1) + 1;
    const lead = src.slice(lineStart, cat.getStart(sf));
    let at = cat.end;
    const rest = src.slice(at);
    const comma = /^\s*,/.exec(rest);
    let pre = '';
    if (comma) at += comma[0].length; else pre = ',';
    if (/^\s*$/.test(lead)) edits.push({ at, text: pre + insert.map((s) => `\n${lead}${s},`).join('') });
    else edits.push({ at, text: `${pre} ${insert.map((s) => `${s},`).join(' ')}` });
  }
  return { src: splice(src, edits), changed };
}

const offsetOf = (src, line, col) => {
  let at = 0;
  for (let l = 1; l < line; l += 1) at = src.indexOf('\n', at) + 1;
  return at + col - 1;
};
const isZero = (n) => ts.isNumericLiteral(n) && Number(n.text) === 0;

/**
 * Gives `hole: -1` to the `.shape(...)` calls at the given sites ({ line, col }, 1-based, from where the layer was
 * built). Returns { src, fixed: [line], skipped: [{ line, why }] }. Only a hole written as 0 or left out is changed.
 */
export function fixDiscHoles(src, sites) {
  const sf = parse(src);
  const calls = [];
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'shape') calls.push(n);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  const edits = [];
  const fixed = [];
  const skipped = [];
  const done = new Set();
  for (const s of sites) {
    const at = offsetOf(src, s.line, s.col);
    const call = calls.filter((c) => c.getStart(sf) <= at && at <= c.end).sort((a, b) => (b.getStart(sf) - a.getStart(sf)))[0];
    if (!call) { skipped.push({ line: s.line, why: 'no .shape(...) call here (built through a helper?)' }); continue; }
    if (done.has(call)) continue;
    done.add(call);
    const line = sf.getLineAndCharacterOfPosition(call.getStart(sf)).line + 1;
    const arg = call.arguments[1];
    if (!arg || !ts.isObjectLiteralExpression(arg)) { skipped.push({ line, why: 'its spec is not written in place' }); continue; }
    const p = prop(arg, 'p');
    if (!p) {
      if (arg.properties.some((q) => ts.isSpreadAssignment(q))) { skipped.push({ line, why: 'its spec spreads another object that may hold p' }); continue; }
      const last = arg.properties.at(-1);
      edits.push(last ? { at: last.end, text: ', p: { hole: -1 }' } : { at: arg.getStart(sf) + 1, end: arg.end - 1, text: ' p: { hole: -1 } ' });
    } else if (ts.isObjectLiteralExpression(p.initializer)) {
      const o = p.initializer;
      const hole = prop(o, 'hole');
      if (hole) {
        if (!isZero(hole.initializer)) { skipped.push({ line, why: `hole is ${hole.initializer.getText(sf)}, not 0` }); continue; }
        edits.push({ at: hole.initializer.getStart(sf), end: hole.initializer.end, text: '-1' });
      } else {
        const last = o.properties.at(-1);
        edits.push(last ? { at: last.end, text: ', hole: -1' } : { at: o.getStart(sf), end: o.end, text: '{ hole: -1 }' });
      }
    } else {
      edits.push({ at: p.initializer.getStart(sf), end: p.initializer.end, text: `{ ...${p.initializer.getText(sf)}, hole: -1 }` });
    }
    fixed.push(line);
  }
  return { src: splice(src, edits), fixed, skipped };
}

// ---------------------------------------------------------------- what the effect builds (runtime)

const US = [0, 0.25, 0.5, 0.75, 1];
/** Where a disc is built with hole 0, in every theme, normal and reduced, and with each variant's params. */
export async function discSites(def, url, { root = ROOT } = {}) {
  const { behave, THEMES } = await loadEngine(root);
  const { disc } = await import(pathToFileURL(join(root, 'shapes', 'basic.ts')).href);
  const sites = new Map();
  const curves = [];
  const runs = [];
  for (const t of THEMES) for (const reduced of [false, true]) runs.push({ theme: t, reduced });
  for (const [, v] of Object.entries(def.variants ?? {})) if (v?.params) runs.push({ params: v.params });
  for (const o of runs) {
    let calls = [];
    try { calls = recording(() => { const s = behave.stage(def, o); behave.seek(s, def, 0.004); }, { stacks: true }); } catch { /* the gate reports a build that throws */ }
    for (const c of calls) {
      if (c.kind !== 'shape' || c.def !== disc) continue;
      const h = c.spec?.p?.hole;
      let zero;
      if (h === undefined || h === 0) zero = true;
      else if (typeof h === 'function') { const v = US.map((u) => { try { return h(u); } catch { return NaN; } }); zero = v.every((x) => x === 0) ? true : v.some((x) => x === 0) ? 'curve' : false; }
      else zero = false;
      if (!zero) continue;
      const frame = (c.stack ?? '').split('\n').find((l) => l.includes(url));
      const m = frame && /:(\d+):(\d+)\)?\s*$/.exec(frame);
      const key = m ? `${m[1]}:${m[2]}` : '?';
      if (zero === 'curve') curves.push(key);
      else if (m) sites.set(key, { line: Number(m[1]), col: Number(m[2]) });
      else sites.set(key, null);
    }
  }
  return { sites: [...sites.values()].filter(Boolean), unknown: [...sites.values()].filter((s) => !s).length, curves: [...new Set(curves)] };
}

// ---------------------------------------------------------------- published ids

/** Ids already published: registry/pages.lock.json when present, else effect pages in the given sitemap files. */
export function publishedIds(root, sitemaps = []) {
  const lock = readJsonOr(join(root, 'registry', 'pages.lock.json'));
  const ids = new Set();
  if (lock) {
    for (const id of lock.effects ?? []) ids.add(id);
    return { ids, from: 'registry/pages.lock.json' };
  }
  if (!sitemaps.length) return { ids: null, from: null };
  for (const f of sitemaps) {
    const text = readFileSync(f, 'utf8');
    if (/<sitemapindex[\s>]/.test(text)) throw new Error(`${f} is a sitemap index: give the sitemap files it lists`);
    for (const m of text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      const p = /\/effects\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/.exec(m[1]);
      if (p && p[1] !== 'page') ids.add(`${p[1]}.${p[2]}`);
    }
  }
  return { ids, from: sitemaps.join(', ') };
}

// ---------------------------------------------------------------- the migration

/**
 * Migrates one effect. opts: { root, kind, objects, category, fix: ['disc-hole'], published: [sitemap], write, by }.
 * Returns a report: { id, newId, ok, refused?, file, newFile, changed: [field], fileChanged, disc, drawn: 'unchanged'
 * | 'changed', samplesChanged, samples, moved: [record], tags, ms }.
 */
export async function migrate(id, opts = {}) {
  const T0 = performance.now();
  const root = resolve(opts.root ?? ROOT);
  const engineRoot = resolve(opts.engineRoot ?? ROOT);
  const file = effectFile(id);
  const rep = { id, newId: id, ok: false, file, newFile: file, changed: [], fileChanged: false, moved: [] };
  const refuse = (why) => { rep.refused = why; rep.ms = Math.round(performance.now() - T0); return rep; };
  if (!existsSync(join(root, file))) return refuse(`no effect file ${file}`);
  const src = readFileSync(join(root, file), 'utf8');
  const home = join(root, file);
  const tags = readJsonOr(join(root, tagsFile(id)));
  // A one-off (kind 'other' in its tags record, or `--kind -`) declares no kind: only its objects are written.
  const asked = opts.kind ?? tags?.kind ?? null;
  const kind = asked === '-' || asked === 'other' ? null : asked;
  const objects = opts.objects ?? tags?.objects;
  if (!objects || (kind === null && opts.kind === undefined && !tags)) return refuse('no kind or objects given and no tags record to read them from');
  if (kind !== null && !isKind(kind, kindIds(engineRoot))) return refuse(`unknown kind ${kind}`);
  const before = await loadDefFromSource(src, home, { root, engineRoot });
  const ev = await partEvidence(id, { root: engineRoot, def: before.def, src });
  const parts = Object.keys(ev.parts);
  const bad = objects.filter((o) => !parts.includes(o));
  if (bad.length) return refuse(`not a part of ${id}: ${bad.join(', ')} (parts: ${parts.join(', ')})`);

  // Category correction.
  const name = id.split('.')[1];
  const values = { ...(kind ? { kind } : {}), objects: [...objects] };
  const current = readFields(src);
  if (opts.category && opts.category !== id.split('.')[0]) {
    const newId = `${opts.category}.${name}`;
    if (!existsSync(join(engineRoot, 'effects', opts.category)) && !existsSync(join(root, 'effects', opts.category))) return refuse(`no category ${opts.category}`);
    if (existsSync(join(root, effectFile(newId)))) return refuse(`${newId} exists`);
    for (const d of ['gate', 'review', 'tags']) if (existsSync(join(root, 'registry', d, `${newId}.json`))) return refuse(`registry/${d}/${newId}.json exists`);
    let pub;
    try { pub = publishedIds(root, opts.published ?? []); } catch (e) { return refuse(e.message); }
    if (!pub.ids) return refuse('cannot tell whether the id is published: no registry/pages.lock.json and no --published sitemap');
    if (pub.ids.has(id)) return refuse(`${id} is published (${pub.from}): its id stays`);
    rep.newId = newId;
    rep.newFile = effectFile(newId);
    values.id = newId;
    values.category = opts.category;
    values.aliases = [...new Set([...(Array.isArray(current?.aliases) ? current.aliases : []), id])];
  }
  // The disc centre dot first: its sites are lines of the file as it is.
  let next = src;
  if (opts.fix?.includes('disc-hole')) {
    const found = await discSites(before.def, before.url, { root: engineRoot });
    const fix = fixDiscHoles(next, found.sites);
    next = fix.src;
    rep.disc = { found: found.sites.length + found.unknown, fixed: fix.fixed, skipped: fix.skipped, curves: found.curves };
  }
  let out;
  try { out = setFields(next, values); } catch (e) { return refuse(e.message); }
  rep.changed = out.changed;
  next = out.src;
  rep.fileChanged = next !== src;

  // The proof: the same frames before and after, objects on, in every theme.
  const after = rep.fileChanged ? await loadDefFromSource(next, join(root, rep.newFile), { root, engineRoot }) : before;
  const a = await digests(before.def, { root: engineRoot });
  const b = rep.fileChanged ? await digests(after.def, { root: engineRoot }) : a;
  let samples = 0;
  let diff = 0;
  for (const t of Object.keys(a)) for (let i = 0; i < a[t].length; i += 1) { samples += 1; if (a[t][i] !== b[t]?.[i]) diff += 1; }
  rep.samples = samples;
  rep.samplesChanged = diff;
  rep.drawn = diff ? 'changed' : 'unchanged';
  if (diff && !opts.fix?.length) { rep.refused = `drawn output changed in ${diff}/${samples} samples without a --fix: nothing written`; rep.ms = Math.round(performance.now() - T0); return rep; }
  if (rep.disc) {
    const again = await discSites(after.def, after.url, { root: engineRoot });
    rep.disc.left = again.sites.length + again.unknown;
  }
  // With objects off, what is left (for the record and the job's acceptance).
  // With objects off, as a game plays it (objects: false) once the file declares them.
  rep.objectsOff = objects.length ? (await bareCheck(after.def, objects, { root: engineRoot, offStyle: { objects: false } })).flags : ['no-objects'];

  // Write.
  if (opts.write) {
    if (rep.fileChanged || rep.newFile !== file) {
      mkdirSync(join(root, 'effects', rep.newId.split('.')[0]), { recursive: true });
      writeFileSync(join(root, rep.newFile), next);
      if (rep.newFile !== file) rmSync(join(root, file));
    }
    if (rep.newId !== id) {
      for (const d of ['gate', 'review', 'tags']) {
        const from = join(root, 'registry', d, `${id}.json`);
        if (!existsSync(from)) continue;
        const r = JSON.parse(readFileSync(from, 'utf8'));
        r.id = rep.newId;
        writeFileSync(join(root, 'registry', d, `${rep.newId}.json`), d === 'tags' ? recordText(r) : `${JSON.stringify(r, null, 2)}\n`);
        renameSync(from, `${from}.moved`);
        rmSync(`${from}.moved`);
        rep.moved.push(`registry/${d}/${id}.json -> registry/${d}/${rep.newId}.json`);
      }
    }
    const tpath = join(root, tagsFile(rep.newId));
    const t = readJsonOr(tpath);
    if (t) {
      const hash = sha256(next);
      const same = (t.kind === 'other' ? null : t.kind ?? null) === kind && JSON.stringify(t.objects) === JSON.stringify(objects);
      const upd = { ...t, src: { [rep.newFile]: hash }, kind: kind ?? 'other', objects: [...objects] };
      if (!same || t.flags?.length) {
        upd.by = `migrate:${opts.by ?? 'agent'}`;
        upd.flags = [];
        if (!same) upd.bare = bareGrade(objects.length ? t.bare : 'y', { flags: rep.objectsOff });
      }
      if (JSON.stringify(upd) !== JSON.stringify(t)) { writeFileSync(tpath, recordText(upd)); rep.tags = 'updated'; } else rep.tags = 'unchanged';
    }
    // A category move or a reused slot can leave a stale import in the generated effect list.
    // The gate bundles only its own inputs, but the queue's description test imports the whole list.
    if (existsSync(join(root, 'effects', 'index.ts'))) writeEffectIndex({ root });
  }
  rep.ok = true;
  rep.ms = Math.round(performance.now() - T0);
  return rep;
}

// ---------------------------------------------------------------- command line

// ---------------------------------------------------------------- the runner for clean migrations

/**
 * Takes `automigrate` jobs through the work queue (claimed as `next` claims, accepted as `done` accepts) and does each
 * with no model: the migration with the job's values, the gate, a review request, a commit on the job branch. A
 * failure saves just the runner's edits and sets the job aside for manual migration. An interrupted or unexpected
 * edit stops the runner with the claim intact. One slot is reused for the whole run. `steps(dir, input, setStep)`
 * replaces the per-effect work (tests).
 * Returns { done, failed, rows: [{ id, seconds, result }] }.
 */
export async function auto({ agent, slot, limit = Infinity, work, cwd = process.cwd(), log = console.log, steps } = {}) {
  const { makeContext } = await import('./work/context.mjs');
  const { next, done, fail } = await import('./work/commands.mjs');
  const { readJson, takeLock } = await import('./work/state.mjs');
  const { currentDefects } = await import('./work/types/migrate.mjs');
  const { execFileSync } = await import('node:child_process');
  const ctx = makeContext({ work, cwd });
  if (!ctx.paths) throw new Error('no work folder: pass --work <dir>, set OPENVFX_WORK, or git config openvfx.work');
  if (!agent || slot == null) throw new Error('automigrate needs --agent <name> --slot <n>');
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 0)) throw new Error('--limit must be a non-negative integer');
  const S = ctx.paths;
  const quiet = async (fn) => {
    const lines = [];
    const keep = console.log;
    console.log = (...a) => lines.push(...a.join(' ').split(/\r?\n/));
    try { return { code: await fn(), lines }; } finally { console.log = keep; }
  };
  const sh = (dir, cmd, ...a) => execFileSync(cmd === 'node' ? process.execPath : cmd, a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  const rows = [];
  const T0 = performance.now();
  while (rows.length < limit) {
    const t0 = performance.now();
    const got = await quiet(() => next(ctx, { agent, slot: String(slot), tier: 'tool', types: 'automigrate', noRegistry: true }));
    if (got.code === 3) break;
    if (got.code !== 0) throw new Error(`next failed: ${got.lines.slice(0, 6).join(' | ')}`);
    const ref = got.lines.find((l) => l.startsWith('JOB '))?.slice(4).trim();
    const id0 = ref?.split('/')[1];
    if (!id0 || ref !== `automigrate/${id0}`) throw new Error(`expected an automigrate job, got ${ref}`);
    const release = takeLock(join(S.locks, 'slots', `${String(slot).toLowerCase()}.lock`), Infinity);
    if (!release) throw new Error(`Slot ${slot} is in use. Check its claim before resuming.`);
    try {
      const j = readJson(S.job('automigrate', id0))?.in;
      if (!isEffectId(j?.id) || id0 !== `auto-${j.id}`) throw new Error(`invalid job input for ${ref}`);
      const own = [effectFile(j.id), `registry/gate/${j.id}.json`, `registry/review/${j.id}.json`, tagsFile(j.id)];
      const claim = () => readJson(S.claim('automigrate', id0));
      const first = claim();
      const dir = first?.dir;
      const git = (...args) => sh(dir, 'git', ...args).trimEnd();
      function changes() {
        const held = claim();
        if (!dir || held?.agent !== agent || held.at !== first.at || held.dir !== dir || held.slot !== String(slot)
            || held.branch !== `work/${ref}` || git('branch', '--show-current') !== held.branch) {
          throw new Error(`Slot ${slot} no longer holds ${ref} for ${agent}. Inspect it before resuming.`);
        }
        const paths = git('status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all').split('\0').filter(Boolean).map((p) => p.slice(3));
        if (paths.some((p) => !own.includes(p))) throw new Error(`Slot ${slot} has edits outside ${ref}. Inspect them before resuming.`);
        return paths;
      }
      // next may return an interrupted job. Its slot may contain another person's unfinished edits.
      if (changes().length) throw new Error(`Slot ${slot} has unfinished edits for ${ref}. Inspect them before resuming.`);
      let step = 'preflight';
      let result = 'accepted';
      try {
        const defects = currentDefects(j, ctx);
        if (defects.length) throw new Error(`manual migration required: ${defects.join(', ')}`);
        const tags = ctx.tags(j.id);
        const file = effectFile(j.id);
        if (!tags || tags.kind !== j.kind || tags.flags?.length || JSON.stringify(tags.objects) !== JSON.stringify(j.objects)
            || tags.src?.[file] !== fileHash(ctx.root, file) || tags.src[file] !== fileHash(dir, file)) {
          throw new Error('the effect or its tags changed since planning');
        }
        if (ctx.readJson(`registry/review/${j.id}.json`)?.verdict === 'approve') throw new Error('the effect has since been approved');
        step = 'migrate';
        if (steps) await steps(dir, j, (s1) => { step = s1; });
        else {
          sh(dir, 'node', 'tools/migrate.mjs', j.id, '--kind', j.kind, '--objects', j.objects.join(',') || '-', '--write', '--by', agent);
          step = 'gate';
          sh(dir, 'node', 'tools/check.mjs', j.id);
          step = 'review request';
          sh(dir, 'node', 'tools/review.mjs', 'request', j.id, '--author', agent);
          step = 'commit';
          changes();
          sh(dir, 'git', 'add', '--', ...own);
          sh(dir, 'git', 'commit', '--quiet', '-m', `Migrate ${j.id}: kind ${j.kind}, objects ${j.objects.join(', ') || 'none'}`, '--', ...own);
        }
        step = 'done';
        const d = await quiet(() => done(ctx, ref, { agent }));
        if (d.code !== 0) throw new Error(d.lines.filter((l) => l.startsWith('- ')).join(' ') || d.lines.join(' '));
      } catch (e) {
        result = `automigrate ${step} failed: ${String(e.stderr || e.stdout || e.message).trim().split('\n').filter(Boolean).slice(-3).join(' / ').slice(0, 400)}`;
        const changed = changes();
        if (changed.length) {
          git('stash', 'push', '--quiet', '--include-untracked', '-m', `Interrupted ${ref}`, '--', ...changed);
          result += ` (edits saved to git stash: Interrupted ${ref})`;
        }
        const back = await quiet(() => fail(ctx, ref, { agent, why: result, permanent: true }));
        if (back.code !== 0) throw new Error(`${result}. Could not give back ${ref}: ${back.lines.join(' ')}`);
      }
      rows.push({ id: j.id, seconds: +((performance.now() - t0) / 1000).toFixed(1), result });
    } finally {
      release();
    }
    const r = rows.at(-1);
    log(`${r.id}  ${r.seconds} s  ${r.result}`);
  }
  const ok = rows.filter((r) => r.result === 'accepted').length;
  log(`${rows.length} effect(s): ${ok} accepted, ${rows.length - ok} given back; ${((performance.now() - T0) / 1000).toFixed(1)} s, ${rows.length ? ((performance.now() - T0) / 1000 / rows.length).toFixed(1) : 0} s each`);
  return { done: ok, failed: rows.length - ok, rows };
}

if (import.meta.main && process.argv[2] === 'auto') {
  // Never turn a mistyped limit, slot or work folder into a run against the default queue.
  let values;
  try {
    ({ values } = parseArgs({ args: process.argv.slice(3), options: {
      agent: { type: 'string' }, slot: { type: 'string' }, limit: { type: 'string' }, work: { type: 'string' },
    } }));
    if (!values.agent || !values.slot || values.work === '') throw new Error('invalid arguments');
    if (values.limit !== undefined && (!/^\d+$/.test(values.limit) || !Number.isSafeInteger(Number(values.limit)))) throw new Error('invalid --limit');
  } catch (e) {
    console.error(`${e.message}\nusage: node tools/migrate.mjs auto --agent <name> --slot <n> [--limit k] [--work dir]`);
    process.exit(2);
  }
  // Not awaited at the top level: the job types import this module, and a pending top-level await would make that
  // import wait on itself.
  auto({ ...values, limit: values.limit === undefined ? Infinity : Number(values.limit) })
    .then((r) => process.exit(r.failed ? 1 : 0), (e) => { console.error(String(e?.stack ?? e)); process.exit(1); });
} else if (import.meta.main) {
  const args = process.argv.slice(2);
  const VALUED = new Set(['--kind', '--objects', '--category', '--fix', '--published', '--root', '--by']);
  const all = (n) => args.flatMap((a, i) => (a === n && args[i + 1] !== undefined ? [args[i + 1]] : []));
  const one = (n) => all(n).at(-1);
  const id = args.find((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]));
  if (!id || !/^[a-z0-9-]+\.[a-z0-9-]+$/.test(id)) { console.error('usage: node tools/migrate.mjs <id> [--kind k] [--objects a,b|-] [--category c] [--fix disc-hole] [--published <sitemap>]... [--write]'); process.exit(2); }
  const fix = all('--fix').flatMap((f) => f.split(','));
  for (const f of fix) if (f !== 'disc-hole') { console.error(`unknown fix ${f}: the one mechanical fix is disc-hole`); process.exit(2); }
  const objArg = one('--objects');
  const rep = await migrate(id, {
    root: one('--root'), kind: one('--kind'), objects: objArg === undefined ? undefined : objArg === '-' || objArg === '' ? [] : objArg.split(','),
    category: one('--category'), fix, published: all('--published').map((p) => resolve(p)), write: args.includes('--write'), by: one('--by'),
  });
  if (args.includes('--json')) console.log(JSON.stringify(rep, null, 1));
  else {
    const verb = args.includes('--write') ? 'changed' : 'would change';
    if (rep.refused && !rep.drawn) console.log(`${id}: REFUSED ${rep.refused}`);
    else {
      console.log(`${id}${rep.newId !== id ? ` -> ${rep.newId}` : ''}: ${rep.fileChanged || rep.newFile !== rep.file ? `${verb} ${rep.newFile}` : `${rep.file} already migrated, nothing to change`}${rep.changed.length ? ` (${rep.changed.join(', ')})` : ''}`);
      if (rep.disc) console.log(`  disc hole 0: ${rep.disc.found} built, fixed at line ${rep.disc.fixed.join(', ') || '-'}, ${rep.disc.left ?? '?'} left${rep.disc.skipped.length ? `; not fixed: ${rep.disc.skipped.map((s) => `line ${s.line} (${s.why})`).join('; ')}` : ''}${rep.disc.curves.length ? `; hole curves touching 0 at ${rep.disc.curves.join(', ')}` : ''}`);
      console.log(`  ${rep.drawn === 'unchanged' ? 'drawn output unchanged' : 'DRAWN OUTPUT CHANGED'}: ${rep.samples - rep.samplesChanged}/${rep.samples} samples equal (12 times x every theme, objects on)`);
      console.log(`  objects off: ${rep.objectsOff?.join(', ') || 'something is left'}`);
      for (const m of rep.moved) console.log(`  moved ${m}`);
      if (rep.tags) console.log(`  tags record ${rep.tags}`);
      if (rep.refused) console.log(`  REFUSED ${rep.refused}`);
      console.log(`  ${rep.ms} ms`);
    }
  }
  process.exit(rep.ok ? 0 : 1);
}
