// The `automigrate` job type and the runner (node tools/migrate.mjs auto) on the fixture repository, through the
// real queue: plan splits clean effects from those needing a decision, the runner claims, commits and is accepted,
// and a failure sets the job aside so `migrate` plans the effect for an agent.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { auto, migrate } from '../../migrate.mjs';
import { makeContext } from '../context.mjs';
import { plan } from '../commands.mjs';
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
  const hash = (await import('../../lib/evidence.mjs')).fileHash(dir, FILE);
  const rec = (d, v) => writeFileSync(join(dir, 'registry', d, `${ID}.json`), `${JSON.stringify(v)}\n`);
  const { GATE_VERSION } = await import('../../lib/records.mjs');
  rec('gate', { id: ID, gate: GATE_VERSION, pass: true, looked: true, source: { [FILE]: hash } });
  rec('review', { id: ID, author: 'runner', verdict: 'requested', source: { [FILE]: hash } });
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
  assert.equal((await automigrate.plan(ctx)).length, 0, 'not planned again for the tool');
  assert.deepEqual((await migrateType.plan(ctx)).map((j) => j.in.id), [ID], 'an agent gets it');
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
