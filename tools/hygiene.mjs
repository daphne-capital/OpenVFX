#!/usr/bin/env node
// Keyword hygiene: near-duplicate ideas, and names that may never be served.
//
//   node tools/hygiene.mjs fold [--top 10] [--json] [--loose]   ideas folded to one canonical idea (nothing is written);
//                                                       --loose compares titles only, to show near misses
//   node tools/hygiene.mjs check [--json]               exit 1 when a blocked name is in anything served
//   node tools/hygiene.mjs vocab [--limit n]            the catalogue tokens a names job asks about, most frequent first
//
// fold     two ideas are one when their signatures match: the content words of the title, then of the cue, each
//          lower-cased, stripped of a plural or -ing/-ed ending, de-duplicated and sorted. The canonical idea is the
//          first by domain and idea id; the others are its copies.
// check    reads keywords/block.json ({v:1, names:[…]}) and looks for each name, as whole words, in effects' search
//          phrases (registry/index.json: id, title, find, aliases), keywords/head.json, kinds/*.json, and catalogue
//          domain, family and idea titles (all of these are published).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const STOP = new Set('a an and as at by for from in into of off on onto or over the their its it this that these those to up with without while out than then so is are be was were has have'.split(' '));

/** Lower-case word tokens of a text (letters and digits of any script). */
export const tokens = (text) => String(text ?? '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+(?:'\p{L}+)?/gu) ?? [];

/** A crude stem that folds plurals and -ing/-ed forms. */
export function stem(w) {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && (w.endsWith('ied') || w.endsWith('ies'))) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const words = (text) => [...new Set(tokens(text).filter((w) => !STOP.has(w)).map(stem))].sort().join(' ');

/** The signature two ideas share when they are one. */
export const signature = (idea) => `${words(idea.title)}|${words(idea.cue)}`;

/** Every idea of the catalogue, in domain and idea order: yields { domain, domainTitle, family, familyTitle, idea }. */
export function* catalogue(root = ROOT, only = null) {
  const dir = join(root, 'catalog', 'domains');
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    if (only && !only.has(name.slice(0, -5))) continue;
    let d;
    try { d = JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { continue; }
    for (const f of d.families ?? []) for (const i of f.ideas ?? []) yield { domain: d.id ?? name.slice(0, -5), domainTitle: d.title, family: f.id, familyTitle: f.title, idea: i };
  }
}

/** Fold ideas by signature. Returns { ideas, canonical, folded, groups: [[canonical ref, ...copies]] }. */
export function fold(items, { loose = false } = {}) {
  const bySig = new Map();
  let ideas = 0;
  for (const it of items) {
    ideas += 1;
    const sig = loose ? words(it.idea.title) : signature(it.idea);
    const ref = `${it.domain}/${it.idea.id}`;
    const g = bySig.get(sig);
    if (g) g.push(ref); else bySig.set(sig, [ref]);
  }
  const groups = [...bySig.values()].filter((g) => g.length > 1).sort((a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1));
  return { ideas, canonical: bySig.size, folded: ideas - bySig.size, groups };
}

/** A matcher for blocked names: whole words, any case. Returns (text) -> [names found]. */
export function blockMatcher(names) {
  const byFirst = new Map();
  for (const name of names) {
    const seq = tokens(name);
    if (!seq.length) continue;
    if (!byFirst.has(seq[0])) byFirst.set(seq[0], []);
    byFirst.get(seq[0]).push({ name, seq });
  }
  return (text) => {
    if (!byFirst.size) return [];
    const t = tokens(text);
    const found = new Set();
    for (let i = 0; i < t.length; i += 1) {
      for (const { name, seq } of byFirst.get(t[i]) ?? []) if (seq.every((w, k) => t[i + k] === w)) found.add(name);
    }
    return [...found];
  };
}

const readJson = (p, fallback) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; } };

/** Everything served that a blocked name must not be in: yields [where, text]. */
export function* served(root = ROOT, { withCatalogue = true } = {}) {
  const index = readJson(join(root, 'registry', 'index.json'), { effects: [] });
  for (const e of index.effects) {
    yield [`effect ${e.id}`, `${e.id.replace(/[.-]/g, ' ')} ${e.title ?? ''}`];
    for (const v of Object.values(e.find ?? {})) for (const phrase of Array.isArray(v) ? v : [v]) yield [`effect ${e.id} search phrase`, String(phrase)];
    for (const a of e.aliases ?? []) yield [`effect ${e.id} alias`, a.replace(/[.-]/g, ' ')];
  }
  const head = readJson(join(root, 'keywords', 'head.json'), []);
  for (const h of Array.isArray(head) ? head : head?.terms ?? []) {
    if (!h || typeof h !== 'object') continue;
    for (const t of [h.k, ...(h.also ?? []), h.zh].filter(Boolean)) yield [`head ${h.k}`, t];
  }
  const kinds = join(root, 'kinds');
  if (existsSync(kinds)) {
    for (const n of readdirSync(kinds).filter((x) => x.endsWith('.json') && x !== 'kinds.json')) {
      const k = readJson(join(kinds, n), {});
      for (const t of [k.id, k.title, ...(k.words ?? [])].filter(Boolean)) yield [`kind ${n.slice(0, -5)}`, t];
    }
  }
  if (withCatalogue) {
    let lastDomain = null, lastFamily = null;
    for (const it of catalogue(root)) {
      if (lastDomain !== it.domain) { lastDomain = it.domain; yield [`catalogue ${it.domain}`, it.domainTitle ?? '']; }
      if (lastFamily !== `${it.domain}/${it.family}`) { lastFamily = `${it.domain}/${it.family}`; yield [`catalogue ${lastFamily}`, it.familyTitle ?? '']; }
      yield [`catalogue ${it.domain}/${it.idea.id}`, it.idea.title ?? ''];
    }
  }
}

/** Blocked names found in what is served: [{ where, names }]. */
export function checkBlocked(names, sources) {
  const match = blockMatcher(names);
  const hits = [];
  const seen = new Set();
  for (const [where, text] of sources) {
    const found = match(text);
    if (!found.length) continue;
    const key = `${where}|${found.join(',')}`;
    if (!seen.has(key)) { seen.add(key); hits.push({ where, names: found }); }
  }
  return hits;
}

/**
 * The catalogue vocabulary a names job asks about: words written with a capital inside a sentence of a cue (not
 * after a full stop), most frequent first. A word also written in lower case at least as often is an ordinary word
 * and is left out, and so are words the block list already decided.
 */
export function vocabulary(items, { decided = new Set() } = {}) {
  const caps = new Map();
  const lower = new Map();
  for (const it of items) {
    let start = true;
    for (const m of String(it.idea.cue ?? '').matchAll(/[A-Za-z][A-Za-z'-]*|[.!?:;]/g)) {
      const w = m[0];
      if (w.length === 1 && '.!?:;'.includes(w)) { start = true; continue; }
      if (w.length >= 3) {
        const c = w.charCodeAt(0);
        if (c >= 65 && c <= 90) { if (!start) caps.set(w, (caps.get(w) ?? 0) + 1); }
        else lower.set(w, (lower.get(w) ?? 0) + 1);
      }
      start = false;
    }
  }
  const out = [];
  for (const [w, n] of caps) {
    const low = w.toLowerCase();
    if (decided.has(low) || (lower.get(low) ?? 0) >= n) continue;
    out.push({ w, n });
  }
  return out.sort((a, b) => b.n - a.n || (a.w < b.w ? -1 : 1));
}

/** keywords/block.json, or the empty list. */
export function blockList(root = ROOT) {
  return { v: 1, names: [], ...(readJson(join(root, 'keywords', 'block.json'), null) ?? {}) };
}

async function main(argv) {
  const cmd = argv[0];
  const flag = (n, d) => { const i = argv.indexOf(n); return i === -1 ? d : argv[i + 1]; };
  const t0 = performance.now();
  const secs = () => ((performance.now() - t0) / 1000).toFixed(1);
  if (cmd === 'fold') {
    const r = fold(catalogue(ROOT), { loose: argv.includes('--loose') });
    const top = Number(flag('--top', 10));
    if (argv.includes('--json')) { console.log(JSON.stringify({ ideas: r.ideas, canonical: r.canonical, folded: r.folded, groups: r.groups.length, largest: r.groups.slice(0, top) })); return 0; }
    for (const g of r.groups.slice(0, top)) console.log(`  ${g.length} x ${g[0]}  (also ${g.slice(1, 4).join(', ')}${g.length > 4 ? ', …' : ''})`);
    console.log(`${r.ideas} ideas: ${r.canonical} canonical, ${r.folded} folded into ${r.groups.length} groups; ${secs()} s`);
    return 0;
  }
  if (cmd === 'check') {
    const { names } = blockList(ROOT);
    const hits = checkBlocked(names, served(ROOT));
    if (argv.includes('--json')) console.log(JSON.stringify({ names: names.length, hits }));
    else {
      for (const h of hits.slice(0, 40)) console.log(`  blocked ${h.names.join(', ')} in ${h.where}`);
      if (hits.length > 40) console.log(`  … ${hits.length - 40} more`);
      console.log(`${names.length} blocked names; ${hits.length} places serve one; ${secs()} s`);
    }
    return hits.length ? 1 : 0;
  }
  if (cmd === 'vocab') {
    const v = vocabulary(catalogue(ROOT), { decided: new Set(blockList(ROOT).names.map((n) => n.toLowerCase())) });
    for (const x of v.slice(0, Number(flag('--limit', 50)))) console.log(`${x.n}\t${x.w}`);
    console.log(`${v.length} tokens; ${secs()} s`);
    return 0;
  }
  console.error('usage: node tools/hygiene.mjs fold [--top n] [--json] [--loose] | check [--json] | vocab [--limit n]');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
