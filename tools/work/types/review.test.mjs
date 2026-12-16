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
  assert.equal(review.ready(job, r.ctx), true);
  assert.equal(review.ready({ in: { id: ID } }, r.ctx, 'SomeOne'), false, 'old jobs without avoid still exclude the author');
  r.json(`registry/tags/${ID}.json`, tags({ src: { [FILE]: 'stale' } }));
  assert.equal(review.ready(job, r.ctx), false, 'wait for the tag job before claiming');
  r.json(`registry/tags/${ID}.json`, tags());
  assert.ok(review.brief(job).split('\n').length <= 60);
  const none = review.accept(job, { head: base, changed: [] }, r.ctx);
  assert.ok(none.errors.some((e) => /no verdict/.test(e)));
  assert.ok(none.errors.some((e) => /no neon grade/.test(e)));
  r.json(`registry/review/${ID}.json`, { id: ID, author: 'someone', verdict: 'approve', reviewer: 'critic-1',
    scores: { reads: 4, timing: 4, style: 4, distinct: 4, complete: 4, customisable: 4 },
    notes: 'The pool of light reads clearly beneath the lamp against each background.',
    source: { [FILE]: r.hash(FILE), 'shapes/basic.ts': r.hash('shapes/basic.ts') } });
  r.json(`registry/tags/${ID}.json`, tags({ themes: { neon: 'y', toon: 'c', pixel: 'n' }, themesBy: 'critic:critic-1' }));
  const head = r.commit('verdict');
  assert.deepEqual(review.accept(job, { base, head, changed: [] }, r.ctx).errors, []);
  assert.deepEqual(review.verify(job, r.ctx, { base }).errors, []);
  assert.match(review.verify(job, r.ctx, { base, agent: 'someone' }).errors.join(' '), /author or a fixer/);
  assert.equal(review.plan(r.ctx).length, 0, 'an approved effect is not planned');

  // Simulate land by staging changes without committing them. A valid working copy on top
  // of a stale index must not hide stale records from the coordinator.
  const path = (name) => `registry/${name}/${ID}.json`;
  const read = (name) => JSON.parse(readFileSync(join(r.root, path(name)), 'utf8'));
  const gate = read('gate');
  const verdict = read('review');
  const grades = read('tags');
  const staged = (name, record, why) => {
    r.json(path(name), record);
    r.git('add', '--', path(name));
    r.git('restore', '--source=HEAD', '--worktree', '--', path(name));
    assert.match(review.verify(job, r.ctx, { base }).errors.join(' '), why);
    r.git('restore', '--staged', '--', path(name));
  };
  staged('tags', { ...grades, src: { [FILE]: 'changed' } }, /tags record does not match/);
  staged('tags', { ...grades, kind: 'different' }, /only themes/);
  staged('gate', { ...gate, looked: false }, /not a full pass/);
  staged('gate', { ...gate, source: { [FILE]: r.hash(FILE) } }, /does not cover shapes\/basic.ts/);
  staged('review', { ...verdict, source: {} }, /review source does not match/);
  staged('review', { ...verdict, id: 'another.effect' }, /review record belongs/);
  staged('review', { ...verdict, reviewer: 'SOMEONE' }, /author or a fixer/);
  staged('review', { ...verdict, scores: { ...verdict.scores, reads: 2 } }, /score every criterion/);
  staged('review', { ...verdict, author: 'rewritten' }, /changed the request/);
  r.write('shapes/basic.ts', '// changed while the reviewer was working\n');
  r.git('add', '--', 'shapes/basic.ts');
  assert.match(review.verify(job, r.ctx, { base }).errors.join(' '), /does not match shapes\/basic.ts/);
});
