// tools/vfx.mjs is downloaded alone, so it carries a copy of core/find.ts. This proves the copy is current and that
// both rank the fixture identically, in memory (with and without prefixes, with links and kinds) and through a split index.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import * as core from '../core/find.ts';
import { currentCopy, findCopy } from './find-sync.mjs';
import * as vfx from './vfx.mjs';

const ROOT = join(import.meta.dirname, '..');
const fixture = JSON.parse(readFileSync(join(ROOT, 'tools', 'fixtures', 'find.json'), 'utf8'));
const { rows, links, kinds, i18n, themes, elements, queries } = fixture;
const input = { links, kinds, i18n };

describe('vfx.mjs search is core/find.ts', () => {
  test('vfx.mjs holds the current copy (node tools/find-sync.mjs rewrites it)', () => {
    assert.equal(currentCopy(), findCopy());
  });

  test('both rank the fixture identically', () => {
    for (const prefix of [true, false]) {
      for (const given of [{}, input]) {
        const o = { themes, elements, input: given, prefix, limit: 12 };
        for (const q of queries) assert.deepEqual(vfx.rank(rows, q, o), core.rank(rows, q, o), `"${q}" prefix ${prefix}, ${given.links?.length ?? 0} links`);
      }
    }
  });

  test('search() keeps its shape: index entries, best first', () => {
    const index = { themes, effects: rows };
    assert.deepEqual(vfx.search(index, 'coin', 3).map((e) => e.id), core.rank(rows, 'coin', { themes, limit: 3 }).map((m) => m.id));
    assert.equal(vfx.search(index, 'coin', 1)[0], rows.find((r) => r.id === 'pickup.coin'));
  });

  test('sequences and missed words agree in memory, split files and the CLI copy', async () => {
    const files = core.splitIndex(core.buildIndex(rows, input), { registry: 't', themes, elements, buckets: 32, page: 4 });
    const reads = new Set();
    const store = { manifest: JSON.parse(files.get('manifest.json')), get: async (p) => {
      assert.ok(!reads.has(p), `duplicate read of ${p}`);
      reads.add(p);
      return JSON.parse(files.get(p));
    } };
    for (const q of ['pixel red explosion then blue coin pickup', 'coin -> coin -> heal',
      'blood-ice orbital laser that splits into homing daggers on impact and leaves a healing smoke ring',
      'storm of coins then explosion', 'explosion qzxv', 'cartoon boom followed by blizzard']) {
      for (const o of [{ limit: 1 }, { limit: 6, profile: { theme: 'pixel' } }]) {
        const opts = { ...o, themes, elements, input, prefix: false };
        const expected = core.rank(rows, q, opts);
        if (q === 'storm of coins then explosion') assert.equal(expected[0]?.chain, true, 'a pair must not consume the only clause slot');
        assert.deepEqual(vfx.rank(rows, q, opts), expected, q);
        for (const api of [core, vfx]) {
          reads.clear();
          assert.deepEqual(await api.findIndexed(q, store, o), expected, q);
        }
      }
    }
  });

  test('both read a split index identically', async () => {
    const files = core.splitIndex(core.buildIndex(rows, input), { registry: 't', themes, elements, buckets: 32, page: 4 });
    assert.deepEqual(vfx.splitIndex(vfx.buildIndex(rows, input), { registry: 't', themes, elements, buckets: 32, page: 4 }), files);
    const store = { manifest: JSON.parse(files.get('manifest.json')), get: async (p) => JSON.parse(files.get(p)) };
    for (const q of queries) assert.deepEqual(await vfx.findIndexed(q, store, { limit: 6 }), await core.findIndexed(q, store, { limit: 6 }), q);
  });
});
