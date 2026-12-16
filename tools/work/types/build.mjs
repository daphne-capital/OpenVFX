// Work queue job type `build`: a new effect for a required keyword that nothing in the library matches, made with the
// author skill, in a slot. Planned from required coverage gaps after judging has exhausted their candidates,
// and from effects started earlier and left uncommitted: a worktree on `effect/<id>`
// with uncommitted files whose effect is not on the target branch. Such a job carries `resume: <that folder>`.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, existingJobs, isEffectId, isKind, kindIds, readJsonOr, sha256 } from '../../lib/evidence.mjs';
import { compiledDir } from '../../lib/links.mjs';
import { buildGapsOf } from '../../coverage.mjs';
import { readFields } from '../../migrate.mjs';
import { LF_LINE, blobAt, jsonAt, recordsProblems } from './migrate.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'x';
const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

/** Worktrees on effect/<id> with uncommitted files whose effect file is not on the target: [{ dir, branch, id }]. */
export function unfinished(root, target) {
  const out = [];
  let list = '';
  try { list = git(root, 'worktree', 'list', '--porcelain'); } catch { return out; }
  let dir = null;
  for (const line of list.split(/\r?\n/)) {
    if (line.startsWith('worktree ')) dir = line.slice(9);
    const m = /^branch refs\/heads\/effect\/([a-z0-9-]+\.[a-z0-9-]+)$/.exec(line);
    if (!m || !dir) continue;
    const id = m[1];
    let dirty = '';
    try { dirty = git(dir, 'status', '--porcelain').trim(); } catch { continue; }
    if (!dirty) continue;
    const [c, n] = id.split('.');
    if (blobAt(root, target ?? 'HEAD', `effects/${c}/${n}.ts`)) continue;
    out.push({ dir, branch: `effect/${id}`, id });
  }
  return out;
}

/** The effect files a branch adds beyond its base. */
function added(root, out) {
  return (out.changed ?? []).filter((c) => /^A/.test(c.status) && /^effects\/[a-z0-9-]+\/[a-z0-9-]+\.ts$/.test(c.path)).map((c) => c.path);
}

export default {
  type: 'build',
  tier: 'standard',
  slot: true,

  plan(ctx) {
    const root = rootOf(ctx);
    const known = existingJobs(ctx, 'build');
    const busyK = new Set(known.map((j) => j.in?.keyword).filter(Boolean));
    const busyR = new Set(known.map((j) => j.in?.resume?.id).filter(Boolean));
    const jobs = [];
    for (const u of unfinished(root, ctx?.target)) {
      if (busyR.has(u.id)) continue;
      jobs.push({ id: `build-resume-${u.id}`, priority: 10, in: { keyword: null, resume: u } });
    }
    // Use the same shortlist as coverage. The full report includes gaps that still need judgements.
    // Prefer a current full report to an old copy of the shortlist after a coordinator changes work folders.
    const report = readJsonOr(join(compiledDir(root), 'gaps.json'));
    const shortlist = report?.gaps ? buildGapsOf(report) : ctx?.work ? readJsonOr(join(ctx.work, 'swarm', 'gaps.json')) : null;
    for (const g of Array.isArray(shortlist) ? shortlist : shortlist?.gaps ?? []) {
      if (!g?.k || busyK.has(g.k) || g.required === false || g.unjudged > 0) continue;
      busyK.add(g.k);
      jobs.push({ id: `build-${slug(g.k)}-${sha256(g.k).slice(0, 6)}`, priority: Number(g.priority) || 0, in: { keyword: g.k, set: g.set ?? null, why: g.why ?? null } });
    }
    return jobs;
  },

  brief(job) {
    const j = job.in;
    const r = j.resume;
    return [
      r ? `# Finish the effect ${r.id}, started earlier and left uncommitted` : `# Make a new effect for the keyword "${j.keyword}"`,
      '',
      ...(r ? [
        `It is in the folder ${r.dir} on branch ${r.branch}. Work there, not in a new file. Read what is there first;`,
        'never discard it. Finish it by the author skill, commit it on that branch, then bring its paths into your',
        `slot: in your slot run git checkout ${r.branch} -- <each path of the effect> and commit them there.`,
      ] : [
        `"${j.keyword}" still needs a match${j.set ? ` (required set ${j.set})` : ''}. ${j.why ?? ''}`,
        'In the target checkout run node tools/vfx.mjs find "<keyword>" and read registry/llms.txt. If an effect',
        'already fits, give the job back with fail --why "<id> fits: <one line>".',
        'Choose an id <category>.<name> in kebab case, no brand, game or character names.',
      ]),
      '',
      'Read .agents/skills/openvfx-author/SKILL.md and docs/AUTHORING.md. Your job already has a branch and a slot.',
      'Skip the standalone claim and queue file steps. Leave the verdict to a separate review job.',
      LF_LINE,
      '1. node tools/new.mjs <id>, then write the effect: one file, its own shape file if it needs one.',
      '   Declare kind (one of kinds/*.json) and objects (parts that draw a prop, figure or scenery; [] if none).',
      '2. Render, look, fix: at least three rounds, at most 8 pictures, only the .look.jpg copies.',
      '3. node tools/check.mjs <id> must PASS. Never weaken a check or edit a record by hand.',
      '4. node tools/review.mjs request <id> --author <your name>',
      '5. Commit only the effect file, its own shape file and its records (registry/gate, review, tags) on the job',
      '   branch, with a plain message. Then run the done command below.',
    ].join('\n');
  },

  paths(job) {
    const r = job.in.resume;
    if (r) { const [c, n] = r.id.split('.'); return [`effects/${c}/${n}.ts`, `shapes/${c}-${n}*.ts`, `registry/{gate,review,tags}/${r.id}.json`]; }
    return ['effects/*/*.ts', 'shapes/*.ts', 'registry/gate/*.json', 'registry/review/*.json', 'registry/tags/*.json'];
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const files = added(root, out);
    if (files.length !== 1) return { ok: false, errors: [`the branch must add exactly one effect file, it adds ${files.length}`] };
    const m = /^effects\/([a-z0-9-]+)\/([a-z0-9-]+)\.ts$/.exec(files[0]);
    const id = `${m[1]}.${m[2]}`;
    const errors = [];
    if (!isEffectId(id)) errors.push(`bad id ${id}`);
    if (job.in.resume && job.in.resume.id !== id) errors.push(`expected ${job.in.resume.id}, the branch adds ${id}`);
    const gate = jsonAt(root, out.head, `registry/gate/${id}.json`);
    const shapes = out.changed.filter((c) => c.path.startsWith('shapes/'));
    if (shapes.length > 1) errors.push('the branch may add at most one new shape file');
    for (const c of out.changed ?? []) {
      if (c.path === files[0]) continue;
      const own = c.path.startsWith('shapes/') ? /^A/.test(c.status) && gate?.source?.[c.path] : c.path.endsWith(`/${id}.json`);
      if (!own) errors.push(`${c.path} is not this effect's own file`);
    }
    const f = readFields(blobAt(root, out.head, files[0]).toString('utf8'));
    if (f?.id !== id) errors.push(`its id is ${f?.id}, its file says ${id}`);
    if (!isKind(f?.kind, kindIds(root))) errors.push(`kind ${f?.kind} is missing or not a kind`);
    if (!Array.isArray(f?.objects)) errors.push('objects is missing ([] when it has none)');
    errors.push(...recordsProblems(root, out.head, id, { verdicts: ['requested'] }));
    return { ok: errors.length === 0, errors, stats: { id } };
  },

  verify(job, ctx, record) {
    // A shared shape may have changed on the target after acceptance.
    const id = record?.stats?.id;
    if (!id || !isEffectId(id)) return { ok: false, errors: ['no accepted effect id'] };
    const errors = recordsProblems(rootOf(ctx), '', id, { verdicts: ['requested'] });
    return { ok: errors.length === 0, errors };
  },
};
