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
});
