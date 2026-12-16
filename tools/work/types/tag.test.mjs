// The `tag` job type: plan, accept (with a planted control), collect, on a throwaway library root.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ROOT } from '../../lib/evidence.mjs';
import { ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import tag from './tag.mjs';

const r = makeRepo();
after(r.done);
// A control: a real effect copied in, with a strong judge's known answer.
copyFileSync(join(ROOT, 'effects', 'ambient', 'chores.ts'), join(r.root, 'effects', 'ambient', 'chores.ts'));
mkdirSync(join(r.work, 'swarm', 'controls'), { recursive: true });
writeFileSync(join(r.work, 'swarm', 'controls', 'tag.json'), JSON.stringify({ v: 1, items: { 'ambient.chores': { kind: 'sweep', kind2: null, objects: ['kettle', 'cloth'] } } }));
const answer = (o = {}) => ({ id: ID, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['light'], c: ['ambient'] }, note: 'pool and sparks remain', ...o });
const control = (o = {}) => ({ id: 'ambient.chores', kind: 'sweep', kind2: 'creep', objects: ['kettle', 'cloth'], bare: 'y', cats: { y: ['light'], c: [] }, ...o });

test('plan: an effect with no record gets a job, with a control planted; a planned effect is not planned again', async () => {
  // A picture judge's report on the object list reaches that effect's card.
  writeFileSync(join(r.work, 'swarm', 'retag.json'), JSON.stringify([{ e: ID, r: 'the glass is a prop', job: 'j', at: '9' }]));
  const jobs = await tag.plan(r.ctx);
  rmSync(join(r.work, 'swarm', 'retag.json'));
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].in.effects.find((e) => e.id === ID).REPORT, 'the glass is a prop');
  assert.equal(jobs[0].in.effects.find((e) => e.id !== ID).REPORT, undefined);
  const j = jobs[0];
  assert.deepEqual([...j.in.ids].sort(), ['ambient.chores', ID]);
  const card = j.in.effects.find((e) => e.id === ID);
  assert.deepEqual(Object.keys(card.parts).sort(), ['glass', 'lamp', 'pool', 'sparks']);
  assert.match(card.parts.sparks, /^sprites spark/);
  assert.ok(tag.brief(j).split('\n').length <= 60);
  mkdirSync(join(r.work, 'state', 'jobs', 'tag'), { recursive: true });
  writeFileSync(join(r.work, 'state', 'jobs', 'tag', `${j.id}.json`), JSON.stringify({ id: j.id, in: j.in }));
  assert.equal((await tag.plan(r.ctx)).length, 0);
  r.job = j;
});

test('accept: a good answer passes; matter, unknown parts, gaps and a missed control are rejected', async () => {
  const ok = await tag.accept(r.job, { model: 'm', effects: [answer(), control()] }, r.ctx);
  assert.deepEqual(ok.errors, []);
  const bad = await tag.accept(r.job, { model: 'm', effects: [answer({ objects: ['sparks', 'pot'], bare: 'x', cats: { y: ['nowhere'], c: [] } })] }, r.ctx);
  assert.ok(bad.errors.some((e) => /sparks is drawn by sprites/.test(e)));
  assert.ok(bad.errors.some((e) => /pot is not one of its parts/.test(e)));
  assert.ok(bad.errors.some((e) => /bare must be/.test(e)));
  assert.ok(bad.errors.some((e) => /nowhere is not a category/.test(e)));
  assert.ok(bad.errors.some((e) => /ambient.chores missing/.test(e)));
  const missed = await tag.accept(r.job, { model: 'm', effects: [answer(), control({ objects: ['kettle', 'haze'] })] }, r.ctx);
  assert.ok(missed.errors.some((e) => /control effects answered wrongly: ambient.chores \(objects\)/.test(e)));
});

test('collect: a tags record for the effect, none for the control', async () => {
  const files = await tag.collect(r.job, { model: 'Small-Model 1', effects: [answer(), control()] }, r.ctx);
  assert.deepEqual(files.map((f) => f.path), [`registry/tags/${ID}.json`]);
  const rec = files[0].json;
  assert.equal(rec.by, 'text:small-model-1');
  assert.deepEqual(rec.objects, ['lamp']);
  assert.equal(rec.kind, 'glow');
  assert.ok(rec.src['effects/ambient/fx-migrate-lamp.ts']);
});

test('a one-off: other:<words> is accepted and stored as kind other with its words', async () => {
  const one = answer({ kind: 'other:lamp flicker', kind2: 'glow' });
  assert.deepEqual((await tag.accept(r.job, { model: 'm', effects: [one, control()] }, r.ctx)).errors, []);
  const [file] = await tag.collect(r.job, { model: 'm', effects: [one, control()] }, r.ctx);
  assert.equal(file.json.kind, 'other');
  assert.equal(file.json.kindWords, 'lamp flicker');
  assert.equal(file.json.kind2, 'glow');
  assert.deepEqual(file.json.flags.filter((f) => f.startsWith('unknown-kind')), []);
});
