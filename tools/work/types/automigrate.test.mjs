// The `automigrate` job type and the runner (node tools/migrate.mjs auto) on the fixture repository, through the
// real queue: plan splits clean effects from those needing a decision, the runner claims, commits and is accepted,
// and a failure sets the job aside so `migrate` plans the effect for an agent.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { auto, migrate } from '../../migrate.mjs';
import { makeContext } from '../context.mjs';
import { next, plan } from '../commands.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import automigrate from './automigrate.mjs';
import migrateType from './migrate.mjs';

const r = makeRepo();
after(r.done);
const tags = (extra = {}) => ({ v: 1, id: ID, src: { [FILE]: r.hash(FILE) }, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['ambient'], c: [] }, by: 'text:test', at: 'x', passes: 2, flags: [], ...extra });
const quietly = async (fn) => { const keep = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = keep; } };

test('plan: a clean effect is automigrate\'s and not migrate\'s; a flagged one is migrate\'s', async () => {
  r.json(`registry/tags/${ID}.json`, tags());
  r.records();
  r.commit('base');
  const ctx = makeContext({ work: r.work, cwd: r.root });
  assert.deepEqual((await automigrate.plan(ctx)).map((j) => j.id), [`auto-${ID}`]);
  assert.equal((await migrateType.plan(ctx)).length, 0);
  assert.equal(automigrate.tier, 'tool');
  r.json(`registry/tags/${ID}.json`, tags({ flags: ['basic-shape:lamp'] }));
  assert.equal((await automigrate.plan(ctx)).length, 0);
  assert.equal((await migrateType.plan(ctx)).length, 1);
  r.json(`registry/tags/${ID}.json`, tags());
});

// What the runner does per effect, with the fixture's stand-in for the gate and the review request.
const steps = (fault) => async (dir, j, step) => {
  step('migrate');
  const rep = await migrate(j.id, { root: dir, kind: j.kind, objects: j.objects, write: true });
  if (!rep.ok) throw new Error(rep.refused);
  step('gate');
  if (fault) throw new Error('gate: FAIL (planted)');
  const { fileHash } = await import('../../lib/evidence.mjs');
  const source = { [FILE]: fileHash(dir, FILE), 'shapes/basic.ts': fileHash(dir, 'shapes/basic.ts') };
  const rec = (d, v) => writeFileSync(join(dir, 'registry', d, `${ID}.json`), `${JSON.stringify(v)}\n`);
  const { GATE_VERSION } = await import('../../lib/records.mjs');
  rec('gate', { id: ID, gate: GATE_VERSION, pass: true, looked: true, source });
  rec('review', { id: ID, author: 'runner', verdict: 'requested', source });
  step('commit');
  const { execFileSync } = await import('node:child_process');
  execFileSync('git', ['-C', dir, 'add', '-A']);
  execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.org', 'commit', '-q', '-m', 'migrate']);
};

test('the runner fails one job: set aside, and migrate plans the effect for an agent', async () => {
  const ctx = makeContext({ work: r.work, cwd: r.root });
  await quietly(() => plan(ctx, { types: 'automigrate' }));
  const lines = [];
  const res = await auto({ agent: 'runner-a', slot: 't1', work: r.work, cwd: r.root, log: (l) => lines.push(l), steps: steps(true) });
  assert.equal(res.failed, 1, lines.join('\n'));
  assert.match(res.rows[0].result, /gate failed: .*planted/);
  assert.match(r.git('show', `refs/stash:${FILE}`), /kind: 'glow'/, 'the failed changes are recoverable');
  assert.equal(existsSync(ctx.paths.claim('automigrate', `auto-${ID}`)), false);
  assert.equal((await automigrate.plan(ctx)).length, 0, 'not planned again for the tool');
  assert.deepEqual((await migrateType.plan(ctx)).map((j) => j.in.id), [ID], 'an agent gets it');
  assert.match(migrateType.brief((await migrateType.plan(ctx))[0], ctx), /gate failed: .*planted/, 'the next agent sees why it failed');
});

async function planned(t) {
  const repo = makeRepo();
  t.after(repo.done);
  repo.json(`registry/tags/${ID}.json`, { ...tags(), src: { [FILE]: repo.hash(FILE) } });
  repo.records();
  repo.commit('base');
  const ctx = makeContext({ work: repo.work, cwd: repo.root });
  await quietly(() => plan(ctx, { types: 'automigrate' }));
  const opt = { agent: 'runner', slot: 'test', work: repo.work, cwd: repo.root, log: () => {} };
  return { ctx, repo, opt, claim: ctx.paths.claim('automigrate', `auto-${ID}`), failed: ctx.paths.failed('automigrate', `auto-${ID}`) };
}

test('a late defect goes to the manual queue before a tool edits the file', async (t) => {
  const { ctx, repo, opt, claim, failed } = await planned(t);
  writeFileSync(join(repo.work, 'swarm', 'defects.json'), JSON.stringify({ notes: [{ id: ID, text: 'a new survey issue' }] }));
  assert.deepEqual(await migrateType.plan(ctx), [], 'do not plan both jobs at once');
  let edited = false;
  const result = await auto({ ...opt, steps: () => { edited = true; } });
  assert.equal(edited, false);
  assert.equal(result.failed, 1);
  assert.match(result.rows[0].result, /manual migration required: a new survey issue/);
  assert.equal(existsSync(claim), false);
  assert.ok(existsSync(failed));
  assert.deepEqual((await migrateType.plan(ctx)).map((j) => j.in.id), [ID]);
});

test('a resumed slot keeps its unfinished edits and claim', async (t) => {
  const { ctx, opt, claim, failed } = await planned(t);
  assert.equal(await quietly(() => next(ctx, { ...opt, tier: 'tool' })), 0);
  const file = join(JSON.parse(readFileSync(claim, 'utf8')).dir, FILE);
  writeFileSync(file, 'work before restarting');
  await assert.rejects(auto({ ...opt, steps: steps(false) }), /unfinished edits/);
  assert.equal(readFileSync(file, 'utf8'), 'work before restarting');
  assert.ok(existsSync(claim));
  assert.equal(existsSync(failed), false);
});

test('automation refuses stale tags and does no migration work', async (t) => {
  const { repo, opt, failed } = await planned(t);
  repo.write(FILE, readFileSync(join(repo.root, FILE), 'utf8') + '\n// after planning\n');
  repo.commit('source changed');
  let edited = false;
  const result = await auto({ ...opt, steps: () => { edited = true; } });
  assert.equal(edited, false);
  assert.match(result.rows[0].result, /tags changed since planning/);
  assert.ok(existsSync(failed));
});

test('a missing or misspelled limit cannot start the whole queue', async (t) => {
  const { opt, claim, failed } = await planned(t);
  for (const args of [['--limit'], ['--limt', '1'], ['--limit', '9'.repeat(350)], ['--limit', '0']]) {
    const res = spawnSync(process.execPath, [join(import.meta.dirname, '../../migrate.mjs'), 'auto',
      '--work', opt.work, '--agent', opt.agent, '--slot', opt.slot, ...args], { cwd: opt.cwd, encoding: 'utf8' });
    assert.equal(res.status, args[1] === '0' ? 0 : 2, res.stderr);
    assert.equal(existsSync(claim), false);
    assert.equal(existsSync(failed), false);
  }
});

test('a foreign edit during a failed run stops the runner with the entire slot intact', async (t) => {
  const { opt, claim, failed } = await planned(t);
  const interrupted = (dir) => {
    writeFileSync(join(dir, FILE), 'migration in progress');
    writeFileSync(join(dir, 'shapes/basic.ts'), 'foreign edit');
    throw new Error('stop');
  };
  await assert.rejects(auto({ ...opt, steps: interrupted }), /edits outside/);
  const { dir } = JSON.parse(readFileSync(claim, 'utf8'));
  assert.equal(readFileSync(join(dir, FILE), 'utf8'), 'migration in progress');
  assert.equal(readFileSync(join(dir, 'shapes/basic.ts'), 'utf8'), 'foreign edit');
  assert.equal(existsSync(failed), false);
});

test('the runner does a clean job end to end and the queue accepts it', async () => {
  const r2 = makeRepo();
  try {
    r2.json(`registry/tags/${ID}.json`, { ...tags(), src: { [FILE]: r2.hash(FILE) } });
    r2.records();
    r2.commit('base');
    const ctx = makeContext({ work: r2.work, cwd: r2.root });
    await quietly(() => plan(ctx, { types: 'automigrate' }));
    const lines = [];
    const res = await auto({ agent: 'runner-b', slot: 't2', work: r2.work, cwd: r2.root, log: (l) => lines.push(l), steps: steps(false) });
    assert.equal(res.done, 1, lines.join('\n'));
    assert.match(lines.at(-1), /^1 effect\(s\): 1 accepted, 0 given back/);
    const done = JSON.parse(readFileSync(join(r2.work, 'swarm', 'work', 'done', 'automigrate', `auto-${ID}.json`), 'utf8'));
    assert.equal(done.branch, `work/automigrate/auto-${ID}`);
    assert.match(r2.git('show', `${done.head}:${FILE}`), /kind: 'glow',\n  objects: \['lamp'\],/);
  } finally { r2.done(); }
});
