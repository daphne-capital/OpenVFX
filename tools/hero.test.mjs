import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { base, change, effect, file, fixture } from './fixtures/hero.mjs';
import { run } from './hero.mjs';
import { choosePairs, forecast, rate } from './lib/hero-rating.mjs';
import { fail, next } from './work/commands.mjs';
import { hash, picture, stage } from './work/hero-state.mjs';
import { LEASE_MINUTES, readJson, takeLock, writeJsonAtomic } from './work/state.mjs';

test('hero sheets keep the original center even when a draft moves it', async t => {
  const { ctx } = await fixture(t);
  const tool = (name, code) => writeFileSync(join(ctx.root, 'tools', `${name}.mjs`), code);
  tool('hero-stage', readFileSync(new URL('./hero-stage.mjs', import.meta.url)));
  tool('lib/effects', `export const ROOT = process.cwd(), fileOfEffect = () => '${file}';`);
  tool('lib/scan', 'export const scanEffect = () => ({ findings: [] });');
  tool('lib/records', 'export const sourceHashes = () => ({}), GATE_VERSION = 1;');
  tool('lib/behave', 'export const span = () => ({});');
  tool('render', `import { writeFileSync } from 'node:fs';
    export const timelineOf = () => [0];
    export const renderSheet = rows => writeFileSync('sheet.look.jpg', JSON.stringify(rows));`);
  const source = base.replace(' };', ', center: [2, -1] };');
  writeFileSync(join(ctx.root, file), source);
  const cup = { effect, file };
  cup.profile = stage(ctx, cup, source, 'original').profile;
  assert.deepEqual(cup.profile.center, [2, -1]);
  for (const id of ['current', 'legacy']) {
    if (id === 'legacy') delete cup.profile.center;
    stage(ctx, cup, source.replace('[2, -1]', '[9, 9]'), id);
    for (const row of readJson(picture(ctx, id))) assert.deepEqual(row.center, [2, -1]);
  }
  assert.deepEqual(stage(ctx, { effect, file }, base, 'default').profile.center, [0, 0]);
});

test('only the current claim holder can preview a candidate', async t => {
  const { ctx, ids: [id], printed } = await fixture(t);
  assert.equal(await next(ctx, { agent: 'maker', job: `hero/${id}` }), 0);
  assert.ok(printed().includes(`preview ${id} --agent maker`));
  await assert.rejects(run(ctx, ['preview', id]), /--agent/);
  await assert.rejects(run(ctx, ['preview', id], { agent: 'other' }), /do not hold/);
  assert.ok(!readJson(ctx.paths.out('hero', id)));
  await run(ctx, ['preview', id], { agent: 'maker' });
  assert.equal(readJson(ctx.paths.out('hero', id)).source, base);
});

test('giving up retires a failed entry without blocking the surviving pair', async t => {
  const { ctx, submit, cmd, ids, cup } = await fixture(t, 3);
  await submit(0);
  await submit(1);
  const job = `hero/${ids[2]}`;
  assert.equal(await next(ctx, { agent: 'last', job }), 0);
  assert.equal(await fail(ctx, job, { agent: 'last', why: 'Cannot finish' }), 0);
  await cmd('pairs');
  assert.deepEqual(cup().rounds[0].batches[0].key[0].sort(), ids.slice(0, 2));
});

test('ratings tolerate cycles, reduce uncertainty and forecast under stated assumptions', () => {
  const ids = ['a', 'b', 'c'];
  const votes = ids.map((winner, i) => ({ winner, loser: ids[(i + 1) % 3], confidence: 0.8 }));
  const result = rate(ids, votes);
  assert.equal(result.settled, false);
  assert.ok(result.rows.every(r => Math.abs(r.score) < 1e-8 && r.sd < 1));
  assert.equal(choosePairs([...ids, 'd', 'e', 'f'], votes)[0].every(id => !ids.includes(id)), true);
  const two = ids.slice(0, 2);
  const n = forecast(two, []);
  assert.ok(n > 1 && n < 200);
  const wins = Array(n).fill(votes[0]);
  assert.equal(rate(two, wins.slice(1)).settled, false);
  assert.equal(rate(two, wins).settled, true);
  assert.equal(forecast(two, wins), 0);
  assert.deepEqual(choosePairs(two, wins), []);
});

test('pairs waits once for a busy planner and queues the saved batch on release', async t => {
  const { ctx, cmd, submit, printed, cup } = await fixture(t);
  await submit(0);
  await submit(1);
  const release = takeLock(join(ctx.paths.locks, 'plan.lock'), Infinity);
  try {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const pending = cmd('pairs');
    t.mock.timers.tick(3000);
    await Promise.resolve();
    release();
    t.mock.timers.tick(3000);
    await pending;
    assert.equal(printed().match(/Waiting for the running plan/g)?.length, 1);
    const [batch] = cup().rounds[0].batches;
    assert.ok(readJson(ctx.paths.job('duel', batch.id)));
  } finally { release(); }
});

test('pairs stops waiting for the planner after three minutes', async t => {
  const { ctx, cmd, submit, printed } = await fixture(t);
  await submit(0);
  await submit(1);
  const release = takeLock(join(ctx.paths.locks, 'plan.lock'), Infinity);
  try {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() });
    const pending = cmd('pairs');
    t.mock.timers.tick(179_999);
    await Promise.resolve();
    assert.doesNotMatch(printed(), /Another plan is running/);
    t.mock.timers.tick(1);
    await assert.rejects(pending, /Saved; retry/);
    assert.match(printed(), /Another plan is running/);
  } finally { release(); }
});

test('pairs respects a live heartbeat and reopens an expired duel for another judge', async t => {
  const { ctx, cmd, batch, cup } = await fixture(t, 3);
  const b = await batch();
  const path = ctx.paths.claim('duel', b.id);
  assert.equal(await next(ctx, { agent: 'first', types: 'duel' }), 0);
  const at = new Date(Date.now() - (LEASE_MINUTES + 1) * 60_000).toISOString();
  const live = { ...readJson(path), at };
  writeJsonAtomic(path, live);
  await assert.rejects(cmd('pairs'), e => e.message.includes(`held by first since ${at}`));
  assert.deepEqual(readJson(path), live);
  writeJsonAtomic(path, { ...live, beat: at });
  await cmd('pairs');
  assert.deepEqual(cup().rounds[0].batches, [b]);
  assert.equal(await next(ctx, { agent: 'second', types: 'duel' }), 0);
  assert.equal(readJson(path).agent, 'second');
});

test('the private batch seed replays every duel side without reaching the judge', async t => {
  const { ctx, batch, ids } = await fixture(t, 3);
  const { id, seed, key } = await batch();
  assert.ok(seed);
  assert.ok(!JSON.stringify(readJson(ctx.paths.job('duel', id))).includes(seed));
  const replay = choosePairs(ids, []).map((pair, i) => {
    pair.sort();
    return '13579bdf'.includes(hash(`${seed}:${i}`)[0]) ? pair.reverse() : pair;
  });
  assert.deepEqual(key, replay);
});

test('coordinator validates requests and ranks accepted answers according to the blind key', async t => {
  const { ctx, cmd, batch, vote, printed } = await fixture(t);
  await assert.rejects(cmd('open', { candidates: 2 }), /once/);
  await assert.rejects(run(ctx, ['open', 'fire.other'], { candidates: 2 }), /Unknown effect/);
  await assert.rejects(run(ctx, ['open', effect], { candidates: 0 }), /candidates/);
  await assert.rejects(run(ctx, ['status', '../elsewhere']), /effect id/);
  await assert.rejects(cmd('pairs'), /Finish/);
  const b = await batch();
  assert.equal(await vote(b), 0);
  await run(ctx, ['status']);
  await cmd('rank');
  assert.match(printed(), /2\/2 passed.*1 duels/);
  const ranking = printed().split('games, sheet\n').at(-1);
  assert.ok(ranking.startsWith(b.key[0][0]));
  assert.match(ranking, /Unsettled.*more duels/);
});

test('promotion is an exact dry run, uses the accepted bytes only with yes, and refuses drift', async t => {
  const { ctx, submit, ids, printed } = await fixture(t);
  const target = join(ctx.root, file);
  const promote = (yes, id = ids[0]) => run(ctx, ['promote', effect, id], { yes });
  await assert.rejects(promote(true), /not passed/);
  await assert.rejects(promote(true, '../wrong'), /Not a candidate/);
  await submit(0);
  writeJsonAtomic(ctx.paths.out('hero', ids[0]), { source: 'swapped' });
  const path = ctx.paths.done('hero', ids[0]);
  const record = readJson(path);
  writeJsonAtomic(path, { ...record, stats: { ...record.stats, gate: -1 } });
  await assert.rejects(promote(true), /gate has changed/);
  writeJsonAtomic(path, record);
  await promote(false);
  assert.match(printed(), /voids any existing approval/);
  assert.ok(printed().includes('+' + change(0).trim()));
  assert.equal(readFileSync(target, 'utf8'), base);
  writeFileSync(target, 'concurrent change');
  await assert.rejects(promote(true), /Target changed/);
  assert.equal(readFileSync(target, 'utf8'), 'concurrent change');
  writeFileSync(target, base);
  await promote(true);
  assert.equal(readFileSync(target, 'utf8'), change(0));
});
