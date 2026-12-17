import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { base, file, change, fixture } from '../../fixtures/hero.mjs';
import { done, next } from '../commands.mjs';
import { accepted, sheet } from '../hero-state.mjs';
import { writeJsonAtomic } from '../state.mjs';
import hero from './hero.mjs';

test('parked even for strong dispatch and resume; two simultaneous candidates, no slot or library edits', async t => {
  const { ctx, ids, printed } = await fixture(t);
  assert.equal(await next(ctx, { agent: 'one', tier: 'strong', slot: 2 }), 3);
  assert.equal(await next(ctx, { agent: 'one', types: 'hero', tier: 'standard' }), 3);
  assert.equal(await next(ctx, { agent: 'one', types: 'hero' }), 0);
  assert.equal(await next(ctx, { agent: 'one' }), 1);
  assert.equal(await next(ctx, { agent: 'two', types: 'hero' }), 0);
  assert.match(printed(), /docs\/QUALITY.md/);
  assert.match(printed(), /current sheet: .*\.look\.jpg/);
  for (const id of ids) {
    const claim = ctx.readJson(ctx.paths.claim('hero', id));
    assert.ok(claim && !claim.slot);
  }
  assert.equal(readFileSync(join(ctx.root, file), 'utf8'), base);
});

test('done rejects unchanged and gate failures, and preserves exact accepted source and common profile', async t => {
  const { ctx, ids, cup, submit, printed } = await fixture(t);
  const agent = 'maker-0', job = `hero/${ids[0]}`;
  await next(ctx, { agent, job });
  for (const source of [base, 'broken']) {
    writeJsonAtomic(ctx.paths.out('hero', ids[0]), { source });
    assert.equal(await done(ctx, job, { agent }), 1);
    assert.equal(accepted(ctx, 'hero', ids[0]), null);
  }
  assert.match(printed(), /Gate failed: planted/);
  await submit(0);
  assert.equal(await next(ctx, { agent: 'MAKER-0', types: 'hero' }), 3);
  await submit(1);
  for (const [i, id] of ids.entries()) {
    writeJsonAtomic(ctx.paths.out('hero', id), { source: 'overwritten' });
    assert.equal(accepted(ctx, 'hero', id).output.source, change(i));
    assert.deepEqual(ctx.readJson(sheet(ctx, id)).spec, cup().profile);
  }
  assert.deepEqual(hero.collect(), []);
});

test('second round briefs use ranked finalists and their actual evidence', async t => {
  const { ctx, cmd, batch, vote, cup } = await fixture(t, 3);
  await assert.rejects(cmd('open', { round: 2, candidates: 2 }), /Finish round/);
  const b = await batch();
  assert.equal(await vote(b), 0);
  await cmd('open', { round: 2, candidates: 2 });
  const second = cup().rounds[1];
  assert.equal(new Set(second.seeds.map(s => s.sheet)).size, 2);
  for (const id of second.ids) {
    const brief = hero.brief(ctx.readJson(ctx.paths.job('hero', id)), ctx);
    assert.match(brief, /Previous finalist: .*\.look\.jpg/);
    assert.match(brief, /gap between the sparks/);
  }
});
