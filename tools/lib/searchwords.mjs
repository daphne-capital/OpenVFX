// Search words: the phrases a tagger wrote for an effect after looking at it, kept in registry/tags/<id>.json under
// `search`, so any words a game or an agent sends can find the effect (and the variant it describes).
//
//   search: { en: {e, c, l}, zh?: {e, c, l}, variants: { <variant name>: {e, c, l} }, by, at, src }
//   learned: [phrases]   queries a benchmark grader said this effect fits although search missed it (level e)
//
// Every phrase has a closeness level, and each level a match probability p (TAG_P until the benchmark measures it):
//   e  exact: someone who types it wants exactly this effect;
//   c  close: this effect is a good answer, but others could be too;
//   l  loose: a related use, scene, genre or mood; this effect is one of many answers.
// A plain list (an answer written before levels) counts as close.
//
// The `words` job type writes them (tools/work/types/words.mjs). The keyword index reads them (tools/lib/keywords.mjs):
// an effect's exact phrases join its own find phrases, so a query naming only some of their words still finds it as
// strongly as its own words do (an effect's own words have p PRIORS.own, the same as TAG_P.e). Every other phrase
// becomes one link with its level's p, id `tag:<effect>[#<variant>]:<lang>:<level>:<n>`, and a variant's phrases play
// that variant. Search ranks by p * q, so it picks the closest. They are data, never part of the effect file, so
// writing them leaves every judged link current.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const LIMITS = { en: [20, 40], exact: 5, zh: [0, 12], variant: [3, 8], words: 5, chars: 48, zhChars: 16 };
export const LEVELS = ['e', 'c', 'l'];
/** The match probability of a phrase of each level until calibration.json's `tag` measures it. */
export const TAG_P = { e: 0.8, c: 0.5, l: 0.25 };

/** Phrases by level from a stored or answered value: { e, c, l } lists; a plain list counts as close. */
export function graded(value) {
  const list = (x) => (Array.isArray(x) ? x : []);
  if (Array.isArray(value)) return { e: [], c: value, l: [] };
  const v = value && typeof value === 'object' ? value : {};
  return { e: list(v.e), c: list(v.c), l: list(v.l) };
}
const isGraded = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => LEVELS.includes(k)) && LEVELS.some((k) => Array.isArray(v[k]));
const STOP = new Set(['a', 'an', 'the', 'and', 'of', 'for', 'with', 'on', 'in', 'to', 'vfx', 'effect', 'effects']);
const CJK = /[㐀-鿿豈-﫿]/;

/** A phrase as stored and indexed: lower case, single spaces, trimmed. */
export const phraseOf = (text) => String(text ?? '').toLowerCase().trim().replace(/\s+/g, ' ');
const latinWords = (text) => phraseOf(text).normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) ?? [];

/** Blocked terms (brands, games, characters) as lower-case phrases, from keywords/block.json. */
export function blockedTerms(root) {
  const path = join(root, 'keywords', 'block.json');
  if (!existsSync(path)) return new Set();
  const value = JSON.parse(readFileSync(path, 'utf8'));
  const list = Array.isArray(value) ? value : [value?.names, value?.terms, value?.block].find(Array.isArray) ?? [];
  return new Set(list.map((t) => (typeof t === 'string' ? t : t?.k ?? t?.name ?? t?.term)).filter((t) => typeof t === 'string').map(phraseOf));
}

/** The blocked term a phrase contains as whole words, or null. */
export function blockedIn(phrase, blocked) {
  if (!blocked?.size) return null;
  const w = latinWords(phrase);
  for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= Math.min(w.length, i + 6); j++) {
    const run = w.slice(i, j).join(' ');
    if (blocked.has(run)) return run;
  }
  const p = phraseOf(phrase);
  for (const term of blocked) if (CJK.test(term) && p.includes(term)) return term;
  return null;
}

/** Problems with one English phrase: empty, too long, not plain words, only stop words, blocked. */
export function enProblem(phrase, blocked) {
  if (typeof phrase !== 'string' || !phrase.trim()) return 'is empty';
  const p = phraseOf(phrase);
  if (p.length > LIMITS.chars) return `is longer than ${LIMITS.chars} characters`;
  if (!/^[a-z0-9][a-z0-9 '\-]*$/.test(p)) return 'may use only lower-case letters, digits, spaces, hyphens and apostrophes';
  const w = latinWords(p);
  if (w.length > LIMITS.words) return `has more than ${LIMITS.words} words`;
  if (!w.some((x) => !STOP.has(x))) return 'has no word but stop words';
  const b = blockedIn(p, blocked);
  if (b) return `names a blocked term (${b})`;
  return null;
}

/** Problems with one Chinese phrase. */
export function zhProblem(phrase, blocked) {
  if (typeof phrase !== 'string' || !phrase.trim()) return 'is empty';
  const p = phraseOf(phrase);
  if (!CJK.test(p) || /[a-z]/.test(p)) return 'must be Chinese characters';
  if (p.length > LIMITS.zhChars) return `is longer than ${LIMITS.zhChars} characters`;
  const b = blockedIn(p, blocked);
  if (b) return `names a blocked term (${b})`;
  return null;
}

/**
 * Every problem with one effect's answer `a` ({ id, en, zh?, variants }) given its declared variant names.
 * Returns a list of messages, each starting with the effect id.
 */
export function wordsProblems(a, variantNames, blocked) {
  const out = [];
  const id = a?.id ?? '?';
  const list = (name, value, [min, max], check, exact = 0) => {
    if (!isGraded(value)) { out.push(`${id}: ${name} must be {"e": [...], "c": [...], "l": [...]}`); return; }
    const g = graded(value);
    const all = LEVELS.flatMap((k) => g[k]);
    if (all.length < min || all.length > max) out.push(`${id}: ${name} has ${all.length} phrases, give ${min} to ${max}`);
    if (g.e.length < exact) out.push(`${id}: ${name} has ${g.e.length} exact (e) phrases, give at least ${exact}`);
    const seen = new Set();
    for (const p of all) {
      const why = check(p, blocked);
      if (why) { out.push(`${id}: ${name} "${String(p).slice(0, 60)}" ${why}`); continue; }
      const key = phraseOf(p);
      if (seen.has(key)) out.push(`${id}: ${name} repeats "${key}" (one level per phrase)`);
      seen.add(key);
    }
  };
  list('en', a?.en, LIMITS.en, enProblem, LIMITS.exact);
  if (a?.zh !== undefined) list('zh', a.zh, LIMITS.zh, zhProblem);
  const v = a?.variants ?? {};
  if (v === null || typeof v !== 'object' || Array.isArray(v)) out.push(`${id}: variants must be an object { name: {e, c, l} }`);
  else {
    for (const name of Object.keys(v)) if (!variantNames.includes(name)) out.push(`${id}: ${name} is not one of its variants (${variantNames.join(', ') || 'none'})`);
    for (const name of variantNames) {
      if (!(name in v)) out.push(`${id}: variant ${name} has no phrases`);
      else list(`variant ${name}`, v[name], LIMITS.variant, enProblem, 1);
    }
  }
  return out;
}

/**
 * The stored search words of a tags record, cleaned for indexing: a list of { text, level, lang, variant } (variant
 * null for the effect itself), each phrase once per effect or variant at its closest level; or null when it has none.
 * Learned queries are exact.
 */
export function searchOf(tags, blocked) {
  const learned = Array.isArray(tags?.learned) ? tags.learned : [];
  const s = tags?.search && typeof tags.search === 'object' ? tags.search : null;
  if (!s && !learned.length) return null;
  const out = [];
  const add = (value, lang, variant, check) => {
    const seen = new Set();
    const g = graded(value);
    for (const level of LEVELS) for (const p of g[level]) {
      if (check(p, blocked)) continue;
      const text = phraseOf(p);
      if (seen.has(text)) continue;
      seen.add(text);
      out.push({ text, level, lang, variant });
    }
  };
  const en = graded(s?.en);
  add({ ...en, e: [...learned, ...en.e] }, 'en', null, enProblem);
  add(s?.zh, 'zh', null, zhProblem);
  for (const [name, phrases] of Object.entries(s?.variants && typeof s.variants === 'object' ? s.variants : {})) add(phrases, 'en', name, enProblem);
  for (const [name, phrases] of Object.entries(s?.variantsZh ?? {})) add(phrases, 'zh', name, zhProblem);
  return out.length ? out : null;
}
