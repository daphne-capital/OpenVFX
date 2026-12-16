// Work queue job type `fix`: one rejected effect, in a slot. The agent fixes exactly what the reviewer's notes name in
// that effect file (and its own shape file), looks at the result, runs the gate, requests review again and commits.
// Planned for every effect whose review record is a rejection of the source as it is now (nothing fixed since), and
// for every effect that fails the gate as it is now (gate mode: the gate's failing checks are the notes).
// The fixer becomes the review request's author, so `review` never hands the next review to it (see review.mjs).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFile, existingJobs, readJsonOr, sha256, tagsFile } from '../../lib/evidence.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';
import { verifiedOf } from '../../lib/registry.mjs';
import { readFields } from '../../migrate.mjs';
import migrate, { LF_LINE, OLD_GATE_LINES, blobAt, currentDefects, describeTest, jsonAt, ownShapes, recordsProblems, sourceCurrent } from './migrate.mjs';
import { linkCounts } from './review.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;

/** The fixer renews the request on the changed source, keeping the rejection in its history. */
/** The failing checks of an effect's last gate run (.preview/check/<id>.json), one line each, for a gate-mode job. */
function gateNotes(root, id) {
  const report = readJsonOr(join(root, '.preview', 'check', `${id}.json`));
  const r = Array.isArray(report) ? report[0] : report;
  const fails = (r?.checks ?? []).filter((c) => c?.level === 'fail').map((c) => `${c.id}: ${String(c.detail ?? '').slice(0, 600)}`);
  return fails.length ? fails.join('\n') : `Run node tools/check.mjs ${id} and fix every check it marks FAIL.`;
}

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
    // Gate mode: an effect that fails the gate is hidden from search. One job per source state.
    const planned = new Set(jobs.map((j) => j.in.id));
    const busyGate = new Set(old.filter((j) => j.in?.gate).map((j) => `${j.in.id}@${j.in.src}`));
    const registered = new Map((ctx?.registry?.()?.effects ?? []).map((x) => [x.id, x.verified]));
    for (const e of ctx?.effects?.() ?? []) {
      if (planned.has(e.id)) continue;
      if (registered.size ? registered.get(e.id) !== false : verifiedOf(e.id, root)) continue;
      const src = readFileSync(join(root, e.file), 'utf8');
      const hash = sha256(src).slice(0, 12);
      if (busyGate.has(`${e.id}@${hash}`)) continue;
      const id = ids.has(`fix-gate-${e.id}`) ? `fix-gate-${e.id}-${hash.slice(0, 8)}` : `fix-gate-${e.id}`;
      jobs.push({
        id, effect: e.id, priority: 500 + Math.min(499, links.get(e.id) ?? 0),
        in: { id: e.id, gate: true, src: hash, notes: gateNotes(root, e.id), scores: null, reviewer: null, author: null, at: null, shapes: ownShapes(src), oldGate: true },
      });
    }
    return jobs;
  },

  ready(job, ctx) {
    const root = rootOf(ctx);
    if (job.in.gate) {
      const file = join(root, effectFile(job.in.id));
      return existsSync(file) && sha256(readFileSync(file, 'utf8')).slice(0, 12) === job.in.src && !verifiedOf(job.in.id, root);
    }
    const r = readJsonOr(join(root, 'registry', 'review', `${job.in.id}.json`));
    return r?.verdict === 'reject' && (!job.in.at || job.in.at === r.at) && sourceCurrent(root, r.source);
  },

  brief(job, ctx) {
    const j = job.in;
    const defects = currentDefects(j, ctx);
    const scores = Object.entries(j.scores ?? {}).map(([k, v]) => `${k} ${v}`).join(', ');
    return [
      ...(j.gate
        ? [`# Fix the effect ${j.id}: it fails the gate`, '', 'It is hidden from search until it passes. The gate (node tools/check.mjs) fails these checks:']
        : [`# Fix the rejected effect ${j.id}`, '', `${j.reviewer ?? 'A reviewer'} rejected it${scores ? ` (scores: ${scores})` : ''}. Their notes:`]),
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
