// The open-query benchmark: how often any words get an acceptable closest effect. No closed list of keywords is the
// goal; these queries are a sample of what games and agents send, graded by judges, so a change to search words,
// effects or ranking can be measured.
//
//   keywords/bench/queries/<name>.json   { v, source, by?, queries: [{ q, from }] }   head terms and their other
//                                        words (seeded from keywords/head.json), and short requests written from
//                                        sampled catalogue ideas (never their titles)
//   keywords/bench/grades/<job>.json     { v, by, at, items: [{ q, e, o, g, fit?, gap?, note? }] }   graded results
//   <work>/bench/runs/<revision>.json    the top results of every query through one keyword index revision
//
// A result is graded once for its query, effect(s) and options; a later run reuses the grade. A query is a hit at
// rank 1 when its first result is graded y, a top-3 hit when any of its first three is. A query none of whose
// results fit names an existing effect that would (`fit`, a search-word miss) or says nothing does (`gap`, a build).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { phraseOf } from './searchwords.mjs';

export const BENCH_DIR = join('keywords', 'bench');
export const TOP = 3;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const jsonFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);

/** JSON with sorted object keys: the same options always give the same text. */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
/** The key a grade is kept under: query, effects, options. */
export const resultKey = (q, e, o) => `${phraseOf(q)}|${e}|${canonical(o ?? {})}`;

/** Every query, deduplicated by phrase, first file wins: [{ q, from, file }]. */
export function loadQueries(root) {
  const dir = join(root, BENCH_DIR, 'queries');
  const seen = new Set();
  const out = [];
  for (const f of jsonFiles(dir)) {
    const value = readJson(join(dir, f));
    for (const item of Array.isArray(value?.queries) ? value.queries : []) {
      const q = phraseOf(item?.q);
      if (!q || seen.has(q)) continue;
      seen.add(q);
      out.push({ q, from: String(item.from ?? ''), file: f });
    }
  }
  return out;
}

/** The head terms and their other words as queries: keywords/bench/queries/head.json's content. */
export function headQueries(root) {
  const path = join(root, 'keywords', 'head.json');
  const value = existsSync(path) ? readJson(path) : {};
  const queries = [];
  for (const h of Array.isArray(value) ? value : value?.terms ?? []) {
    if (!h?.k) continue;
    queries.push({ q: phraseOf(h.k), from: `head:${h.k}` });
    for (const also of h.also ?? []) queries.push({ q: phraseOf(also), from: `alias:${h.k}` });
  }
  return { v: 1, source: 'head', queries };
}

/**
 * The closed keyword sets as requests (all but head, which headQueries covers): every category, art style, category
 * in a style, kind, element, game event and genre, worded the way a developer asks for it.
 */
export async function setQueries(root) {
  const { closedSets } = await import('../presets.mjs');
  const { readRegistry, loadKinds } = await import('./links-bridge.mjs');
  const sets = await closedSets(root, readRegistry(root), loadKinds(root).filter((k) => k.id !== 'other'));
  const kinds = new Map(loadKinds(root).map((k) => [k.id, k]));
  const say = {
    cat: (m) => `${m.member.replace(/-/g, ' ')} effect`,
    theme: (m) => `${m.member} style effect`,
    cell: (m) => `${m.theme} ${m.cat.replace(/-/g, ' ')} effect`,
    kind: (m) => phraseOf(kinds.get(m.member)?.title ?? m.member.replace(/-/g, ' ')),
    element: (m) => `${m.member} element effect`,
    event: (m) => m.member.split('.').reverse().join(' ').replace(/-/g, ' '),
    genre: (m) => `${phraseOf(m.text).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()} effects`,
  };
  const queries = [];
  for (const [set, list] of Object.entries(sets)) {
    if (!say[set]) continue;
    for (const m of list) queries.push({ q: phraseOf(say[set](m)), from: `${set}:${m.member}` });
  }
  return { v: 1, source: 'sets', queries };
}

/**
 * How much of the whole list has a request: each closed set's members, and the catalogue's domains, families and
 * ideas. { sets: { <set>: [done, of] }, domains: [done, of], families: [done, of], ideas: [done, of] }.
 */
export async function progress(root) {
  const queries = loadQueries(root);
  const from = new Set(queries.map((q) => q.from));
  const asked = new Set(queries.map((q) => q.q));
  // A member counts as asked when its own request was, by whichever list asked it first.
  const wording = new Map([...headQueries(root).queries, ...(await setQueries(root)).queries].map((q) => [q.from, q.q]));
  const done = (key) => from.has(key) || asked.has(wording.get(key));
  const out = { sets: {} };
  const { closedSets } = await import('../presets.mjs');
  const { readRegistry, loadKinds } = await import('./links-bridge.mjs');
  const sets = await closedSets(root, readRegistry(root), loadKinds(root).filter((k) => k.id !== 'other'));
  for (const [set, list] of Object.entries(sets)) out.sets[set] = [list.filter((m) => done(`${set}:${m.member}`)).length, list.length];
  const dir = join(root, 'catalog', 'domains');
  let d = 0, dn = 0, f = 0, fn = 0, i = 0, n = 0;
  for (const name of existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith('.json')) : []) {
    const dom = readJson(join(dir, name));
    let anyD = false;
    for (const fam of dom?.families ?? []) {
      let anyF = false;
      for (const idea of fam.ideas ?? []) { n++; if (from.has(`idea:${dom.id}/${idea.id}`)) { i++; anyF = true; } }
      fn++; if (anyF) { f++; anyD = true; }
    }
    dn++; if (anyD) d++;
  }
  return { ...out, domains: [d, dn], families: [f, fn], ideas: [i, n] };
}

/** Every grade, the latest per result key: Map<key, item>. Also misses per query: Map<q, [{ fit, gap, note, at }]>. */
export function loadGrades(root) {
  const dir = join(root, BENCH_DIR, 'grades');
  const grades = new Map();
  const misses = new Map();
  // Requests a grader ever called a result usable for: the library answers them, so they are not graded again.
  const settled = new Set();
  for (const f of jsonFiles(dir)) {
    const value = readJson(join(dir, f));
    const at = String(value?.at ?? '');
    for (const item of Array.isArray(value?.items) ? value.items : []) {
      if (!item?.q || !item.e || !['y', 'c', 'n'].includes(item.g)) continue;
      const key = resultKey(item.q, item.e, item.o);
      const prev = grades.get(key);
      if (!prev || prev.at <= at) grades.set(key, { ...item, at, by: value.by });
      if (item.g === 'y') settled.add(phraseOf(item.q));
      if (item.fit || item.gap) {
        const q = phraseOf(item.q);
        if (!misses.has(q)) misses.set(q, []);
        misses.get(q).push({ fit: item.fit ?? null, gap: item.gap === true, note: item.note ?? '', at });
      }
    }
  }
  return { grades, misses, settled };
}

/** One result as a run keeps it: effects joined by '+', options per effect (one object for a single effect). */
export function resultOf(m) {
  const steps = m.steps ?? [{ effect: m.effect, options: m.options ?? {} }];
  return {
    e: steps.map((s) => s.effect).join('+'),
    o: steps.length === 1 ? steps[0].options ?? {} : steps.map((s) => s.options ?? {}),
    title: m.title, p: Math.round((m.p ?? 0) * 1000) / 1000, q: Math.round((m.q ?? 0) * 1000) / 1000, level: m.level, why: m.why,
  };
}

/** The split keyword index of a checkout as a store for findIndexed, or null. */
export function localStore(root) {
  const dir = join(root, 'registry', 'k', 'v1');
  if (!existsSync(join(dir, 'manifest.json'))) return null;
  return { manifest: readJson(join(dir, 'manifest.json')), get: async (p) => readJson(join(dir, p)) };
}

/** Run every query through the checkout's keyword index; write <work>/bench/runs/<revision>.json and latest.json. */
export async function run(root, work, { limit = TOP, log = () => {} } = {}) {
  const store = localStore(root);
  if (!store) throw new Error('no keyword index: run node tools/keywords.mjs first');
  const { findIndexed } = await import('../vfx.mjs');
  const queries = loadQueries(root);
  const results = [];
  for (const [i, item] of queries.entries()) {
    const top = await findIndexed(item.q, store, { limit });
    results.push({ q: item.q, from: item.from, top: top.map(resultOf) });
    if ((i + 1) % 250 === 0) log(`${i + 1} of ${queries.length}`);
  }
  const out = { v: 1, revision: store.manifest.revision, registry: store.manifest.registry, at: new Date().toISOString(), limit, results };
  const dir = join(work, 'bench', 'runs');
  mkdirSync(dir, { recursive: true });
  const text = `${JSON.stringify(out)}\n`;
  writeFileSync(join(dir, `${out.revision}.json`), text);
  writeFileSync(join(dir, 'latest.json'), text);
  return out;
}

export const latestRun = (work) => {
  const path = work && join(work, 'bench', 'runs', 'latest.json');
  return path && existsSync(path) ? readJson(path) : null;
};

/**
 * The numbers of one run against the grades: queries, how many are fully graded, hits at rank 1 and in the top 3
 * (graded y; "close" counts c too), and the misses still open: search-word misses (an existing effect fits) and
 * build gaps (nothing fits).
 */
export function report(runData, { grades, misses, settled = new Set() }) {
  let graded = 0, top1 = 0, top3 = 0, close1 = 0, close3 = 0, ungraded = 0;
  // Coverage: of the requests a grader has seen, how many the library answers (a usable result, ever).
  let seen = 0, answered = 0;
  const tagMisses = [];
  const gaps = [];
  // The measured p of each way a result is found: an effect's own words (its find phrases and its exact search words,
  // PRIORS.own) and each level of search-word link (a variant's exact phrases are e links): of graded results, the share y.
  const levels = { own: { y: 0, c: 0, n: 0 }, e: { y: 0, c: 0, n: 0 }, c: { y: 0, c: 0, n: 0 }, l: { y: 0, c: 0, n: 0 } };
  for (const r of runData?.results ?? []) {
    const g = r.top.map((t) => grades.get(resultKey(r.q, t.e, t.o))?.g);
    if (settled.has(r.q)) { seen++; answered++; } else if (r.top.length && g.every(Boolean)) seen++;
    r.top.forEach((t, i) => {
      const level = /^own\b/.test(t.why ?? '') ? 'own' : /\btag:[^ ]*:[a-z]{2}:([ecl]):\d+/.exec(t.why ?? '')?.[1];
      if (level && g[i]) levels[level][g[i]]++;
    });
    if (!settled.has(r.q)) ungraded += g.filter((x) => !x).length;
    if (!r.top.length || g.some((x) => !x)) continue;
    graded++;
    if (g[0] === 'y') top1++;
    if (g.includes('y')) top3++;
    if (g[0] === 'y' || g[0] === 'c') close1++;
    if (g.includes('y') || g.includes('c')) close3++;
    if (!g.includes('y')) {
      const m = (misses.get(r.q) ?? []).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
      if (m?.fit) tagMisses.push({ q: r.q, fit: m.fit, note: m.note });
      else if (m?.gap) gaps.push({ q: r.q, from: r.from, note: m.note });
    }
  }
  const pc = (n) => (graded ? Math.round((n / graded) * 1000) / 10 : 0);
  return {
    revision: runData?.revision ?? null, queries: runData?.results?.length ?? 0, graded, ungraded,
    seen, answered, coverage: seen ? Math.round((answered / seen) * 1000) / 10 : 0,
    top1: pc(top1), top3: pc(top3), close1: pc(close1), close3: pc(close3), tagMisses, gaps,
    levels: Object.fromEntries(Object.entries(levels).map(([k, v]) => {
      const n = v.y + v.c + v.n;
      return [k, { ...v, graded: n, p: n ? Math.round((v.y / n) * 1000) / 1000 : null }];
    })),
  };
}

/** Staged requests and deliberately unsplit controls never enter loadQueries or the work queue. */
export function loadCompound(root) {
  const dir = join(root, BENCH_DIR, 'compound');
  return jsonFiles(dir).flatMap((f) => readJson(join(dir, f)).requests);
}

const glue = new Set('a an the and of on to at in for from with by into as then when it its that'.split(' '));

/** Score ordered clauses separately from the effects played. Only an actual chain can answer a staged request. */
export async function scoreCompound(requests, { splitQuery, find, grades }) {
  const { words, stem } = await import('../../core/find.ts');
  const covers = (clause, part) => {
    const said = new Set(words(clause).map(stem));
    return words(part).filter((w) => !glue.has(w)).every((w) => said.has(stem(w)));
  };
  const known = new Set([...grades.values()].map((g) => phraseOf(g.q)));
  const split = typeof splitQuery === 'function' ? { staged: 0, singles: 0 } : null;
  const counts = () => ({ full: 0, partial: 0, none: 0, ungraded: 0 });
  const strict = counts(), close = counts();
  const controls = { y: 0, c: 0, n: 0, ungraded: 0 };
  let staged = 0, chains = 0, singleChains = 0;
  const results = [];
  for (const { q, parts } of requests) {
    const single = parts.length === 1;
    const clauses = split ? splitQuery(q) : null;
    const correct = split && clauses.length === parts.length && (single || parts.every((p, i) => covers(clauses[i], p)));
    if (correct) split[single ? 'singles' : 'staged']++;
    const top = await find(q);
    const chain = top?.chain === true;
    const steps = top?.steps ?? [];
    const row = { q, clauses, correct, chain, steps, missed: top?.missed ?? [] };
    results.push(row);
    if (single) {
      if (chain) singleChains++;
      const result = top && !chain ? resultOf(top) : null;
      const grade = result ? grades.get(resultKey(parts[0], result.e, result.o))?.g : null;
      controls[grade ?? 'ungraded']++;
      row.parts = [{ q: parts[0], grade: grade ?? null }];
      continue;
    }
    staged++;
    if (chain) chains++;
    // A missing middle stage need not shift every later grade. Use clause labels if available, otherwise order.
    let next = 0;
    row.parts = parts.map((part, i) => {
      const candidate = chain && steps[next];
      const later = candidate?.q && steps.length < parts.length && !covers(candidate.q, part)
        && parts.slice(i + 1).some((p) => covers(candidate.q, p));
      const step = candidate && !later ? steps[next++] : null;
      const grade = step ? grades.get(resultKey(part, step.effect, step.options))?.g : null;
      return { q: part, step: step ? next - 1 : null, grade: grade ?? null };
    });
    const pending = row.parts.some((p) => !known.has(phraseOf(p.q)) || (p.step !== null && !p.grade));
    for (const tally of [strict, close]) {
      const hits = row.parts.filter((p) => p.grade === 'y' || (tally === close && p.grade === 'c')).length;
      if (pending) tally.ungraded++;
      else if (hits === parts.length && steps.length === parts.length) tally.full++;
      else if (hits) tally.partial++;
      else tally.none++;
    }
  }
  return { staged, singles: requests.length - staged, split, ...(split ? {} : { note: 'no splitter yet' }),
    chains, singleChains, strict, close, controls, results };
}

/** Use the ordinary benchmark's local keyword index and grade keys, not a previous run's top answers. */
export async function compound(root) {
  const store = localStore(root);
  if (!store) throw new Error('no keyword index: run node tools/keywords.mjs first');
  const { splitQuery } = await import('../../core/find.ts');
  const { findIndexed } = await import('../vfx.mjs');
  const { grades } = loadGrades(root);
  const find = async (q) => (await findIndexed(q, store, { limit: TOP }))[0];
  return { revision: store.manifest.revision, ...await scoreCompound(loadCompound(root), { splitQuery, find, grades }) };
}

/** Build gaps still open in the latest run: [{ q, from, note }]. */
export function openGaps(root, work) {
  const r = latestRun(work);
  return r ? report(r, loadGrades(root)).gaps : [];
}

/**
 * Open build gaps whose results include one a grader called close (c: the right idea, wrong flavour or details), on
 * a single effect: a variant of that effect may answer them. [{ q, from, note, e, o }], e the first close effect.
 */
export function closeGaps(root, work) {
  const r = latestRun(work);
  if (!r) return [];
  const graded = loadGrades(root);
  const gaps = new Map(report(r, graded).gaps.map((g) => [g.q, g]));
  const out = [];
  for (const x of r.results) {
    const g = gaps.get(x.q);
    if (!g) continue;
    const c = x.top.find((t) => !t.e.includes('+') && graded.grades.get(resultKey(x.q, t.e, t.o))?.g === 'c');
    if (c) out.push({ q: g.q, from: g.from, note: g.note ?? '', e: c.e, o: c.o ?? {} });
  }
  return out;
}
