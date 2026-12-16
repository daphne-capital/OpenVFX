import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calibrate, pOfGrade, pOfRule, rate, UNMEASURED_RULE, REFERENCE } from './calibrate.mjs';

const link = (k, g, j, h = '000000000001', e = 'fire.a') => ({ k: `idea:d/${k}`, e, o: {}, g, j, h });

test('rate is (upheld + 1) / (n + 2)', () => {
  assert.equal(rate(20, 80), 21 / 82);
  assert.equal(rate(0, 0), 0.5);
});

test('a grade is worth the share the reference judge upheld', () => {
  const judged = [];
  // 10 text "y": the audit says y for 3; 4 text "c": the audit says y for 1; one audit with no text link.
  for (let i = 0; i < 10; i++) judged.push(link(`y${i}`, 'y', 'text:haiku'), link(`y${i}`, i < 3 ? 'y' : 'c', 'audit:strong'));
  for (let i = 0; i < 4; i++) judged.push(link(`c${i}`, 'c', 'text:haiku'), link(`c${i}`, i < 1 ? 'y' : 'n', 'audit:strong'));
  judged.push(link('lone', 'y', 'audit:strong'));
  // A text link whose audit judged other settings (another h) is not paired.
  judged.push(link('other', 'y', 'text:haiku', '000000000002'), link('other', 'y', 'audit:strong', '000000000003'));
  const t = calibrate(judged, [], { at: '2026-12-16T00:00:00Z' });
  assert.deepEqual([t.judges['text:haiku'].y.upheld, t.judges['text:haiku'].y.n], [3, 10]);
  assert.equal(t.judges['text:haiku'].y.p, Math.round(rate(3, 10) * 1e4) / 1e4);
  assert.deepEqual([t.judges['text:haiku'].c.upheld, t.judges['text:haiku'].c.n], [1, 4]);
  assert.equal(pOfGrade('audit:strong', 'y', t), REFERENCE.y);
  assert.equal(pOfGrade('text:haiku', 'c', t), t.judges['text:haiku'].c.p);
  assert.equal(t.history.length, 1);
  const t2 = calibrate(judged, [], { prev: t, at: '2026-12-17T00:00:00Z' });
  assert.equal(t2.history.length, 2, 'each round appends');
});

test('compiled rules are measured from candidates later judged', () => {
  const judged = [link('a', 'y', 'audit:strong'), link('b', 'n', 'audit:strong'), link('c', 'y', 'text:haiku', '000000000009')];
  const compiled = [
    { k: 'idea:d/a', e: 'fire.a', o: {}, rule: 'kind+words', h: '000000000001' },
    { k: 'idea:d/b', e: 'fire.a', o: {}, rule: 'kind+words', h: '000000000001' },
    { k: 'idea:d/c', e: 'fire.a', o: { variant: 'x' }, rule: 'words-only', h: '00000000000f' },
    { k: 'idea:d/z', e: 'fire.a', o: {}, rule: 'pair', h: '000000000001' },
  ];
  const t = calibrate(judged, compiled);
  assert.deepEqual([t.compiled['kind+words'].upheld, t.compiled['kind+words'].n, t.compiled['kind+words'].exact], [1, 2, 2]);
  assert.equal(t.compiled['words-only'].n, 1, 'same keyword and effect with other settings counts as an approximate match');
  assert.equal(t.compiled['words-only'].exact, 0);
  assert.equal(pOfRule('pair', t), UNMEASURED_RULE, 'an unjudged rule keeps the low prior');
});
