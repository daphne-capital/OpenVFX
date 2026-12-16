// The `lead` job type: a kind's lead effect that lacks a shared parameter gets a job; accept checks the names.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import { setFields } from '../../migrate.mjs';
import lead from './lead.mjs';

const r = makeRepo();
after(r.done);

test('plan and accept a lead job', async () => {
  r.ctx.kinds = () => [{ id: 'glow', about: 'Soft glow', lead: ID, params: { size: 'how big', radius: 'how far the light reaches' }, modes: ['breathing'] }];
  r.records();
  r.commit('not migrated');
  assert.equal((await lead.plan(r.ctx)).length, 0, 'a lead not migrated yet gets no lead job');
  const path0 = join(r.root, FILE);
  writeFileSync(path0, setFields(readFileSync(path0, 'utf8'), { kind: 'glow', objects: ['lamp'] }).src);
  r.records();
  const base = r.commit('base');
  const [job, ...rest] = await lead.plan(r.ctx);
  assert.equal(rest.length, 0);
  assert.deepEqual(job.in.missing, ['radius']);
  assert.ok(lead.brief(job).split('\n').length <= 60);
  const no = await lead.accept(job, { head: base, changed: [] }, r.ctx);
  assert.ok(no.errors.some((e) => /shared parameters not declared: radius/.test(e)));
  const path = join(r.root, FILE);
  writeFileSync(path, readFileSync(path, 'utf8').replace('  params: {\n', "  params: {\n    radius: { default: 1, min: 0.5, max: 2, about: 'How far the light reaches.' },\n"));
  r.records();
  const head = r.commit('widened');
  assert.deepEqual((await lead.accept(job, { head, changed: [] }, r.ctx)).errors, []);
});
