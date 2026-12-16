// The split keyword index, registry/k/v1/: what finds an effect, a judged link or a compiled candidate by words.
// Built by `node tools/keywords.mjs` (or `node tools/registry.mjs --keywords`), never by the plain registry build, so
// an effect author's build stays fast. A page or a tool reads manifest.json and a few small files per query
// (core/find.ts: findIndexed).
//
//   manifest.json         format, revision, registry revision, counts, priors, kinds, aliases, file hashes
//   m/<revision>.json     a copy of each manifest built, so a game pinned to a revision keeps its answers
//   t/<n>.<hash>.json     bucket n: { key: [number, value, ...] } for the keys whose hash falls in it
//   e/<n>.<hash>.json     effects n*page.. as rows [id, title, timing, duration, needs, elemental, variants, target, q]
//   l/<n>.<hash>.json     links n*page.. as rows [keyword ref, effect numbers, options, title, p, 'j'|'c']
//   x/<g>/<n>.<hash>.json the hashes of a large group's files, when the manifest does not list them
//
// Inputs, each read when it exists:
//   registry/index.json                 the effects with kind, objects, aliases, quality, and the alias table
//   registry/effects/<id>.json          where each effect's objects come from (objectsFrom)
//   catalog/presets/<domain>.json       judged links for catalogue ideas      { v, links: [{ k, e, o, g, j, h }] }
//   keywords/links/<set>.json           judged links for the closed sets (head, cat, cell, kind, element, event, genre)
//   registry/compiled/<domain>.json,    compiled candidates (generated; OPENVFX_COMPILED moves the folder)
//   registry/compiled/sets/<set>.json                                         { v, links: [{ k, e, o, rule, h }] }
//   registry/calibration.json           p per judge and grade, and per compile rule
//   kinds/<kind>.json                   words and lead effect of each kind, the last resort
//   keywords/head.json                  the most-asked terms with their other words
//   keywords/block.json                 terms that are never indexed
//   keywords/i18n/<lang>.json           { v, lang, terms: { term in that language: [english tokens] } }
//   catalog/domains/<domain>.json       idea and family titles (else their ids' words)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { ROOT } from './effects.mjs';
import { compiledDir, isCurrent } from './links.mjs';

/** The folder of the index inside a registry, and its format's folder. */
export const KEYWORD_DIR = 'k/v1';
/** p for a judge's grade or a compile rule that calibration.json does not list yet. */
export const DEFAULT_P = { y: 0.5, c: 0.1, compiled: 0.2 };

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const jsonFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);
const slugWords = (slug) => String(slug ?? '').replace(/[-_./]+/g, ' ').trim();

/** What the search reads of one registry record. */
export function keywordRow(record) {
  return {
    id: record.id, title: record.title, category: record.category, use: record.use, find: record.find, events: record.events,
    parts: (record.parts ?? []).map((p) => (typeof p === 'string' ? p : p.name)), params: Object.keys(record.params ?? {}),
    variants: (record.variants ?? []).map((v) => ({ name: v.name, about: v.about })), timing: record.timing, duration: record.duration,
    needs: record.needs ?? [], elemental: record.elemental === true, target: record.target === true,
    ...(typeof record.quality === 'number' ? { quality: record.quality } : {}),
    ...(Array.isArray(record.aliases) ? { aliases: record.aliases.map(String) } : {}),
    // objects: false is a play option for an effect whose file declares its objects; for one whose objects come from
    // its tags record the index turns it into those parts' off.
    ...(typeof record.bare === 'string' ? { bare: record.bare } : {}),
    ...(Array.isArray(record.objects) && record.objectsFrom === 'tags' ? { objects: record.objects.map(String) } : {}),
  };
}

/** The links of one file: an array, or { v, links: [...] }. */
function linksIn(value) {
  if (Array.isArray(value)) return value;
  if (isObject(value) && Array.isArray(value.links)) return value.links;
  return null;
}

/** Every input file as [name, path]: the name (never a machine path) goes into the inputs hash, the path is read. */
function inputFiles(root, registry) {
  const files = [];
  const one = (rel) => { if (existsSync(join(root, rel))) files.push([rel, join(root, rel)]); };
  const all = (rel) => { for (const f of jsonFiles(join(root, rel))) files.push([`${rel}/${f}`, join(root, rel, f)]); };
  if (existsSync(join(registry, 'index.json'))) files.push(['registry/index.json', join(registry, 'index.json')]);
  all('catalog/presets');
  all('keywords/links');
  const compiled = compiledDir(root);
  for (const f of jsonFiles(compiled)) files.push([`compiled/${f}`, join(compiled, f)]);
  for (const f of jsonFiles(join(compiled, 'sets'))) files.push([`compiled/sets/${f}`, join(compiled, 'sets', f)]);
  one('registry/calibration.json');
  all('kinds');
  one('keywords/head.json');
  one('keywords/block.json');
  all('keywords/i18n');
  return files;
}

/** The words of a keyword reference, and its context words. Unknown kinds of reference give their own words. */
export function refText(ref, ctx) {
  const at = ref.indexOf(':');
  const type = at > 0 ? ref.slice(0, at) : '';
  const rest = at > 0 ? ref.slice(at + 1) : ref;
  const [a, b] = rest.split('/');
  if (type === 'idea') {
    const idea = ctx.domain(a)?.ideas.get(b);
    return idea ? { k: [idea.title], more: [idea.family, idea.domain] } : { k: [slugWords(b)], more: [slugWords(a)] };
  }
  if (type === 'fam') {
    const domain = ctx.domain(a);
    const family = domain?.families.get(b);
    return { k: [family ?? slugWords(b)], more: [domain?.title ?? slugWords(a)] };
  }
  if (type === 'head') {
    const head = ctx.head.get(rest.toLowerCase());
    return { k: [rest, ...(head?.also ?? []), ...(head?.zh ? [head.zh].flat() : [])].map(String), more: [] };
  }
  if (type === 'cell') return { k: [`${slugWords(b)} ${slugWords(a)}`, `${slugWords(a)} ${slugWords(b)}`], more: [] };
  if (type === 'kind') {
    const kind = ctx.kinds.find((k) => k.id === rest);
    return { k: [kind?.title ?? slugWords(rest)], more: kind?.words ?? [] };
  }
  return { k: [slugWords(rest)], more: [] };
}

/**
 * Everything the index is built from, read from `root`: rows, links (judged over compiled), kinds, aliases, blocked
 * terms and priors. Returns { rows, input, themes, registry, counts, warnings }.
 */
export async function readInputs(root = ROOT, registry = join(root, 'registry')) {
  const warnings = [];
  const index = readJson(join(registry, 'index.json'));
  const rows = index.effects.map((entry) => {
    const path = join(registry, 'effects', `${entry.id}.json`);
    return keywordRow(existsSync(path) ? { ...readJson(path), ...entry } : entry);
  });
  const calibration = existsSync(join(root, 'registry', 'calibration.json')) ? readJson(join(root, 'registry', 'calibration.json')) : {};
  const pJudged = (j, g) => calibration?.judges?.[j]?.[g]?.p ?? DEFAULT_P[g] ?? 0;
  const pCompiled = (rule) => calibration?.compiled?.[rule]?.p ?? DEFAULT_P.compiled;
  const priors = {};
  for (const name of ['own', 'kind', 'none']) if (typeof calibration?.[name]?.p === 'number') priors[name] = calibration[name].p;

  const domains = new Map();
  const domain = (id) => {
    if (!domains.has(id)) {
      const path = join(root, 'catalog', 'domains', `${id}.json`);
      let d = null;
      if (/^[a-z0-9-]+$/.test(String(id)) && existsSync(path)) {
        const value = readJson(path);
        d = { title: value.title, families: new Map(), ideas: new Map() };
        for (const f of value.families ?? []) {
          d.families.set(f.id, f.title);
          for (const idea of f.ideas ?? []) d.ideas.set(idea.id, { title: idea.title, family: f.title, domain: value.title });
        }
      }
      domains.set(id, d);
    }
    return domains.get(id);
  };
  const head = new Map();
  if (existsSync(join(root, 'keywords', 'head.json'))) {
    const value = readJson(join(root, 'keywords', 'head.json'));
    for (const h of Array.isArray(value) ? value : value?.terms ?? value?.head ?? []) if (h?.k) head.set(String(h.k).toLowerCase(), h);
  }
  const kinds = [];
  for (const f of jsonFiles(join(root, 'kinds'))) {
    const k = readJson(join(root, 'kinds', f));
    if (isObject(k) && typeof k.id === 'string' && typeof k.lead === 'string') {
      kinds.push({ id: k.id, title: k.title, lead: k.lead, words: [k.title, ...(Array.isArray(k.words) ? k.words : [])].filter((w) => typeof w === 'string') });
    }
  }
  const ctx = { domain, head, kinds };

  const skipped = [];
  const read = (dir, level) => {
    const out = [];
    const at = isAbsolute(dir) ? dir : join(root, dir);
    for (const f of jsonFiles(at)) {
      let list;
      try {
        list = linksIn(readJson(join(at, f)));
      } catch (error) {
        skipped.push(`${dir}/${f}: not JSON (${error.message})`);
        continue;
      }
      if (!list) {
        skipped.push(`${dir}/${f}: not a list of links`);
        continue;
      }
      for (const l of list) {
        const pair = Array.isArray(l?.e);
        const ok = typeof l?.k === 'string' && (typeof l.e === 'string' || (pair && l.e.length === 2 && l.e.every((e) => typeof e === 'string')))
          && (l.o === undefined || (pair ? Array.isArray(l.o) && l.o.length === 2 && l.o.every(isObject) : isObject(l.o)))
          && (level === 'compiled' ? typeof l.rule === 'string' : ['y', 'c', 'n'].includes(l.g) && typeof l.j === 'string');
        if (!ok) skipped.push(`${dir}/${f}: ${JSON.stringify(l).slice(0, 80)}`);
        else out.push({ ...l, level, file: `${dir}/${f}` });
      }
    }
    return out;
  };
  const judged = [...read('catalog/presets', 'judged'), ...read('keywords/links', 'judged')];
  const compiled = [...read(compiledDir(root), 'compiled'), ...read(join(compiledDir(root), 'sets'), 'compiled')];
  // A judged link replaces the compiled candidate with the same keyword, effect and hash. One whose hash no longer
  // matches its effect files and options (tools/lib/links.mjs isCurrent) is stale: it is left out, and a candidate
  // for the same keyword stands until it is judged again.
  const ke = (l) => `${l.k}\u0000${JSON.stringify(l.e)}`;
  const candidates = new Map();
  for (const c of compiled) {
    const list = candidates.get(ke(c)) ?? [];
    list.push(c);
    candidates.set(ke(c), list);
  }
  const replaced = new Set();
  let stale = 0;
  let rejected = 0;
  const live = [];
  for (const j of judged) {
    if (!isCurrent(root, j)) {
      stale += 1;
      continue;
    }
    const match = candidates.get(ke(j))?.find((c) => c.h === j.h);
    if (match) replaced.add(match);
    if (j.g === 'n') {
      rejected += 1;
      continue;
    }
    live.push({ ...j, p: pJudged(j.j, j.g) });
  }
  for (const c of compiled) if (!replaced.has(c)) live.push({ ...c, p: pCompiled(c.rule) });
  const links = live.map((l) => ({ id: l.k, e: l.e, o: l.o ?? (Array.isArray(l.e) ? [{}, {}] : {}), p: l.p, level: l.level, ...refText(l.k, ctx) }));

  let block = [];
  if (existsSync(join(root, 'keywords', 'block.json'))) {
    const value = readJson(join(root, 'keywords', 'block.json'));
    const list = Array.isArray(value) ? value : [value?.names, value?.terms, value?.block].find(Array.isArray) ?? [];
    block = list.map((t) => (typeof t === 'string' ? t : t?.k ?? t?.name ?? t?.term)).filter((t) => typeof t === 'string');
  }
  const i18n = {};
  for (const f of jsonFiles(join(root, 'keywords', 'i18n'))) {
    const value = readJson(join(root, 'keywords', 'i18n', f));
    const terms = isObject(value?.terms) ? value.terms : null;
    if (!terms) {
      warnings.push(`keywords/i18n/${f}: no "terms" table, left out`);
      continue;
    }
    i18n[String(value.lang ?? f.slice(0, -5))] = Object.fromEntries(Object.entries(terms).filter(([, v]) => Array.isArray(v) && v.every((t) => typeof t === 'string')));
  }
  const aliases = isObject(index.aliases) ? Object.fromEntries(Object.entries(index.aliases).filter(([, v]) => typeof v === 'string')) : {};
  if (skipped.length > 0) warnings.push(`${skipped.length} link(s) left out as malformed, for example: ${skipped.slice(0, 5).join('; ')}`);
  return {
    rows, themes: Array.isArray(index.themes) ? index.themes : [], registry: String(index.revision ?? ''),
    input: { links, kinds, aliases, block, priors, i18n },
    counts: { languages: Object.keys(i18n).length, terms: Object.values(i18n).reduce((n, t) => n + Object.keys(t).length, 0), judged: judged.length, compiled: compiled.length, replaced: replaced.size, stale, rejected, links: links.length, kinds: kinds.length, blocked: block.length },
    warnings,
  };
}

/** A hash of every input file and of the resolver itself: unchanged, the index needs no rebuild. */
export function inputsHash(root = ROOT, findSource = '', registry = join(root, 'registry')) {
  const hash = createHash('sha256').update(findSource);
  for (const [name, path] of inputFiles(root, registry)) hash.update(name).update('\0').update(readFileSync(path)).update('\0');
  return hash.digest('hex').slice(0, 16);
}

/** The files a manifest names (paths inside the index folder), reading its hash tables from `dir`. */
function namedBy(dir, manifest, find) {
  const out = new Set();
  for (const [group, hashes] of Object.entries(manifest.files ?? {})) hashes.forEach((h, n) => out.add(find.filePath(group, n, h)));
  for (const [group, tables] of Object.entries(manifest.tables ?? {})) {
    tables.forEach((th, t) => {
      const path = find.filePath(`x/${group}`, t, th);
      out.add(path);
      if (!existsSync(join(dir, path))) return;
      readJson(join(dir, path)).forEach((h, i) => out.add(find.filePath(group, t * find.TABLE + i, h)));
    });
  }
  return out;
}

function writeAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

/**
 * Write a built index into `dir` (registry/k/v1): only files not already there (every name but manifest.json carries
 * its content's hash), manifest.json when it changed; then remove every file no kept manifest in m/ names. `keep`
 * keeps that many of the newest revisions' manifests (default all: games pinned to an old revision keep working).
 */
export function writeIndex(dir, files, find, { keep = Infinity } = {}) {
  let written = 0;
  for (const [path, text] of files) {
    const at = join(dir, path);
    if (path === 'manifest.json' ? existsSync(at) && readFileSync(at, 'utf8') === text : existsSync(at)) continue;
    writeAtomic(at, text);
    written += 1;
  }
  const mdir = join(dir, 'm');
  const manifests = jsonFiles(mdir).map((f) => ({ f, t: statSync(join(mdir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  const current = `${JSON.parse(files.get('manifest.json')).revision}.json`;
  let removed = 0;
  const kept = [];
  for (const [i, m] of manifests.entries()) {
    if (i < keep || m.f === current) kept.push(m.f);
    else {
      rmSync(join(mdir, m.f), { force: true });
      removed += 1;
    }
  }
  const named = new Set();
  for (const f of kept) for (const p of namedBy(dir, readJson(join(mdir, f)), find)) named.add(p);
  const visit = (rel) => {
    const at = join(dir, rel);
    if (!existsSync(at)) return;
    for (const e of readdirSync(at, { withFileTypes: true })) {
      const path = `${rel}/${e.name}`;
      if (e.isDirectory()) visit(path);
      else if (!named.has(path)) {
        rmSync(join(dir, path), { force: true });
        removed += 1;
      }
    }
  };
  for (const group of ['t', 'e', 'l', 'x']) visit(group);
  return { written, removed, revisions: kept.length };
}

/**
 * Build the index from `root` into `<registry>/k/v1`. Skips everything when the inputs hash matches the last build
 * and its manifest is in place (unless `force`). Returns what it did, with counts and timings in ms.
 */
export async function buildKeywords({ root = ROOT, registry = join(root, 'registry'), force = false, keep = Infinity, find } = {}) {
  const started = Date.now();
  const findSource = readFileSync(join(ROOT, 'core', 'find.ts'), 'utf8');
  const hash = inputsHash(root, findSource, registry);
  const dir = join(registry, KEYWORD_DIR);
  const stamp = join(registry, 'k', 'build.json');
  const last = existsSync(stamp) ? readJson(stamp) : null;
  if (!force && last?.inputs === hash && existsSync(join(dir, 'manifest.json')) && existsSync(join(dir, 'm', `${last.revision}.json`))) {
    return { changed: false, revision: last.revision, counts: last.counts, warnings: [], ms: { total: Date.now() - started } };
  }
  const f = find ?? (await import('../../core/find.ts'));
  const read = await readInputs(root, registry);
  const { ELEMENTS } = await import('../../elements/index.ts');
  const t1 = Date.now();
  const index = f.buildIndex(read.rows, read.input);
  const t2 = Date.now();
  const files = f.splitIndex(index, { registry: read.registry, themes: read.themes, elements: ELEMENTS.map((e) => e.id) });
  const t3 = Date.now();
  const wrote = writeIndex(dir, files, f, { keep });
  const revision = JSON.parse(files.get('manifest.json')).revision;
  const counts = { ...read.counts, effects: index.effects.length, links: index.links.length, dropped: index.dropped.length, keys: index.postings.size, files: files.size };
  writeAtomic(stamp, `${JSON.stringify({ inputs: hash, revision, counts })}\n`);
  const warnings = [...read.warnings];
  if (index.dropped.length > 0) warnings.push(`${index.dropped.length} link(s) or kind(s) name an effect that does not exist, for example: ${index.dropped.slice(0, 5).map((d) => `${d.id} -> ${d.e}`).join('; ')}`);
  return { changed: true, revision, counts, ...wrote, warnings, ms: { read: t1 - started, index: t2 - t1, split: t3 - t2, write: Date.now() - t3, total: Date.now() - started } };
}
