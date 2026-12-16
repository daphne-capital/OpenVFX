// Work queue job type `review`: a strong model judges one effect it did not write with the critic skill, records the
// verdict through tools/review.mjs, and grades how well the effect reads in each theme (neon, toon, pixel) into its
// tags record through tools/tags.mjs themes, in a slot. Only those two records change.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, existingJobs, readJsonOr, sha256, tagsFile } from '../../lib/evidence.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';
import { readFields } from '../../migrate.mjs';
import { blobAt } from './migrate.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;
const THEMES = ['neon', 'toon', 'pixel'];

/** True when the effect's gate record is a current full pass for its files on disk. */
export function gateCurrent(root, id) {
  const g = readJsonOr(join(root, 'registry', 'gate', `${id}.json`));
  if (!g || g.gate !== GATE_VERSION || g.pass !== true || g.looked !== true) return false;
  return Object.entries(g.source ?? {}).every(([p, h]) => existsSync(join(root, p)) && sha256(readFileSync(join(root, p))) === h);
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
    const busy = new Set(existingJobs(ctx, 'review').map((j) => j.in?.id));
    // Only migrated effects (the file declares its kind): a migration edits the file and would void the verdict.
    // A kind's lead first, then effects with more judged links.
    const leads = new Set((ctx?.kinds?.() ?? []).map((k) => k?.lead).filter(Boolean));
    const links = linkCounts(root);
    const jobs = [];
    for (const e of ctx?.effects?.() ?? []) {
      if (busy.has(e.id)) continue;
      const r = readJsonOr(join(root, 'registry', 'review', `${e.id}.json`));
      if (r?.verdict !== 'requested' || !gateCurrent(root, e.id)) continue;
      if (!readFields(readFileSync(join(root, e.file), 'utf8'))?.kind) continue;
      const priority = (leads.has(e.id) ? 1000 : 0) + Math.min(999, links.get(e.id) ?? 0);
      jobs.push({ id: `review-${e.id}`, effect: e.id, priority, in: { id: e.id, author: r.author ?? null } });
    }
    return jobs;
  },

  brief(job) {
    const { id, author } = job.in;
    return [
      `# Judge the effect ${id}`,
      '',
      `Its author is ${author ?? 'unknown'}. If that is you, stop: run fail --why "my own effect".`,
      'Follow .agents/skills/openvfx-critic/SKILL.md exactly: it is the procedure and the rubric. You do not edit the',
      'effect. Open only the .look.jpg copies, at most 8 pictures. Never run the gate without --verify.',
      '',
      `1. node tools/check.mjs ${id} --verify   (must PASS; note every warning)`,
      `2. node tools/render.mjs ${id} --matrix, then the renders the skill lists for what the matrix shows badly.`,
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
    const root = rootOf(ctx);
    const id = job.in.id;
    const errors = [];
    const r = JSON.parse(blobAt(root, out.head, `registry/review/${id}.json`)?.toString('utf8') ?? 'null');
    if (!r || !['approve', 'reject'].includes(r.verdict)) errors.push('no verdict recorded: node tools/review.mjs verdict ...');
    else {
      if (!r.reviewer || r.reviewer.trim().toLowerCase() === String(r.author ?? '').trim().toLowerCase()) errors.push('the reviewer must not be the author');
      if (!r.scores || typeof r.scores !== 'object') errors.push('the verdict has no scores');
      for (const [p, h] of Object.entries(r.source ?? {})) {
        const blob = blobAt(root, out.head, p);
        if (!blob || sha256(blob) !== h) errors.push(`the verdict was made on a different ${p}`);
      }
    }
    const t = JSON.parse(blobAt(root, out.head, tagsFile(id))?.toString('utf8') ?? 'null');
    for (const th of THEMES) if (!['y', 'c', 'n'].includes(t?.themes?.[th])) errors.push(`no ${th} grade: node tools/tags.mjs themes ${id} ...`);
    return { ok: errors.length === 0, errors, stats: { verdict: r?.verdict ?? null } };
  },
};
