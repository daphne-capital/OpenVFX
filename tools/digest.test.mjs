import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { compareDigests, diffRef, digestText, makeDigests, parseDigests, runDigest } from './digest.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const ONLY = new Set(['fire.wall', 'impact.weak-point', 'weather.rain']);

test('digests are repeatable, and a drawn change shows', async () => {
  const a = await makeDigests(ROOT, { only: ONLY });
  const b = await makeDigests(ROOT, { only: ONLY, objects: new Map([['fire.wall', ['nothing-by-this-name']]]) });
  assert.equal(a.size, 3);
  assert.match(a.get('fire.wall'), /^fire\.wall [0-9a-f]{16} neon=[0-9a-f]{16} toon=[0-9a-f]{16} pixel=[0-9a-f]{16}$/);
  assert.equal(a.get('impact.weak-point'), b.get('impact.weak-point'));
  assert.match(b.get('fire.wall'), / off=/);
  const { createVfx } = await import(pathToFileURL(join(ROOT, 'core/index.ts')).href);
  const { THEMES } = await import(pathToFileURL(join(ROOT, 'themes/index.ts')).href);
  const def = (await import(pathToFileURL(join(ROOT, 'effects/fire/wall.ts')).href)).default;
  assert.equal(runDigest(createVfx, def, THEMES[0]), runDigest(createVfx, def, THEMES[0]));
  assert.notEqual(runDigest(createVfx, def, THEMES[0]), runDigest(createVfx, def, THEMES[0], { scale: 2 }));
});

test('compare names what changed, was added or removed', () => {
  const before = parseDigests('# h\na.b 1 neon=1 toon=1 pixel=1\nc.d 2 neon=2 toon=2 pixel=2\ne.f 3 neon=3 toon=3 pixel=3\n');
  const after = parseDigests(digestText(new Map([['a.b', 'a.b 1 neon=1 toon=1 pixel=1'], ['c.d', 'c.d 9 neon=2 toon=9 pixel=2'], ['g.h', 'g.h 4 neon=4 toon=4 pixel=4']])));
  assert.deepEqual(compareDigests(before, after), [{ id: 'c.d', how: 'changed (toon)' }, { id: 'e.f', how: 'removed' }, { id: 'g.h', how: 'added' }]);
});

test('diff against the current commit finds nothing', async () => {
  const r = await diffRef('HEAD', { only: ONLY });
  assert.equal(r.count, 3);
  assert.deepEqual(r.changed, []);
});
