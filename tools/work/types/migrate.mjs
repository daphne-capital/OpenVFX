// Work queue job type `migrate`: one effect, one pass, in a slot. The agent runs tools/migrate.mjs with the job's
// values (kind and objects into the definition, the disc centre-dot fix, a category correction when one is due),
// fixes the defects listed for that file, looks at the result when anything drawn changed, runs the gate, requests
// review and commits. Planned for every effect with a current tags record whose file does not declare a kind yet.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import ts from 'typescript';
import {
  ROOT, bareCheck, effectFile, existingJobs, isKind, kindIds, loadDefFromSource, partEvidence, readJsonOr, recordState, sha256,
  tagsFile,
} from '../../lib/evidence.mjs';
import { isMigrated, publishedIds, readFields } from '../../migrate.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';

const SHARED = new Set(['shapes/basic.ts', 'shapes/screen.ts', 'shapes/warp.ts', 'shapes/lens.ts', 'shapes/matter.ts']);
const rootOf = (ctx) => ctx?.root ?? ROOT;

/** The effect's own shape files: shapes/ imports other than the shared ones. */
export function ownShapes(src) {
  return [...src.matchAll(/from\s+['"]\.\.\/\.\.\/(shapes\/[\w.-]+\.ts)['"]/g)].map((m) => m[1]).filter((f) => !SHARED.has(f));
}

/** Raw bytes of a file at a revision, or null. */
export function blobAt(root, rev, path) {
  try { return execFileSync('git', ['-C', root, 'cat-file', 'blob', `${rev}:${path}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }); } catch { return null; }
}

/** An empty revision reads the index, including exactly the changes staged for this batch. */
export function jsonAt(root, rev, path) {
  return JSON.parse(blobAt(root, rev, path)?.toString('utf8') ?? 'null');
}

/** Defects listed for one effect in <work>/swarm/defects.json (the quality survey's format). */
export function defectsFor(defects, id) {
  if (!defects) return [];
  const out = [];
  const has = (list) => (list ?? []).some((x) => (typeof x === 'string' ? x : x.id) === id);
  const rows = (list) => (list ?? []).filter((x) => typeof x === 'object' && x.id === id);
  if (has(defects.discHoleZeroExplicit) || has(defects.discHoleDefaultZero)) out.push('disc hole 0: a dot at the centre of a disc; --fix disc-hole removes it, then look at the disc');
  for (const r of rows(defects.warpSharesPartName)) out.push(`warp shares a part name with a drawn layer: ${r.parts.join(', ')}; switching that part off must switch both, check it does`);
  for (const r of rows(defects.seamHiddenStrict)) out.push(`part ${r.part} vanishes at the loop seam: keep it visible across the period boundary`);
  if (has(defects.gate?.oldGateVersion)) out.push(`gate record is from an old gate version: the gate run in this job renews it`);
  if (has(defects.fewerThan3OfFourRoles)) out.push('uses fewer than 3 of the colour roles primary, secondary, accent, core');
  for (const n of defects.notes ?? []) if (n?.id === id && n.text) out.push(String(n.text));
  return out;
}

const CRLF = 'the file has CRLF line endings; convert to LF, then gate and request review again';

/** Why a committed file does not match a recorded hash: the line-ending cause when that is the only difference. */
export function mismatch(blob, hash, path, what) {
  if (blob) {
    const text = blob.toString('utf8');
    const lf = text.replace(/\r\n/g, '\n');
    if (text !== lf || sha256(Buffer.from(lf.replace(/\n/g, '\r\n'))) === hash) return `${path}: ${CRLF}`;
  }
  return what;
}

/** Gate and review records must name the same effect and every shape it imports, on this revision. */
export function recordsProblems(root, rev, id, { verdicts = ['requested', 'approve'], tags = false } = {}) {
  const errs = [];
  const gate = jsonAt(root, rev, `registry/gate/${id}.json`);
  const file = effectFile(id);
  const blobs = new Map();
  const get = (path) => {
    if (!blobs.has(path)) blobs.set(path, blobAt(root, rev, path));
    return blobs.get(path);
  };
  if (!gate) errs.push(`no gate record registry/gate/${id}.json: run node tools/check.mjs ${id}`);
  else {
    if (gate.id !== id) errs.push(`gate record belongs to ${gate.id}, expected ${id}`);
    if (gate.gate !== GATE_VERSION) errs.push(`gate record is from gate version ${gate.gate}, the gate is ${GATE_VERSION}`);
    if (gate.pass !== true || gate.looked !== true) errs.push('gate record is not a full pass');
    if (!gate.source?.[file]) errs.push(`gate record does not cover ${file}`);
    for (const [path, hash] of Object.entries(gate.source ?? {})) {
      const blob = get(path);
      if (!blob || sha256(blob) !== hash) errs.push(mismatch(blob, hash, path, `gate record does not match ${path} as committed: run the gate again and commit its record`));
      if (!blob) continue;
      // The gate follows imports from effects to shapes and between shapes. Check the same graph
      // here so stripping a changed shape from both records cannot make an old verdict current.
      const prefix = path === file ? '../../shapes/' : './';
      for (const dep of ts.preProcessFile(blob.toString('utf8')).importedFiles) {
        if (!dep.fileName.startsWith(prefix)) continue;
        const shape = `shapes/${dep.fileName.slice(prefix.length)}`;
        if (!gate.source[shape]) errs.push(`gate record does not cover ${shape}`);
      }
    }
  }
  const review = jsonAt(root, rev, `registry/review/${id}.json`);
  if (!review || !verdicts.includes(review.verdict)) {
    errs.push(verdicts.includes('requested') ? `review not requested: node tools/review.mjs request ${id} --author <you>` : 'no verdict recorded: node tools/review.mjs verdict ...');
  } else {
    if (review.id !== id) errs.push(`review record belongs to ${review.id}, expected ${id}`);
    if (!review.author?.trim()) errs.push('the review request has no author');
    if (!review.source?.[file] || !isDeepStrictEqual(review.source, gate?.source)) errs.push(`review source does not match the gate for ${id}`);
    for (const [path, hash] of Object.entries(review.source ?? {})) {
      const blob = get(path);
      if (!blob || sha256(blob) !== hash) { errs.push(mismatch(blob, hash, path, `review request does not match ${path} as committed: request it again`)); break; }
    }
  }
  if (tags) {
    const t = jsonAt(root, rev, tagsFile(id));
    if (t?.id !== id || !get(file) || t.src?.[file] !== sha256(get(file))) errs.push(`tags record does not match ${file}: refresh it for the final source`);
  }
  return errs;
}

/** core/describe.test.ts for one effect (its test is named '<id>: sounds, feel, ...'), in `dir`. */
export function describeTest(dir, id) {
  const pattern = `^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: `;
  try {
    const text = execFileSync(process.execPath, ['--test', `--test-name-pattern=${pattern}`, 'core/describe.test.ts'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return /^# pass [1-9]/m.test(text) ? { ok: true } : { ok: false, why: 'no test ran for it' };
  } catch (e) {
    const line = String(e.stdout ?? '').split('\n').find((l) => /error:|AssertionError|expected/i.test(l)) ?? 'it failed';
    return { ok: false, why: line.trim().slice(0, 200) };
  }
}

/**
 * Every effect a migration is due for, with the job input: not migrated yet (the file declares no kind), a current
 * tags record not waiting for a tag pass, and no job of `type` yet. `clean`: nothing to decide (no flags, no listed
 * defects, no category move, a real kind), so a script migrates it (automigrate); the rest go to agents (migrate).
 */
export async function candidates(ctx, type) {
  const root = rootOf(ctx);
  const busy = new Set(existingJobs(ctx, type).map((j) => j.in?.id));
  const defects = ctx?.work ? readJsonOr(join(ctx.work, 'swarm', 'defects.json')) : null;
  let published = null;
  try { published = publishedIds(root, []).ids; } catch { /* no lock: no category moves */ }
  const out = [];
  for (const e of ctx?.effects?.() ?? []) {
    if (busy.has(e.id)) continue;
    const src = readFileSync(join(root, e.file), 'utf8');
    if (isMigrated(src)) continue;
    const state = recordState(e.id, root);
    if (state === 'stale' || state === 'missing') continue;
    const t = readJsonOr(join(root, tagsFile(e.id)));
    // A screen job can seed a record with just the picture grades. Wait for the text pass.
    if (!t?.kind || !Array.isArray(t.objects)) continue;
    // A flagged record still due a tag pass (tag.plan takes exactly these) waits for it: the two never share one.
    if (t.flags?.length && (t.passes ?? 1) < 2) continue;
    const to = t.cats?.y?.[0];
    const move = published && to && to !== e.category && !published.has(e.id) && !existsSync(join(root, effectFile(`${to}.${e.id.split('.')[1]}`))) ? to : null;
    const listed = defectsFor(defects, e.id);
    // An approved effect keeps its approval: any edit would void it, and the registry already reads its kind and
    // objects from the tags record. It is migrated only when a listed defect has to be fixed anyway.
    const review = readJsonOr(join(root, 'registry', 'review', `${e.id}.json`));
    if (!listed.length && review?.verdict === 'approve') continue;
    // A current rejection goes to a fix job first (fix.plan): two jobs never edit one file.
    if (review?.verdict === 'reject' && sourceCurrent(root, review.source)) continue;
    // A gate record from an older gate: the current gate may fail it, which a script cannot fix (never clean).
    const oldGate = (readJsonOr(join(root, 'registry', 'gate', `${e.id}.json`))?.gate ?? 0) !== GATE_VERSION;
    const input = { id: e.id, kind: t.kind, objects: t.objects, bare: t.bare, flags: t.flags ?? [], category: move, shapes: ownShapes(src), defects: listed, oldGate };
    out.push({ id: e.id, clean: !input.flags.length && !listed.length && !move && !oldGate && t.kind !== 'other', in: input });
  }
  return out;
}

/**
 * The defects to put in a brief: those the job was planned with, and any listed for the effect since. A job's input
 * is written once, so a defect found after planning would otherwise never reach the agent who takes the job.
 */
export function currentDefects(input, ctx) {
  const listed = ctx?.work ? defectsFor(readJsonOr(join(ctx.work, 'swarm', 'defects.json')), input.id) : [];
  return [...new Set([...(input.defects ?? []), ...listed])];
}

/** True when every file a record names still has the hash it recorded (nothing changed since). */
export function sourceCurrent(root, source) {
  const list = Object.entries(source ?? {});
  return list.length > 0 && list.every(([p, h]) => existsSync(join(root, p)) && sha256(readFileSync(join(root, p))) === h);
}

/** The lines every brief that edits an effect file carries. */
export const LF_LINE = 'Keep LF line endings; edit with your file-edit tool, not a script that rewrites the file.';
export const OLD_GATE_LINES = [
  'This effect\'s gate record is from an older gate: the current gate may fail on checks added since this effect was',
  'made. Fix what it names in this file by honest changes (never by tuning a number to slip under a check), then',
  'look at the result.',
];

function autoFailurePath(ctx, id) {
  return ctx?.paths?.failed?.('automigrate', `auto-${id}`) ?? (ctx?.state ? join(ctx.state, 'failed', 'automigrate', `auto-${id}.json`) : null);
}

/** True when the effect's automigrate job was set aside as failed: an agent takes it as a migrate job. */
export function autoFailed(ctx, id) {
  const path = autoFailurePath(ctx, id);
  return Boolean(path && existsSync(path));
}

export default {
  type: 'migrate',
  tier: 'standard',
  slot: true,

  /** Effects that need a decision: flags, listed defects, a category move, a one-off, or a failed automigrate. */
  async plan(ctx) {
    const jobs = [];
    // A defect reported after a tool job was created is surfaced by the runner. Once it has
    // handed the effect back, a person can take it. Never offer both branches at once.
    const auto = new Set(existingJobs(ctx, 'automigrate').map((j) => j.in?.id));
    for (const c of await candidates(ctx, 'migrate')) {
      if ((c.clean || auto.has(c.id)) && !autoFailed(ctx, c.id)) continue;
      jobs.push({ id: `migrate-${c.id}`, effect: c.id, priority: c.in.defects.length, in: c.in });
    }
    for (const job of jobs) {
      if (!job.in.flags.length) continue;
      const ev = await partEvidence(job.in.id, { root: rootOf(ctx) });
      job.in.evidence = Object.fromEntries(Object.entries(ev.parts).map(([n, p]) => [n, p.line]));
      job.in.sameShape = ev.sameShape.map((g) => `${g.by}: ${g.parts.join(', ')}`);
    }
    return jobs;
  },

  ready(job, ctx) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const review = readJsonOr(join(root, 'registry', 'review', `${id}.json`));
    // A new rejection goes through the fix queue first. A tag pass can also be in flight.
    return !(review?.verdict === 'reject' && sourceCurrent(root, review.source)) && ['ok', 'flagged'].includes(recordState(id, root));
  },

  brief(job, ctx) {
    const j = { ...job.in, defects: currentDefects(job.in, ctx) };
    const failure = autoFailurePath(ctx, j.id);
    const reason = failure && readJsonOr(failure)?.notes?.at(-1)?.why;
    const newId = j.category ? `${j.category}.${j.id.split('.')[1]}` : j.id;
    const cmd = `node tools/migrate.mjs ${j.id} --kind ${j.kind === 'other' || !j.kind ? '-' : j.kind} --objects ${j.objects.join(',') || '-'}${j.category ? ` --category ${j.category}` : ''} --fix disc-hole --by <your name>`;
    return [
      `# Migrate one effect: ${j.id}${newId !== j.id ? ` (becomes ${newId})` : ''}`,
      '',
      'Work only in your slot, on the job branch. Change only the paths listed under MAY CHANGE.',
      'The skill .agents/skills/openvfx-migrate/SKILL.md explains each step; this brief is enough to do them.',
      LF_LINE,
      ...(reason ? [`Earlier automation stopped here: ${reason}`] : []),
      ...(j.oldGate ? OLD_GATE_LINES : []),
      '',
      `Kind: ${j.kind === 'other' || !j.kind ? 'none: a one-off, --kind - writes no kind' : j.kind}. Objects (parts that draw the thing the effect happens to): ${j.objects.join(', ') || 'none'}. Bare: ${j.bare}.`,
      ...(j.flags.length ? [
        `These tags are FLAGGED (${j.flags.join('; ')}). Decide the objects yourself first, from the evidence lines`,
        'in the job input (`evidence`, `sameShape`) and the source. The rule: a part is an object only if it is a thing',
        'that would still be there without the effect (a prop, figure, vehicle, building, scenery). The kind\'s own',
        'matter is never an object; sprites, sim and trail parts never are; a moving part is matter unless it is a',
        'figure, vehicle or prop; parts of one effect-specific shape go together unless their mode says otherwise.',
        'Put your list in --objects.',
      ] : []),
      '',
      '1. Dry run, then write:',
      `   ${cmd}`,
      `   ${cmd} --write`,
      '   It must print "drawn output unchanged", or "DRAWN OUTPUT CHANGED" only from the disc fix. A REFUSED line',
      '   means stop and give the job back with fail --why "<the line>".',
      `2. Fix the defects listed for this file${j.defects.length ? ':' : ': none listed.'}`,
      ...j.defects.map((d) => `   - ${d}`),
      '   Change nothing else. Keep every option working (colours by role, params, variants, parts).',
      '3. If anything drawn changed (the disc fix, a defect fix), render and look, at most 8 pictures:',
      `   node tools/render.mjs ${newId} --matrix   (open only the .look.jpg it prints)`,
      '   Render, look and fix for three rounds. After the matrix, render only what needs checking.',
      `   After source edits refresh the tags: node tools/migrate.mjs ${newId} --write --by <your name>`,
      '4. Objects off must still draw unless bare is n:',
      `   node tools/tags.mjs bare ${newId}`,
      '   "nothing-left" with bare y or c: your object list is wrong; fix it (step 1 again).',
      `5. Gate: node tools/check.mjs ${newId}   (must PASS; never weaken a check or edit a record by hand)`,
      `6. node tools/review.mjs request ${newId} --author <your name>`,
      '7. Commit only the paths under MAY CHANGE, with a plain message, then run the done command below.',
      '   If done prints problems, fix them, commit, and run done again.',
    ].join('\n');
  },

  paths(job) {
    const j = job.in;
    const ids = [j.id, ...(j.category ? [`${j.category}.${j.id.split('.')[1]}`] : [])];
    return [...ids.flatMap((id) => [effectFile(id), `registry/gate/${id}.json`, `registry/review/${id}.json`, tagsFile(id)]), ...(j.shapes ?? [])];
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const j = job.in;
    const id = j.category ? `${j.category}.${j.id.split('.')[1]}` : j.id;
    const file = effectFile(id);
    const errors = [];
    const blob = blobAt(root, out.head, file);
    if (!blob) return { ok: false, errors: [`${file} is not on the branch`] };
    const src = blob.toString('utf8');
    const f = readFields(src);
    const kinds = kindIds(root);
    if (j.kind && j.kind !== 'other' ? !isKind(f?.kind, kinds) : f?.kind !== undefined && !isKind(f.kind, kinds)) errors.push(`kind ${f?.kind} is missing or not a kind`);
    if (!Array.isArray(f?.objects)) errors.push('objects is missing');
    if (j.category && !(f?.aliases ?? []).includes(j.id)) errors.push(`aliases must hold the old id ${j.id}`);
    if (f?.id !== id) errors.push(`id is ${f?.id}, expected ${id}`);
    if (j.category && blobAt(root, out.head, effectFile(j.id))) errors.push(`${effectFile(j.id)} is still on the branch`);
    errors.push(...recordsProblems(root, out.head, id, { verdicts: ['requested'], tags: true }));
    if (Array.isArray(f?.objects) && !errors.length) {
      const slot = out.dir && existsSync(join(out.dir, file)) ? out.dir : root;
      const { def } = await loadDefFromSource(src, join(slot, file), { root: slot });
      const ev = await partEvidence(id, { root, def, src });
      const bad = f.objects.filter((o) => !ev.parts[o]);
      if (bad.length) errors.push(`not parts: ${bad.join(', ')}`);
      const tags = JSON.parse(blobAt(root, out.head, tagsFile(id))?.toString('utf8') ?? 'null');
      const bare = tags?.bare ?? j.bare;
      if (!bad.length && f.objects.length && bare !== 'n') {
        const r = await bareCheck(def, f.objects, { root, offStyle: { objects: false } });
        if (r.flags.includes('nothing-left')) errors.push(`with objects off nothing is left, but bare is ${bare}: fix the objects or the tags record's bare`);
      }
    }
    // The core's description test for this effect, run in the slot where the branch is checked out.
    if (!errors.length && out.dir && existsSync(join(out.dir, 'core', 'describe.test.ts'))) {
      const t = describeTest(out.dir, id);
      if (!t.ok) errors.push(`node --test --test-name-pattern="^${id}: " core/describe.test.ts fails: ${t.why}`);
    }
    return { ok: errors.length === 0, errors, stats: { objects: f?.objects?.length ?? 0, moved: Boolean(j.category) } };
  },

  verify(job, ctx) {
    const root = rootOf(ctx);
    const j = job.in;
    const id = j.category ? `${j.category}.${j.id.split('.')[1]}` : j.id;
    const errors = recordsProblems(root, '', id, { verdicts: ['requested'], tags: true });
    return { ok: errors.length === 0, errors };
  },
};
