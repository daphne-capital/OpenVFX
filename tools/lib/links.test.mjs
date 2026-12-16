import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon, hashOf, linkHash, mergeLinks, parseRef, playable, fileOfRef, linkProblems, listsOf, linkFileText, coloursIn, words } from './links.mjs';
import { makeRoot, effects } from '../fixtures/links/root.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

test('canonical JSON ignores key order and undefined', () => {
  assert.equal(canon({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: undefined } }), canon({ a: { d: [1, { x: 1, y: 2 }] }, b: 1 }));
});

test('link hash is stable: same files and settings, same h; any change, another h', () => {
  const h = hashOf(['aa', 'bb'], { variant: 'soft', colors: ['#ffffff'] });
  assert.equal(h, hashOf(['aa', 'bb'], { colors: ['#ffffff'], variant: 'soft' }));
  assert.match(h, /^[0-9a-f]{12}$/);
  // Pinned value: a change to the hash recipe makes every committed link stale, so it must be deliberate.
  assert.equal(hashOf(['0'.repeat(64)], {}), hashOf(['0'.repeat(64)], undefined));
  assert.equal(hashOf(['0'.repeat(64)], {}), '5649d09ed68c');
  assert.notEqual(h, hashOf(['aa', 'bc'], { variant: 'soft', colors: ['#ffffff'] }));
  assert.notEqual(h, hashOf(['aa', 'bb'], { variant: 'wild', colors: ['#ffffff'] }));
  const root = makeRoot({ tags: false });
  const a = linkHash(root, 'fire.flame-burst', { variant: 'soft' });
  assert.equal(a, linkHash(root, 'fire.flame-burst', { variant: 'soft' }));
});

test('refs, files and merging', () => {
  assert.deepEqual(parseRef('idea:alpha/coal-glow'), { type: 'idea', domain: 'alpha', id: 'coal-glow', set: null, member: 'alpha/coal-glow' });
  assert.equal(parseRef('cell:fire/neon').member, 'fire/neon');
  assert.equal(parseRef('nope:x'), null);
  assert.equal(fileOfRef('idea:alpha/x'), 'catalog/presets/alpha.json');
  assert.equal(fileOfRef('head:heal'), 'keywords/links/head.json');
  const l1 = { k: 'cat:fire', e: 'fire.a', o: {}, g: 'c', j: 'text:haiku', h: '000000000001' };
  const l2 = { ...l1, g: 'y' };
  const l3 = { ...l1, j: 'audit:strong' };
  assert.deepEqual(mergeLinks([l1], [l2, l3]).map((l) => `${l.j}:${l.g}`), ['audit:strong:c', 'text:haiku:y']);
  assert.ok(linkFileText([l1]).startsWith('{"v":1,"links":[\n{"k":"cat:fire"'));
});

test('objects off expands to parts off until the engine takes the option', () => {
  assert.deepEqual(playable({ objects: false, variant: 'x' }, ['pot', 'lid']), { variant: 'x', parts: { pot: { off: true }, lid: { off: true } } });
  assert.deepEqual(playable({ objects: true, scale: 2 }, ['pot']), { scale: 2 });
  assert.deepEqual(playable({ objects: false, parts: { pot: { colors: '#fff' } } }, ['pot']), { parts: { pot: { colors: '#fff', off: true } } });
});

test('link problems name bad settings', () => {
  const root = makeRoot({ tags: false });
  const reg = JSON.parse(readFileSync(join(root, 'registry/index.json'), 'utf8'));
  const byId = new Map(effects().map((e) => [e.id, e]));
  const lists = listsOf(reg, root);
  const ok = { k: 'cat:fire', e: 'fire.flame-burst', o: { variant: 'soft', params: { size: 2 }, objects: false }, g: 'y', j: 'text:haiku', h: 'abcdefabcdef' };
  assert.deepEqual(linkProblems(ok, byId, lists), []);
  const bad = linkProblems({ ...ok, o: { variant: 'nope', params: { size: 9 }, sounds: 1 }, g: 'maybe' }, byId, lists);
  assert.equal(bad.length, 4, bad.join('\n'));
});

test('words and colours', () => {
  assert.deepEqual(words('Embers spraying from the forges'), ['ember', 'spray', 'forge']);
  assert.deepEqual(coloursIn('a gold and crimson glow over gold'), ['#f2c230', '#b0122b']);
});
