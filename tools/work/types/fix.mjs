// Work queue job type `fix`: one rejected effect, in a slot. The agent fixes exactly what the reviewer's notes name in
// that effect file (and its own shape file), looks at the result, runs the gate, requests review again and commits.
// Planned for every effect whose review record is a rejection of the source as it is now (nothing fixed since).
// The fixer becomes the review request's author, so `review` never hands the next review to it (see review.mjs).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFile, existingJobs, readJsonOr, sha256, tagsFile } from '../../lib/evidence.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';
import { readFields } from '../../migrate.mjs';
import migrate, { LF_LINE, OLD_GATE_LINES, blobAt, currentDefects, describeTest, jsonAt, ownShapes, recordsProblems, sourceCurrent } from './migrate.mjs';
import { linkCounts } from './review.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;

/** The fixer renews the request on the changed source, keeping the rejection in its history. */
function fixProblems(j, root, rev, base) {
  const review = jsonAt(root, rev, `registry/review/${j.id}.json`);
  const tags = !!(blobAt(root, rev, tagsFile(j.id)) || (base && blobAt(root, base, tagsFile(j.id))));
  const errors = recordsProblems(root, rev, j.id, { verdicts: ['requested'], tags });
  if (review && review.verdict !== 'requested') errors.push(`the review record is ${review.verdict}: request review again (node tools/review.mjs request ${j.id} --author <you>)`);
  if (j.at && !review?.history?.some((h) => h.verdict === 'reject' && h.at === j.at && h.author === j.author && h.reviewer === j.reviewer)) {
    errors.push('the new request does not preserve the rejection this job fixes');
  }
  return errors;
}

export default {
  type: 'fix',
  tier: 'standard',
  slot: true,

  plan(ctx) {
    const root = rootOf(ctx);
    // One job per rejection: a job remembers the verdict it answers (`at`, the verdict's time).
    const old = existingJobs(ctx, 'fix');
    const ids = new Set(old.map((j) => j.id));
    const busy = new Set(old.map((j) => `${j.in?.id}@${j.in?.at}`));
    const leads = new Set((ctx?.kinds?.() ?? []).map((k) => k?.lead).filter(Boolean));
    const links = linkCounts(root);
    const jobs = [];
    for (const e of ctx?.effects?.() ?? []) {
      const r = readJsonOr(join(root, 'registry', 'review', `${e.id}.json`));
      if (r?.verdict !== 'reject' || !sourceCurrent(root, r.source)) continue;
      const at = String(r.at ?? '');
      if (busy.has(`${e.id}@${at}`)) continue;
      const src = readFileSync(join(root, e.file), 'utf8');
      const oldGate = (readJsonOr(join(root, 'registry', 'gate', `${e.id}.json`))?.gate ?? 0) !== GATE_VERSION;
      const priority = (leads.has(e.id) ? 1000 : 0) + Math.min(999, links.get(e.id) ?? 0);
      const id = ids.has(`fix-${e.id}`) ? `fix-${e.id}-${sha256(at).slice(0, 8)}` : `fix-${e.id}`;
      jobs.push({
        id, effect: e.id, priority,
        in: { id: e.id, notes: r.notes ?? '', scores: r.scores ?? null, reviewer: r.reviewer ?? null, author: r.author ?? null, at, shapes: ownShapes(src), oldGate },
      });
    }
    return jobs;
  },

  ready(job, ctx) {
    const root = rootOf(ctx);
    const r = readJsonOr(join(root, 'registry', 'review', `${job.in.id}.json`));
    return r?.verdict === 'reject' && (!job.in.at || job.in.at === r.at) && sourceCurrent(root, r.source);
  },

  brief(job, ctx) {
    const j = job.in;
    const defects = currentDefects(j, ctx);
    const scores = Object.entries(j.scores ?? {}).map(([k, v]) => `${k} ${v}`).join(', ');
    return [
      `# Fix the rejected effect ${j.id}`,
      '',
      `${j.reviewer ?? 'A reviewer'} rejected it${scores ? ` (scores: ${scores})` : ''}. Their notes:`,
      ...String(j.notes || '(no notes)').split('\n').map((l) => `> ${l}`),
      ...defects.map((d) => `> Additional defect: ${d}`),
      '',
      'Fix exactly what the notes name, in this one effect file (and its own shape file), and nothing else. Keep every',
      'option working (colours by role, params, variants, parts, gravity and wind). Work only in your slot, on the job',
      'branch; change only the paths under MAY CHANGE. The rules are .agents/skills/openvfx-author/SKILL.md.',
      LF_LINE,
      ...(j.oldGate ? OLD_GATE_LINES : []),
      'You will not review it: another agent judges your fix.',
      '',
      `1. Edit ${effectFile(j.id)}${j.shapes.length ? ` (and ${j.shapes.join(', ')})` : ''} for each note.`,
      `2. Render, look, fix: three rounds, at most 8 pictures, open only the .look.jpg copy: node tools/render.mjs ${j.id} --matrix`,
      '   then only the renders that show what a note named (--theme, --bg, --from, --to, --style, --takes).',
      `   If the effect has tags, refresh them after edits: node tools/migrate.mjs ${j.id} --write --by <your name>`,
      `3. Gate: node tools/check.mjs ${j.id}   (must PASS; never weaken a check, tune a number to slip under one, or`,
      '   edit a record by hand)',
      `4. node tools/review.mjs request ${j.id} --author <your name>`,
      '5. Commit only the paths under MAY CHANGE, with a plain message, then run the done command below.',
      '   If done prints problems, fix them, commit, and run done again.',
    ].join('\n');
  },

  paths(job) {
    return migrate.paths({ in: { id: job.in.id, category: null, shapes: job.in.shapes } });
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const file = effectFile(id);
    const blob = blobAt(root, out.head, file);
    if (!blob) return { ok: false, errors: [`${file} is not on the branch`] };
    const errors = [];
    if (readFields(blob.toString('utf8'))?.id !== id) errors.push(`the file's id is not ${id}`);
    if (out.base) {
      const own = [file, ...(job.in.shapes ?? [])];
      if (own.every((p) => String(blobAt(root, out.base, p) ?? '') === String(blobAt(root, out.head, p) ?? ''))) errors.push(`nothing changed in ${own.join(', ')}: fix what the notes name`);
    }
    errors.push(...fixProblems(job.in, root, out.head, out.base));
    if (!errors.length && out.dir && existsSync(join(out.dir, 'core', 'describe.test.ts'))) {
      const t = describeTest(out.dir, id);
      if (!t.ok) errors.push(`node --test --test-name-pattern="^${id}: " core/describe.test.ts fails: ${t.why}`);
    }
    return { ok: errors.length === 0, errors, stats: { notes: String(job.in.notes ?? '').length } };
  },

  verify(job, ctx, record) {
    const errors = fixProblems(job.in, rootOf(ctx), '', record?.base);
    return { ok: errors.length === 0, errors };
  },
};
