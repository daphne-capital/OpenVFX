// The `tag` job type: plan, accept (with a planted control), collect, on a throwaway library root.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ROOT } from '../../lib/evidence.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import tag from './tag.mjs';

const r = makeRepo();
after(r.done);
// A control: a real effect copied in, with a strong judge's known answer.
copyFileSync(join(ROOT, 'effects', 'ambient', 'chores.ts'), join(r.root, 'effects', 'ambient', 'chores.ts'));
const controlFile = 'effects/ambient/chores.ts';
r.json('registry/tags/ambient.chores.json', { id: 'ambient.chores', kind: 'sweep', src: { [controlFile]: r.hash(controlFile) } });
mkdirSync(join(r.work, 'swarm', 'controls'), { recursive: true });
writeFileSync(join(r.work, 'swarm', 'controls', 'tag.json'), JSON.stringify({ v: 1, items: { 'ambient.chores': { kind: 'sweep', kind2: null, objects: ['kettle', 'cloth'] } } }));
const answer = (o = {}) => ({ id: ID, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['light'], c: ['ambient'] }, note: 'pool and sparks remain', ...o });
const control = (o = {}) => ({ id: 'ambient.chores', kind: 'sweep', kind2: 'creep', objects: ['kettle', 'cloth'], bare: 'y', cats: { y: ['light'], c: [] }, ...o });

test('plan: an effect with no record gets a job, with a control planted; a planned effect is not planned again', async () => {
  // A picture judge's report on the object list reaches that effect's card.
  writeFileSync(join(r.work, 'swarm', 'retag.json'), JSON.stringify([{ e: ID, r: 'the glass is a prop', job: 'j', at: '9' }]));
  const jobs = await tag.plan(r.ctx);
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

test('collect keeps the search words and learned queries other jobs wrote', async () => {
  const f = makeRepo();
  try {
    const search = { en: { e: ['lamp glow'] }, variants: { dim: { e: ['dim lamp'] } } };
    // An older tag pass on an earlier source, with words and a learned query added since.
    f.json(`registry/tags/${ID}.json`, { v: 1, id: ID, src: { [FILE]: 'old' }, kind: 'glow', objects: [], search, learned: ['lamp in fog'] });
    f.commit('fixture');
    const [job] = await tag.plan(f.ctx);
    const [file] = await tag.collect(job, { model: 'm', effects: [answer()] }, f.ctx);
    assert.deepEqual(file.json.search, search);
    assert.deepEqual(file.json.learned, ['lamp in fog']);
  } finally { f.done(); }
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

test('a collected job can be followed by a fresh tag pass without overwriting newer evidence', async () => {
  const f = makeRepo();
  try {
    const record = (kind, job, contents) => {
      const dir = f.ctx.paths.dir(kind, 'tag');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${job.id}.json`), JSON.stringify(contents));
    };
    f.commit('fixture');
    const [job] = await tag.plan(f.ctx);
    record('jobs', job, job);
    record('done', job, {});
    assert.deepEqual(await tag.plan(f.ctx), [], 'wait for the coordinator to collect a finished job');
    const path = `registry/tags/${ID}.json`;
    const src = f.hash(FILE);
    const screen = { src, by: 'look:test', g: 'c' };
    const grades = { neon: 'y', toon: 'c', pixel: 'y' };
    f.json(path, { v: 1, id: ID, src: { [FILE]: src }, themes: grades, themesBy: 'look:test', screen });
    const out = { effects: [answer({ themes: { neon: 'n' } })] };
    const [first] = await tag.collect(job, out, f.ctx);
    assert.deepEqual(first.json.screen, screen);
    assert.deepEqual(first.json.themes, grades);
    assert.equal(first.json.themesBy, 'look:test');
    assert.equal(first.json.passes, 1);
    f.json(path, { ...first.json, flags: ['basic-shape:lamp'] });
    record('done', job, { collected: { at: 'now' } });
    const [again] = await tag.plan(f.ctx);
    assert.notEqual(again.id, job.id);
    const [next] = await tag.collect(again, out, f.ctx);
    assert.equal(next.json.passes, 2);
    f.json(path, next.json);
    assert.deepEqual(await tag.plan(f.ctx), [], 'two passes on this source');
    mkdirSync(join(f.work, 'swarm'), { recursive: true });
    writeFileSync(join(f.work, 'swarm', 'retag.json'), JSON.stringify([{ e: ID, at: '9999', r: 'Revisit the lamp' }]));
    const [reported] = await tag.plan(f.ctx);
    assert.match(reported.in.effects[0].REPORT, /Revisit/);
    f.json(path, { ...next.json, kind: 'other', at: 'newer' });
    assert.deepEqual(await tag.collect(reported, out, f.ctx), [], 'a later tag edit wins');
    f.json(path, next.json);
    f.write(FILE, f.git('show', `HEAD:${FILE}`) + '\n// changed\n');
    assert.deepEqual(await tag.collect(reported, out, f.ctx), [], 'answers for an old source stay in queue history');
    assert.notEqual((await tag.plan(f.ctx))[0].id, reported.id);
  } finally { f.done(); }
});
