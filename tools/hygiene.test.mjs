import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { blockMatcher, catalogue, checkBlocked, fold, served, signature, stem, vocabulary } from './hygiene.mjs';

const idea = (id, title, cue) => ({ domain: 'd', idea: { id, title, cue } });

test('signature folds case, order, plurals and stop words, and nothing more', () => {
  assert.equal(stem('sparks'), 'spark');
  assert.equal(stem('glowing'), 'glow');
  assert.equal(signature({ title: 'Ember Sparks', cue: 'The sparks rise from a fire.' }), signature({ title: 'spark embers', cue: 'Sparks rise from the fire' }));
  assert.notEqual(signature({ title: 'Ember Sparks', cue: 'Sparks rise.' }), signature({ title: 'Ember Sparks', cue: 'Sparks fall.' }));
  const r = fold([idea('a', 'Ember Sparks', 'Sparks rise.'), idea('b', 'ember spark', 'spark rises'), idea('c', 'Rain', 'Rain falls.')]);
  assert.deepEqual([r.ideas, r.canonical, r.folded], [3, 2, 1]);
  assert.deepEqual(r.groups, [['d/a', 'd/b']]);
});

test('blocked names match whole words in any case, phrases included', () => {
  const m = blockMatcher(['Acme', 'Star Hero']);
  assert.deepEqual(m('an ACME rocket'), ['Acme']);
  assert.deepEqual(m('acmeville'), []);
  assert.deepEqual(m('the star hero returns'), ['Star Hero']);
  assert.deepEqual(m('star of the hero'), []);
});

test('check walks effects, head keywords, kinds and the catalogue', () => {
  const root = mkdtempSync(join(tmpdir(), 'hygiene-'));
  try {
    for (const d of ['registry', 'keywords', 'kinds', 'catalog/domains']) mkdirSync(join(root, d), { recursive: true });
    writeFileSync(join(root, 'registry', 'index.json'), JSON.stringify({ effects: [{ id: 'fire.wall', title: 'Wall', find: { en: ['acme flame wall'] } }] }));
    writeFileSync(join(root, 'keywords', 'head.json'), JSON.stringify([{ k: 'explosion', also: ['acme boom'] }]));
    writeFileSync(join(root, 'kinds', 'burst.json'), JSON.stringify({ id: 'burst', title: 'Burst', words: ['pop'] }));
    writeFileSync(join(root, 'catalog', 'domains', 'x.json'), JSON.stringify({ id: 'x', title: 'X', families: [{ id: 'f', title: 'F', ideas: [{ id: 'i', title: 'Acme Spark', cue: 'A spark from Zorblax towers, then zorblax.' }, { id: 'j', title: 'Glow', cue: 'A glow over Quiller fields and Quiller hills.' }] }] }));
    const hits = checkBlocked(['acme'], served(root));
    assert.deepEqual(hits.map((h) => h.where), ['effect fire.wall search phrase', 'head explosion', 'catalogue x/i']);
    assert.deepEqual(checkBlocked([], served(root)), []);
    assert.deepEqual(vocabulary(catalogue(root)), [{ w: 'Quiller', n: 2 }]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
