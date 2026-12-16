// Job type `translate`: 300 search terms into one of the site's languages, so a search in that language finds the
// same effects. Terms: the head keywords, category, kind, element and theme names, and the 2,000 most frequent
// words of the search index (from registry/index.json: id, title and English search phrases).
// Output: {"<term in the language>": ["english", "tokens"]}. accept checks that each key is written in the
// language's own script (where it has one), that every value is a known index word, that most terms are answered,
// and the planted controls (terms with known translations; which ones is kept under the work folder, not in the job). collect merges into keywords/i18n/<lang>.json, which
// holds {v: 1, lang, terms: {<term in the language>: [english tokens]}}.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readJson } from '../state.mjs';

export const UNIT = 300;
const hash = (s) => createHash('sha256').update(s).digest('hex');
const controlsPath = (ctx, id) => (ctx.state ? join(ctx.state, 'controls', 'translate', `${id}.json`) : null);
export function readControls(ctx, id) {
  const p = controlsPath(ctx, id);
  try { return p ? JSON.parse(readFileSync(p, 'utf8')).terms ?? [] : []; } catch { return []; }
}
export const TOP_TOKENS = 2000;

/** Scripts a key must be written in, for languages with their own. */
export const SCRIPTS = {
  zh: /\p{Script=Han}/u,
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  ko: /\p{Script=Hangul}/u,
  ru: /\p{Script=Cyrillic}/u,
  ar: /\p{Script=Arabic}/u,
};
const LATIN_ONLY = /^[\p{Script=Latin}\p{N}\s'’-]+$/u;

/** Planted controls: English term -> accepted translations per language. */
export const CONTROLS = {
  fire: { zh: ['火', '火焰'], ja: ['炎', '火', '火炎'], ko: ['불', '화염'], es: ['fuego'], pt: ['fogo'], fr: ['feu'], de: ['feuer'], ru: ['огонь'], ar: ['نار'] },
  ice: { zh: ['冰', '冰霜'], ja: ['氷', '冰'], ko: ['얼음'], es: ['hielo'], pt: ['gelo'], fr: ['glace'], de: ['eis'], ru: ['лёд', 'лед'], ar: ['جليد', 'ثلج'] },
  explosion: { zh: ['爆炸'], ja: ['爆発'], ko: ['폭발'], es: ['explosión', 'explosion'], pt: ['explosão'], fr: ['explosion'], de: ['explosion'], ru: ['взрыв'], ar: ['انفجار'] },
};

const words = (t) => String(t ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** The English terms to translate, most important first, and the set of known index words. */
export async function sourceTerms(ctx) {
  const index = ctx.registry() ?? { effects: [] };
  const terms = [];
  const head = ctx.readJson('keywords/head.json');
  for (const h of Array.isArray(head) ? head : head?.terms ?? []) if (h?.k) terms.push(h.k);
  terms.push(...new Set(index.effects.map((e) => e.category)));
  for (const k of ctx.kinds?.() ?? []) if (k?.id) terms.push(k.title ?? k.id);
  const imp = (p) => import(pathToFileURL(join(ctx.root, p)).href);
  try { for (const e of (await imp('elements/index.ts')).ELEMENTS) terms.push(e.title ?? e.id); } catch {}
  try { for (const t of (await imp('themes/index.ts')).THEMES) terms.push(t.title ?? t.id); } catch {}
  const freq = new Map();
  for (const e of index.effects) {
    const text = [e.id.replace(/[.-]/g, ' '), e.title, ...Object.entries(e.find ?? {}).filter(([k]) => k === 'en').flatMap(([, v]) => (Array.isArray(v) ? v : [v]))].join(' ');
    for (const w of new Set(words(text))) if (w.length > 2 && !/^\d+$/.test(w)) freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, TOP_TOKENS).map(([w]) => w);
  terms.push(...top);
  const seen = new Set();
  const list = terms.map((t) => String(t).toLowerCase().trim()).filter((t) => t && !seen.has(t) && seen.add(t));
  const known = new Set([...freq.keys(), ...list.flatMap(words)]);
  return { terms: list, known };
}

export async function languages() {
  try { return (await import(pathToFileURL(join(import.meta.dirname, '..', '..', 'lib', 'site-i18n.mjs')).href)).LANGUAGES.map((l) => l.code).filter((c) => c !== 'en'); } catch { return []; }
}

/** English terms the language's file already answers: all of a term's words appear in some value. */
export function answered(file) {
  const got = new Set(Object.values(file?.terms ?? {}).flat());
  return (term) => words(term).every((w) => got.has(w));
}

export default {
  type: 'translate',
  tier: 'cheap',
  slot: false,

  async plan(ctx) {
    const { terms } = await sourceTerms(ctx);
    const known = ctx.known('translate');
    // Collecting a partial translation shifts chunk boundaries. Reserve pending terms by language,
    // even when the next 300-word chunk would have a different job id.
    const reserved = new Map();
    if (ctx.paths) for (const id of known) {
      if (readJson(ctx.paths.done('translate', id))?.collected) continue;
      const job = readJson(ctx.paths.job('translate', id));
      if (!job?.in?.lang || !Array.isArray(job.in.terms)) throw new Error(`Invalid translation job ${id}`);
      const { lang, terms } = job.in;
      if (!reserved.has(lang)) reserved.set(lang, new Set());
      for (const term of terms) reserved.get(lang).add(term);
    }
    const jobs = [];
    for (const lang of await languages()) {
      const done = answered(ctx.readJson(`keywords/i18n/${lang}.json`));
      const todo = terms.filter((t) => !done(t) && !reserved.get(lang)?.has(t));
      for (let i = 0; i < todo.length; i += UNIT) {
        const chunk = todo.slice(i, i + UNIT);
        const id = `t-${lang}-${createHash('sha256').update(chunk.join('\n')).digest('hex').slice(0, 10)}`;
        if (known.has(id)) continue;
        // Planted controls: terms with known translations, placed among the others. Which ones is kept under the
        // work folder (<state>/controls/translate/<job>.json), never in the job.
        const planted = ctx.state ? Object.keys(CONTROLS).filter((c) => !chunk.includes(c)).slice(0, 2) : [];
        const controls = Object.keys(CONTROLS).filter((c) => chunk.includes(c) || planted.includes(c));
        const p = controlsPath(ctx, id);
        if (p && controls.length) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, `${JSON.stringify({ terms: controls })}\n`); }
        const all = [...chunk, ...planted].sort((a, b) => (hash(`${id}|${a}`) < hash(`${id}|${b}`) ? -1 : 1));
        jobs.push({ id, in: { lang, terms: all } });
      }
    }
    return jobs;
  },

  brief(job) {
    return [
      `Translate ${job.in.terms.length} search terms of a game visual-effects library into the language "${job.in.lang}".`,
      'They are words people type to find an effect (explosion, heal, coin, slash…). For each English term, give the',
      'word or short phrase a game developer in that language would type, written the usual way in that language.',
      'Several translations of one term are welcome as separate keys.',
      '',
      'Write the output file as JSON: {"<term in the language>": ["english", "words"], ...}',
      'Each value lists the English words of the term it translates, exactly as written below.',
      'Example for French: {"boule de feu": ["fireball"], "soin": ["heal"]}',
      '',
      'Terms:',
      job.in.terms.join(', '),
    ].join('\n');
  },

  async accept(job, out, ctx) {
    const errors = [];
    if (!out || typeof out !== 'object' || Array.isArray(out)) return { ok: false, errors: ['the output must be a JSON object {"<term>": ["english", "words"]}'] };
    const { known } = await sourceTerms(ctx);
    for (const w of job.in.terms.flatMap(words)) known.add(w);
    const script = SCRIPTS[job.in.lang];
    const badScript = [], badValue = [];
    for (const [k, v] of Object.entries(out)) {
      if (!k.trim() || k.length > 60) badScript.push(k);
      else if (script ? !script.test(k) : !LATIN_ONLY.test(k)) badScript.push(k);
      if (!Array.isArray(v) || !v.length || v.some((w) => typeof w !== 'string' || !known.has(w.toLowerCase()))) badValue.push(k);
    }
    if (badScript.length) errors.push(`${badScript.length} key(s) not written in the language's script: ${badScript.slice(0, 5).join(', ')}`);
    if (badValue.length) errors.push(`${badValue.length} value(s) are not lists of the English words given: ${badValue.slice(0, 5).join(', ')}`);
    const got = new Set(Object.values(out).flat().filter((w) => typeof w === 'string').map((w) => w.toLowerCase()));
    const covered = job.in.terms.filter((t) => words(t).every((w) => got.has(w))).length;
    if (covered < 0.9 * job.in.terms.length) errors.push(`only ${covered} of ${job.in.terms.length} terms are answered (at least 90% are needed)`);
    const controls = readControls(ctx, job.id);
    const expected = Object.keys(CONTROLS).filter((c) => job.in.terms.includes(c));
    if (ctx.state && (!Array.isArray(controls) || controls.length !== expected.length || expected.some((c) => !controls.includes(c)))) {
      return { ok: false, errors: ['the translation controls are missing or incomplete'] };
    }
    for (const c of controls) {
      const want = CONTROLS[c]?.[job.in.lang] ?? [];
      const keys = Object.entries(out).filter(([, v]) => Array.isArray(v) && v.map((w) => String(w).toLowerCase()).includes(c)).map(([k]) => k.toLowerCase().trim());
      if (want.length && !keys.some((k) => want.includes(k))) errors.push('a control term was translated wrongly');
    }
    return { ok: errors.length === 0, errors, stats: { keys: Object.keys(out).length, covered } };
  },

  collect(job, out, ctx) {
    const path = `keywords/i18n/${job.in.lang}.json`;
    const file = ctx.readJson(path) ?? { v: 1, lang: job.in.lang, terms: {} };
    const terms = { ...file.terms };
    for (const [k, v] of Object.entries(out)) terms[k.trim()] = [...new Set([...(terms[k.trim()] ?? []), ...v.map((w) => w.toLowerCase())])];
    const sorted = Object.fromEntries(Object.entries(terms).sort(([a], [b]) => (a < b ? -1 : 1)));
    return [{ path, json: { v: 1, lang: job.in.lang, terms: sorted } }];
  },
};
