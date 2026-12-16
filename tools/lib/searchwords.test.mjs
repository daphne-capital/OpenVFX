// Search words: the phrase checks, and the keyword index finding an effect and its variant by a tagger's words.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import * as find from '../../core/find.ts';
import { readInputs } from './keywords.mjs';
import { blockedIn, enProblem, searchOf, wordsProblems, zhProblem } from './searchwords.mjs';

const root = mkdtempSync(join(tmpdir(), 'openvfx-searchwords-'));
after(() => rmSync(root, { recursive: true, force: true }));
const write = (path, value) => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
};
const phrases = (n, stem) => Array.from({ length: n }, (_, i) => `${stem} ${String.fromCharCode(97 + (i % 26))}${i}`);

test('phrase checks: plain short words, no blocked names, Chinese only in zh', () => {
  const blocked = new Set(['megacorp', 'star knight']);
  assert.equal(enProblem('soap bubbles', blocked), null);
  assert.match(enProblem('Soap!!', blocked), /only lower-case/);
  assert.match(enProblem('one two three four five six', blocked), /more than 5 words/);
  assert.match(enProblem('the of and', blocked), /stop words/);
  assert.match(enProblem('a star knight slash', blocked), /blocked term \(star knight\)/);
  assert.equal(blockedIn('starknight', blocked), null, 'only whole words are blocked');
  assert.equal(zhProblem('泡泡', blocked), null);
  assert.match(zhProblem('bubbles', blocked), /Chinese/);

  const ok = { id: 'water.bubbles', en: phrases(20, 'bubble'), variants: { toxic: ['poison bubbles', 'acid fizz', 'green foam'] } };
  assert.deepEqual(wordsProblems(ok, ['toxic'], blocked), []);
  const bad = { id: 'water.bubbles', en: [...phrases(19, 'bubble'), 'bubble a0'], variants: { toxic: ['poison'], soapy: ['x y', 'y z', 'z w'] } };
  const errors = wordsProblems(bad, ['toxic', 'calm'], blocked).join('\n');
  assert.match(errors, /repeats "bubble a0"/);
  assert.match(errors, /variant toxic has 1 phrases/);
  assert.match(errors, /soapy is not one of its variants/);
  assert.match(errors, /variant calm has no phrases/);
});

test('the index finds an effect by its search words and plays the variant its words describe', async () => {
  const effects = [
    { id: 'water.bubbles', title: 'Bubbles', category: 'water', use: 'Bubbles rise.', find: { en: ['bubbles'] }, events: [], parts: ['bubble'], params: {}, variants: [{ name: 'toxic', about: 'Green.' }, { name: 'calm', about: 'Slow.' }], timing: 'loop', duration: 2, needs: [], elemental: false, target: false },
    { id: 'fire.burst', title: 'Fire burst', category: 'fire', use: 'Flames burst.', find: { en: ['fire burst'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: true, target: false },
  ];
  for (const e of effects) write(`effects/${e.id.replace('.', '/')}.ts`, `// ${e.id}\n`);
  write('registry/index.json', { name: 'openvfx', revision: 'r1', themes: ['neon'], aliases: {}, effects });
  write('keywords/block.json', { v: 1, names: ['megacorp'] });
  write('registry/tags/water.bubbles.json', { v: 1, id: 'water.bubbles', kind: 'bubbles', search: {
    en: ['soda fizz', 'underwater air', 'aquarium', 'megacorp bubbles', 'bubbles'],
    zh: ['气泡'],
    variants: { toxic: ['poison bubbles', 'acid swamp gas'], calm: ['lazy rising air'], gone: ['nothing here'] },
  } });
  const r = await readInputs(root);
  assert.equal(r.counts.tagged, 1);
  assert.equal(r.counts.variantLinks, 2, 'one link per declared variant; an unknown variant name is ignored');
  const row = r.rows.find((x) => x.id === 'water.bubbles');
  assert.deepEqual(row.find.en, ['bubbles', 'soda fizz', 'underwater air', 'aquarium'], 'own phrases first, blocked and repeated words dropped');
  assert.deepEqual(row.find.zh, ['气泡']);
  const toxic = r.input.links.find((l) => l.id === 'tag:water.bubbles#toxic');
  assert.deepEqual(toxic.o, { variant: 'toxic' });
  assert.equal(toxic.p, 0.8);

  const top = (q) => find.rank(r.rows, q, { input: r.input, themes: r.themes })[0];
  assert.equal(top('soda fizz').effect, 'water.bubbles', 'a tagger phrase finds the effect');
  assert.equal(top('aquarium').effect, 'water.bubbles');
  assert.equal(top('megacorp').effect === 'water.bubbles' && top('megacorp').level === 'own', false, 'a blocked word is never indexed');
  const poison = top('poison bubbles');
  assert.equal(poison.effect, 'water.bubbles');
  assert.equal(poison.options.variant, 'toxic', 'a variant phrase plays that variant');
  assert.equal(searchOf({}, new Set()), null);
});
