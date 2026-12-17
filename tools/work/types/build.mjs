// Work queue job type `build`: a new effect for words nothing in the library matches, made with the author skill,
// in a slot. Planned from the open-query benchmark's build gaps (a grader said no effect shows the request, and the
// latest run still finds none: tools/lib/bench.mjs), from required coverage gaps after judging has exhausted their
// candidates (when a keyword set is required), and from unfinished effect/<id> worktrees or saved draft sources.
// Both are read-only inputs.
// Benchmark gaps close to an existing effect go to `variant` jobs first (tools/work/types/variant.mjs). The rest are
// grouped by shared words: one build makes one effect for up to GROUP related requests, the others as its variants.
// A single request's build waits while a variant job or a group holds that request, and is offered only while the
// request is still an open gap.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFile, existingJobs, isEffectId, isKind, kindIds, readJsonOr, sha256 } from '../../lib/evidence.mjs';
import { compiledDir } from '../../lib/links.mjs';
import { openGaps } from '../../lib/bench.mjs';
import { buildBusy, groupsHolding, openGapSet, variantHeld, variantRouting } from './variant.mjs';
import { buildGapsOf } from '../../coverage.mjs';
import { readFields } from '../../migrate.mjs';
import { allowedBy } from '../state.mjs';
import { LF_LINE, blobAt, jsonAt, ownShapes, recordsProblems } from './migrate.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'x';
// Even status can refresh a worktree's index unless optional locks are disabled.
const git = (cwd, ...a) => execFileSync('git', ['--no-optional-locks', '-C', cwd, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const shapeStem = (id) => `shapes/${id.replace('.', '-')}`;
const hasShape = (r) => r.shapes?.length !== 0; // Older jobs did not list their source shapes.

/** Requests per group build, and how alike two requests must be to share one. */
export const GROUP = 4;
export const ALIKE = 0.55;
const GROUP_STOP = new Set(('a an the and or of for with on in to at from by into onto over under up down out off is are its it as that this '
  + 'then than very each two three one some few many small big large tiny huge soft hard bright dark slow fast quick little').split(' '));
const stem = (w) => (w.length > 5 && w.endsWith('ing') ? w.slice(0, -3) : w.length > 4 && /(sh|ch|x|ss)es$/.test(w) ? w.slice(0, -2)
  : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const tokens = (q) => [...new Set((String(q).toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !GROUP_STOP.has(w)).map(stem))];

/**
 * Requests in groups of at most `size`, each request once: a group is a request and the others most like it (shared
 * words weighted by how rare they are, as a share of the smaller request's weight, at least `alike`). In order.
 */
export function groupRequests(requests, { size = GROUP, alike = ALIKE } = {}) {
  const items = requests.map((r) => ({ r, t: tokens(r.q) }));
  const df = new Map();
  for (const { t } of items) for (const w of t) df.set(w, (df.get(w) ?? 0) + 1);
  // Rarity over at least 200 requests, so a short list still weighs a shared everyday word lightly.
  const n = Math.max(items.length, 200);
  const weight = (ws) => ws.reduce((sum, w) => sum + Math.log((n + 1) / ((df.get(w) ?? 0) + 1)), 0);
  const score = (a, b) => {
    const shared = a.filter((w) => b.includes(w));
    return shared.length ? weight(shared) / (Math.min(weight(a), weight(b)) || 1) : 0;
  };
  const used = new Set();
  const groups = [];
  for (const [i, a] of items.entries()) {
    if (used.has(i)) continue;
    used.add(i);
    const near = items.map((b, j) => ({ j, s: used.has(j) ? 0 : score(a.t, b.t) })).filter((x) => x.s >= alike)
      .sort((x, y) => y.s - x.s || x.j - y.j).slice(0, size - 1);
    near.forEach((x) => used.add(x.j));
    groups.push([a.r, ...near.map((x) => items[x.j].r)]);
  }
  return groups;
}

function resumePaths(r) {
  const stem = shapeStem(r.id);
  const shapes = hasShape(r) ? [`${stem}.ts`, `${stem}-*.ts`] : [];
  return [effectFile(r.id), ...shapes, `registry/{gate,review,tags}/${r.id}.json`];
}

// A coordinator can retire an old checkout by listing its saved source files in swarm/drafts.json.
// Restrict the manifest to ordinary files below the work folder. Never use saved records or a
// different effect as a starting point. Check the bytes again when a worker requests the job.
function checkedDraft(work, { id, dir, files }) {
  const parts = dir.split('/');
  if (!isEffectId(id) || parts.some((p) => !/^[\w-][\w.-]*$/.test(p) || p.endsWith('.'))) {
    throw new Error(`invalid draft path for ${id}`);
  }
  const file = effectFile(id);
  const shapes = Object.keys(files).filter((p) => p !== file);
  if (!files[file] || shapes.length > 1 || shapes.some((p) => !/^shapes\/[a-z0-9-]+\.ts$/.test(p))) {
    throw new Error(`expected the source and at most one custom shape for ${id}`);
  }
  let src;
  for (const [name, hash] of Object.entries(files)) {
    let path = work;
    for (const part of [...parts, ...name.split('/')]) {
      path = join(path, part);
      if (lstatSync(path).isSymbolicLink()) throw new Error(`linked draft path for ${id}`);
    }
    if (!lstatSync(path).isFile()) throw new Error(`missing draft file ${name}`);
    const bytes = readFileSync(path);
    if (sha256(bytes) !== hash) throw new Error(`draft checksum changed for ${name}`);
    if (name === file) src = bytes.toString('utf8');
  }
  if (readFields(src)?.id !== id) throw new Error(`draft id does not match ${id}`);
  return { id, dir: join(work, dir), shapes, saved: { dir, files }, scaffold: /\bREPLACE\b/.test(src) };
}

function savedDrafts(ctx, root) {
  const path = ctx?.work && join(ctx.work, 'swarm', 'drafts.json');
  if (!path || !existsSync(path)) return [];
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (data?.v !== 1 || !Array.isArray(data.drafts)) throw new Error('invalid drafts manifest');
  const seen = new Set();
  const out = [];
  for (const entry of data.drafts) {
    const { id } = entry;
    if (!isEffectId(id) || seen.has(id)) throw new Error(`invalid or duplicate draft id ${id}`);
    seen.add(id);
    const file = effectFile(id);
    if (existsSync(join(root, file)) || blobAt(root, ctx.target ?? 'HEAD', file)) continue;
    out.push(checkedDraft(ctx.work, entry));
  }
  return out;
}

/** Only the actual unfinished effect and its own newly added imports can be restored. */
export function unfinished(root, target) {
  const out = [];
  let list = '';
  try { list = git(root, 'worktree', 'list', '--porcelain'); } catch { return out; }
  let dir = null;
  for (const line of list.split(/\r?\n/)) {
    if (line.startsWith('worktree ')) dir = line.slice(9);
    const m = /^branch refs\/heads\/effect\/([a-z0-9-]+\.[a-z0-9-]+)$/.exec(line);
    if (!m || !dir || !isEffectId(m[1])) continue;
    const id = m[1];
    const file = effectFile(id);
    if (existsSync(join(root, file)) || blobAt(root, target ?? 'HEAD', file)) continue;
    try {
      const original = join(dir, file);
      if (!lstatSync(original).isFile()) continue;
      const imports = [...new Set(ownShapes(readFileSync(original, 'utf8')))];
      const status = git(dir, 'status', '--porcelain', '--untracked-files=all', '--', file, ...imports);
      const dirty = new Map(status.split(/\r?\n/).filter(Boolean).map((s) => [s.slice(3), s.slice(0, 2)]));
      if (!dirty.has(file)) continue;
      const shapes = imports.filter((p) => /^(?:\?\?|A[ M]| A)$/.test(dirty.get(p)) && lstatSync(join(dir, p)).isFile());
      out.push({ dir, branch: `effect/${id}`, id, shapes });
    } catch { continue; }
  }
  return out;
}

/** The effect files a branch adds beyond its base. */
function added(out) {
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
    for (const u of [...savedDrafts(ctx, root), ...unfinished(root, ctx?.target)]) {
      if (busyR.has(u.id)) continue;
      busyR.add(u.id);
      jobs.push({ id: `build-resume-${u.id}`, effect: u.id, priority: 10, in: { keyword: null, resume: u } });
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
    // Benchmark requests that nothing fits: not those a variant job takes or holds, nor those a build is making or a
    // group holds. Alike requests share one build; a request that has its own job keeps it unless it joins a group.
    if (ctx?.work) {
      const toVariant = new Set([...variantRouting(ctx).values()].flat().map((r) => r.q));
      const held = variantHeld(ctx);
      const busy = buildBusy(ctx);
      const free = openGaps(root, ctx.work).filter((g) => !toVariant.has(g.q) && !held.has(g.q) && !busy.has(g.q));
      for (const group of groupRequests(free)) {
        const [g, ...also] = group;
        if (also.length) {
          const key = group.map((x) => x.q).join('\n');
          jobs.push({ id: `build-group-${slug(g.q)}-${sha256(key).slice(0, 6)}`, priority: 6, in: { keyword: g.q, set: 'bench', why: g.note || null, also: also.map((x) => ({ q: x.q, note: x.note || null })) } });
          continue;
        }
        if (busyK.has(g.q)) continue;
        busyK.add(g.q);
        jobs.push({ id: `build-${slug(g.q)}-${sha256(g.q).slice(0, 6)}`, priority: 5, in: { keyword: g.q, set: 'bench', why: g.note || null } });
      }
    }
    return jobs;
  },

  ready(job, ctx) {
    const r = job.in.resume;
    if (!r && job.in.set === 'bench' && ctx?.work) {
      // Only while its request is an open gap that no variant job and no other group holds.
      const open = openGapSet(ctx);
      const held = new Set(variantHeld(ctx));
      for (const other of groupsHolding(ctx)) if (other.id !== job.id) for (const q of other.qs) held.add(q);
      return [job.in.keyword, ...(job.in.also ?? []).map((a) => a.q)].some((q) => open.has(q) && !held.has(q));
    }
    if (!r?.saved) return true;
    if (existsSync(join(rootOf(ctx), effectFile(r.id)))) return false;
    try { return checkedDraft(ctx.work, { ...r.saved, id: r.id }).dir === r.dir; }
    catch { return false; }
  },

  brief(job) {
    const j = job.in;
    const r = j.resume;
    const id = r?.id ?? '<id>';
    return [
      r ? `# Finish the effect ${r.id}, started earlier and left uncommitted` : `# Make a new effect for the keyword "${j.keyword}"`,
      '',
      ...(r ? [
        `Work only in your assigned SLOT on work/build/${job.id}.`,
        r.saved ? `The verified draft folder ${r.dir} is read-only. Read only the named TypeScript files.`
          : `The historical worktree ${r.dir} on ${r.branch} is read-only. Never edit, stage, commit, switch or clean there.`,
        `Read its working file ${effectFile(id)}.`,
        ...(r.scaffold ? ['This draft is a scaffold. Replace all placeholders and finish the design before testing.'] : []),
        `Restore only that effect at the same path in your slot. Keep the exact id ${id}.`,
        'Continue any existing edits for this job in your slot. Never overwrite another file. If the source is',
        'missing or belongs to another effect, give the job back with fail and explain.',
        ...(hasShape(r) ? [
          `If needed, adapt at most one original custom shape for that effect${r.shapes ? ` (${r.shapes.join(', ')})` : ''}.`,
          `Use the new slot path ${shapeStem(id)}.ts, or ${shapeStem(id)}-<suffix>.ts if occupied.`,
          'Update the import in your slot. Never replace a shared shape or an existing file.',
        ] : ['The original has no new custom shape. Use the shared shapes already in the slot.']),
        'Leave all other files in place. Never copy old records, queue entries or generated files.',
      ] : [
        `"${j.keyword}" still needs a match${j.set === 'bench' ? ' (a benchmark request no effect fits)' : j.set ? ` (required set ${j.set})` : ''}. ${j.why ?? ''}`,
        ...(j.also?.length ? [
          'These related benchmark requests share this build:',
          ...j.also.map((a, i) => `  ${i + 1}. "${a.q}"${a.note ? `  (grader: ${a.note})` : ''}`),
          'Make ONE effect whose default answers the first request, with a named variant for each related request it can',
          'show with options (colours, params, parts). Leave out a request that needs a different effect: it gets its',
          'own build later. After the gate passes, give each such variant search words:',
          '  node tools/words.mjs variant <id> <variant> --e "<the request in at most 5 words>" --e "..." --c "..."',
        ] : []),
        'In the target checkout run node tools/vfx.mjs find "<keyword>" and read registry/llms.txt. If an effect',
        'already fits, give the job back with fail --why "<id> fits: <one line>".',
        'Choose an id <category>.<name> in kebab case, no brand, game or character names.',
      ]),
      '',
      'Read .agents/skills/openvfx-author/SKILL.md and docs/AUTHORING.md. Your job already has a branch and a slot.',
      'Skip the standalone claim and queue file steps. Leave the verdict to a separate review job.',
      LF_LINE,
      r ? '1. Finish the restored effect in the slot. Skip scaffolding and generate fresh records below.'
        : '1. node tools/new.mjs <id>, then write the effect: one file, its own shape file if it needs one.',
      '   Declare kind (one of kinds/*.json) and objects (parts that draw a prop, figure or scenery; [] if none).',
      '2. Render, look, fix: at least three rounds, at most 8 pictures, only the .look.jpg copies.',
      `3. node tools/check.mjs ${id} must PASS. Never weaken a check or edit a record by hand.`,
      `4. node tools/review.mjs request ${id} --author <your name>`,
      '5. Commit only the effect file, its own shape file and its records (registry/gate, review, tags) on the job',
      '   branch, with a plain message. Then run the done command below.',
    ].join('\n');
  },

  paths(job) {
    const r = job.in.resume;
    if (r) return resumePaths(r);
    return ['effects/*/*.ts', 'shapes/*.ts', 'registry/gate/*.json', 'registry/review/*.json', 'registry/tags/*.json'];
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const files = added(out);
    if (files.length !== 1) return { ok: false, errors: [`the branch must add exactly one effect file, it adds ${files.length}`] };
    const m = /^effects\/([a-z0-9-]+)\/([a-z0-9-]+)\.ts$/.exec(files[0]);
    const id = `${m[1]}.${m[2]}`;
    const r = job.in.resume;
    if (r && r.id !== id) return { ok: false, errors: [`expected ${r.id}, the branch adds ${id}`] };
    const errors = [];
    if (!isEffectId(id)) errors.push(`bad id ${id}`);
    const gate = jsonAt(root, out.head, `registry/gate/${id}.json`);
    const src = blobAt(root, out.head, files[0])?.toString('utf8') ?? '';
    const shapes = out.changed.filter((c) => c.path.startsWith('shapes/'));
    if (shapes.length > 1) errors.push('the branch may add at most one new shape file');
    if (r) {
      const allowed = allowedBy(resumePaths(r));
      for (const c of out.changed) {
        if (!allowed(c.path) || c.status !== 'A') errors.push(`resume may only add new files for ${id}: ${c.path}`);
      }
      for (const kind of ['gate', 'review']) {
        const path = `registry/${kind}/${id}.json`;
        if (!out.changed.some((c) => c.path === path && c.status === 'A')) errors.push(`resume needs a fresh ${path}`);
      }
      for (const c of shapes) if (!ownShapes(src).includes(c.path)) errors.push(`the restored effect must import ${c.path}`);
    }
    for (const c of out.changed ?? []) {
      if (c.path === files[0]) continue;
      const own = c.path.startsWith('shapes/') ? /^A/.test(c.status) && gate?.source?.[c.path] : c.path.endsWith(`/${id}.json`);
      if (!own) errors.push(`${c.path} is not this effect's own file`);
    }
    const f = readFields(src);
    if (f?.id !== id) errors.push(`its id is ${f?.id}, its file says ${id}`);
    if (!isKind(f?.kind, kindIds(root))) errors.push(`kind ${f?.kind} is missing or not a kind`);
    if (!Array.isArray(f?.objects)) errors.push('objects is missing ([] when it has none)');
    const tags = !!r && out.changed.some((c) => c.path === `registry/tags/${id}.json`);
    errors.push(...recordsProblems(root, out.head, id, { verdicts: ['requested'], tags }));
    return { ok: errors.length === 0, errors, stats: { id } };
  },

  verify(job, ctx, record) {
    // A shared shape may have changed on the target after acceptance.
    const id = record?.stats?.id;
    if (!id || !isEffectId(id)) return { ok: false, errors: ['no accepted effect id'] };
    const r = job.in.resume;
    const root = rootOf(ctx);
    if (r && (id !== r.id || readFields(blobAt(root, '', effectFile(id))?.toString('utf8') ?? '')?.id !== r.id)) {
      return { ok: false, errors: [`the staged effect must keep its original id ${r.id}`] };
    }
    const tags = !!r && record.paths?.includes(`registry/tags/${id}.json`);
    const errors = recordsProblems(root, '', id, { verdicts: ['requested'], tags });
    return { ok: errors.length === 0, errors };
  },
};
