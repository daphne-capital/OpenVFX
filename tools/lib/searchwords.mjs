// Search words: the phrases a tagger wrote for an effect after looking at it, kept in registry/tags/<id>.json under
// `search`, so any words a game or an agent sends can find the effect (and the variant it describes).
//
//   search: { en: [20..40 phrases], zh?: [..12 phrases], variants: { <variant name>: [3..8 phrases] }, by, at, src }
//   learned: [phrases]   queries a benchmark grader said this effect fits although search missed it
//
// The `words` job type writes them (tools/work/types/words.mjs). The keyword index reads them (tools/lib/keywords.mjs):
// `en` and `zh` join the effect's own find phrases, and each variant's phrases become one link that plays that
// variant. They are data, never part of the effect file, so writing them leaves every judged link current.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const LIMITS = { en: [20, 40], zh: [0, 12], variant: [3, 8], words: 5, chars: 48, zhChars: 16 };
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
  const list = (name, value, [min, max], check) => {
    if (!Array.isArray(value)) { out.push(`${id}: ${name} must be a list`); return; }
    if (value.length < min || value.length > max) out.push(`${id}: ${name} has ${value.length} phrases, give ${min} to ${max}`);
    const seen = new Set();
    for (const p of value) {
      const why = check(p, blocked);
      if (why) { out.push(`${id}: ${name} "${String(p).slice(0, 60)}" ${why}`); continue; }
      const key = phraseOf(p);
      if (seen.has(key)) out.push(`${id}: ${name} repeats "${key}"`);
      seen.add(key);
    }
  };
  list('en', a?.en, LIMITS.en, enProblem);
  if (a?.zh !== undefined) list('zh', a.zh, LIMITS.zh, zhProblem);
  const v = a?.variants ?? {};
  if (v === null || typeof v !== 'object' || Array.isArray(v)) out.push(`${id}: variants must be an object { name: [phrases] }`);
  else {
    for (const name of Object.keys(v)) if (!variantNames.includes(name)) out.push(`${id}: ${name} is not one of its variants (${variantNames.join(', ') || 'none'})`);
    for (const name of variantNames) {
      if (!(name in v)) out.push(`${id}: variant ${name} has no phrases`);
      else list(`variant ${name}`, v[name], LIMITS.variant, enProblem);
    }
  }
  return out;
}

/** The stored search words of a tags record, cleaned for indexing: { en, zh, variants } or null. */
export function searchOf(tags, blocked) {
  const learned = Array.isArray(tags?.learned) ? tags.learned : [];
  if ((!tags?.search || typeof tags.search !== 'object') && !learned.length) return null;
  const s = { ...(tags.search ?? {}), en: [...(Array.isArray(tags.search?.en) ? tags.search.en : []), ...learned] };
  const clean = (value, check) => [...new Set((Array.isArray(value) ? value : []).filter((p) => !check(p, blocked)).map(phraseOf))];
  const variants = {};
  for (const [name, phrases] of Object.entries(s.variants && typeof s.variants === 'object' ? s.variants : {})) {
    const kept = clean(phrases, enProblem);
    if (kept.length) variants[name] = kept;
  }
  return { en: clean(s.en, enProblem), zh: clean(s.zh, zhProblem), variants };
}
