import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { clean, FORMAT, ingest, totals } from './feedback.mjs';

test('a report line is checked field by field', () => {
  assert.deepEqual(clean({ k: ' Coin  Pickup ', e: 'pickup.coin', ok: true, at: '2026-12-16T10:00:00Z' }), { k: 'coin pickup', e: 'pickup.coin', ok: true, at: '2026-12-16T10:00:00.000Z' });
  assert.equal(typeof clean({ k: 'x', ok: true, at: '2026-12-16' }), 'string'); // a missed search cannot be ok
  assert.equal(typeof clean({ k: 'x', e: 'Not An Id', ok: false, at: '2026-12-16' }), 'string');
  assert.equal(typeof clean({ k: 'x', e: 'a.b', ok: false, at: '2026-12-16', user: 'someone' }), 'string');
  assert.equal(typeof clean({ k: 'x', e: ['a.b', 'c.d'], ok: false, at: '2026-12-16' }), 'object');
  assert.match(FORMAT, /"k"/);
});

test('ingest keeps reports once and writes totals: links upheld of n, missed searches', () => {
  const dir = mkdtempSync(join(tmpdir(), 'feedback-'));
  try {
    const lines = [
      '{"k":"coin pickup","e":"pickup.coin","ok":true,"at":"2026-12-16T10:00:00Z"}',
      '{"k":"coin pickup","e":"pickup.coin","ok":false,"at":"2026-12-16T10:05:00Z"}',
      '{"k":"lava geyser","ok":false,"at":"2026-12-16T10:01:00Z"}',
      'not json',
    ].join('\n');
    assert.deepEqual(ingest(lines, dir), { added: 3, duplicates: 0, bad: [{ line: 4, why: 'not JSON' }] });
    assert.equal(ingest(lines, dir).duplicates, 3);
    const t = JSON.parse(readFileSync(join(dir, 'totals.json'), 'utf8'));
    assert.deepEqual(t.links, [{ k: 'coin pickup', e: 'pickup.coin', upheld: 1, n: 2 }]);
    assert.deepEqual(t.missed, [{ k: 'lava geyser', n: 1 }]);
    assert.equal(totals([]).reports, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
