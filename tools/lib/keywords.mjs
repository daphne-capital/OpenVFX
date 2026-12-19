// The split keyword index, registry/k/v1/: what finds an effect, a judged link or a compiled candidate by words.
// Built by `node tools/keywords.mjs` (or `node tools/registry.mjs --keywords`), never by the plain registry build, so
// an effect author's build stays fast. A page or a tool reads manifest.json and a few small files per query
// (core/find.ts: findIndexed).
//
//   manifest.json         format, revision, registry revision, counts, priors, kinds, aliases, file hashes
//   m/<revision>.json     a copy of each manifest built, so a game pinned to a revision keeps its answers
//   fit/<revision>.json   optional context and theme grades by effect id, for profiled searches only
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
//   registry/fit/<id>.json              context grades; theme grades come from tags
//   registry/tags/<id>.json             `search` and `learned`: search words (tools/lib/searchwords.mjs). An effect's
//                                       exact phrases join its own find phrases (every word counts, as for its own
//                                       words); close and loose phrases become one link each with the p of their
//                                       level; a variant's phrases become links that play that variant
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { ROOT } from './effects.mjs';
import { dictDir, readDictionaries } from './dictionaries.mjs';
import { phraseDir, phraseFiles, phraseLanguages, readPhrases } from './i18n.mjs';
import { searchFit } from './search-fit.mjs';
import { compiledDir, forgetHashes, isCurrent, linkKey } from './links.mjs';
import { bestJudged, pOfGrade, pOfRule, UNMEASURED_JUDGE, UNMEASURED_RULE } from './calibrate.mjs';
import { TAG_P, blockedTerms, phraseOf, searchOf } from './searchwords.mjs';

/** The folder of the index inside a registry, and its format's folder. */
export const KEYWORD_DIR = 'k/v1';
/** p of a variant's own search words: the `own` prior of core/find.ts, until calibration measures it. */
/** p for a judge's grade or a compile rule that calibration.json does not list yet. */
export const DEFAULT_P = { ...UNMEASURED_JUDGE, compiled: UNMEASURED_RULE };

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
    ...(isObject(record.fit) ? { fit: record.fit } : {}),
    ...(typeof record.quality === 'number' ? { quality: record.quality } : {}),
    ...(isObject(record.aliasVariants) ? { aliasVariants: record.aliasVariants } : {}),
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
  for (const f of jsonFiles(join(registry, 'effects'))) files.push([`registry/effects/${f}`, join(registry, 'effects', f)]);
  // Judgements depend on the source hash even if the registry has not yet been regenerated.
  const effects = join(root, 'effects');
  if (existsSync(effects)) {
    for (const category of readdirSync(effects, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
      for (const f of readdirSync(join(effects, category)).filter((f) => f.endsWith('.ts')).sort()) one(`effects/${category}/${f}`);
    }
  }
  all('registry/tags');
  all('registry/fit');
  all('registry/roles');
  all('catalog/domains');
  all('catalog/presets');
  all('keywords/links');
  const compiled = compiledDir(root);
  for (const f of jsonFiles(compiled)) if (f !== 'gaps.json') files.push([`compiled/${f}`, join(compiled, f)]);
  for (const f of jsonFiles(join(compiled, 'sets'))) files.push([`compiled/sets/${f}`, join(compiled, 'sets', f)]);
  one('registry/calibration.json');
  all('kinds');
  one('keywords/head.json');
  one('keywords/block.json');
  all('keywords/i18n');
  all(dictDir);
  for (const file of phraseFiles(join(root, phraseDir))) one(`${phraseDir}/${file}`);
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
  forgetHashes();
  const warnings = [];
  const index = readJson(join(registry, 'index.json'));
  const themes = Array.isArray(index.themes) ? index.themes : [];
  const rows = index.effects.map((entry) => {
    const path = join(registry, 'effects', `${entry.id}.json`);
    return keywordRow(existsSync(path) ? { ...readJson(path), ...entry } : entry);
  });
  const calibration = existsSync(join(root, 'registry', 'calibration.json')) ? readJson(join(root, 'registry', 'calibration.json')) : {};
  const priors = {};
  for (const name of ['own', 'kind', 'none']) if (typeof calibration?.[name]?.p === 'number') priors[name] = calibration[name].p;
  // Search-word levels: p measured by the benchmark once calibration.json has it, else TAG_P.
  const tagP = { ...TAG_P };
  for (const level of Object.keys(TAG_P)) if (typeof calibration?.tag?.[level]?.p === 'number') tagP[level] = calibration.tag[level].p;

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
      // Candidates arrive one domain at a time. Keep a small window for cross-domain references.
      if (domains.size >= 16) domains.delete(domains.keys().next().value);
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
      kinds.push({ id: k.id, title: k.title, lead: k.lead, modes: Array.isArray(k.modes) ? k.modes.filter((m) => typeof m === 'string') : [],
        words: [k.title, ...(Array.isArray(k.words) ? k.words : [])].filter((w) => typeof w === 'string') });
    }
  }
  const ctx = { domain, head, kinds };

  const skipped = [];
  function* read(dir, level) {
    const at = isAbsolute(dir) ? dir : join(root, dir);
    for (const f of jsonFiles(at)) {
      if (level === 'compiled' && f === 'gaps.json') continue; // planning report, never candidates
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
        else yield l;
      }
    }
  }
  // Keep a key for each current judgement, including rejections. Stream the much larger candidate set
  // straight into the resolver rows, without an array and a map of all candidates and a second copy of each.
  const decisions = new Map();
  const links = [];
  let judged = 0;
  let compiled = 0;
  let replaced = 0;
  let stale = 0;
  let rejected = 0;
  let previous;
  const append = (l, level, p) => {
    // Adjacent candidates for the same idea share the title and context words.
    if (previous?.id !== l.k) previous = { id: l.k, ...refText(l.k, ctx) };
    links.push({ id: previous.id, k: previous.k, more: previous.more, e: l.e, o: l.o ?? (Array.isArray(l.e) ? [{}, {}] : {}), p, level });
  };
  for (const dir of ['catalog/presets', 'keywords/links']) {
    for (const j of read(dir, 'judged')) {
      judged++;
      if (!isCurrent(root, j)) { stale++; continue; }
      const key = linkKey(j);
      const prior = decisions.get(key);
      decisions.set(key, prior ? bestJudged([prior, j]) : j);
    }
  }
  for (const j of decisions.values()) {
    if (j.g === 'n') { rejected++; continue; }
    append(j, 'judged', pOfGrade(j.j, j.g, calibration));
  }
  for (const dir of [compiledDir(root), join(compiledDir(root), 'sets')]) {
    for (const c of read(dir, 'compiled')) {
      compiled++;
      if (decisions.has(linkKey(c))) { replaced++; continue; }
      append(c, 'compiled', pOfRule(c.rule, calibration));
    }
  }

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
  // Search words from the tags records. An effect's exact phrases are its own words: they join its find phrases, so
  // a query naming some of their words still scores as it would on the effect's own words. Close and loose phrases
  // are one link each with their level's p; a variant's phrases, at every level, are links that play the variant.
  const blockedSet = blockedTerms(root);
  // A standalone registry can supply the grades without the source folders. In a checkout, a removed grade
  // must not survive the next rebuild just because index.json has not been regenerated yet.
  const hasFit = existsSync(join(root, 'registry', 'fit'));
  const hasTags = existsSync(join(root, 'registry', 'tags'));
  let tagged = 0;
  let tagLinks = 0;
  let tagOwn = 0;
  for (const row of rows) {
    const path = join(root, 'registry', 'tags', `${row.id}.json`);
    let tags, s;
    try {
      if (existsSync(path)) { tags = readJson(path); s = searchOf(tags, blockedSet); }
    } catch (error) { warnings.push(`registry/tags/${row.id}.json: ${error.message}`); }
    row.fit = searchFit(root, row.id, hasTags ? tags : row.fit, hasFit ? undefined : row.fit, { warnings, themes });
    if (!s) continue;
    const names = new Set((row.variants ?? []).map((v) => v.name));
    const n = new Map();
    let any = false;
    const own = { en: [...(row.find?.en ?? [])], zh: [...(row.find?.zh ?? [])] };
    const seen = { en: new Set(own.en.map(phraseOf)), zh: new Set(own.zh.map(phraseOf)) };
    for (const t of s) {
      if (t.variant && !names.has(t.variant)) continue;
      if (!t.variant && t.level === 'e') {
        if (!seen[t.lang].has(t.text)) { seen[t.lang].add(t.text); own[t.lang].push(t.text); tagOwn++; }
        any = true;
        continue;
      }
      const key = `${row.id}${t.variant ? `#${t.variant}` : ''}:${t.lang}:${t.level}`;
      n.set(key, (n.get(key) ?? 0) + 1);
      links.push({ id: `tag:${key}:${n.get(key)}`, k: [t.text], more: [row.title], e: row.id, o: t.variant ? { variant: t.variant } : {}, p: tagP[t.level], level: 'compiled' });
      tagLinks++;
      any = true;
    }
    if (any) tagged++;
    if (own.en.length !== (row.find?.en ?? []).length || own.zh.length !== (row.find?.zh ?? []).length) row.find = { ...(row.find ?? {}), en: own.en, zh: own.zh };
  }
  const aliases = isObject(index.aliases) ? Object.fromEntries(Object.entries(index.aliases).filter(([, v]) => typeof v === 'string')) : {};
  // Source files supersede a stale registry, including removals. Standalone registries carry their own phrases.
  if (existsSync(join(root, phraseDir))) {
    const phrases = readPhrases(root, rows, aliases, warnings);
    for (const row of rows) {
      if (!phrases.has(row.id) && !phraseLanguages.some((lang) => row.find?.[lang])) continue;
      row.find = { ...row.find };
      for (const lang of phraseLanguages) delete row.find[lang];
      Object.assign(row.find, phrases.get(row.id));
    }
  }
  if (skipped.length > 0) warnings.push(`${skipped.length} link(s) left out as malformed, for example: ${skipped.slice(0, 5).join('; ')}`);
  return {
    rows, themes, registry: String(index.revision ?? ''),
    input: { links, kinds, aliases, block, priors, i18n, dictionaries: readDictionaries(root) },
    counts: { languages: Object.keys(i18n).length, terms: Object.values(i18n).reduce((n, t) => n + Object.keys(t).length, 0), judged, compiled, replaced, stale, rejected, tagged, tagLinks, tagOwn, links: links.length, kinds: kinds.length, blocked: block.length },
    warnings,
  };
}

/** A hash of every input file and of the resolver itself: unchanged, the index needs no rebuild. */
export function inputsHash(root = ROOT, findSource = '', registry = join(root, 'registry')) {
  const hash = createHash('sha256').update(findSource);
  for (const [name, path] of inputFiles(root, registry)) {
    let bytes;
    try { bytes = readFileSync(path); }
    catch (error) {
      // Optional fit sources are diagnosed by searchFit, not by the cache fingerprint.
      if (!name.startsWith('registry/fit/') && !name.startsWith('registry/roles/')) throw error;
      bytes = `unreadable:${error.code}`;
    }
    hash.update(name).update('\0').update(bytes).update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

/** The files a manifest names (paths inside the index folder), reading its hash tables from `dir`. */
function namedBy(dir, manifest, find) {
  const out = new Set();
  for (const [lang, hash] of Object.entries(manifest.slices ?? {})) {
    const table = `dict/${lang}.${hash}.json`;
    out.add(table);
    if (existsSync(join(dir, table))) readJson(join(dir, table)).forEach((h, n) => out.add(`dict/${lang}/${n}.${h}.json`));
  }
  if (manifest.hints) out.add(`dict/id.${manifest.hints}.json`);
  for (const [lang, hash] of Object.entries(manifest.dict ?? {})) out.add(`dict/${lang}.${hash}.json`);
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

/** Only reuse a complete revision. Listing each folder once avoids a stat per link page. */
function complete(dir, revision, find, fit) {
  if (fit && !existsSync(join(dir, 'fit', `${revision}.json`))) return false;
  try {
    const text = readFileSync(join(dir, 'manifest.json'), 'utf8');
    const manifest = JSON.parse(text);
    if (manifest.revision !== revision || text !== readFileSync(join(dir, 'm', `${revision}.json`), 'utf8')) return false;
    const folders = new Map();
    for (const path of namedBy(dir, manifest, find)) {
      const at = path.lastIndexOf('/');
      const folder = path.slice(0, at);
      if (!folders.has(folder)) folders.set(folder, new Set(readdirSync(join(dir, folder))));
      if (!folders.get(folder).has(path.slice(at + 1))) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Write a built index into `dir` (registry/k/v1): only files not already there (every name but manifest.json carries
 * its content's hash), manifest.json when it changed; then remove every file no kept manifest in m/ names. `keep`
 * keeps that many of the newest revisions' manifests (default all: games pinned to an old revision keep working).
 */
export function writeIndex(dir, files, find, { keep = Infinity, verify = false } = {}) {
  let written = 0;
  for (const [path, text] of files) {
    const at = join(dir, path);
    if (existsSync(at) && (!verify && !path.endsWith('manifest.json') && !path.startsWith('m/') || readFileSync(at, 'utf8') === text)) continue;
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
  const named = new Set(kept.map((f) => `fit/${f}`));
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
  for (const group of ['t', 'e', 'l', 'x', 'fit', 'dict']) visit(group);
  return { written, removed, revisions: kept.length };
}

/**
 * Build the index from `root` into `<registry>/k/v1`. Skips everything when the inputs hash matches the last build
 * and its manifest is in place (unless `force`). Returns what it did, with counts and timings in ms.
 */
export async function buildKeywords({ root = ROOT, registry = join(root, 'registry'), force = false, keep = Infinity, find } = {}) {
  const started = Date.now();
  const findSource = [join(ROOT, 'core', 'find.ts'), import.meta.filename, join(import.meta.dirname, 'i18n.mjs'), join(import.meta.dirname, 'dictionaries.mjs'), join(import.meta.dirname, 'search-fit.mjs'), join(import.meta.dirname, 'calibrate.mjs'), join(import.meta.dirname, 'links.mjs'), join(ROOT, 'elements', 'index.ts')]
    .map((file) => readFileSync(file, 'utf8')).join('\0');
  const hash = inputsHash(root, findSource, registry);
  const dir = join(registry, KEYWORD_DIR);
  const stamp = join(registry, 'k', 'build.json');
  let last;
  try { last = readJson(stamp); } catch { /* a missing or invalid build receipt forces a rebuild */ }
  const f = find ?? (await import('../../core/find.ts'));
  const same = last?.inputs === hash;
  if (!force && same && (keep === Infinity || jsonFiles(join(dir, 'm')).length <= keep) && complete(dir, last.revision, f, last.fit)) {
    return { changed: false, revision: last.revision, counts: last.counts, warnings: [], ms: { total: Date.now() - started } };
  }
  const read = await readInputs(root, registry);
  const { ELEMENTS } = await import('../../elements/index.ts');
  const t1 = Date.now();
  const index = f.buildIndex(read.rows, read.input);
  // The split pass allocates the JSON for the entire index. Drop the source rows first.
  read.input.links.length = 0;
  const t2 = Date.now();
  const files = f.splitIndex(index, { registry: read.registry, themes: read.themes, elements: ELEMENTS.map((e) => e.id) });
  const t3 = Date.now();
  const wrote = writeIndex(dir, files, f, { keep, verify: force || same });
  const revision = JSON.parse(files.get('manifest.json')).revision;
  const counts = { ...read.counts, effects: index.effects.length, links: index.links.length, dropped: index.dropped.length, keys: index.postings.size, files: files.size };
  writeAtomic(stamp, `${JSON.stringify({ inputs: hash, revision, counts, fit: !!index.fit })}\n`);
  const warnings = [...read.warnings];
  if (index.dropped.length > 0) warnings.push(`${index.dropped.length} link(s) or kind(s) name an unavailable effect (missing or zero quality), for example: ${index.dropped.slice(0, 5).map((d) => `${d.id} -> ${d.e}`).join('; ')}`);
  return { changed: true, revision, counts, ...wrote, warnings, ms: { read: t1 - started, index: t2 - t1, split: t3 - t2, write: Date.now() - t3, total: Date.now() - started } };
}
