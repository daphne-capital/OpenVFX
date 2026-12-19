// Per-effect translations are source data, separate from the small term-to-English tables.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LANGUAGES } from './site-i18n.mjs';
import { blockedIn, blockedTerms, phraseOf } from './searchwords.mjs';

export const phraseLanguages = LANGUAGES.map(({ code }) => code).filter((code) => code !== 'en' && code !== 'zh');
export const phraseDir = 'keywords/i18n/phrases';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const scripts = {
  ru: /\p{Script=Cyrillic}/u, ar: /\p{Script=Arabic}/u, ko: /\p{Script=Hangul}/u,
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
};

/** Enumerate in stable order, also for the keyword input fingerprint. */
export function phraseFiles(dir) {
  if (!existsSync(dir)) return [];
  const files = [];
  for (const lang of readdirSync(dir).sort()) {
    if (!phraseLanguages.includes(lang)) throw new Error(`${dir}: expected a language directory, got ${lang}`);
    for (const name of readdirSync(join(dir, lang)).sort()) {
      if (!name.endsWith('.json')) throw new Error(`${lang}/${name}: expected a JSON file`);
      files.push(`${lang}/${name}`);
    }
  }
  return files;
}

export function validate(phrases, lang, blocked) {
  if (!Array.isArray(phrases) || !phrases.length || phrases.length > 8) return 'expected 1 to 8 phrases';
  const script = scripts[lang] ?? /\p{Script=Latin}/u;
  const seen = new Set();
  for (const p of phrases) {
    if (typeof p !== 'string' || !p.trim()) return 'expected non-empty text';
    const key = phraseOf(p.normalize('NFKC'));
    if (seen.has(key)) return `repeated phrase: ${p}`;
    seen.add(key);
    const letters = key.match(/\p{L}/gu) ?? [];
    if (!letters.some((c) => script.test(c)) || letters.some((c) => !script.test(c) && !/[\p{Script=Latin}\p{Script=Common}]/u.test(c))) return `wrong script for ${lang}: ${p}`;
    const bad = blockedIn(key, blocked) ?? [...blocked].find((term) => ` ${key.replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${term} `));
    if (bad) return `blocked name: ${bad}`;
  }
}

/** Read the whole batch before writing. A retired id is still well-formed data, not a broken build. */
function readBatch(dir, blocked, chunks) {
  const result = new Map();
  for (const file of phraseFiles(dir)) {
    const [lang, name] = file.split('/');
    let value;
    try { value = JSON.parse(readFileSync(join(dir, file), 'utf8')); }
    catch (e) { throw new Error(`${file}: ${e.message}`); }
    if (value?.v !== 1 || value.lang !== lang || !object(value.effects) || (chunks && !/^\d+$/.test(String(value.chunk ?? '')))) {
      throw new Error(`${file}: expected v 1, lang ${lang}, ${chunks ? 'numeric chunk, ' : ''}effects object`);
    }
    if (!chunks && !/^[a-z0-9-]+\.json$/.test(name)) throw new Error(`${file}: expected category.json`);
    for (const [id, phrases] of Object.entries(value.effects)) {
      if (!/^[a-z0-9-]+\.[a-z0-9-]+$/.test(id)) throw new Error(`${file}: invalid effect id ${id}`);
      const category = id.split('.')[0];
      if (!chunks && name !== `${category}.json`) throw new Error(`${file}: wrong category for ${id}`);
      const problem = validate(phrases, lang, blocked);
      if (problem) throw new Error(`${file}: ${id}: ${problem}`);
      const key = `${lang}/${category}.json`;
      if (!result.has(key)) result.set(key, new Map());
      const group = result.get(key);
      if (group.has(id)) throw new Error(`${file}: repeated id ${id}`);
      group.set(id, phrases);
    }
  }
  return result;
}

export function importPhrases(root, dir) {
  const base = join(root, phraseDir);
  const blocked = blockedTerms(root);
  const existing = readBatch(base, blocked, false);
  const batch = readBatch(dir, blocked, true);
  if (!batch.size) throw new Error('No phrase chunks found');
  let changed = 0;
  for (const [file, group] of batch) {
    const all = new Map([...(existing.get(file) ?? []), ...group]);
    const effects = Object.fromEntries([...all.keys()].sort().map((id) => [id, all.get(id)]));
    const lang = file.split('/')[0];
    const text = `${JSON.stringify({ v: 1, lang, effects }, null, 2)}\n`;
    const path = join(base, file);
    if (existsSync(path) && readFileSync(path, 'utf8') === text) continue;
    mkdirSync(join(base, lang), { recursive: true });
    writeFileSync(path, text);
    changed++;
  }
  return changed;
}

/** Resolve former ids once. Canonical phrases come first if both spellings have translations. */
export function readPhrases(root, rows, aliases = {}, warnings = []) {
  const base = join(root, phraseDir);
  const groups = readBatch(base, blockedTerms(root), false);
  const ids = new Set(rows.map((row) => row.id));
  const names = new Map(Object.entries(aliases));
  for (const row of rows) for (const alias of row.aliases ?? []) names.set(alias, row.id);
  const byId = new Map();
  for (const [file, group] of groups) {
    const lang = file.split('/')[0];
    for (const [name, phrases] of group) {
      const id = ids.has(name) ? name : names.get(name);
      if (!ids.has(id)) { warnings.push(`${file}: unknown or retired effect ${name}`); continue; }
      if (!byId.has(id)) byId.set(id, {});
      const find = byId.get(id);
      const prev = find[lang] ?? [];
      find[lang] = [...new Set(name === id ? [...phrases, ...prev] : [...prev, ...phrases])];
    }
  }
  return byId;
}
