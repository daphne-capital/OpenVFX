// Source dictionaries are inverted once at import, never merged into default postings.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { phraseLanguages, validate } from './i18n.mjs';

export const dictDir = 'keywords/i18n/dict';
const benchDir = 'keywords/bench/i18n';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const object = (v) => v && typeof v === 'object' && !Array.isArray(v);
function requireWord(word, lang, where) {
  if (typeof word !== 'string' || !word || word !== word.toLowerCase().trim() || word.split(/\s+/).length > 2 ||
      (lang === 'en' ? !/^[a-z]+$/.test(word) : validate([word], lang, new Set()))) {
    throw new Error(`${where}: invalid ${lang} word ${JSON.stringify(word)}`);
  }
}
function save(dir, data) {
  mkdirSync(dir, { recursive: true });
  let changed = 0;
  for (const [lang, value] of Object.entries(data)) {
    const path = join(dir, `${lang}.json`);
    const text = `${JSON.stringify(value, null, 2)}\n`;
    if (existsSync(path) && readFileSync(path, 'utf8') === text) continue;
    writeFileSync(path, text);
    changed++;
  }
  return changed;
}

export function importDictionaries(root, dir) {
  const data = {};
  for (const lang of readdirSync(dir).sort()) {
    if (!phraseLanguages.includes(lang)) throw new Error(`Unknown dictionary language ${lang}`);
    const inverted = new Map();
    for (const name of readdirSync(join(dir, lang)).sort()) {
      const where = `${lang}/${name}`;
      const part = read(join(dir, where));
      if (part?.v !== 1 || part.lang !== lang || !object(part.words) || !/^part-[0-5]\.json$/.test(name) || name !== `part-${part.part}.json`) {
        throw new Error(`${where}: invalid dictionary part`);
      }
      for (const [english, foreign] of Object.entries(part.words)) {
        requireWord(english, 'en', where);
        if (!Array.isArray(foreign) || foreign.length > 4) throw new Error(`${where}: expected at most 4 translations of ${english}`);
        for (const word of foreign) {
          requireWord(word, lang, `${where}: ${english}`);
          if (!inverted.has(word)) inverted.set(word, new Set());
          inverted.get(word).add(english);
        }
      }
    }
    if (inverted.size) data[lang] = { v: 1, lang, words: Object.fromEntries([...inverted.keys()].sort().map((w) => [w, [...inverted.get(w)].sort()])) };
  }
  if (!Object.keys(data).length) throw new Error('No dictionary parts found');
  return save(join(root, dictDir), data);
}

export function readDictionaries(root) {
  const dir = join(root, dictDir);
  const result = {};
  if (existsSync(dir)) for (const name of readdirSync(dir).sort()) {
    const { v, lang, words } = read(join(dir, name));
    if (v !== 1 || !phraseLanguages.includes(lang) || name !== `${lang}.json` || !object(words)) throw new Error(`${name}: invalid dictionary`);
    const counts = new Map();
    for (const [word, english] of Object.entries(words)) {
      requireWord(word, lang, name);
      if (!Array.isArray(english) || !english.length || new Set(english).size !== english.length) throw new Error(`${name}: invalid translations of ${word}`);
      for (const w of english) {
        requireWord(w, 'en', name);
        counts.set(w, (counts.get(w) ?? 0) + 1);
        if (counts.get(w) > 4) throw new Error(`${name}: more than four translations of ${w}`);
      }
    }
    result[lang] = words;
  }
  return result;
}

/** Keep translated benchmark fixtures outside the English query and grade directories. */
export function importBenchmark(root, dir) {
  const { queries } = read(join(dir, 'sample.json'));
  if (!Array.isArray(queries) || !queries.length || queries.some(({ q, y }) => !q || !Array.isArray(y) || !y.length)) throw new Error('Expected graded English queries');
  const data = { en: { v: 1, lang: 'en', queries: queries.map(({ n, q, y }) => ({ n, q, y })) } };
  for (const lang of phraseLanguages) {
    const file = join(dir, `out-${lang}.json`);
    if (!existsSync(file)) continue;
    const value = read(file);
    if (value.lang !== lang || !object(value.queries)) throw new Error(`Invalid ${lang} benchmark`);
    const translated = {};
    for (const { n } of queries) {
      const q = value.queries[n];
      if (typeof q !== 'string' || !q.trim()) throw new Error(`Missing ${lang} query ${n}`);
      translated[n] = q;
    }
    data[lang] = { v: 1, lang, queries: translated };
  }
  return save(join(root, benchDir), data);
}

export function benchmarkRows(root) {
  const dir = join(root, benchDir);
  const { queries } = read(join(dir, 'en.json'));
  const result = { en: queries };
  for (const lang of phraseLanguages) {
    const path = join(dir, `${lang}.json`);
    if (!existsSync(path)) continue;
    const data = read(path);
    result[lang] = queries.map(({ n, y }) => ({ n, q: data.queries[n], y }));
  }
  return result;
}

export async function measureBench(data, search, unknown = () => []) {
  const result = {};
  const english = new Set();
  for (const [lang, queries] of Object.entries(data)) {
    const scores = [0, 0, 0, 0];
    const misses = [];
    for (const { n, q, y } of queries) {
      let explicit = false;
      for (const [i, code] of [lang, undefined].entries()) {
        const hits = await search(q, code);
        const at = hits.slice(0, 3).findIndex((m) => y.includes(m.effect));
        if (at === 0) scores[2 * i]++;
        if (at !== -1) scores[2 * i + 1]++;
        if (i === 0) {
          explicit = at !== -1;
          if (lang === 'en' && explicit) english.add(n);
        } else if (lang !== 'en' && at === -1 && english.has(n)) {
          const gaps = unknown(q, lang);
          const reason = explicit ? 'language selection' : gaps.length ? 'unmapped tokens' : 'ranking or ambiguous translation';
          misses.push({ n, q, reason, gaps, first: hits[0]?.effect, language: hits[0]?.lang ?? 'standard' });
        }
      }
    }
    result[lang] = { count: queries.length, scores, misses };
  }
  return result;
}
