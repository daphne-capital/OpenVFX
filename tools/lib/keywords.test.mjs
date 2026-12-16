// The keyword index the registry writes: presets read from catalog/presets/ with their catalogue keywords, bad ones
// left out with a warning, and the files read back by core/find.ts giving the preset for its idea's title.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import * as find from '../../core/find.ts';
import { KEYWORD_DIR, keywordOutputs, keywordRow, readPresets } from './keywords.mjs';

const root = mkdtempSync(join(tmpdir(), 'openvfx-keywords-'));
after(() => rmSync(root, { recursive: true, force: true }));

const records = [
  { id: 'pickup.coin', title: 'Coin pickup', category: 'pickup', use: 'A coin is collected.', find: { en: ['coin'], zh: ['金币'] }, events: ['pickup.coin'], parts: [{ name: 'coin' }], params: { count: {} }, variants: [{ name: 'gem', about: 'A gem.' }], timing: 'once', duration: 1, needs: ['text'], elemental: false, target: false },
  { id: 'explosion.blast', title: 'Explosion', category: 'explosion', use: 'A blast.', find: { en: ['boom'], zh: ['爆炸'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: true, target: false },
];

function write(path, value) {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
}

describe('keyword index', () => {
  test('no catalog/presets folder: no presets, no warning', () => {
    assert.deepEqual(readPresets(join(root, 'nowhere')), { presets: [], warnings: [], files: 0, hash: '' });
  });

  test('presets take their keywords from the catalogue, or their own; bad ones are counted', () => {
    write('catalog/domains/abacus.json', { id: 'abacus', title: 'Abacus counting', families: [{ id: 'rods', title: 'Wooden Bead Rods', ideas: [{ id: 'bead-slide', title: 'Suanpan Heaven Bead Slide' }] }] });
    write('catalog/presets/abacus.json', [
      { id: 'bead-slide', e: 'pickup.coin', o: { variant: 'gem' } },
      { id: 'abacus/own-words', e: 'explosion.blast', o: { hue: 30 }, k: ['bead burst'] },
      { id: 'no-such-idea', e: 'pickup.coin', o: {} },
      { id: 'bad-options', e: 'pickup.coin', o: [1] },
    ]);
    write('catalog/presets/broken.json', '{ not json');
    const r = readPresets(root);
    assert.deepEqual(r.presets, [
      { id: 'abacus/bead-slide', e: 'pickup.coin', o: { variant: 'gem' }, k: ['Suanpan Heaven Bead Slide'], more: ['Wooden Bead Rods', 'Abacus counting'] },
      { id: 'abacus/own-words', e: 'explosion.blast', o: { hue: 30 }, k: ['bead burst'], more: [] },
    ]);
    assert.equal(r.files, 2);
    assert.equal(r.warnings.length, 1);
    assert.match(r.warnings[0], /3 preset\(s\) left out/);
    assert.match(r.hash, /^[0-9a-f]{8}$/);
  });

  test('the files are registry/k/v1/ JSON, and read back they find the preset by its idea\'s title', async () => {
    const { presets } = readPresets(root);
    const made = keywordOutputs(find, { records, presets: [...presets, { id: 'x/y', e: 'gone.effect', o: {}, k: ['gone'] }], revision: 'r', themes: ['neon', 'pixel'], elements: ['fire'] });
    assert.ok([...made.outputs.keys()].every((p) => p.startsWith(`registry/${KEYWORD_DIR}/`) && p.endsWith('.json')));
    assert.equal(made.counts.presets, 2);
    assert.match(made.warnings[0], /1 preset\(s\) name an effect that does not exist/);
    const files = new Map([...made.outputs].map(([p, t]) => [p.slice(`registry/${KEYWORD_DIR}/`.length), JSON.parse(t)]));
    const store = { manifest: files.get('manifest.json'), get: async (p) => files.get(p) };
    const [best] = await find.findIndexed('pixel suanpan bead slide', store);
    assert.equal(best.id, 'abacus/bead-slide');
    assert.equal(best.effect, 'pickup.coin');
    assert.deepEqual(best.options, { variant: 'gem', theme: 'pixel' });
    assert.equal((await find.findIndexed('爆炸', store))[0].effect, 'explosion.blast');
    assert.deepEqual(keywordRow(records[0]).parts, ['coin']);
  });
});
