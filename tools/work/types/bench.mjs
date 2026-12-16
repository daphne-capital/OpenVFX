// Work queue job type `bench`: the open-query benchmark's model work (tools/lib/bench.mjs). Two kinds of job:
//   write  40 catalogue ideas -> one short request each, the words a developer or an agent would send for it (never
//          its title). Collected as keywords/bench/queries/<job>.json. The whole catalogue is covered, breadth first:
//          one idea of every domain, then a second (from another family), and so on until every idea has a request.
//          Paced: new write jobs only while fewer than WAVE written requests wait for grading.
//   grade  13 queries of the latest run (`node tools/bench.mjs run`) with their top results -> y, c or n for each
//          result; when none fits, an existing effect that would (`fit`) or `gap` (nothing does). A request that has
//          ever had a usable (y) result is settled and never graded again, to save tokens. Collected as
//          keywords/bench/grades/<job>.json; a `fit` also teaches search: the query joins that effect's `learned`
//          words in registry/tags/<id>.json.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { existingJobs, readJsonOr, sha256 } from '../../lib/evidence.mjs';
import { latestRun, loadGrades, loadQueries, resultKey } from '../../lib/bench.mjs';
import { blockedTerms, enProblem, phraseOf } from '../../lib/searchwords.mjs';
import { pictures } from './words.mjs';

/** At most this many written requests wait for a grade before more are written. */
export const WAVE = 1000;
export const PER_WRITE = 40;
export const PER_GRADE = 13;
const LEARNED_MAX = 40;
const STOP = new Set(['a', 'an', 'the', 'and', 'of', 'for', 'with', 'on', 'in', 'to', 'at', 'from', 'by']);
const wordsOf = (t) => phraseOf(t).match(/[a-z0-9]+/g) ?? [];

const pending = (ctx, job) => {
  const dir = ctx?.paths?.dir?.('done', 'bench') ?? (ctx?.state && join(ctx.state, 'done', 'bench'));
  return !dir || !readJsonOr(join(dir, `${job.id}.json`))?.collected;
};
const uniqueId = (prefix, text, previous) => {
  let id = `${prefix}-${sha256(text).slice(0, 10)}`;
  for (let n = 2; previous.has(id); n++) id = `${prefix}-${sha256(text).slice(0, 10)}-${n}`;
  return id;
};

/**
 * The next `count` catalogue ideas without a request, breadth first: every domain gets its next idea before any gets
 * one more, and within a domain the family with the fewest requests goes first. Domains, families and ideas are taken
 * in a fixed hashed order, so the sample is spread and the same on every machine.
 */
export function sampleIdeas(root, count, used) {
  const dir = join(root, 'catalog', 'domains');
  const names = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')) : [];
  names.sort((a, b) => sha256(`bench:${a}`).localeCompare(sha256(`bench:${b}`)));
  const domains = [];
  for (const name of names) {
    const d = readJsonOr(join(dir, name));
    const families = (d?.families ?? []).map((f) => {
      const ideas = (f.ideas ?? []).map((i) => ({ ref: `idea:${d.id}/${i.id}`, title: i.title, cue: i.cue ?? '', domain: d.title, family: f.title }));
      const free = ideas.filter((i) => !used.has(i.ref)).sort((a, b) => sha256(a.ref).localeCompare(sha256(b.ref)));
      return { key: sha256(`${d.id}/${f.id ?? f.title}`), used: ideas.length - free.length, free };
    });
    if (families.some((f) => f.free.length)) domains.push({ used: families.reduce((n, f) => n + f.used, 0), families });
  }
  const out = [];
  for (let level = Math.min(...domains.map((d) => d.used)); out.length < count && domains.length; level++) {
    for (const d of domains) {
      if (out.length >= count) break;
      if (d.used > level) continue;
      const f = d.families.filter((x) => x.free.length).sort((a, b) => a.used - b.used || a.key.localeCompare(b.key))[0];
      if (!f) continue;
      out.push(f.free.shift());
      f.used++;
      d.used++;
    }
    for (let i = domains.length - 1; i >= 0; i--) if (!domains[i].families.some((f) => f.free.length)) domains.splice(i, 1);
  }
  return out;
}

function planWrites(ctx, history, previous) {
  const root = ctx.root;
  const written = loadQueries(root).filter((q) => q.from.startsWith('idea:'));
  const used = new Set(written.map((q) => q.from));
  // Requests not yet fully graded in the latest run (or not run yet) and requests still being written: the backlog.
  const run = latestRun(ctx.work);
  const g = run ? loadGrades(root) : { grades: new Map(), settled: new Set() };
  const settled = new Set([...g.settled, ...(run?.results ?? []).filter((r) => r.top.every((t) => g.grades.has(resultKey(r.q, t.e, t.o)))).map((r) => r.q)]);
  let backlog = written.filter((q) => !settled.has(q.q)).length;
  for (const j of history) if (j.in?.mode === 'write' && pending(ctx, j)) for (const i of j.in.ideas ?? []) { used.add(i.ref); backlog++; }
  if (backlog >= WAVE) return [];
  const ideas = sampleIdeas(root, WAVE - backlog, used);
  const jobs = [];
  for (let i = 0; i < ideas.length; i += PER_WRITE) {
    const batch = ideas.slice(i, i + PER_WRITE);
    jobs.push({ id: uniqueId('bw', batch.map((x) => x.ref).join(','), previous), in: { mode: 'write', ideas: batch } });
  }
  return jobs;
}

function planGrades(ctx, history, previous) {
  const run = latestRun(ctx.work);
  if (!run) return [];
  const { grades, settled } = loadGrades(ctx.root);
  const busy = new Set();
  for (const j of history) if (j.in?.mode === 'grade' && pending(ctx, j)) for (const q of j.in.queries ?? []) busy.add(q.q);
  const records = new Map((ctx.registry()?.effects ?? []).map((r) => [r.id, r]));
  const lookFor = pictures(ctx);
  const todo = [];
  for (const r of run.results) {
    if (!r.top.length || busy.has(r.q) || settled.has(r.q)) continue;
    const results = r.top.map((t) => {
      const g = grades.get(resultKey(r.q, t.e, t.o))?.g;
      const first = t.e.split('+')[0];
      const rec = records.get(first);
      return { e: t.e, o: t.o, title: rec?.title ?? t.title, use: rec?.use ?? '', look: rec ? lookFor(first, '') : null, ...(g ? { g } : {}) };
    });
    if (results.every((x) => x.g)) continue;
    todo.push({ q: r.q, results });
  }
  const jobs = [];
  for (let i = 0; i < todo.length; i += PER_GRADE) {
    const batch = todo.slice(i, i + PER_GRADE);
    jobs.push({ id: uniqueId('bg', `${run.revision}:${batch.map((x) => x.q).join('|')}`, previous), in: { mode: 'grade', revision: run.revision, queries: batch } });
  }
  return jobs;
}

const WRITE_BRIEF = (job) => `# Write ${job.in.ideas.length} search requests for game effects

Games and AI coding agents ask the library for an effect in a few words. Each INPUT idea (\`in.ideas\`: ref,
title, cue, domain, family) describes an effect someone might want. For each, write the request they would send:
1 to 5 plain words, lower case, as a developer or an agent types it ("volcano vent eruption", "coin magnet pull",
"ghost fade out", "neon rain on glass").

Rules: never the idea's title, and use at most half of the title's words: say it the way a person who never saw the
title would. Describe what should appear on screen. No brand, game or character names. Every request differs.
Run no code and open no files beyond INPUT.

Write the OUTPUT file once, as JSON:
{"by": "text:<the model id you run on, e.g. text:gemini-3-flash>", "queries": [{"ref": "<idea ref>", "q": "<request>"}, ...]}
One entry per idea, in input order. Then run the done command given below.
`;

const GRADE_BRIEF = (job) => `# Grade search results for ${job.in.queries.length} requests

Each INPUT query (\`in.queries\`) is what a game or an agent asked for, with the library's top results in order:
effect id(s) \`e\`, play options \`o\`, title, use, and \`look\`, a small picture of the effect (each row is one
setting, named in its label; columns run from start to end). The picture shows the default options: apply \`o\` in
your head (a part set to false is not drawn). A result that already has \`g\` was graded before: grade it again
only if you disagree.

For every result give a grade, as the asker would see it played with those options:
  y  they would use it as it is (it need not be the best effect in the library);
  c  close: the right idea, wrong flavour or details;
  n  not what was asked.
Open the pictures you need (at most one per effect) and judge only what they and the cards show.

When no result is y, say why, in one of two ways:
  fit: the id of the one existing effect that fits best; search missed it. From the library checkout, look
       with node tools/vfx.mjs find "<other words>", and list a category's effects with ls effects/<category>/
       (find shows only effects that passed the gate; the folder shows all). Confirm with node tools/vfx.mjs info <id>;
  gap: true when nothing in the library shows it, so a new effect is needed.
Give fit or gap, never both: leave the other out. Add a short note (at most 120 characters).

Write the OUTPUT file once, as JSON:
{"by": "look:<the model id you run on>", "queries": [
  {"q": "<query>", "grades": ["c", "n", "n"], "fit": "<effect id>", "note": "..."},
  {"q": "<query>", "grades": ["n", "n", "c"], "gap": true, "note": "..."},
  {"q": "<query>", "grades": ["n", "y", "c"]}, ...]}
\`grades\` has one entry per result, in order. Omit fit, gap and note when a result is y.
Then run the done command given below.
`;

function acceptWrite(job, out, ctx) {
  const errors = [];
  if (typeof out?.by !== 'string' || !/^(text|look):[\w.-]+$/.test(out.by)) errors.push('"by" must be "text:<model>"');
  const list = Array.isArray(out?.queries) ? out.queries : null;
  if (!list) return { ok: false, errors: ['output needs {"by": ..., "queries": [...]}'] };
  const blocked = blockedTerms(ctx?.root ?? process.cwd());
  const byRef = new Map(list.map((x) => [x?.ref, x]));
  const seen = new Set();
  for (const idea of job.in.ideas) {
    const a = byRef.get(idea.ref);
    if (!a) { errors.push(`${idea.ref} missing`); continue; }
    const why = enProblem(a.q, blocked);
    if (why) { errors.push(`${idea.ref}: "${String(a.q).slice(0, 60)}" ${why}`); continue; }
    const q = phraseOf(a.q);
    const title = new Set(wordsOf(idea.title).filter((w) => !STOP.has(w)));
    const shared = new Set(wordsOf(q).filter((w) => title.has(w)));
    if (q === phraseOf(idea.title)) errors.push(`${idea.ref}: "${q}" is the title`);
    else if (shared.size > title.size / 2) errors.push(`${idea.ref}: "${q}" uses more than half of the title's words (${[...shared].join(', ')})`);
    if (seen.has(q)) errors.push(`${idea.ref}: "${q}" repeats another request`);
    seen.add(q);
  }
  for (const x of list) if (!job.in.ideas.some((i) => i.ref === x?.ref)) errors.push(`${x?.ref} is not in this job`);
  return { ok: errors.length === 0, errors, stats: { queries: seen.size } };
}

function acceptGrade(job, out, ctx) {
  const errors = [];
  if (typeof out?.by !== 'string' || !/^(text|look):[\w.-]+$/.test(out.by)) errors.push('"by" must be "look:<model>" or "text:<model>"');
  const list = Array.isArray(out?.queries) ? out.queries : null;
  if (!list) return { ok: false, errors: ['output needs {"by": ..., "queries": [...]}'] };
  const ids = new Set((ctx.registry()?.effects ?? []).map((r) => r.id));
  const byQ = new Map(list.map((x) => [phraseOf(x?.q), x]));
  let graded = 0;
  for (const want of job.in.queries) {
    const a = byQ.get(want.q);
    if (!a) { errors.push(`"${want.q}" missing`); continue; }
    if (!Array.isArray(a.grades) || a.grades.length !== want.results.length || a.grades.some((g) => !['y', 'c', 'n'].includes(g))) {
      errors.push(`"${want.q}": grades needs ${want.results.length} of y, c or n, in result order`);
      continue;
    }
    graded += a.grades.length;
    const hit = a.grades.includes('y');
    if (hit && (a.fit || a.gap)) errors.push(`"${want.q}": a result is y, so give no fit or gap`);
    if (!hit && !a.fit === !a.gap) errors.push(`"${want.q}": no result is y: give either fit (an effect id) or gap: true`);
    if (a.fit && !ids.has(a.fit)) errors.push(`"${want.q}": fit ${a.fit} is not an effect of the library`);
    if (a.note !== undefined && (typeof a.note !== 'string' || a.note.length > 120)) errors.push(`"${want.q}": note is at most 120 characters`);
  }
  for (const x of list) if (!job.in.queries.some((w) => w.q === phraseOf(x?.q))) errors.push(`"${x?.q}" is not in this job`);
  return { ok: errors.length === 0, errors, stats: { graded } };
}

function collectGrade(job, out, ctx) {
  const at = new Date().toISOString();
  const items = [];
  const learn = new Map();
  for (const want of job.in.queries) {
    const a = out.queries.find((x) => phraseOf(x.q) === want.q);
    if (!a) continue;
    want.results.forEach((r, i) => {
      items.push({ q: want.q, e: r.e, o: r.o, g: a.grades[i], ...(i === 0 && a.fit ? { fit: a.fit } : {}), ...(i === 0 && a.gap ? { gap: true } : {}), ...(i === 0 && a.note ? { note: a.note } : {}) });
    });
    if (a.fit && !a.grades.includes('y')) (learn.get(a.fit) ?? learn.set(a.fit, []).get(a.fit)).push(want.q);
  }
  const files = [{ path: `keywords/bench/grades/${job.id}.json`, json: { v: 1, by: out.by, at, revision: job.in.revision, items } }];
  for (const [id, qs] of learn) {
    const tags = ctx.tags(id) ?? { v: 1, id };
    const learned = [...new Set([...(tags.learned ?? []), ...qs])].slice(-LEARNED_MAX);
    files.push({ path: `registry/tags/${id}.json`, json: { ...tags, learned } });
  }
  return files;
}

export default {
  type: 'bench',
  tier: 'cheap',
  slot: false,

  plan(ctx) {
    if (!ctx.work) return [];
    const history = existingJobs(ctx, 'bench');
    const previous = new Set(history.map((j) => j.id));
    return [...planGrades(ctx, history, previous), ...planWrites(ctx, history, previous)];
  },

  brief(job) {
    return job.in.mode === 'write' ? WRITE_BRIEF(job) : GRADE_BRIEF(job);
  },

  accept(job, out, ctx) {
    return job.in.mode === 'write' ? acceptWrite(job, out, ctx) : acceptGrade(job, out, ctx);
  },

  collect(job, out, ctx) {
    if (job.in.mode === 'write') {
      return [{ path: `keywords/bench/queries/${job.id}.json`, json: { v: 1, source: 'ideas', by: out.by, queries: job.in.ideas.map((i) => ({ q: phraseOf(out.queries.find((x) => x.ref === i.ref).q), from: i.ref })) } }];
    }
    return collectGrade(job, out, ctx);
  },
};
