// The `migrate` job type: plan from a tags record, accept a branch that ran the migration (or did not), verify.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { migrate } from '../../migrate.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import type from './migrate.mjs';

const r = makeRepo();
after(r.done);

test('plan, accept and verify one migration', async () => {
  r.json(`registry/tags/${ID}.json`, { v: 1, id: ID, src: { [FILE]: r.hash(FILE) }, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['ambient'], c: [] }, by: 'text:test', at: 'x', passes: 2, flags: ['basic-shape:lamp'] });
  r.records();
  const base = r.commit('base');
  // Flagged (after its tag passes): it needs a decision, so it is an agent's migrate job, not automigrate's.
  const jobs = await type.plan(r.ctx);
  assert.equal(jobs.length, 1);
  const job = jobs[0];
  assert.deepEqual({ id: job.in.id, kind: job.in.kind, objects: job.in.objects, category: job.in.category }, { id: ID, kind: 'glow', objects: ['lamp'], category: null });
  assert.ok(type.brief(job).split('\n').length <= 60);
  const dir = join(r.work, 'swarm');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'defects.json'), JSON.stringify({ notes: [{ id: ID, text: 'A later survey note' }] }));
  assert.match(type.brief(job, r.ctx), /A later survey note/);
  assert.deepEqual(job.in.defects, [], 'a brief does not mutate the planned input');
  assert.deepEqual(type.paths(job), [FILE, `registry/gate/${ID}.json`, `registry/review/${ID}.json`, `registry/tags/${ID}.json`]);

  // Not migrated yet: the fields are missing.
  const before = await type.accept(job, { head: base, changed: [] }, r.ctx);
  assert.ok(before.errors.some((e) => /kind undefined is missing/.test(e)));

  // Migrated, but the gate record not renewed.
  const rep = await migrate(ID, { root: r.root, fix: ['disc-hole'], write: true });
  assert.equal(rep.ok, true, rep.refused);
  const stale = r.commit('migrated');
  const s = await type.accept(job, { head: stale, changed: [] }, r.ctx);
  assert.ok(s.errors.some((e) => /gate record does not match effects\/ambient\/fx-migrate-lamp.ts/.test(e)));

  // Gate and review renewed: accepted, and verify agrees on the target.
  r.records();
  const head = r.commit('gate');
  const ok = await type.accept(job, { head, changed: [] }, r.ctx);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(type.verify(job, r.ctx).errors, []);
  assert.equal((await type.plan(r.ctx)).length, 0, 'a migrated effect is not planned again');
  r.json(`registry/review/${ID}.json`, { id: ID, author: 'someone', verdict: 'requested', source: {} });
  r.git('add', '--', `registry/review/${ID}.json`);
  assert.match(type.verify(job, r.ctx).errors.join(' '), /review source does not match/);
});

test('defects for one effect, including later notes', async () => {
  const { defectsFor } = await import('./migrate.mjs');
  const d = defectsFor({ discHoleDefaultZero: [ID], notes: [{ id: ID, text: 'reduced draws fewer kinds' }, { id: 'other.one', text: 'x' }] }, ID);
  assert.equal(d.length, 2);
  assert.match(d[0], /disc hole 0/);
  assert.equal(d[1], 'reduced draws fewer kinds');
});
