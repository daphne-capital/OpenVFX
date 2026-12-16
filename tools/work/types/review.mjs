// Work queue job type `review`: a strong model judges one effect it did not write with the critic skill, records the
// verdict through tools/review.mjs, and grades how well the effect reads in each theme (neon, toon, pixel) into its
// tags record through tools/tags.mjs themes, in a slot. Only those two records change.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { ROOT, effectFile, existingJobs, readJsonOr, recordState, sha256, tagsFile } from '../../lib/evidence.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';
import { isMigrated } from '../../migrate.mjs';
import { CRITERIA } from '../../review.mjs';
import { jsonAt, recordsProblems, sourceCurrent } from './migrate.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;
const THEMES = ['neon', 'toon', 'pixel'];

/** True when the effect's gate record is a current full pass for its files on disk. */
export function gateCurrent(root, id, request) {
  const g = readJsonOr(join(root, 'registry', 'gate', `${id}.json`));
  if (g?.id !== id || g.gate !== GATE_VERSION || g.pass !== true || g.looked !== true || !g.source?.[effectFile(id)]) return false;
  if (request && (request.id !== id || !isDeepStrictEqual(request.source, g.source))) return false;
  return sourceCurrent(root, g.source);
}

/** Every name recorded as an author of the effect: the current request's and each earlier entry's (its fixers too). */
export function authorsOf(r) {
  return [...new Set([r?.author, ...(r?.history ?? []).map((h) => h?.author)].filter((a) => typeof a === 'string' && a.trim()).map((a) => a.trim()))];
}

const sameRequest = (j, r) => r?.verdict === 'requested' && r.id === j.id && (!j.author || r.author === j.author)
  && (j.req ? r.at === j.req : !(r.history ?? []).some((h) => h?.verdict === 'approve' || h?.verdict === 'reject'));
const isAuthor = (name, authors) => typeof name === 'string' && authors.some((a) => a.trim().toLowerCase() === name.trim().toLowerCase());
const withoutGrades = ({ themes, themesBy, ...other }) => other;

/** Check both the submitted commit and the staged merge. A verdict answers one particular
 * request, and the reviewer may change only the grades in the tags record. */
function checkVerdict(job, root, rev, base, agent) {
  const j = job.in;
  const path = `registry/review/${j.id}.json`;
  const r = jsonAt(root, rev, path);
  const t = jsonAt(root, rev, tagsFile(j.id));
  const errors = recordsProblems(root, rev, j.id, { verdicts: ['approve', 'reject'], tags: true });
  const request = base ? jsonAt(root, base, path) : null;
  if (base && !sameRequest(j, request)) errors.push('the review is for a different request');
  if (base && rev === '') {
    const current = jsonAt(root, 'HEAD', path);
    if (!isDeepStrictEqual(current, request) && !isDeepStrictEqual(current, r)) errors.push('the request changed on the target after the review began');
  }
  if (['approve', 'reject'].includes(r?.verdict)) {
    const authors = [...authorsOf(r), ...authorsOf(request), ...(j.authors ?? []), j.author].filter(Boolean);
    if (typeof r.reviewer !== 'string' || !r.reviewer.trim() || isAuthor(r.reviewer, authors) || isAuthor(agent, authors)) {
      errors.push('the reviewer must not be the author or a fixer of the effect');
    }
    if (request && (['author', 'sheet', 'source'].some((f) => !isDeepStrictEqual(request[f], r[f])) || !isDeepStrictEqual(request.history ?? [], r.history ?? []))) {
      errors.push('the verdict changed the request author, sheet, source or history');
    }
    const min = r.verdict === 'approve' ? 3 : 1;
    if (Object.keys(r.scores ?? {}).length !== CRITERIA.length || CRITERIA.some((c) => !Number.isInteger(r.scores[c]) || r.scores[c] < min || r.scores[c] > 5)) {
      errors.push(`score every criterion from ${min} to 5 for this verdict`);
    }
    if (typeof r.notes !== 'string' || r.notes.trim().length < 40) errors.push('the verdict needs the reviewer’s notes');
    if (t?.themesBy !== `critic:${r.reviewer}`) errors.push('the theme grades must be by this critic');
  }
  for (const th of THEMES) if (!['y', 'c', 'n'].includes(t?.themes?.[th])) errors.push(`no ${th} grade: node tools/tags.mjs themes ${j.id} ...`);
  // The coordinator can have collected other, unrelated metadata since the branch was cut.
  // Compare to its current HEAD for a merge, to the branch base for a submission.
  const before = base ? jsonAt(root, rev === '' ? 'HEAD' : base, tagsFile(j.id)) : null;
  if (before && t && !isDeepStrictEqual(withoutGrades(before), withoutGrades(t))) errors.push('only themes and themesBy may change in the tags record');
  return { ok: errors.length === 0, errors, stats: { verdict: r?.verdict ?? null } };
}

/** Judged links per effect, from catalog/presets/*.json and keywords/links/*.json (a pair counts for both). */
export function linkCounts(root) {
  const n = new Map();
  for (const dir of ['catalog/presets', 'keywords/links']) {
    const at = join(root, dir);
    if (!existsSync(at)) continue;
    for (const f of readdirSync(at).filter((x) => x.endsWith('.json'))) {
      const d = readJsonOr(join(at, f));
      const links = Array.isArray(d) ? d : d?.links ?? [];
      for (const l of links) for (const e of [l?.e].flat()) if (typeof e === 'string') n.set(e, (n.get(e) ?? 0) + 1);
    }
  }
  return n;
}

export default {
  type: 'review',
  tier: 'strong',
  slot: true,

  plan(ctx) {
    const root = rootOf(ctx);
    // One job per request: a job remembers the request it was planned for (`req`, the request's time); a re-request
    // after a fix gets a new job. A job from before `req` existed stands for the effect's first request only.
    const old = existingJobs(ctx, 'review');
    const ids = new Set(old.map((j) => j.id));
    const busy = new Set(old.filter((j) => j.in?.req).map((j) => `${j.in.id}@${j.in.req}`));
    const legacy = new Map(old.filter((j) => j.in && !j.in.req).map((j) => [j.in.id, j.in]));
    // Only migrated effects (the file declares its kind): a migration edits the file and would void the verdict.
    // A kind's lead first, then effects with more judged links.
    const leads = new Set((ctx?.kinds?.() ?? []).map((k) => k?.lead).filter(Boolean));
    const links = linkCounts(root);
    const jobs = [];
    for (const e of ctx?.effects?.() ?? []) {
      const r = readJsonOr(join(root, 'registry', 'review', `${e.id}.json`));
      if (r?.verdict !== 'requested' || !gateCurrent(root, e.id, r)) continue;
      const req = String(r.at ?? '');
      if (busy.has(`${e.id}@${req}`) || (legacy.has(e.id) && sameRequest(legacy.get(e.id), r))) continue;
      if (!isMigrated(readFileSync(join(root, e.file), 'utf8'))) continue;
      const priority = (leads.has(e.id) ? 1000 : 0) + Math.min(999, links.get(e.id) ?? 0);
      const id = ids.has(`review-${e.id}`) ? `review-${e.id}-${sha256(req).slice(0, 8)}` : `review-${e.id}`;
      // `avoid`: next never hands the job to these agents (the effect's author and every fixer, by recorded name).
      jobs.push({ id, effect: e.id, priority, avoid: authorsOf(r), in: { id: e.id, author: r.author ?? null, authors: authorsOf(r), req } });
    }
    return jobs;
  },

  ready(job, ctx, agent) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const r = readJsonOr(join(root, 'registry', 'review', `${id}.json`));
    // Some existing jobs predate the avoid list. Check the live authors here as well.
    return sameRequest(job.in, r) && !isAuthor(agent, authorsOf(r)) && gateCurrent(root, id, r)
      && ['ok', 'flagged'].includes(recordState(id, root)) && !!readJsonOr(join(root, tagsFile(id)))?.kind;
  },

  brief(job) {
    const { id, author } = job.in;
    return [
      `# Judge the effect ${id}`,
      '',
      `Its author${(job.in.authors ?? []).length > 1 ? 's (who made or fixed it) are' : ' is'} ${(job.in.authors ?? []).join(', ') || author || 'unknown'}. If that is you, stop: run fail --why "my own effect".`,
      'Follow .agents/skills/openvfx-critic/SKILL.md exactly: it is the procedure and the rubric. You do not edit the',
      'effect. Open only the .look.jpg copies. Never run the gate without --verify.',
      '',
      `1. node tools/check.mjs ${id} --verify   (must PASS; note every warning)`,
      '2. Look. Spend your 8 pictures on these, in this order, and on nothing else:',
      `   a. the matrix: node tools/render.mjs ${id} --matrix`,
      `   b. the two flat themes on a light backdrop: --theme toon --bg light, and --theme pixel --bg light`,
      `      (add --from/--to around the end to catch ghost layers)`,
      `   c. a recolour: --style '{"colors":"#ffffff"}' --bg light, or a two-colour combination`,
      `   d. takes: --takes 12`,
      `   e. the nearest look-alike (node tools/check.mjs --closest ${id}) with --matrix, only if its name suggests the`,
      '      same idea; otherwise skip it.',
      '   The rest of the skill\'s list (parts off, parameter ends, gravity, blends, scale and speed, reduced motion) is',
      '   covered by the gate\'s checks: read its warnings instead of rendering those. Spend a left-over picture only',
      '   on what a picture above showed wrong.',
      '3. Score and record the verdict, as the skill says:',
      `   node tools/review.mjs verdict ${id} --by <your name> --approve|--reject --scores reads=..,timing=..,style=..,distinct=..,complete=..,customisable=.. --notes "..."`,
      '4. Grade how well it reads in each theme from your pictures: y (reads well), c (passable), n (does not read):',
      `   node tools/tags.mjs themes ${id} --neon y|c|n --toon y|c|n --pixel y|c|n --by critic:<your name>`,
      `5. Commit only registry/review/${id}.json and registry/tags/${id}.json with a plain message, then run the`,
      '   done command below.',
    ].join('\n');
  },

  paths(job) {
    return [`registry/review/${job.in.id}.json`, tagsFile(job.in.id)];
  },

  accept(job, out, ctx) {
    return checkVerdict(job, rootOf(ctx), out.head, out.base, ctx?.agent);
  },

  verify(job, ctx, record) {
    return checkVerdict(job, rootOf(ctx), '', record?.base, record?.agent);
  },
};
