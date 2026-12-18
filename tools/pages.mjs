#!/usr/bin/env node
// Every published address keeps working.
//
//   node tools/pages.mjs lock --sitemap <file|url> [--sitemap …] [--page-size n] [--out registry/pages.lock.json]
//   node tools/pages.mjs check [--lock registry/pages.lock.json] [--json]
//   node tools/pages.mjs catalog [--domain d] [--threshold p] [--out registry/pages]
//
// lock     reads the site's sitemap (an index is followed to its parts) and writes the lock: each distinct path once
//          (without its language prefix), the languages it is published in, the listing page size, and the ids of
//          the effects that have a published page (the migrate tool refuses to rename those).
// check    exits 1 when a locked address is neither produced by the current registry nor redirected by an alias.
// catalog  writes the data for the /catalog/<domain>/ and /kinds/<kind>/ pages as JSON under registry/pages/
//          (generated, ignored by git), one file per page, written only when its content changed. An idea shows a
//          match only when its best link has p >= the threshold; otherwise it is listed as "no match yet".
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isCurrent } from './lib/links.mjs';
import { bestJudged, pOfLink, pOfRule } from './lib/calibrate.mjs';

const ROOT = resolve(import.meta.dirname, '..');
export const LOCK = 'registry/pages.lock.json';

// ------------------------------------------------------------------------------------------------ lock

/** All <loc> values of a sitemap or sitemap index text, and whether it is an index. */
export function readSitemap(text) {
  const locs = [...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  return { index: /<sitemapindex[\s>]/.test(text), locs };
}

async function fetchText(source) {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`);
    return res.text();
  }
  return readFileSync(source, 'utf8');
}

/** Every page URL behind the given sitemaps, following sitemap indexes (a part may also be a local file). */
export async function sitemapUrls(sources, read = fetchText) {
  const urls = [];
  const seen = new Set();
  const queue = [...sources];
  while (queue.length) {
    const src = queue.shift();
    if (seen.has(src)) continue;
    seen.add(src);
    const { index, locs } = readSitemap(await read(src));
    if (index) queue.push(...locs);
    else urls.push(...locs);
  }
  return urls;
}

/**
 * Build the lock from page URLs.
 * @param {string[]} urls
 * @param {{ languages: string[], pageSize?: number, made?: string }} o  languages: codes, the first unprefixed
 */
export function makeLock(urls, { languages, pageSize, made }) {
  const prefixed = new Set(languages.slice(1));
  const byPath = new Map();
  let site = null;
  for (const url of urls) {
    const u = new URL(url);
    site ??= u.origin;
    let path = u.pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(u.pathname) ? u.pathname : `${u.pathname}/`;
    let lang = languages[0];
    const first = path.split('/')[1];
    if (prefixed.has(first)) { lang = first; path = path.slice(first.length + 1); }
    if (!byPath.has(path)) byPath.set(path, new Set());
    byPath.get(path).add(lang);
  }
  const paths = [...byPath.keys()].sort();
  const usedLangs = languages.filter((l) => paths.some((p) => byPath.get(p).has(l)));
  const partial = {};
  for (const p of paths) if (byPath.get(p).size !== usedLangs.length) partial[p] = usedLangs.filter((l) => byPath.get(p).has(l));
  const effects = paths.map((p) => p.match(/^\/effects\/([a-z0-9-]+)\/([a-z0-9-]+)\/$/)).filter((m) => m && m[1] !== 'page').map((m) => `${m[1]}.${m[2]}`).sort();
  // The listing page size: the largest one that gives the all-effects listing as many pages as it has.
  let size = pageSize ?? null;
  if (!size) {
    const pages = Math.max(1, ...paths.map((p) => Number(p.match(/^\/effects\/page\/(\d+)\/$/)?.[1] ?? 0)));
    size = pages > 1 && effects.length ? Math.max(1, Math.floor((effects.length - 1) / (pages - 1))) : 24;
  }
  return { v: 1, site, made: made ?? new Date().toISOString().slice(0, 10), addresses: urls.length, langs: usedLangs, pageSize: size, partial, effects, paths };
}

/** The lock written with one path per line, so a diff of it reads. */
export function lockText(lock) {
  const head = { ...lock };
  delete head.paths; delete head.effects; delete head.partial;
  const lines = ['{'];
  for (const [k, v] of Object.entries(head)) lines.push(`  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  const list = (name, items, last) => {
    lines.push(`  ${JSON.stringify(name)}: [`);
    items.forEach((x, i) => lines.push(`    ${JSON.stringify(x)}${i < items.length - 1 ? ',' : ''}`));
    lines.push(`  ]${last ? '' : ','}`);
  };
  lines.push(`  "partial": ${JSON.stringify(lock.partial)},`);
  list('effects', lock.effects, false);
  list('paths', lock.paths, true);
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

// ------------------------------------------------------------------------------------------------ check

/** The exact destination used by both the lock check and the static page writer. */
export function aliasTarget(effect, from) {
  const variant = effect.aliasVariants?.[from];
  return 'effects/' + effect.id.replace('.', '/') + '/' + (variant ? '?variant=' + encodeURIComponent(variant) : '');
}

export const STATIC_PATHS = ['/', '/effects/', '/genres/', '/matrix/', '/categories/', '/styles/', '/elements/', '/engines/', '/events/', '/customise/', '/map/', '/studio/', '/docs/', '/docs/api/', '/engines/sprite-sheets/'];
export const MATRIX_ENGINES = ['canvas', 'canvas2d', 'three', 'phaser', 'pixi', 'overlay'];

/**
 * What the current registry publishes: listing -> number of effects it lists, and single pages.
 * world = { effects: [{id, category, elemental, aliases?}], categories, themes, elements, hosts, genres: [{id, categories}],
 *           languages, aliases?: {old id: new id} }
 */
export function produced(world) {
  const pages = new Set(STATIC_PATHS);
  const listings = new Map(); // listing path -> count
  const all = world.effects.length;
  const elemental = world.effects.filter((e) => e.elemental).length;
  const list = (path, n) => { pages.add(path); listings.set(path, n); };
  list('/', all);
  list('/effects/', all);
  for (const e of world.effects) pages.add(`/effects/${e.id.replace('.', '/')}/`);
  const byCat = new Map();
  for (const e of world.effects) byCat.set(e.category, (byCat.get(e.category) ?? 0) + 1);
  for (const c of world.categories) list(`/categories/${c}/`, byCat.get(c) ?? 0);
  for (const t of world.themes) list(`/styles/${t}/`, all);
  for (const el of world.elements) list(`/elements/${el}/`, elemental);
  for (const h of world.hosts) list(`/engines/${h}/`, all);
  for (const g of world.genres) list(`/genres/${g.id}/`, world.effects.filter((e) => g.categories.includes(e.category)).length);
  for (const t of world.themes) for (const el of world.elements) list(`/matrix/${t}-${el}/`, elemental);
  for (const h of MATRIX_ENGINES.filter((x) => world.hosts.includes(x))) for (const t of world.themes) list(`/matrix/${h}-${t}/`, all);
  const redirects = new Map();
  const aliases = { ...(world.aliases ?? {}) };
  for (const e of world.effects) for (const a of e.aliases ?? []) aliases[a] = e.id;
  const live = new Map(world.effects.map((e) => [e.id, e]));
  for (const [from, to] of Object.entries(aliases)) {
    if (live.has(to)) redirects.set(`/effects/${from.replace('.', '/')}/`, '/' + aliasTarget(live.get(to), from));
  }
  return { pages, listings, redirects };
}

/** Locked addresses the registry no longer produces: [{ path, why }]. */
export function checkLock(lock, world) {
  const { pages, listings, redirects } = produced(world);
  const size = lock.pageSize || 24;
  const missing = [];
  let redirected = 0;
  for (const path of lock.paths) {
    if (pages.has(path)) continue;
    if (/\.[a-z0-9]+$/i.test(path)) continue; // files beside pages (sitemaps, feeds) are not pages
    const m = path.match(/^(.*\/)page\/(\d+)\/$/);
    if (m) {
      const n = listings.get(m[1]);
      const need = Number(m[2]);
      if (n === undefined) missing.push({ path, why: `the listing ${m[1]} is not published any more` });
      else if (Math.ceil(n / size) < need) missing.push({ path, why: `${m[1]} lists ${n} effects: ${Math.ceil(n / size)} pages of ${size}, not ${need}` });
      continue;
    }
    if (redirects.has(path)) { redirected += 1; continue; }
    missing.push({ path, why: path.startsWith('/effects/') ? 'no effect has this id and no alias redirects it' : 'not produced by the current registry' });
  }
  const langs = new Set(world.languages);
  for (const l of lock.langs) if (!langs.has(l)) missing.push({ path: `/${l}/`, why: `the language ${l} is not published any more` });
  return { checked: lock.paths.length, addresses: lock.addresses, redirected, missing };
}

/** The current registry as `produced` reads it, from the repository at `root`. */
export async function loadWorld(root = ROOT, indexOverride) {
  const index = indexOverride ?? JSON.parse(readFileSync(join(root, 'registry', 'index.json'), 'utf8'));
  const url = (p) => pathToFileURL(join(root, p)).href;
  const { CATEGORIES } = await import(url('core/define.ts'));
  const { THEMES } = await import(url('themes/index.ts'));
  const { ELEMENTS } = await import(url('elements/index.ts'));
  const { GENRES } = await import(url('site/genres.ts'));
  const { LANGUAGES } = await import(url('tools/lib/site-i18n.mjs'));
  let aliases = {};
  // The alias table: index.aliases ({old: new}) or registry/aliases.json, whichever the registry writes.
  if (index.aliases && typeof index.aliases === 'object') aliases = index.aliases;
  else if (existsSync(join(root, 'registry', 'aliases.json'))) aliases = JSON.parse(readFileSync(join(root, 'registry', 'aliases.json'), 'utf8')).aliases ?? {};
  const hosts = readdirSync(join(root, 'hosts')).filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts')).map((n) => n.slice(0, -3));
  return {
    effects: index.effects.map((e) => ({ id: e.id, category: e.category, elemental: !!e.elemental, aliases: e.aliases ?? [], aliasVariants: e.aliasVariants })),
    categories: [...CATEGORIES],
    themes: THEMES.map((t) => t.id),
    elements: ELEMENTS.map((e) => e.id),
    hosts,
    genres: GENRES.map((g) => ({ id: g.id, categories: [...g.categories] })),
    languages: LANGUAGES.map((l) => l.code),
    aliases,
  };
}

// ------------------------------------------------------------------------------------------------ catalog

const readJson = (p, fallback = null) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; } };
const linksOf = (doc) => (Array.isArray(doc) ? doc : doc?.links ?? []);

/** The probability of a link (judged by its judge's grade, else the compiled rule's prior). */
export function probability(link, calibration) {
  return link.j && link.g ? pOfLink(link, calibration) : pOfRule(link.rule, calibration);
}

/** The few lines that play a link, for the classic runtime (`OpenVFX` global; `fx` is the host's vfx). */
export function snippet(link) {
  const ids = Array.isArray(link.e) ? link.e : [link.e];
  const opts = Array.isArray(link.e) ? (Array.isArray(link.o) ? link.o : []) : [link.o ?? {}];
  return ids.map((id, i) => {
    const o = { ...(opts[i] ?? {}) };
    const refs = [];
    for (const k of ['theme', 'element']) if (typeof o[k] === 'string') { refs.push(`${k}: OpenVFX.${o[k]}`); delete o[k]; }
    const json = JSON.stringify(o);
    const body = ['x, y', ...refs, json === '{}' ? '' : json.slice(1, -1)].filter(Boolean).join(', ');
    return `fx.play(${JSON.stringify(id)}, { ${body} });`;
  }).join('\n');
}

/**
 * Best link per keyword ref among judged links (which replace a compiled candidate with the same k, e and h) and
 * compiled candidates. Rank by p * q; q is the effect's quality (default 0.58 when the registry has none).
 * `current(link)` says whether a judged link's hash still matches its effect files (P4's tools/lib/links.mjs);
 * stale judged links are left out and pushed onto `stale` when given.
 */
export function bestLinks(judged, compiled, calibration, quality, current = () => true, stale = null) {
  const key = (l) => `${l.k}|${JSON.stringify(l.e)}|${l.h ?? ''}`;
  const byKey = new Map();
  for (const l of compiled) byKey.set(key(l), l);
  // A judged link whose hash no longer matches its effect files is stale: it is not shown, and the compiled candidate
  // (with its prior) stands in until the link is judged again.
  for (const l of judged) {
    if (!current(l)) { stale?.push(l); continue; }
    const prior = byKey.get(key(l));
    byKey.set(key(l), prior?.j ? bestJudged([prior, l]) : l);
  }
  const best = new Map();
  for (const l of byKey.values()) {
    if (l.g === 'n') continue;
    const ids = Array.isArray(l.e) ? l.e : [l.e];
    if (ids.some((id) => !(quality(id) > 0))) continue;
    const p = probability(l, calibration);
    const q = ids.reduce((product, id) => product * quality(id), 1);
    const cur = best.get(l.k);
    if (!cur || p * q > cur.p * cur.q) best.set(l.k, { link: l, p, q });
  }
  return best;
}

function writeIfChanged(file, json) {
  const text = `${JSON.stringify(json, null, 1)}\n`;
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return false;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  return true;
}

const shown = (b, threshold) => (b && b.p >= threshold ? { e: b.link.e, o: b.link.o ?? {}, p: +b.p.toFixed(3), q: +b.q.toFixed(3), j: b.link.j ?? `compiled:${b.link.rule ?? ''}`, snippet: snippet(b.link) } : null);

/** One domain's page data. */
export function domainPage(domain, { kinds, judged, compiled, calibration, quality, threshold, current, stale }) {
  const best = bestLinks(judged, compiled, calibration, quality, current, stale);
  let ideas = 0, matched = 0;
  const families = (domain.families ?? []).map((f) => {
    const famBest = best.get(`fam:${domain.id}/${f.id}`);
    const [kind = null, kind2 = null] = kinds?.families?.[f.id] ?? [];
    return {
      id: f.id, title: f.title, summary: f.summary, kind, kind2,
      ideas: (f.ideas ?? []).map((i) => {
        ideas += 1;
        const b = best.get(`idea:${domain.id}/${i.id}`) ?? famBest;
        const match = shown(b, threshold);
        if (match) matched += 1;
        return match ? { id: i.id, title: i.title, match } : { id: i.id, title: i.title, match: null, text: 'no match yet' };
      }),
    };
  });
  return { v: 1, page: `/catalog/${domain.id}/`, id: domain.id, title: domain.title, summary: domain.summary, threshold, ideas, matched, families };
}

/** Write every /catalog/<domain>/ and /kinds/<kind>/ page's data. Returns counts. */
export function writeCatalog({ root = ROOT, out = join(root, 'registry', 'pages'), only = null, threshold = null } = {}) {
  const required = readJson(join(root, 'keywords', 'required.json'), {});
  const thr = threshold ?? required.threshold ?? 0.5;
  const calibration = readJson(join(root, 'registry', 'calibration.json'), {});
  const index = readJson(join(root, 'registry', 'index.json'), { effects: [] });
  const records = new Map(index.effects.map((e) => [e.id, e]));
  for (const e of index.effects) for (const a of e.aliases ?? []) if (!records.has(a)) records.set(a, e);
  const quality = (id) => {
    const r = records.get(id);
    if (!r) return null;
    if (typeof r.quality === 'number') return r.quality > 0 ? r.quality : null;
    return 0.58;
  };
  const counts = { domains: 0, ideas: 0, matched: 0, written: 0, kinds: 0, stale: 0 };
  const stale = [];
  const current = (l) => isCurrent(root, l);
  const domDir = join(root, 'catalog', 'domains');
  const names = only ? [`${only}.json`] : readdirSync(domDir).filter((n) => n.endsWith('.json')).sort();
  const kindFamilies = new Map();
  for (const name of names) {
    const domain = readJson(join(domDir, name));
    if (!domain) continue;
    const id = name.slice(0, -5);
    const kinds = readJson(join(root, 'catalog', 'kinds', name), null);
    const page = domainPage(domain, {
      kinds,
      judged: linksOf(readJson(join(root, 'catalog', 'presets', name), [])),
      compiled: linksOf(readJson(join(root, 'registry', 'compiled', name), [])),
      calibration, quality, threshold: thr, current, stale,
    });
    counts.domains += 1; counts.ideas += page.ideas; counts.matched += page.matched;
    if (writeIfChanged(join(out, 'catalog', `${id}.json`), page)) counts.written += 1;
    for (const f of page.families) for (const k of [f.kind, f.kind2].filter(Boolean)) {
      if (!kindFamilies.has(k)) kindFamilies.set(k, { count: 0, sample: [] });
      const kf = kindFamilies.get(k);
      kf.count += 1;
      if (kf.sample.length < 60) kf.sample.push({ domain: id, family: f.id, title: f.title });
    }
  }
  if (!only) {
    const kindDir = join(root, 'kinds');
    const kindIds = existsSync(kindDir) ? readdirSync(kindDir).filter((n) => n.endsWith('.json') && n !== 'kinds.json').map((n) => n.slice(0, -5)) : [];
    const setLinks = linksOf(readJson(join(root, 'keywords', 'links', 'kind.json'), []));
    const setCompiled = linksOf(readJson(join(root, 'registry', 'compiled', 'sets', 'kind.json'), []));
    const best = bestLinks(setLinks, setCompiled, calibration, quality, current, stale);
    for (const k of kindIds) {
      const rec = readJson(join(kindDir, `${k}.json`), {});
      const effects = index.effects.filter((e) => (e.kind ?? readJson(join(root, 'registry', 'tags', `${e.id}.json`), {})?.kind) === k)
        .map((e) => ({ id: e.id, title: e.title, q: quality(e.id) }));
      const page = { v: 1, page: `/kinds/${k}/`, id: k, title: rec.title ?? k, about: rec.about ?? '', threshold: thr, match: shown(best.get(`kind:${k}`), thr), effects, families: kindFamilies.get(k) ?? { count: 0, sample: [] } };
      if (writeIfChanged(join(out, 'kinds', `${k}.json`), page)) counts.written += 1;
      counts.kinds += 1;
    }
  }
  counts.stale = stale.length;
  return { ...counts, threshold: thr };
}

// ------------------------------------------------------------------------------------------------ command line

function flags(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[(i += 1)] : true;
    if (k === 'sitemap') (o.sitemap ??= []).push(v);
    else o[k] = v;
  }
  return o;
}

async function main(argv) {
  const o = flags(argv);
  const cmd = o._[0];
  if (cmd === 'lock') {
    if (!o.sitemap?.length) { console.error('usage: node tools/pages.mjs lock --sitemap <file|url> [--sitemap …] [--page-size n] [--out file]'); return 2; }
    const { LANGUAGES } = await import(pathToFileURL(join(ROOT, 'tools', 'lib', 'site-i18n.mjs')).href);
    const urls = await sitemapUrls(o.sitemap);
    const lock = makeLock(urls, { languages: LANGUAGES.map((l) => l.code), pageSize: o['page-size'] ? Number(o['page-size']) : undefined });
    const file = resolve(ROOT, o.out ?? LOCK);
    const text = lockText(lock);
    writeFileSync(file, text);
    console.log(`${lock.addresses} addresses, ${lock.paths.length} paths in ${lock.langs.length} languages, ${lock.effects.length} effect pages, page size ${lock.pageSize}; ${Object.keys(lock.partial).length} paths in fewer languages; ${text.length} bytes -> ${o.out ?? LOCK}`);
    return 0;
  }
  if (cmd === 'check') {
    const file = resolve(ROOT, o.lock ?? LOCK);
    if (!existsSync(file)) { console.error(`No lock at ${o.lock ?? LOCK}: run node tools/pages.mjs lock first.`); return 1; }
    if (!existsSync(join(ROOT, 'registry', 'index.json'))) { console.error('No registry/index.json: run node tools/registry.mjs first.'); return 1; }
    const result = checkLock(JSON.parse(readFileSync(file, 'utf8')), await loadWorld(ROOT));
    if (o.json) console.log(JSON.stringify(result));
    else {
      for (const m of result.missing.slice(0, 30)) console.log(`  missing ${m.path}  ${m.why}`);
      if (result.missing.length > 30) console.log(`  … ${result.missing.length - 30} more`);
      console.log(`${result.checked} locked paths (${result.addresses} addresses): ${result.checked - result.missing.length} kept, ${result.redirected} by alias, ${result.missing.length} missing`);
    }
    return result.missing.length ? 1 : 0;
  }
  if (cmd === 'catalog') {
    const t0 = performance.now();
    const c = writeCatalog({ root: ROOT, out: o.out ? resolve(ROOT, o.out) : undefined, only: typeof o.domain === 'string' ? o.domain : null, threshold: o.threshold ? Number(o.threshold) : null });
    console.log(`${c.domains} domains, ${c.ideas} ideas, ${c.matched} shown with a match (p >= ${c.threshold}), ${c.kinds} kind pages; ${c.stale} stale judged links left out; ${c.written} files written; ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    return 0;
  }
  console.error('usage: node tools/pages.mjs lock|check|catalog (see the head of tools/pages.mjs)');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
