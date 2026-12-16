// The `review` job type: planned for a requested review on a current gate; accept wants a verdict by someone else
// and the three theme grades.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setFields } from '../../migrate.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import review from './review.mjs';

const r = makeRepo();
after(r.done);
const tags = (extra = {}) => ({ v: 1, id: ID, src: { [FILE]: r.hash(FILE) }, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['ambient'], c: [] }, ...extra, by: 'text:test', at: 'x', passes: 1, flags: [] });

test('plan and accept a review job', async () => {
  r.json(`registry/tags/${ID}.json`, tags());
  r.records();
  r.commit('not migrated');
  assert.equal(review.plan(r.ctx).length, 0, 'an effect not migrated yet is not reviewed');
  writeFileSync(join(r.root, FILE), setFields(readFileSync(join(r.root, FILE), 'utf8'), { kind: 'glow', objects: ['lamp'] }).src);
  r.json(`registry/tags/${ID}.json`, tags());
  r.records();
  const base = r.commit('base');
  r.ctx.kinds = () => [{ id: 'glow', lead: ID }];
  const [job] = review.plan(r.ctx);
  assert.equal(job.priority, 1000, 'a kind\'s lead first');
  assert.equal(job.in.id, ID);
  assert.ok(review.brief(job).split('\n').length <= 60);
  const none = review.accept(job, { head: base, changed: [] }, r.ctx);
  assert.ok(none.errors.some((e) => /no verdict/.test(e)));
  assert.ok(none.errors.some((e) => /no neon grade/.test(e)));
  r.json(`registry/review/${ID}.json`, { id: ID, author: 'someone', verdict: 'approve', reviewer: 'critic-1', scores: { reads: 4 }, source: { [FILE]: r.hash(FILE) } });
  r.json(`registry/tags/${ID}.json`, tags({ themes: { neon: 'y', toon: 'c', pixel: 'n' } }));
  const head = r.commit('verdict');
  assert.deepEqual(review.accept(job, { head, changed: [] }, r.ctx).errors, []);
  assert.equal(review.plan(r.ctx).length, 0, 'an approved effect is not planned');
});
