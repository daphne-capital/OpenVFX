import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { ballot, fixture } from '../../fixtures/hero.mjs';
import { next } from '../commands.mjs';
import { accepted, sheet } from '../hero-state.mjs';
import { writeJsonAtomic } from '../state.mjs';
import duel from './duel.mjs';

test('blind, parked, excludes every author even by exact job and case-insensitive name', async t => {
  const { ctx, batch, printed, ids } = await fixture(t, 3);
  const b = await batch();
  const job = `duel/${b.id}`;
  assert.equal(await next(ctx, { agent: 'judge', tier: 'strong' }), 3);
  for (let i = 0; i < 3; i++) {
    const agent = `MAKER-${i}`;
    assert.equal(await next(ctx, { agent, types: 'duel' }), 3);
    assert.equal(await next(ctx, { agent, job }), 1);
  }
  const input = ctx.readJson(ctx.paths.job('duel', b.id));
  assert.deepEqual(input.avoid.sort(), ['maker-0', 'maker-1', 'maker-2']);
  assert.doesNotMatch(JSON.stringify(input.in), /maker-|fire.wall-r1/);
  writeJsonAtomic(ctx.paths.job('duel', b.id), { ...input, notes: [{ agent: 'maker-0', why: 'unblind' }] });
  assert.equal(await next(ctx, { agent: 'judge', types: 'duel' }), 0);
  const shown = printed().split(`JOB ${job}`).at(-1);
  assert.doesNotMatch(shown, /maker-|INPUT |unblind|fire.wall-r1/);
  assert.match(shown, /1 left: .*left.look.jpg/);
  assert.match(shown, /1 right: .*right.look.jpg/);
  assert.equal(b.key.length, 3);
  b.key.forEach((pair, i) => pair.forEach((id, j) => {
    assert.ok(ids.includes(id));
    assert.deepEqual(readFileSync(b.views[i][j]), readFileSync(sheet(ctx, id)));
  }));
});

test('ballots are complete and validated, bound to pictures, and appended once per job', async t => {
  const { ctx, batch, vote, cmd, cup } = await fixture(t);
  const b = await batch();
  await assert.rejects(cmd('pairs'), /pending/);
  for (const bad of [[], [ballot, ballot], ...[{ pick: 'tie' }, { confidence: 1.1 }, { confidence: '1' }, { reason: 'One reason. And another.' }].map(v => [{ ...ballot, ...v }])]) {
    assert.equal(await vote(b, bad), 1);
  }
  const path = b.views[0][1];
  const bytes = readFileSync(path);
  writeFileSync(path, 'bad');
  assert.equal(await vote(b), 1);
  writeFileSync(path, bytes);
  assert.equal(await vote(b), 0);
  const record = accepted(ctx, 'duel', b.id);
  assert.deepEqual(record.output, [ballot]);
  await cmd('pairs');
  assert.equal(cup().rounds[0].batches.length, 2);
  assert.deepEqual(accepted(ctx, 'duel', b.id), record);
  assert.deepEqual(duel.collect(), []);
});
