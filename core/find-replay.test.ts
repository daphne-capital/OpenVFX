import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildIndex, findIndexed, playCode, rank, splitIndex, styleFromWords } from './find.ts';
import type { FindRow, IndexInput } from './find.ts';

const flare = { id: 'light.flare', title: 'Flare', duration: 0.38 };
const rows: FindRow[] = [flare, { id: 'light.ring', title: 'Ring', duration: 2 },
  { id: 'light.ray', title: 'Ray', timing: 'loop', duration: 2 }];
const input: IndexInput = {
  kinds: [{ id: 'halo', words: ['aureole'], lead: flare.id }],
  links: [
    { id: 'head:duet', e: [flare.id, 'light.ring'], o: [{ reverse: false, repeat: 1 }, {}], k: ['duet'], p: 0.9, level: 'judged' },
    { id: 'head:chord', e: [flare.id, 'light.ray'], k: ['chord'], p: 0.9, level: 'judged' },
    { id: 'head:echo', e: 'light.ring', k: ['ring'], o: { reverse: true }, p: 0.9, level: 'judged' },
  ],
};
const opts = { input, prefix: false };

describe('replay words', () => {
  test('covered words and preset words do not change playback', () => {
    const m = rank([{ ...flare, title: 'Reverse flare twice' }], 'reverse flare twice mist')[0]!;
    assert.deepEqual(m.options, {});
    assert.deepEqual(m.missed, ['mist']);
    assert.deepEqual(styleFromWords(['reverse', 'twice'], { elemental: false, variants: [] }), {});
  });

  test('uncovered words set play options and leave only other misses', () => {
    for (const word of ['reverse', 'reversed', 'reversing', 'backward', 'backwards', 'rewind', 'rewinding', 'rewound']) {
      const m = rank(rows, `flare ${word} mist`)[0]!;
      assert.deepEqual(m.options, { reverse: true }, word);
      assert.deepEqual(m.missed, ['mist'], word);
    }
    for (const [word, count] of Object.entries({ twice: 2, thrice: 3, x2: 2, x3: 3, x4: 4, x5: 5, '2x': 2, '3x': 3, '4X': 4, '5x': 5 })) {
      const m = rank(rows, `flare ${word}`)[0]!;
      assert.deepEqual(m.options, { repeat: { count, delay: 0.15 } }, word);
      assert.equal(m.options, m.steps[0]!.options);
      assert.ok(!('missed' in m), word);
    }
    assert.equal(playCode(rank(rows, 'flare backwards 4X')[0]!),
      `fx.play('light.flare', { x, y, reverse: true, repeat: {"count":4,"delay":0.15} });`);
  });

  test('timing limits leave unsupported words in missed', () => {
    for (const timing of ['loop', 'transition', 'sustained', 'reactive']) {
      const m = rank([{ ...flare, timing }], 'flare reversed twice')[0]!;
      const reversible = timing === 'loop' || timing === 'transition';
      assert.deepEqual(m.options, reversible ? { reverse: true } : {}, timing);
      assert.deepEqual(m.missed, reversible ? ['twice'] : ['reversed', 'twice'], timing);
    }
  });

  test('link options win and each step uses its own timing and duration', () => {
    const duet = rank(rows, 'duet reversed thrice', opts)[0]!;
    assert.deepEqual(duet.steps.map((s) => s.options), [{ reverse: false, repeat: 1 }, { reverse: true, repeat: { count: 3, delay: 0.4 } }]);
    const chord = rank(rows, 'chord rewind twice', opts)[0]!;
    assert.deepEqual(chord.steps.map((s) => s.options), [{ reverse: true, repeat: { count: 2, delay: 0.15 } }, { reverse: true }]);
    // Applying reverse before deduplication would drop the ordinary effect behind this link.
    assert.deepEqual(rank(rows, 'ring backwards', opts).map((m) => m.id), ['head:echo', 'light.ring']);
  });

  test('chains keep replay and misses in their own clauses', () => {
    const chain = rank(rows, 'flare twice, then ring reversed').find((m) => m.chain)!;
    assert.deepEqual(chain.steps.map((s) => s.options), [{ repeat: { count: 2, delay: 0.15 } }, { reverse: true }]);
    assert.ok(!('missed' in chain));
    const mixed = rank(rows, 'ray twice, then flare twice').find((m) => m.chain)!;
    assert.deepEqual(mixed.missed, ['twice']);
    assert.deepEqual(mixed.steps.map((s) => s.options), [{}, { repeat: { count: 2, delay: 0.15 } }]);
  });

  test('kind fallback and split index agree with rank', async () => {
    const kind = rank(rows, 'aureole rewind', opts)[0]!;
    assert.equal(kind.kind, 'kind');
    assert.deepEqual(kind.options, { reverse: true });
    assert.ok(!('missed' in kind));
    const files = splitIndex(buildIndex(rows, input), { registry: 'fixture', themes: [], elements: [], page: 1 });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const q of ['aureole rewind', 'duet reversed thrice', 'chord rewind twice', 'ring backwards', 'ray twice, then flare twice']) {
      assert.deepEqual(await findIndexed(q, store), rank(rows, q, opts), q);
    }
  });

  test('locale normalization cannot introduce replay words', () => {
    const data = [{ ...flare, find: { es: ['bruma espesa'] } }];
    const m = rank(data, 'bruma Ｘ２', { lang: 'es' })[0]!;
    assert.deepEqual(m.options, {});
    assert.deepEqual(m.missed, ['x2']);
  });

  test('ordinary requests keep their original answers', () => {
    const effect = flare.id;
    const base = { kind: 'effect', id: effect, effect, title: 'Flare', matched: 1, score: 30, p: 0.8, q: 1, level: 'own',
      why: 'own keyword', options: {}, steps: [{ effect, options: {} }], timing: 'once', duration: 0.38, needs: [], target: false };
    const options = { speed: 0.5, colors: ['#ff3030'] };
    assert.deepEqual(rank([flare], 'flare'), [base]);
    assert.deepEqual(rank([flare], 'slow red flare'), [{ ...base, options, steps: [{ effect, options }] }]);
    assert.deepEqual(rank([flare], 'flare echo'), [{ ...base, score: 10, p: 0.2, missed: ['echo'] }]);
    assert.deepEqual(rank([flare], 'flare double triple twin echo repeating')[0]?.missed, ['double', 'triple', 'twin', 'echo', 'repeating']);
  });
});
