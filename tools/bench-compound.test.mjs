// Staged requests have an independent score; only individual parts go through ordinary grading.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { BENCH_DIR, loadCompound, resultKey, scoreCompound } from './lib/bench.mjs';
import { ROOT } from './lib/effects.mjs';
import { phraseOf } from './lib/searchwords.mjs';

const grades = new Map();
for (const [q, effect, g] of [['flare', 'light.flare', 'y'], ['smoke rings', 'smoke.ring', 'c'], ['ash', 'fire.ash', 'n'], ['flash', 'light.flash', 'y']]) {
  grades.set(resultKey(q, effect, {}), { q, e: effect, g });
}
const requests = (...queries) => queries.map((q) => ({ q, parts: q.split(' then ') }));
const splitQuery = (q) => q.split(' then ');
const step = (q) => ({ q, effect: [...grades.values()].find((g) => g.q === q)?.e ?? 'new.effect', options: {} });
const find = (q) => ({ chain: q.includes(' then '), steps: splitQuery(q).map(step) });

test('split requires ordered subject words and leaves controls intact', async () => {
  const rows = requests('flare then smoke rings', 'smoke rings then flare', 'smoke rings then ash', 'ash in water', 'flash');
  const clauses = [['a flare', 'with a smoke ring'], ['flare', 'smoke rings'], ['rings', 'ash'], ['ash', 'water'], ['flash']];
  const r = await scoreCompound(rows, { grades, find, splitQuery: () => clauses.shift() });
  assert.deepEqual(r.results.map((x) => x.correct), [true, false, false, false, true]);
  assert.deepEqual(r.split, { staged: 1, singles: 1 });
  assert.equal(r.controls.y, 1);
});

test('missing splitter is not a zero score and a simultaneous pair is not a chain', async () => {
  const r = await scoreCompound(requests('flare then flash'), { grades, find: (q) => ({ steps: find(q).steps }) });
  assert.equal(r.split, null);
  assert.equal(r.note, 'no splitter yet');
  assert.equal(r.chains, 0);
  assert.equal(r.strict.none, 1);
});

test('answer grades distinguish close, partial, negative and ungraded effect options', async () => {
  const rows = requests('flare then flash', 'flare then smoke rings', 'flare then ash', 'ash then ash', 'flare then mist', 'flash then flare');
  const r = await scoreCompound(rows, { grades, splitQuery, find(q) {
    const top = find(q);
    if (q === 'flash then flare') top.steps[0].options = { variant: 'dim' };
    return top;
  } });
  assert.deepEqual(r.strict, { full: 1, partial: 2, none: 1, ungraded: 2 });
  assert.deepEqual(r.close, { full: 2, partial: 1, none: 1, ungraded: 2 });
});

test('a missing labelled stage does not shift the grades of later steps', async () => {
  const r = await scoreCompound(requests('flare then ash then flash'), {
    grades, splitQuery, find: () => ({ chain: true, steps: [step('flare'), step('flash')], missed: ['ash'] }),
  });
  assert.deepEqual(r.results[0].parts.map((p) => p.grade), ['y', null, 'y']);
  assert.equal(r.strict.partial, 1);
});

test('game requests are unique and every gold part has an ordinary query', () => {
  const dir = join(ROOT, BENCH_DIR, 'queries');
  const read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).queries;
  const old = readdirSync(dir).filter((f) => f.endsWith('.json') && !['agent.json', 'parts.json'].includes(f));
  const seen = new Set(old.flatMap((f) => read(f).map(({ q }) => phraseOf(q))));
  const agent = read('agent.json'), parts = read('parts.json');
  assert.equal(agent.length, 150);
  assert.ok(parts.length <= 250);
  assert.ok(new Set(agent.map((x) => x.from.split('/')[0])).size >= 10);
  for (const { q, from } of agent) {
    assert.match(from, /^agent:[a-z-]+\/[a-z0-9-]+$/);
    assert.ok(q.split(' ').length >= 3 && q.split(' ').length <= 7);
  }
  const rows = loadCompound(ROOT);
  assert.equal(new Set(rows.map((r) => r.q)).size, 130);
  assert.equal(rows.filter((r) => r.parts.length === 1).length, 30);
  assert.equal(rows.filter((r) => r.parts.length >= 2 && r.parts.length <= 4).length, 100);
  const gold = new Set(rows.flatMap((r) => r.parts.map(phraseOf)));
  for (const { q, from } of parts) {
    assert.match(from, /^part:[a-z0-9-]+$/);
    assert.ok(gold.has(q), q);
  }
  for (const { q } of [...agent, ...parts]) {
    assert.ok(!seen.has(phraseOf(q)), q);
    seen.add(phraseOf(q));
  }
  for (const q of gold) assert.ok(seen.has(q), q);
  for (const { q, parts } of rows) if (parts.length > 1) assert.ok(!seen.has(phraseOf(q)), q);
});
