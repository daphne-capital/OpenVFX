// The `variant` job type: close build gaps become variant jobs for that effect; accept wants new variants with search
// words and nothing else changed in the file; build waits while a variant job holds a request. Also tools/words.mjs.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import { addVariantWords } from '../../words.mjs';
import build, { groupRequests } from './build.mjs';
import variant, { MAX_AT_ONCE, holds, variantHeld } from './variant.mjs';
import { fail } from '../commands.mjs';
import { makeState } from '../state.mjs';

const VARIANTS = `  variants: {
    dim: { about: 'A dim lamp for quiet rooms.', intensity: 0.5 },
    ember: { about: 'A warm ember lamp.', colors: ['#ff7a1a', '#ffd27a', '#fff3d6'] },
    frost: { about: 'A cold blue lamp.', colors: ['#5cc8ff', '#c8f0ff', '#ffffff'] },
  },
`;

/** The fixture with three variants, records current, and a benchmark run and grades in which `close` are close gaps. */
function setup({ close = ['lamp glowing in fog'], other = [] } = {}) {
  const r = makeRepo();
  const src = readFileSync(join(r.root, FILE), 'utf8').replace('  params: {', `${VARIANTS}  params: {`);
  writeFileSync(join(r.root, FILE), src);
  r.records();
  const results = [...close, ...other].map((q) => ({ q, from: 'idea:d/1', top: [{ e: ID, o: {} }, { e: 'fire.burst', o: {} }] }));
  mkdirSync(join(r.work, 'bench', 'runs'), { recursive: true });
  writeFileSync(join(r.work, 'bench', 'runs', 'latest.json'), JSON.stringify({ revision: 'r1', at: '2026-12-17T00:00:00Z', results }));
  const items = [
    ...close.flatMap((q) => [{ q, e: ID, o: {}, g: 'c', gap: true, note: 'right lamp, wrong mood' }, { q, e: 'fire.burst', o: {}, g: 'n' }]),
    ...other.flatMap((q) => [{ q, e: ID, o: {}, g: 'n', gap: true }, { q, e: 'fire.burst', o: {}, g: 'n' }]),
  ];
  r.write('keywords/bench/grades/bg-1.json', JSON.stringify({ by: 'test', at: '2026-12-16T00:00:00Z', items }));
  const base = r.commit('three variants');
  return { r, base, src };
}

const save = (r, type, job) => {
  const dir = r.ctx.paths.dir('jobs', type);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${job.id}.json`), JSON.stringify(job));
};

test('a close gap becomes a variant job; new variants with search words are accepted, other edits refused', async () => {
  const { r, base, src } = setup();
  try {
    const [job, ...more] = variant.plan(r.ctx);
    assert.equal(more.length, 0);
    assert.equal(job.effect, ID);
    assert.deepEqual(job.in.requests.map((x) => x.q), ['lamp glowing in fog']);
    assert.ok(job.priority > 6, 'variant jobs come before builds');
    assert.equal(variant.ready(job, r.ctx), true);
    const brief = variant.brief(job);
    assert.match(brief, /lamp glowing in fog/);
    assert.match(brief, /tools\/words\.mjs variant/);
    assert.ok(brief.split('\n').length <= 40);
    assert.deepEqual(variant.paths(job), [FILE, `registry/gate/${ID}.json`, `registry/review/${ID}.json`, `registry/tags/${ID}.json`]);

    // A new variant without search words: refused.
    const withFog = src.replace('  variants: {\n', "  variants: {\n    fog: { about: 'A lamp glowing through fog.', glow: 1.6, density: 0.4 },\n");
    writeFileSync(join(r.root, FILE), withFog);
    r.records();
    const bare = r.commit('fog variant');
    let res = await variant.accept(job, { base, head: bare, changed: [] }, r.ctx);
    assert.ok(res.errors.some((e) => /fog has no search words/.test(e)), res.errors.join('\n'));

    // With its words: accepted.
    const { record, errors } = addVariantWords(r.root, ID, 'fog', { e: ['lamp glowing in fog', 'foggy lamp'], c: ['misty lantern glow'] });
    assert.equal(errors, undefined);
    // What migrate --write does after the edit: the tags record names the new source.
    r.json(`registry/tags/${ID}.json`, { ...record, src: { [FILE]: r.hash(FILE) } });
    const head = r.commit('fog words');
    res = await variant.accept(job, { base, head, changed: [] }, r.ctx);
    assert.deepEqual(res.errors, []);
    assert.equal(res.stats.added, 1);
    assert.deepEqual(variant.verify(job, r.ctx).errors, []);

    // kind and objects written by a migration are allowed.
    const { setFields } = await import('../../migrate.mjs');
    writeFileSync(join(r.root, FILE), setFields(readFileSync(join(r.root, FILE), 'utf8'), { kind: 'glow', objects: ['lamp'] }).src);
    r.records();
    r.json(`registry/tags/${ID}.json`, { ...record, src: { [FILE]: r.hash(FILE) } });
    const migrated = r.commit('migrated too');
    res = await variant.accept(job, { base, head: migrated, changed: [] }, r.ctx);
    assert.deepEqual(res.errors, []);

    // A change outside variants, or to an existing variant: refused.
    writeFileSync(join(r.root, FILE), withFog.replace("size: { default: 1,", "size: { default: 1.2,").replace('intensity: 0.5', 'intensity: 0.6'));
    r.records();
    const edited = r.commit('edited');
    res = await variant.accept(job, { base, head: edited, changed: [] }, r.ctx);
    assert.ok(res.errors.some((e) => /only `variants` may change/.test(e)), res.errors.join('\n'));
    assert.ok(res.errors.some((e) => /variant dim was changed/.test(e)), res.errors.join('\n'));

    // The words tool refuses an undeclared variant and a phrase stored at another level.
    assert.match(addVariantWords(r.root, ID, 'nope', { e: ['x lamp'] }).errors[0], /not a variant/);
    assert.match(addVariantWords(r.root, ID, 'fog', { c: ['foggy lamp'] }).errors.join(' '), /already stored at level e/);
  } finally { r.done(); }
});

test('build waits while a variant job holds a request, and alike requests share one group build', async () => {
  const other = ['thin mist rising off bark', 'thin mist rising ground', 'thin mist rising at sunrise', 'red apple bouncing'];
  const { r } = setup({ other });
  try {
    const [vjob] = variant.plan({ ...r.ctx });
    save(r, 'variant', vjob);
    const ctx = { ...r.ctx };
    assert.ok(variantHeld(ctx).has('lamp glowing in fog'));
    const jobs = await build.plan(ctx);
    assert.ok(!jobs.some((j) => j.in.keyword === 'lamp glowing in fog'), 'the close gap goes to the variant job');
    const group = jobs.find((j) => j.in.also?.length);
    assert.equal(group.in.keyword, 'thin mist rising off bark');
    assert.deepEqual(group.in.also.map((a) => a.q), ['thin mist rising ground', 'thin mist rising at sunrise']);
    assert.match(group.id, /^build-group-/);
    assert.match(build.brief(group), /Make ONE effect/);
    assert.deepEqual(jobs.filter((j) => !j.in.also).map((j) => j.in.keyword), ['red apple bouncing']);

    // An older single job for a grouped request waits while the group holds it.
    const single = { id: 'build-thin-mist-rising-ground-abcdef', priority: 5, in: { keyword: 'thin mist rising ground', set: 'bench', why: null } };
    save(r, 'build', single);
    save(r, 'build', group);
    assert.equal(build.ready(single, { ...r.ctx }), false);
    assert.equal(build.ready(group, { ...r.ctx }), true);
    // A single build for the close gap waits while the variant job holds it; once given back, it is offered.
    const close = { id: 'build-lamp-glowing-in-fog-abcdef', priority: 5, in: { keyword: 'lamp glowing in fog', set: 'bench', why: null } };
    assert.equal(build.ready(close, { ...r.ctx }), false);
    const failed = r.ctx.paths.dir('failed', 'variant');
    mkdirSync(failed, { recursive: true });
    writeFileSync(join(failed, `${vjob.id}.json`), '{}');
    assert.equal(holds({ ...r.ctx }, 'variant', vjob.id), false);
    assert.equal(build.ready(close, { ...r.ctx }), true);
    // A request is offered to a variant job once.
    assert.deepEqual(variant.plan({ ...r.ctx }), []);
  } finally { r.done(); }
});

test('groupRequests keeps unlike requests apart', () => {
  const groups = groupRequests(['thin mist rising off bark', 'blue bird diving', 'thin mist rising ground', 'blue powder cloud'].map((q) => ({ q })));
  assert.deepEqual(groups.map((g) => g.map((x) => x.q)), [['thin mist rising off bark', 'thin mist rising ground'], ['blue bird diving'], ['blue powder cloud']]);
});

test('at most MAX_AT_ONCE variant jobs are held at once, and one give-back sets a job aside', async () => {
  const { r } = setup();
  try {
    const [vjob] = variant.plan({ ...r.ctx });
    save(r, 'variant', vjob);
    assert.equal(variant.ready(vjob, { ...r.ctx }), true);
    const claims = r.ctx.paths.dir('claims', 'variant');
    mkdirSync(claims, { recursive: true });
    const claim = (id, agent = 'other') => writeFileSync(join(claims, `${id}.json`), JSON.stringify({ v: 1, id, type: 'variant', agent, at: new Date().toISOString(), beat: new Date().toISOString() }));
    for (let i = 0; i < MAX_AT_ONCE - 1; i++) claim(`variant-x.y${i}-0000000${i}`);
    assert.equal(variant.ready(vjob, { ...r.ctx }), true, 'one place left');
    claim(`variant-x.full-00000009`);
    assert.equal(variant.ready(vjob, { ...r.ctx }), false, 'full: the slot takes a build instead');
    // A slot taking over its own job is not refused by the limit.
    rmSync(join(claims, 'variant-x.full-00000009.json'));
    claim(vjob.id, 'a1');
    assert.equal(variant.ready(vjob, { ...r.ctx }), true);

    assert.equal(variant.maxFails, 1);
    const S = makeState(r.ctx.state);
    mkdirSync(S.dir('jobs', 'variant'), { recursive: true });
    writeFileSync(S.job('variant', vjob.id), JSON.stringify({ v: 1, ...vjob, type: 'variant' }));
    const code = await fail({ ...r.ctx, paths: S }, `variant/${vjob.id}`, { agent: 'a1', why: 'both requests need a new shape' });
    assert.equal(code, 0);
    assert.ok(existsSync(join(r.ctx.paths.dir('failed', 'variant'), `${vjob.id}.json`)), 'set aside after one give-back');
    assert.equal(holds({ ...r.ctx }, 'variant', vjob.id), false, 'its requests go back to builds');
  } finally { r.done(); }
});
