// The `build` job type: jobs from coverage gaps; accept wants exactly one new effect with its fields and records.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setFields } from '../../migrate.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import build from './build.mjs';

const r = makeRepo();
after(r.done);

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

test('plan from gaps, accept one new effect', async () => {
  mkdirSync(join(r.work, 'swarm'), { recursive: true });
  writeFileSync(join(r.work, 'swarm', 'gaps.json'), JSON.stringify([{ k: 'head:lamp glow', set: 'head', priority: 3 }]));
  const jobs = await build.plan(r.ctx);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].in.keyword, 'head:lamp glow');
  assert.ok(build.brief(jobs[0]).split('\n').length <= 60);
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
