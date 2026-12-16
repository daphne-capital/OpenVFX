// The `build` job type: jobs from coverage gaps; accept wants exactly one new effect with its fields and records.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setFields } from '../../migrate.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import { sha256 } from '../../lib/evidence.mjs';
import { allowedBy } from '../state.mjs';
import build from './build.mjs';

const r = makeRepo();
after(r.done);

test('resuming keeps the historical tree read-only and restores only the effect and its own renamed shape', async (t) => {
  const repo = makeRepo();
  t.after(repo.done);
  const { root, git, ctx } = repo;
  const source = readFileSync(join(root, FILE), 'utf8');
  unlinkSync(join(root, FILE));
  const shared = 'shapes/library.ts';
  const occupied = 'shapes/ambient-fx-migrate-lamp.ts';
  const original = 'shapes/old-lamp.ts';
  const renamed = 'shapes/ambient-fx-migrate-lamp-restored.ts';
  repo.write(shared, 'export const shared = 1;\n');
  repo.write(occupied, 'export const existing = 1;\n');
  const base = repo.commit('the current library');
  const dir = join(repo.dir, 'historical');
  git('worktree', 'add', '-q', '-b', `effect/${ID}`, dir, base);
  const writeOld = (path, text) => writeFileSync(join(dir, path), text);
  writeOld('shapes/unrelated.ts', '// unrelated work\n');
  assert.deepEqual(build.plan(ctx), [], 'a dirty tree without the unfinished effect has nothing to resume');
  mkdirSync(join(dir, 'effects', 'ambient'), { recursive: true });
  const draft = `import { shared } from '../../${shared}';\nimport { custom } from '../../${original}';\n${source}`;
  writeOld(FILE, draft);
  writeOld(original, 'export const custom = 1;\n');
  writeOld(shared, '// old edits to a shared shape\n');
  const before = git('--no-optional-locks', '-C', dir, 'status', '--porcelain', '--untracked-files=all');
  const [job] = build.plan(ctx);
  assert.equal(job.effect, ID);
  assert.deepEqual(job.in.resume.shapes, [original]);
  const brief = build.brief(job);
  assert.ok(brief.split('\n').length <= 60);
  assert.match(brief, /read-only/);
  for (const text of [`work/build/${job.id}`, FILE, original, occupied, `node tools/check.mjs ${ID}`, `node tools/review.mjs request ${ID}`]) {
    assert.ok(brief.includes(text), text);
  }
  assert.doesNotMatch(brief, /tools\/new\.mjs|git checkout|work there|commit it on that branch|shapes\/unrelated/i);
  const allowed = allowedBy(build.paths(job));
  assert.ok(allowed(FILE) && allowed(renamed));
  assert.ok(!allowed(shared) && !allowed(original) && !allowed('shapes/ambient-fx-migrate-lampstand.ts'));
  assert.ok(!allowedBy(build.paths({ in: { resume: { id: ID, shapes: [] } } }))(renamed));

  // Restore the working files into a throwaway job branch. The old shared shape and the occupied path stay untouched.
  git('switch', '-q', '-c', `work/build/${job.id}`);
  repo.write(FILE, setFields(draft.replace(original, renamed), { kind: 'glow', objects: ['lamp'] }).src);
  repo.write(renamed, readFileSync(join(dir, original)));
  repo.records();
  for (const kind of ['gate', 'review']) {
    const path = `registry/${kind}/${ID}.json`;
    const record = JSON.parse(readFileSync(join(root, path)));
    for (const shape of [shared, renamed]) record.source[shape] = repo.hash(shape);
    repo.json(path, record);
  }
  const head = repo.commit('finish the restored effect');
  const changed = git('diff', '--name-only', base, head).split('\n').map((path) => ({ path, status: 'A' }));
  const accepted = await build.accept(job, { head, changed }, ctx);
  assert.deepEqual(accepted.errors, []);
  assert.ok(build.verify(job, ctx, { stats: accepted.stats }).ok);
  const stale = await build.accept(job, { head, changed: changed.filter((c) => !c.path.includes('/review/')) }, ctx);
  assert.match(stale.errors.join(' '), /fresh registry\/review/);
  const clobber = await build.accept(job, { head, changed: changed.map((c) => c.path === renamed ? { ...c, status: 'M' } : c) }, ctx);
  assert.match(clobber.errors.join(' '), /only add new files/);
  assert.equal(readFileSync(join(root, occupied), 'utf8'), 'export const existing = 1;\n');
  assert.equal(readFileSync(join(root, shared), 'utf8'), 'export const shared = 1;\n');
  assert.equal(git('--no-optional-locks', '-C', dir, 'status', '--porcelain', '--untracked-files=all'), before);
  assert.equal(git('-C', dir, 'rev-parse', 'HEAD'), base);
  assert.equal(readFileSync(join(dir, FILE), 'utf8'), draft);
});

test('a saved draft becomes a resume job only while its archived bytes and id still match', (t) => {
  const repo = makeRepo();
  t.after(repo.done);
  const { root, ctx, work } = repo;
  const source = readFileSync(join(root, FILE), 'utf8');
  unlinkSync(join(root, FILE));
  repo.commit('the library without the draft');
  const dir = 'archive/drafts/lamp';
  const shape = 'shapes/old-lamp.ts';
  const put = (path, text) => { mkdirSync(join(work, dir, path, '..'), { recursive: true }); writeFileSync(join(work, dir, path), text); };
  put(FILE, source);
  put(shape, 'export const custom = 1;\n');
  const files = { [FILE]: sha256(source), [shape]: sha256('export const custom = 1;\n') };
  const manifest = (drafts) => {
    mkdirSync(join(work, 'swarm'), { recursive: true });
    writeFileSync(join(work, 'swarm', 'drafts.json'), JSON.stringify({ v: 1, drafts }));
  };
  manifest([{ id: ID, dir, files }]);

  const [job, ...rest] = build.plan(ctx);
  assert.equal(rest.length, 0);
  assert.equal(job.id, `build-resume-${ID}`);
  assert.equal(job.effect, ID);
  assert.deepEqual(job.in.resume.shapes, [shape]);
  assert.equal(job.in.resume.scaffold, false);
  assert.equal(build.ready(job, ctx), true);
  const brief = build.brief(job);
  assert.ok(brief.split('\n').length <= 60);
  assert.match(brief, /verified draft folder .* is read-only/);

  // The archive changed after planning: the job is no longer ready, and planning refuses the manifest.
  put(shape, 'export const custom = 2;\n');
  assert.equal(build.ready(job, ctx), false);
  assert.throws(() => build.plan(ctx), /checksum changed/);
  put(shape, 'export const custom = 1;\n');

  // A manifest may not name another effect's source, a second shape or a path outside the work folder.
  manifest([{ id: 'ambient.other-lamp', dir, files }]);
  assert.throws(() => build.plan(ctx), /expected the source/);
  manifest([{ id: ID, dir: '../outside', files }]);
  assert.throws(() => build.plan(ctx), /invalid draft path/);
  manifest([{ id: ID, dir, files: { ...files, 'shapes/second.ts': files[shape] } }]);
  assert.throws(() => build.plan(ctx), /at most one custom shape/);

  // A scaffold is flagged, and a draft whose effect is already in the library is not offered.
  put(FILE, `${source}\n// REPLACE the placeholder motion\n`);
  manifest([{ id: ID, dir, files: { ...files, [FILE]: sha256(`${source}\n// REPLACE the placeholder motion\n`) } }]);
  assert.equal(build.plan(ctx)[0].in.resume.scaffold, true);
  repo.write(FILE, source);
  repo.commit('the effect landed some other way');
  assert.deepEqual(build.plan(ctx).filter((j) => j.in.resume), []);
  assert.equal(build.ready(job, ctx), false);
});

test('a valid build for a different id cannot satisfy a resume, even with matching hashes', async (t) => {
  const repo = makeRepo();
  t.after(repo.done);
  const { root, ctx } = repo;
  const other = 'ambient.another-lamp';
  const job = { in: { resume: { id: other } } };
  const source = setFields(readFileSync(join(root, FILE), 'utf8'), { kind: 'glow', objects: ['lamp'] }).src;
  repo.write(FILE, source);
  repo.records();
  const head = repo.commit('valid work under a different id');
  const changed = [FILE, `registry/gate/${ID}.json`, `registry/review/${ID}.json`].map((path) => ({ path, status: 'A' }));
  assert.ok((await build.accept({ in: { keyword: 'head:lamp' } }, { head, changed }, ctx)).ok);
  assert.match((await build.accept(job, { head, changed }, ctx)).errors.join(' '), /expected ambient\.another-lamp/);
  assert.equal(build.verify(job, ctx, { stats: { id: ID } }).ok, false);

  // Even a correctly named file can have the wrong id inside, with a fresh gate and request for those bytes.
  const expected = { in: { resume: { id: ID } } };
  repo.write(FILE, source.replace(ID, other));
  repo.records();
  const changedId = repo.commit('change the declared id');
  const result = await build.accept(expected, { head: changedId, changed }, ctx);
  assert.match(result.errors.join(' '), /its id is ambient\.another-lamp/);
  assert.equal(build.verify(expected, ctx, { stats: { id: ID } }).ok, false);
});

test('build waits for judging and keeps the priority and reason for an exhausted gap', async () => {
  const sandbox = makeRepo();
  try {
    const { root, work, ctx } = sandbox;
    mkdirSync(join(root, 'registry', 'compiled'), { recursive: true });
    mkdirSync(join(work, 'swarm'), { recursive: true });
    writeFileSync(join(work, 'swarm', 'gaps.json'), JSON.stringify([{ k: 'head:old' }]));
    const gap = { required: true, set: 'head', need: 1, have: 0, best: 0, unjudged: 0 };
    writeFileSync(join(root, 'registry', 'compiled', 'gaps.json'), JSON.stringify({ threshold: 0.5, gaps: [
      { ...gap, k: 'head:waiting', unjudged: 1 },
      { ...gap, k: 'head:weak', best: 0.2 },
      { ...gap, k: 'head:optional', required: false },
    ] }));
    const jobs = await build.plan(ctx);
    assert.deepEqual(jobs.map((j) => j.in.keyword), ['head:weak']);
    assert.equal(jobs[0].priority, 5);
    assert.match(jobs[0].in.why, /0\.20/);
  } finally { sandbox.done(); }
});

test('a benchmark request that nothing fits becomes one build job', async () => {
  const sandbox = makeRepo();
  try {
    const { root, work, ctx } = sandbox;
    const top = [{ e: 'fire.burst', o: {} }, { e: 'water.bubbles', o: {} }];
    mkdirSync(join(work, 'bench', 'runs'), { recursive: true });
    writeFileSync(join(work, 'bench', 'runs', 'latest.json'), JSON.stringify({ revision: 'r1', results: [
      { q: 'frost nova', from: 'catalog', top },
      { q: 'soda fizz', from: 'catalog', top },
      { q: 'half graded', from: 'catalog', top },
    ] }));
    mkdirSync(join(root, 'keywords', 'bench', 'grades'), { recursive: true });
    writeFileSync(join(root, 'keywords', 'bench', 'grades', 'bg-1.json'), JSON.stringify({ by: 'test', at: '2026-12-16T00:00:00Z', items: [
      { q: 'frost nova', e: 'fire.burst', o: {}, g: 'n', gap: true, note: 'an icy ring bursting outward' },
      { q: 'frost nova', e: 'water.bubbles', o: {}, g: 'n' },
      { q: 'soda fizz', e: 'fire.burst', o: {}, g: 'n' },
      { q: 'soda fizz', e: 'water.bubbles', o: {}, g: 'y' },
      { q: 'half graded', e: 'fire.burst', o: {}, g: 'n', gap: true },
    ] }));
    const jobs = await build.plan(ctx);
    assert.deepEqual(jobs.map((j) => j.in.keyword), ['frost nova']);
    assert.equal(jobs[0].in.set, 'bench');
    assert.equal(jobs[0].in.why, 'an icy ring bursting outward');
    assert.match(jobs[0].id, /^build-frost-nova-[0-9a-f]{6}$/);
    assert.match(build.brief(jobs[0]), /benchmark request no effect fits/);
    // An open job for the same request is not planned twice.
    const dir = ctx.paths.dir('jobs', 'build');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${jobs[0].id}.json`), JSON.stringify(jobs[0]));
    assert.deepEqual(await build.plan(ctx), []);
  } finally { sandbox.done(); }
});

test('plan from gaps, accept one new effect', async () => {
  mkdirSync(join(r.work, 'swarm'), { recursive: true });
  writeFileSync(join(r.work, 'swarm', 'gaps.json'), JSON.stringify([{ k: 'head:lamp glow', set: 'head', priority: 3 }]));
  const jobs = await build.plan(r.ctx);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].in.keyword, 'head:lamp glow');
  assert.ok(build.brief(jobs[0]).split('\n').length <= 60);
  assert.match(build.brief(jobs[0]), /node tools\/new\.mjs <id>/);
  // The new effect, without kind and objects.
  r.records();
  const head1 = r.commit('effect');
  const changed = [{ status: 'A', path: FILE }, { status: 'A', path: `registry/gate/${ID}.json` }, { status: 'A', path: `registry/review/${ID}.json` }];
  const a = await build.accept(jobs[0], { head: head1, changed }, r.ctx);
  assert.ok(a.errors.some((e) => /kind undefined is missing/.test(e)));
  // With them, and records renewed.
  writeFileSync(join(r.root, FILE), setFields(readFileSync(join(r.root, FILE), 'utf8'), { kind: 'glow', objects: ['lamp'] }).src);
  r.records();
  const head2 = r.commit('fields');
  assert.deepEqual((await build.accept(jobs[0], { head: head2, changed }, r.ctx)).errors, []);
  const two = await build.accept(jobs[0], { head: head2, changed: [...changed, { status: 'A', path: 'effects/fire/other.ts' }] }, r.ctx);
  assert.ok(two.errors.some((e) => /exactly one effect file/.test(e)));
  const stray = await build.accept(jobs[0], { head: head2, changed: [...changed, { status: 'A', path: 'shapes/other.ts' }] }, r.ctx);
  assert.equal(stray.ok, false);
  const record = { stats: { id: ID } };
  assert.equal(build.verify(jobs[0], r.ctx, record).ok, true);
  r.write('shapes/basic.ts', '// changed on target\n');
  r.git('add', 'shapes/basic.ts');
  assert.equal(build.verify(jobs[0], r.ctx, record).ok, false);
});
