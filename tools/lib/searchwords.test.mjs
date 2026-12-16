// Search words: the phrase checks, and the keyword index finding an effect and its variant by a tagger's words.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import * as find from '../../core/find.ts';
import { readInputs } from './keywords.mjs';
import { TAG_P, blockedIn, enProblem, searchOf, wordsProblems, zhProblem } from './searchwords.mjs';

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

  const all = phrases(20, 'bubble');
  const ok = { id: 'water.bubbles', en: { e: all.slice(0, 5), c: all.slice(5, 15), l: all.slice(15) }, variants: { toxic: { e: ['poison bubbles'], c: ['acid fizz', 'green foam'] } } };
  assert.deepEqual(wordsProblems(ok, ['toxic'], blocked), []);
  const bad = { id: 'water.bubbles', en: { e: ['bubble a0'], c: phrases(19, 'bubble') }, variants: { toxic: { c: ['poison'] }, soapy: { e: ['x y', 'y z', 'z w'] } } };
  const errors = wordsProblems(bad, ['toxic', 'calm'], blocked).join('\n');
  assert.match(errors, /repeats "bubble a0" \(one level per phrase\)/);
  assert.match(errors, /en has 1 exact \(e\) phrases, give at least 5/);
  assert.match(errors, /variant toxic has 1 phrases/);
  assert.match(errors, /variant toxic has 0 exact/);
  assert.match(wordsProblems({ ...ok, en: all }, ['toxic'], blocked).join('\n'), /en must be \{"e"/, 'a plain list has no levels');
  assert.match(errors, /soapy is not one of its variants/);
  assert.match(errors, /variant calm has no phrases/);
});

test('the index finds an effect by its search words and plays the variant its words describe', async () => {
  const effects = [
    { id: 'water.bubbles', title: 'Bubbles', category: 'water', use: 'Bubbles rise.', find: { en: ['bubbles'] }, events: [], parts: ['bubble'], params: {}, variants: [{ name: 'toxic', about: 'Green.' }, { name: 'calm', about: 'Slow.' }], timing: 'loop', duration: 2, needs: [], elemental: false, target: false },
    { id: 'fire.burst', title: 'Fire burst', category: 'fire', use: 'Flames burst.', find: { en: ['fire burst'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: true, target: false },
    { id: 'water.geyser', title: 'Geyser', category: 'water', use: 'Water shoots up.', find: { en: ['geyser'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: false, target: false },
  ];
  for (const e of effects) write(`effects/${e.id.replace('.', '/')}.ts`, `// ${e.id}\n`);
  write('registry/index.json', { name: 'openvfx', revision: 'r1', themes: ['neon'], aliases: {}, effects });
  write('keywords/block.json', { v: 1, names: ['megacorp'] });
  write('registry/tags/water.bubbles.json', { v: 1, id: 'water.bubbles', kind: 'bubbles', search: {
    en: { e: ['soda fizz', 'aquarium'], c: ['underwater air', 'megacorp bubbles', 'soda fizz'], l: ['hot spring'] },
    zh: { e: ['气泡'] },
    variants: { toxic: { e: ['poison bubbles'], c: ['acid swamp gas'] }, calm: ['lazy rising air'], gone: { e: ['nothing here'] } },
  }, learned: ['fizzy bath'] });
  write('registry/tags/water.geyser.json', { v: 1, id: 'water.geyser', search: { en: { e: ['hot spring'] } } });
  const r = await readInputs(root);
  assert.equal(r.counts.tagged, 2);
  const tag = (id) => r.input.links.find((l) => l.id === id);
  const bubbles = r.rows.find((x) => x.id === 'water.bubbles');
  assert.deepEqual(bubbles.find.en, ['bubbles', 'fizzy bath', 'soda fizz', 'aquarium'], 'exact phrases and learned queries join the own words, own first, each once');
  assert.deepEqual(bubbles.find.zh, ['气泡']);
  assert.equal(r.counts.tagOwn, 5, 'bubbles: fizzy bath, soda fizz, aquarium, 气泡; geyser: hot spring');
  assert.equal(r.input.links.some((l) => l.e === 'water.bubbles' && !l.o.variant && l.id.includes(':e:')), false, 'an exact effect phrase is not also a link');
  assert.equal(r.input.links.filter((l) => l.e === 'water.bubbles' && l.k[0] === 'soda fizz').length, 0, 'a phrase once, at its closest level');
  assert.deepEqual(tag('tag:water.bubbles:en:c:1'), { id: 'tag:water.bubbles:en:c:1', k: ['underwater air'], more: ['Bubbles'], e: 'water.bubbles', o: {}, p: TAG_P.c, level: 'compiled' });
  assert.equal(tag('tag:water.bubbles:en:l:1').p, TAG_P.l);
  assert.equal(tag('tag:water.bubbles#toxic:en:e:1').o.variant, 'toxic');
  assert.equal(tag('tag:water.bubbles#calm:en:c:1').p, TAG_P.c, 'a plain list (written before levels) counts as close');
  assert.equal(r.input.links.some((l) => l.id.includes('#gone')), false, 'an unknown variant name is ignored');
  assert.equal(r.input.links.some((l) => l.k[0].includes('megacorp')), false, 'a blocked word is never indexed');

  const top = (q) => find.rank(r.rows, q, { input: r.input, themes: r.themes })[0];
  assert.equal(top('soda fizz').effect, 'water.bubbles', 'a tagger phrase finds the effect');
  assert.equal(top('aquarium').effect, 'water.bubbles');
  const partial = top('fizz');
  assert.equal(partial.effect, 'water.bubbles', 'one word of an exact phrase finds the effect, as its own words do');
  assert.equal(partial.level, 'own');
  assert.equal(top('megacorp').effect === 'water.bubbles' && top('megacorp').level === 'own', false, 'a blocked word is never indexed');
  const poison = top('poison bubbles');
  assert.equal(poison.effect, 'water.bubbles');
  assert.equal(poison.options.variant, 'toxic', 'a variant phrase plays that variant');
  const spring = top('hot spring');
  assert.equal(spring.effect, 'water.geyser', 'the effect tagged exact beats the one tagged loose');
  assert.equal(spring.p, TAG_P.e, 'an exact phrase counts like the effect\'s own words');
  assert.equal(spring.level, 'own');
  const loose = find.rank(r.rows, 'hot spring', { input: r.input, themes: r.themes }).find((m) => m.effect === 'water.bubbles');
  assert.match(loose.why, /tag:water\.bubbles:en:l:1/, 'a close or loose level is in the link id, so the benchmark can measure it');
  assert.equal(searchOf({}, new Set()), null);
});
