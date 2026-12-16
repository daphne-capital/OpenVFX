#!/usr/bin/env node
// Presets: keyword -> effect with settings, made by code, checked by code.
//   node tools/presets.mjs compile [--domain d | --set head|cat|theme|cell|kind|element|event|genre] [--workers n]
//        candidates for every catalogue idea and every closed-set member, at most 3 per keyword, written as
//        registry/compiled/<domain>.json and registry/compiled/sets/<set>.json (generated, never committed).
//        Only files whose text changed are written.
//   node tools/presets.mjs validate [--file <links.json>]   every judged link file (or one file) checked as data
//   node tools/presets.mjs draw [--file <links.json>] [--limit n] [--samples 12]
//        plays each link without a browser: it must draw and differ from the effect played with no settings.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ROOT } from './lib/effects.mjs';
import { canon, coloursIn, compiledDir, effectFile, effectHash, forgetHashes, hashOf, linkFileText, linkProblems, listsOf, playable, readLinkFile, sortLinks, words, writeIfChanged } from './lib/links.mjs';
import { loadKinds, loadTags, qOf, readRegistry } from './lib/links-bridge.mjs';

/** How a compiled candidate was made. Calibration measures each rule, so there are few. */
export const RULES = ['own', 'kind+words', 'kind-only', 'words-only', 'pair', 'member'];
const MAX = 3;
const MIN_WORDS = 2.5;       // a words score below this is not a match by words
const COMMON = 0.2;          // a word in more than this share of effects says nothing about which one

// ------------------------------------------------------------------------------------------------------- the matcher

/** Weighted words of an effect's record: its title and search phrases count most. */
function effectWords(e) {
  const w = new Map();
  const add = (text, weight) => { for (const t of words(text)) if ((w.get(t) ?? 0) < weight) w.set(t, weight); };
  add((e.variants ?? []).map((v) => v.name).join(' '), 0.5);
  add(e.use, 1);
  add(e.category, 1.5);
  add(e.id.split('.')[1], 2);
  add(e.title, 3);
  add((e.find?.en ?? []).join(' '), 3);
  return w;
}

/**
 * Everything compile needs, built once (also once per worker): the effects that may be served (q > 0), an inverted
 * index over their words, kinds and their words.
 */
export function buildMatcher({ root = ROOT, reg } = {}) {
  reg ??= readRegistry(root);
  const tagOf = loadTags(root, reg);
  const kinds = loadKinds(root).filter((k) => k.id !== 'other');
  const fx = reg.effects.filter((e) => qOf(e) > 0).sort((a, b) => (a.id < b.id ? -1 : 1)).map((rec) => {
    const tag = tagOf(rec.id) ?? {};
    const w = effectWords(rec);
    return { rec, id: rec.id, kind: tag.kind ?? null, kind2: tag.kind2 ?? null, objects: tag.objects ?? [], bare: tag.bare, w, norm: 1 + Math.sqrt(w.size) / 6, q: qOf(rec) };
  });
  const df = new Map();
  for (const f of fx) for (const t of f.w.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const N = fx.length;
  const idf = new Map();
  const index = new Map();
  for (const [t, n] of df) if (n / N <= COMMON) idf.set(t, Math.log(N / n));
  fx.forEach((f, i) => { for (const [t, w] of f.w) if (idf.has(t)) (index.get(t) ?? index.set(t, []).get(t)).push([i, w]); });
  // Kinds by their words, with their own idf over kinds.
  const kdf = new Map();
  for (const k of kinds) for (const t of new Set(k.words)) kdf.set(t, (kdf.get(t) ?? 0) + 1);
  const kindWords = kinds.map((k) => ({ id: k.id, w: new Set(k.words) }));
  const kidf = (t) => Math.log((kinds.length + 1) / ((kdf.get(t) ?? 0) + 0.5));
  const byKind = new Map();
  fx.forEach((f, i) => { for (const k of [f.kind, f.kind2]) if (k) (byKind.get(k) ?? byKind.set(k, []).get(k)).push(i); });
  const names = new Map(fx.map((f, i) => [f.id.split('.')[1], i]));
  // Words the kinds use to say what they draw (glow, spark, ripple...): in a query they count more than props do.
  const visual = new Set(kinds.flatMap((k) => k.words));
  return { root, reg, fx, idf, index, kinds, kindWords, kidf, byKind, names, tagOf, visual, fileHash: (id) => effectHash(root, id) };
}

/** Words of a query with their weights: Map word -> weight (the largest one given). */
export function queryOf(parts) {
  const q = new Map();
  for (const [text, weight] of parts) for (const t of words(text)) if ((q.get(t) ?? 0) < weight) q.set(t, weight);
  return q;
}

/** Effects by words: [{ i, s }] best first (ties by id), only those that share at least one telling word. */
export function rankWords(m, q, limit = 12) {
  const score = new Map();
  for (const [t, qw] of q) {
    const list = m.index.get(t);
    if (!list) continue;
    const v = qw * m.idf.get(t) * (m.visual.has(t) ? 1.5 : 1);
    for (const [i, w] of list) score.set(i, (score.get(i) ?? 0) + v * w);
  }
  return [...score].map(([i, s]) => ({ i, s: s / m.fx[i].norm })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit);
}

/** Kinds by words: [{ id, s }] best first. */
export function rankKinds(m, q) {
  return m.kindWords.map((k) => {
    let s = 0;
    for (const [t, qw] of q) if (k.w.has(t)) s += qw * m.kidf(t);
    return { id: k.id, s };
  }).filter((k) => k.s > 0).sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
}

/** The variant whose name and description share the most telling words with the query, if clearly any. */
function pickVariant(m, f, q) {
  let best = null;
  for (const v of f.rec.variants ?? []) {
    let s = 0;
    for (const t of new Set(words(`${v.name} ${v.about ?? ''}`))) if (q.has(t)) s += q.get(t) * (m.idf.get(t) ?? 0.5);
    if (s >= 4 && (!best || s > best.s)) best = { name: v.name, s };
  }
  return best?.name;
}

/**
 * A variant can turn off all the parts except the prop, even if the base effect draws fine without it.
 * Play each combination once per theme before compiling. Use the same frame requirement as draw and
 * resolve-check. Only the small set that needs the prop travels to the domain workers.
 */
export async function requiredObjects(m) {
  const { stage, sampleTimes, seek } = await import('./lib/behave.mjs');
  const { THEMES } = await import('../themes/index.ts');
  const keep = new Map();
  for (const f of m.fx) {
    if (!f.objects.length || f.bare === 'n') continue;
    const def = (await import(pathToFileURL(join(m.root, effectFile(f.id))).href)).default;
    const times = sampleTimes(def, 12);
    const hidden = playable({ objects: false }, f.objects);
    for (const variant of ['', ...(f.rec.variants ?? []).map((v) => v.name)]) {
      const style = variant ? { ...hidden, variant } : hidden;
      for (const theme of THEMES) {
        const s = stage(def, { theme, style });
        let drawn = 0;
        for (const t of times) {
          const frame = seek(s, def, t);
          if (frame.markCount + frame.vertCount + frame.items.length > 0) drawn++;
          if (drawn >= Math.ceil(times.length / 3)) break;
        }
        if (drawn < Math.ceil(times.length / 3)) {
          if (!keep.has(f.id)) keep.set(f.id, new Set());
          keep.get(f.id).add(variant);
          break;
        }
      }
    }
  }
  return keep;
}

/** Hide unrelated props only when the chosen variant still draws across the themes. */
function settingsFor(m, f, q, colours, { own = false, extra = {} } = {}) {
  const o = {};
  const variant = pickVariant(m, f, q);
  if (variant) o.variant = variant;
  if (colours.length) o.colors = colours;
  if (!own && f.objects.length && f.bare !== 'n' && !m.keepObjects?.get(f.id)?.has(variant ?? '')) o.objects = false;
  return { ...o, ...extra };
}

const timingFits = (idea, effect) => {
  const once = (t) => t === 'once' || t === 'reactive' || t === 'transition';
  return once(idea) === once(effect);
};

function candidate(m, k, ids, os, rule) {
  const e = ids.length === 1 ? ids[0] : ids;
  const o = ids.length === 1 ? os[0] : os;
  return { k, e, o, rule, h: hashOf(ids.map(m.fileHash), o) };
}

/**
 * At most 3 candidates for one catalogue idea. `assigned` is the family's kinds from catalog/kinds ([kind, kind2?]
 * or ['other']), or null when no one has assigned it yet (then the kinds are read from the words).
 */
export function compileIdea(m, domain, family, idea, assigned = null) {
  const k = `idea:${domain.id}/${idea.id}`;
  const q = queryOf([[domain.title, 0.25], [family.title, 0.5], [(idea.controls ?? []).join(' '), 0.5], [idea.cue, 1], [idea.title, 2]]);
  const colours = coloursIn(`${idea.title} ${idea.cue}`);
  let kinds = assigned?.filter((x) => x !== 'other') ?? null;
  if (!kinds) {
    const r = rankKinds(m, q);
    // Read from the words only when one kind clearly leads; two kinds (a pair) only when someone assigned them.
    kinds = r.length && r[0].s >= 8 && r[0].s >= 1.3 * (r[1]?.s ?? 0) ? [r[0].id] : [];
  }
  const out = [];
  const used = new Set();
  const own = m.names.get(idea.id);
  if (own !== undefined) {
    const f = m.fx[own];
    out.push(candidate(m, k, [f.id], [settingsFor(m, f, q, colours, { own: true })], 'own'));
    used.add(own);
  }
  const ranked = rankWords(m, q, 24);
  const wordScore = new Map(ranked.map((r) => [r.i, r.s]));
  const top = ranked[0]?.s ?? 0;
  const pool = new Map(ranked.map((r) => [r.i, r.s]));
  for (const kind of kinds) for (const i of m.byKind.get(kind) ?? []) if (!pool.has(i)) pool.set(i, 0);
  const scored = [...pool].map(([i, s]) => {
    const f = m.fx[i];
    const inKind = kinds.length > 0 && (f.kind === kinds[0] || (kinds[1] && f.kind === kinds[1]));
    const bonus = inKind ? Math.max(1.5, 0.35 * top) : 0;
    const time = timingFits(idea.timing, f.rec.timing) ? 1.1 : 1;
    return { i, s: (s + bonus) * time, words: s, inKind };
  }).filter((x) => !used.has(x.i) && (x.words >= MIN_WORDS || x.inKind)).sort((a, b) => b.s - a.s || a.i - b.i);
  for (const x of scored) {
    if (out.length >= MAX) break;
    const f = m.fx[x.i];
    const rule = x.inKind ? (x.words >= MIN_WORDS ? 'kind+words' : 'kind-only') : 'words-only';
    out.push(candidate(m, k, [f.id], [settingsFor(m, f, q, colours)], rule));
    used.add(x.i);
  }
  // Two kinds named: the best effect of each, played together, takes the last place.
  if (kinds.length === 2) {
    const best = (kind) => (m.byKind.get(kind) ?? []).map((i) => ({ i, s: wordScore.get(i) ?? 0 })).sort((a, b) => b.s - a.s || a.i - b.i)[0];
    const a = best(kinds[0]);
    const b = best(kinds[1]);
    if (a && b && a.i !== b.i) {
      const fa = m.fx[a.i];
      const fb = m.fx[b.i];
      const pair = candidate(m, k, [fa.id, fb.id], [settingsFor(m, fa, q, colours), settingsFor(m, fb, q, colours)], 'pair');
      if (out.length >= MAX) out[MAX - 1] = pair;
      else out.push(pair);
    }
  }
  return out;
}

/** Every idea of one domain file. */
export function compileDomain(m, d, assignedFile = null) {
  const out = [];
  for (const fam of d.families ?? []) {
    const assigned = assignedFile?.families?.[fam.id] ?? null;
    for (const idea of fam.ideas ?? []) out.push(...compileIdea(m, d, fam, idea, assigned));
  }
  return sortLinks(out);
}

// --------------------------------------------------------------------------------------------------- closed sets

/** The members of every closed set, with the words that describe each: { set: [{ member, text, also? }] }. */
export async function closedSets(root, reg, kinds) {
  const url = (p) => pathToFileURL(join(root, p)).href;
  const cats = [...new Set(reg.effects.map((e) => e.category))].sort();
  const themes = [...reg.themes].sort();
  const { ELEMENTS } = await import(url('elements/index.ts'));
  const { EVENTS } = await import(url('events/vocabulary.ts'));
  let GENRES = [];
  try { ({ GENRES } = await import(url('site/genres.ts'))); } catch {}
  let head = [];
  try { const h = JSON.parse(readFileSync(join(root, 'keywords', 'head.json'), 'utf8')); head = Array.isArray(h) ? h : h.terms ?? []; } catch {}
  return {
    cat: cats.map((c) => ({ member: c, text: c })),
    theme: themes.map((t) => ({ member: t, text: t })),
    cell: cats.flatMap((c) => themes.map((t) => ({ member: `${c}/${t}`, text: c, cat: c, theme: t }))),
    kind: kinds.map((k) => ({ member: k.id, text: `${k.title} ${k.words.join(' ')}` })),
    head: head.map((h) => ({ member: h.k, text: [h.k, ...(h.also ?? [])].join(' ') })),
    element: ELEMENTS.map((e) => ({ member: e.id, text: `${e.id} ${e.title ?? ''}` })),
    event: EVENTS.map((e) => ({ member: e.name, text: `${e.name.replace(/\./g, ' ')} ${e.about}` })),
    genre: GENRES.map((g) => ({ member: g.id, text: g.title, categories: g.categories, theme: g.defaultTheme })),
  };
}

/** Ranked effects for one closed-set member, as compiled candidates. */
export function compileMember(m, set, x, ctx) {
  const k = `${set}:${x.member}`;
  const pick = (list, extra = {}) => list.slice(0, MAX).map(({ i, rule }) => {
    const f = m.fx[i];
    return candidate(m, k, [f.id], [settingsFor(m, f, queryOf([[x.text, 1]]), [], { extra })], rule);
  });
  const byWords = (text, filter = () => true) => rankWords(m, queryOf([[text, 1]]), 40).filter((r) => filter(m.fx[r.i]) && r.s >= 1).map((r) => ({ i: r.i, rule: 'words-only' }));
  const members = (filter, text) => {
    const words = new Map(rankWords(m, queryOf([[text, 1]]), 400).map((r) => [r.i, r.s]));
    return m.fx.map((f, i) => ({ f, i })).filter(({ f }) => filter(f))
      .sort((a, b) => (words.get(b.i) ?? 0) - (words.get(a.i) ?? 0) || b.f.q - a.f.q || a.i - b.i).map(({ i }) => ({ i, rule: 'member' }));
  };
  if (set === 'cat') return pick(members((f) => f.rec.category === x.member, x.text));
  if (set === 'cell') return pick(members((f) => f.rec.category === x.cat, x.text), { theme: x.theme });
  if (set === 'theme') {
    // Effects whose tags grade them yes in this theme; failing that the first members of the categories games
    // in this theme use most (site/genres.ts default themes).
    const graded = m.fx.map((f, i) => ({ f, i })).filter(({ f }) => m.tagOf(f.id)?.themes?.[x.member] === 'y').map(({ i }) => ({ i, rule: 'member' }));
    const cats = [...new Set(ctx.genres.filter((g) => g.theme === x.member).flatMap((g) => g.categories))];
    const fallback = (cats.length ? cats : ['explosion', 'impact', 'pickup']).map((c) => members((f) => f.rec.category === c, c)[0]).filter(Boolean);
    return pick([...graded, ...fallback], { theme: x.member });
  }
  if (set === 'kind') {
    const list = members((f) => f.kind === x.member, x.text);
    return pick(list.length ? list : byWords(x.text));
  }
  if (set === 'element') return pick(members((f) => f.rec.elemental === true, x.text), { element: x.member });
  if (set === 'event') {
    const bound = ctx.bindings[x.member]?.effect;
    const list = members((f) => (f.rec.events ?? []).includes(x.member), x.text);
    const first = bound !== undefined ? m.fx.findIndex((f) => f.id === bound) : -1;
    const ranked = first >= 0 ? [{ i: first, rule: 'member' }, ...list.filter((r) => r.i !== first)] : list;
    return pick(ranked.length ? ranked : byWords(x.text));
  }
  if (set === 'genre') {
    const list = (x.categories ?? []).map((c) => members((f) => f.rec.category === c, c)[0]).filter(Boolean);
    return pick(list, x.theme ? { theme: x.theme } : {});
  }
  if (set === 'head') {
    const q = queryOf([[x.text, 1]]);
    const kinds = rankKinds(m, q);
    const kind = kinds[0]?.s >= 3 ? kinds[0].id : null;
    return pick(rankWords(m, q, 12).filter((r) => r.s >= 1).map((r) => ({ i: r.i, rule: kind && m.fx[r.i].kind === kind ? 'kind+words' : 'words-only' })));
  }
  return [];
}

export async function compileSets(m, only = null) {
  const sets = await closedSets(m.root, m.reg, m.kinds);
  let bindings = {};
  try { ({ BINDINGS: bindings } = await import(pathToFileURL(join(m.root, 'events/bindings.ts')).href)); } catch {}
  const ctx = { genres: sets.genre, bindings };
  const out = {};
  for (const [set, list] of Object.entries(sets)) {
    if (only && set !== only) continue;
    out[set] = sortLinks(list.flatMap((x) => compileMember(m, set, x, ctx)));
  }
  return out;
}

// ------------------------------------------------------------------------------------------------- compile command

const domainFiles = (root) => readdirSync(join(root, 'catalog', 'domains')).filter((n) => n.endsWith('.json')).sort();
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

/** Compile a list of domain files into registry/compiled/. Returns { files, written, links, rules }. */
function compileFiles(m, names) {
  const res = { files: 0, written: 0, links: 0, ideas: 0, rules: {} };
  for (const name of names) {
    const d = JSON.parse(readFileSync(join(m.root, 'catalog', 'domains', name), 'utf8'));
    if (!Array.isArray(d?.families)) throw new Error(`Missing families in catalog/domains/${name}`);
    const links = compileDomain(m, d, readJson(join(m.root, 'catalog', 'kinds', name)));
    res.files += 1;
    res.links += links.length;
    for (const f of d.families ?? []) res.ideas += (f.ideas ?? []).length;
    for (const l of links) res.rules[l.rule] = (res.rules[l.rule] ?? 0) + 1;
    if (writeIfChanged(join(compiledDir(m.root), name), linkFileText(links))) res.written += 1;
  }
  return res;
}

if (!isMainThread && workerData?.task === 'compile') {
  const m = buildMatcher({ root: workerData.root });
  m.keepObjects = workerData.keepObjects;
  parentPort.postMessage(compileFiles(m, workerData.names));
}

export async function compile({ root = ROOT, domain, set, workers } = {}) {
  const t0 = performance.now();
  forgetHashes();
  const total = { files: 0, written: 0, links: 0, ideas: 0, rules: {} };
  const addUp = (r) => { for (const k of ['files', 'written', 'links', 'ideas']) total[k] += r[k]; for (const [k, v] of Object.entries(r.rules)) total.rules[k] = (total.rules[k] ?? 0) + v; };
  const m = buildMatcher({ root });
  m.keepObjects = await requiredObjects(m);
  total.keptObjects = [...m.keepObjects.values()].reduce((n, v) => n + v.size, 0);
  if (!set) {
    const names = domain ? [`${domain}.json`] : domainFiles(root);
    const n = Math.max(1, Math.min(workers ?? Math.max(1, availableParallelism() - 2), 8, Math.ceil(names.length / 200)));
    if (n === 1) addUp(compileFiles(m, names));
    else {
      const chunks = Array.from({ length: n }, (_, i) => names.filter((_, j) => j % n === i));
      const results = await Promise.all(chunks.map((c) => new Promise((ok, fail) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { task: 'compile', root, names: c, keepObjects: m.keepObjects } });
        w.once('message', ok);
        w.once('error', fail);
      })));
      results.forEach(addUp);
    }
  }
  if (!domain) {
    const sets = await compileSets(m, set);
    for (const [name, links] of Object.entries(sets)) {
      total.links += links.length;
      for (const l of links) total.rules[l.rule] = (total.rules[l.rule] ?? 0) + 1;
      total.sets = { ...(total.sets ?? {}), [name]: links.length };
      if (writeIfChanged(join(compiledDir(root), 'sets', `${name}.json`), linkFileText(links))) total.written += 1;
    }
  }
  total.ms = Math.round(performance.now() - t0);
  return total;
}

// ------------------------------------------------------------------------------------------------ validate and draw

/** Every committed judged link file: catalog/presets/*.json and keywords/links/*.json. */
export function judgedFiles(root = ROOT) {
  const list = [];
  for (const dir of ['catalog/presets', 'keywords/links']) {
    const abs = join(root, dir);
    if (existsSync(abs)) for (const n of readdirSync(abs).filter((x) => x.endsWith('.json')).sort()) list.push(join(abs, n));
  }
  return list;
}

export function validate({ root = ROOT, files } = {}) {
  const reg = readRegistry(root);
  const byId = new Map(reg.effects.map((e) => [e.id, e]));
  const lists = listsOf(reg, root);
  const res = { files: 0, links: 0, bad: [], stale: 0 };
  for (const file of files ?? judgedFiles(root)) {
    res.files += 1;
    let links;
    try { links = readLinkFile(file); } catch (error) { res.bad.push(`${relative(root, file)}: not JSON (${error.message.slice(0, 60)})`); continue; }
    for (const l of links) {
      res.links += 1;
      const p = linkProblems(l, byId, lists, { judged: !l.rule });
      if (p.length) res.bad.push(`${relative(root, file)} ${l.k} ${[l.e].flat().join('+')}: ${p.join('; ')}`);
      else {
        try { if (hashOf([l.e].flat().map((id) => effectHash(root, id)), l.o) !== l.h) res.stale += 1; } catch { res.stale += 1; }
      }
    }
  }
  return res;
}

/** Play links without a browser. Returns [{ link, verdict, drawn, changed, warnings }]. */
export async function draw(links, { root = ROOT, samples = 12 } = {}) {
  const url = (p) => pathToFileURL(join(root, p)).href;
  const { stage, sampleTimes, seek, digest } = await import(url('tools/lib/behave.mjs'));
  const { THEMES } = await import(url('themes/index.ts'));
  const { ELEMENTS } = await import(url('elements/index.ts'));
  const reg = readRegistry(root);
  const tagOf = loadTags(root, reg);
  const defs = new Map();
  const def = async (id) => {
    if (!defs.has(id)) { const [c, n] = id.split('.'); defs.set(id, (await import(url(`effects/${c}/${n}.ts`))).default); }
    return defs.get(id);
  };
  const style = (o) => {
    const s = { ...o };
    if (typeof s.theme === 'string') s.theme = THEMES.find((t) => t.id === s.theme);
    if (typeof s.element === 'string') s.element = ELEMENTS.find((e) => e.id === s.element) ?? null;
    return s;
  };
  const run = (d, st) => {
    const s = stage(d, { style: st, seed: 1 });
    return { rows: sampleTimes(d, samples).map((t) => { const f = seek(s, d, t); return { draw: f.markCount + f.vertCount + f.items.length, dig: digest(f) }; }), warnings: s.log.warnings };
  };
  const out = [];
  for (const link of links) {
    const ids = [link.e].flat();
    const os = Array.isArray(link.e) ? link.o : [link.o];
    let verdict = 'OK';
    const notes = [];
    try {
      for (const [n, id] of ids.entries()) {
        const d = await def(id);
        const base = run(d, {});
        const mine = run(d, style(playable(os[n] ?? {}, tagOf(id)?.objects ?? [])));
        const drawn = mine.rows.filter((r) => r.draw > 0).length;
        const changed = mine.rows.filter((r, i) => r.dig !== base.rows[i].dig).length;
        const empty = Object.keys(os[n] ?? {}).length === 0;
        const v = drawn < Math.ceil(samples / 3) ? 'EMPTY' : changed === 0 && !empty ? 'NO-CHANGE' : mine.warnings.length ? 'WARN' : 'OK';
        if (v !== 'OK' && verdict === 'OK') verdict = v;
        notes.push(`${id} drawn ${drawn}/${samples} changed ${changed}/${samples}${mine.warnings.length ? ` warn ${[...new Set(mine.warnings)].join(' | ')}` : ''}`);
      }
    } catch (error) {
      verdict = 'ERROR';
      notes.push(String(error?.message ?? error).split('\n')[0]);
    }
    out.push({ link, verdict, notes });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------- CLI

function flags(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) { const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) a[argv[i].slice(2)] = true; else { a[argv[i].slice(2)] = v; i += 1; } } else a._.push(argv[i]);
  }
  return a;
}

if (isMainThread && import.meta.filename === process.argv[1]) {
  const a = flags(process.argv.slice(2));
  const cmd = a._[0];
  if (cmd === 'compile') {
    const r = await compile({ domain: a.domain, set: a.set, workers: a.workers ? Number(a.workers) : undefined });
    console.log(`compiled ${r.files} domain(s), ${r.ideas} ideas, ${r.links} candidates; ${r.written} file(s) written; ${(r.ms / 1000).toFixed(1)} s`);
    console.log(`Kept objects for ${r.keptObjects} base or variant settings that otherwise draw too little.`);
    console.log(`by rule: ${Object.entries(r.rules).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (r.sets) console.log(`sets: ${Object.entries(r.sets).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  } else if (cmd === 'validate') {
    const r = validate({ files: a.file ? [a.file] : undefined });
    for (const line of r.bad.slice(0, 20)) console.log(`BAD  ${line}`);
    console.log(`${r.files} file(s), ${r.links} link(s), ${r.bad.length} bad, ${r.stale} stale (h no longer matches the effect file)`);
    process.exit(r.bad.length ? 1 : 0);
  } else if (cmd === 'draw') {
    const files = a.file ? [a.file] : judgedFiles();
    let links = files.flatMap((f) => readLinkFile(f));
    const seen = new Set();
    links = links.filter((l) => { const key = `${[l.e].flat().join('+')}|${canon(l.o)}`; if (seen.has(key)) return false; seen.add(key); return true; });
    if (a.limit) links = links.slice(0, Number(a.limit));
    const res = await draw(links, { samples: a.samples ? Number(a.samples) : 12 });
    const bad = res.filter((r) => r.verdict !== 'OK');
    for (const r of bad.slice(0, 20)) console.log(`${r.verdict.padEnd(9)} ${r.link.k} ${[r.link.e].flat().join('+')}: ${r.notes.join('; ')}`);
    console.log(`${res.length} distinct settings played, ${res.length - bad.length} OK, ${bad.length} flagged`);
    process.exit(bad.length ? 1 : 0);
  } else {
    console.error('usage: node tools/presets.mjs compile [--domain d | --set s] | validate [--file f] | draw [--file f] [--limit n]');
    process.exit(2);
  }
}
