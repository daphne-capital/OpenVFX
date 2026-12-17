// Work queue job type `words`: look at 10 effects and write the search words that should find each one, so any
// words a game or an agent sends reach the closest effect. A data job: the worker opens each effect's small matrix
// picture (<work>/screen/sheets/<id>.<hash>.look.jpg, made by `node tools/work/types/screen.mjs prepare`) and its
// card, and writes phrases for the effect and for each of its variants. Planned for every effect whose tags record
// has no search words for the effect yet (a variant's words from tools/words.mjs alone do not count); collect merges
// `search` into registry/tags/<id>.json, keeps those variant words, and leaves its other fields as they are. The keyword index reads them (tools/lib/searchwords.mjs).
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { existingJobs, readJsonOr, sha256 } from '../../lib/evidence.mjs';
import { LEVELS, LIMITS, blockedTerms, graded, phraseOf, wordsProblems } from '../../lib/searchwords.mjs';
import { fileHash, lookOf, sheetDir, sheetOf } from './screen.mjs';

export const SIZE = 10;

const pending = (ctx, job) => {
  const dir = ctx?.paths?.dir?.('done', 'words') ?? (ctx?.state && join(ctx.state, 'done', 'words'));
  return !dir || !readJsonOr(join(dir, `${job.id}.json`))?.collected;
};

/** The newest small picture of each effect: the one for its current file, else the latest one made. */
export function pictures(ctx) {
  const dir = sheetDir(ctx.work);
  const latest = new Map();
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    const m = /^(.+)\.([0-9a-f]{12})\.look\.jpg$/.exec(name);
    if (!m) continue;
    const at = statSync(join(dir, name)).mtimeMs;
    if (!latest.has(m[1]) || latest.get(m[1]).at < at) latest.set(m[1], { path: join(dir, name), at });
  }
  return (id, hash) => {
    const current = lookOf(sheetOf(ctx.work, id, hash));
    return existsSync(current) ? current : latest.get(id)?.path ?? null;
  };
}

/** What the worker reads about one effect. */
function card(rec, look) {
  const variants = (rec?.variants ?? []).map((v) => (typeof v === 'string' ? { name: v } : { name: v.name, about: v.about ?? '' }));
  return {
    id: rec.id, title: rec.title, category: rec.category, use: rec.use, timing: rec.timing,
    find: [...(rec.find?.en ?? [])], params: Object.keys(rec.params ?? {}), variants, look,
  };
}

export default {
  type: 'words',
  tier: 'standard',
  slot: false,

  plan(ctx) {
    if (!ctx.work) return [];
    const history = existingJobs(ctx, 'words');
    const busy = new Set(history.filter((j) => pending(ctx, j)).flatMap((j) => j.in?.ids ?? []));
    const previous = new Set(history.map((j) => j.id));
    const records = new Map((ctx.registry()?.effects ?? []).map((r) => [r.id, r]));
    const lookFor = pictures(ctx);
    const need = [];
    for (const e of ctx.effects()) {
      if (busy.has(e.id) || ctx.tags(e.id)?.search?.en || !records.has(e.id)) continue;
      const look = lookFor(e.id, fileHash(ctx.root, e.file));
      if (look) need.push(card(records.get(e.id), look));
    }
    const jobs = [];
    for (let i = 0; i < need.length; i += SIZE) {
      const effects = need.slice(i, i + SIZE);
      const ids = effects.map((c) => c.id);
      let id = `w-${sha256(ids.join(',')).slice(0, 10)}`;
      for (let n = 2; previous.has(id); n++) id = `w-${sha256(ids.join(',')).slice(0, 10)}-${n}`;
      jobs.push({ id, in: { ids, effects } });
    }
    return jobs;
  },

  brief(job) {
    const [enMin, enMax] = LIMITS.en;
    const [vMin, vMax] = LIMITS.variant;
    return `# Search words for ${job.in.ids.length} game effects

Games and AI coding agents search the library with whatever words they have: "frost nova", "goo splat",
"submarine sonar ping", "coin magnet", "level up burst". Your words decide which effect they get.

For each effect in INPUT \`effects\`: open its picture (\`look\`, a contact sheet: each row is the same effect in
one setting, named in the row's label: an art style, a background, an element, a second seed, reduced motion or a
side view; columns are moments from start to end). It shows the default options. Read its card (title, use, find,
variants with their notes, params). Then write what someone would type when they want exactly this effect.

Give every phrase a closeness level: search ranks by it, so be honest.
   e  exact: someone who types it wants exactly this effect;
   c  close: this effect is a good answer, but others could be too;
   l  loose: a related use, scene, genre or mood: this effect is one of many answers.

1. \`en\`: ${enMin} to ${enMax} phrases for the effect (at least ${LIMITS.exact} of them e), from what the picture SHOWS:
   - the thing itself and its everyday names (nouns: "soap bubbles", "foam", "fizz");
   - its motion ("rising", "popping", "swirling vortex");
   - where a game uses it: events, UI moments, scenes, genres ("underwater level", "potion brewing", "heal pickup");
   - moods and looks ("dreamy", "toxic", "retro arcade"), and the words a player or developer says for it.
   Short phrases, 1 to ${LIMITS.words} words, lower case. Do not copy the card's \`find\` phrases: add new ones.
2. \`variants\`: for EVERY variant name in the card, ${vMin} to ${vMax} phrases (at least 1 e) that describe that variant's
   difference ("toxic" -> "poison bubbles", "acid fizz", "green toxic foam"). Use the variant's note. Do not
   repeat the effect's \`en\` phrases here.
3. \`zh\` (optional): up to ${LIMITS.zh[1]} Chinese phrases for the effect, with levels the same way.

Rules: describe only what is drawn or clearly meant. No brand, game, studio, franchise or character names, no
person's name. No filler ("cool effect", "nice animation"). Phrases must differ from each other: one level each. If a variant's
name could read as a label for a group of people, describe its look instead of repeating the name.
Judge from the picture and card only: run no code and open no other files.

Write the OUTPUT file once, as JSON:
{"by": "look:<the model id you run on, e.g. look:gemini-3-pro>", "effects": [
  {"id": "<effect id>", "en": {"e": ["..."], "c": ["..."], "l": ["..."]},
   "variants": {"<name>": {"e": ["..."], "c": ["..."]}}, "zh": {"e": ["..."], "c": ["..."]}}, ...]}
One entry per input effect, in input order. Then run the done command given below.
`;
  },

  accept(job, out, ctx) {
    const errors = [];
    if (!out || typeof out !== 'object' || !Array.isArray(out.effects)) return { ok: false, errors: ['output needs {"by": "look:<model>", "effects": [...]}'] };
    if (typeof out.by !== 'string' || !/^look:[\w.-]+$/.test(out.by)) errors.push('"by" must be "look:<model>"');
    const blocked = blockedTerms(ctx?.root ?? process.cwd());
    const byId = new Map();
    for (const a of out.effects) {
      if (!a || typeof a.id !== 'string') { errors.push('an entry has no id'); continue; }
      if (!job.in.ids.includes(a.id)) errors.push(`${a.id} is not in this job`);
      if (byId.has(a.id)) errors.push(`${a.id} given twice`);
      byId.set(a.id, a);
    }
    let phrases = 0;
    for (const c of job.in.effects) {
      const a = byId.get(c.id);
      if (!a) { errors.push(`${c.id} missing`); continue; }
      errors.push(...wordsProblems(a, c.variants.map((v) => v.name), blocked));
      // New words only: phrases the effect already has do not count towards the minimum.
      const own = new Set(c.find.map(phraseOf));
      const en = graded(a.en);
      const fresh = LEVELS.flatMap((k) => en[k]).filter((p) => !own.has(phraseOf(p)));
      if (fresh.length < LIMITS.en[0]) errors.push(`${c.id}: only ${fresh.length} en phrases are new; the card's find phrases do not count`);
      phrases += fresh.length;
    }
    return { ok: errors.length === 0, errors, stats: { effects: byId.size, phrases } };
  },

  collect(job, out, ctx) {
    const files = [];
    const at = new Date().toISOString();
    for (const a of out.effects) {
      const c = job.in.effects.find((e) => e.id === a.id);
      const file = `effects/${a.id.replace('.', '/')}.ts`;
      if (!c || !existsSync(join(ctx.root, file))) continue;
      const tags = ctx.tags(a.id) ?? { v: 1, id: a.id };
      if (tags.search?.en) continue; // a later job already wrote them; never overwrite on collection
      const levels = (value) => {
        const g = graded(value);
        return Object.fromEntries(LEVELS.map((k) => [k, [...new Set(g[k].map(phraseOf))]]).filter(([, list]) => list.length));
      };
      const zh = levels(a.zh);
      const search = {
        en: levels(a.en),
        ...(Object.keys(zh).length ? { zh } : {}),
        // A variant's words written for the requests it answers (tools/words.mjs) are kept.
        variants: { ...Object.fromEntries(Object.entries(a.variants ?? {}).map(([name, value]) => [name, levels(value)])), ...(tags.search?.variants ?? {}) },
        by: out.by, at, src: fileHash(ctx.root, file),
      };
      files.push({ path: `registry/tags/${a.id}.json`, json: { ...tags, search } });
    }
    return files;
  },
};
