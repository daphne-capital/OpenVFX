// The one resolver: ranking, words that style a play, presets, Chinese, and the split index giving exactly what the
// in-memory ranking gives. Fixture: tools/fixtures/find.json (foundation's effects plus rows made for edge cases).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import {
  EFFECT_CAP, PRESET_CAP, buildIndex, bucketOf, findIndexed, plan, playCode, playOptions, rank, splitIndex, stem, styleFromWords, words,
} from './find.ts';
import type { FindManifest, FindRow, PresetRow } from './find.ts';

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tools', 'fixtures', 'find.json'), 'utf8')) as {
  rows: FindRow[]; presets: PresetRow[]; themes: string[]; elements: string[]; queries: string[];
};
const { rows, presets, themes, elements } = fixture;
const opts = { themes, elements, presets };
const ids = (query: string, o: Parameters<typeof rank>[2] = opts): string[] => rank(rows, query, o).map((m) => m.id);

/** Queries every check below runs: plain words, synonyms, styles, variants, presets, Chinese, nonsense. */
const QUERIES = fixture.queries;

describe('core/find', () => {
  test('words and stems', () => {
    assert.deepEqual(words('Café-Boom 2!'), ['cafe', 'boom', '2']);
    assert.equal(stem('sparks'), 'spark');
    assert.equal(stem('bodies'), 'body');
    assert.equal(stem('boxes'), 'box');
    assert.equal(stem('glass'), 'glass');
  });

  test('a plain word finds the effect whose id says least first', () => {
    const coin = ids('coin');
    assert.equal(coin[0], 'pickup.coin');
    assert.ok(coin.indexOf('death.coin-burst') > 0);
    assert.equal(ids('coins')[0], 'pickup.coin');
    assert.equal(ids('explosion.blast')[0], 'explosion.blast');
    assert.equal(ids('Pickup.Coin')[0], 'pickup.coin');
    assert.deepEqual(ids('xyzzy'), []);
    assert.deepEqual(ids(''), []);
  });

  test('synonyms and prefixes', () => {
    assert.equal(ids('boom')[0], 'explosion.blast');
    assert.equal(ids('sword')[0], 'slash.arc');
    assert.ok(ids('explo', { ...opts, prefix: true }).includes('explosion.blast'));
    assert.ok(!ids('explo', { ...opts, prefix: false }).includes('explosion.blast'), 'no prefixes in a split index');
  });

  test('colour and art-style words style the play and are not searched for', () => {
    const [red] = rank(rows, 'red explosion', opts);
    assert.equal(red?.effect, 'explosion.blast');
    assert.deepEqual(red?.options, { colors: ['#ff3030'] });
    assert.equal(rank(rows, 'pixel explosion', opts)[0]?.options.theme, 'pixel');
    assert.equal(rank(rows, 'cartoon heal', opts)[0]?.options.theme, 'toon');
    const gold = rank(rows, 'gold coin', opts)[0];
    assert.equal(gold?.effect, 'pickup.coin');
    assert.deepEqual(gold?.options.colors, ['#ffd700']);
    assert.deepEqual(plan('red', themes).tokens.map((t) => t.token), ['red'], 'a lone colour word is searched for');
    assert.deepEqual(plan('the red', themes).tokens.map((t) => t.token), ['the', 'red']);
  });

  test('elements only for effects that take one; variants named in full', () => {
    const arrow = rank(rows, 'icy arrow', opts)[0];
    assert.equal(arrow?.effect, 'projectile.arrow');
    assert.equal(arrow?.options.element, 'ice');
    assert.deepEqual(styleFromWords(['icy'], { elemental: false, variants: [] }, themes, elements), {});
    const ring = rank(rows, 'emerald plasma flame ring', opts).find((m) => m.kind === 'effect');
    assert.equal(ring?.options.variant, 'emeraldPlasma');
    assert.deepEqual(styleFromWords(['emerald'], { elemental: false, variants: ['emeraldPlasma'] }), {});
  });

  test('presets are found by their keywords and carry their options; unknown effects are dropped', () => {
    const [bead] = rank(rows, 'suanpan heaven bead slide', opts);
    assert.equal(bead?.kind, 'preset');
    assert.equal(bead?.id, 'abacus-counters/suanpan-heaven-bead-slide');
    assert.equal(bead?.effect, 'ui.ability-ready-pulse');
    assert.equal(bead?.options.variant, 'alert');
    assert.equal(rank(rows, 'ash storm', opts)[0]?.id, 'storms/ash-storm');
    const red = rank(rows, 'red rain of coins', opts)[0];
    assert.equal(red?.id, 'storms/rain-of-coins');
    assert.deepEqual(red?.options.colors, ['#ff3030'], 'words given win over the preset');
    assert.deepEqual(buildIndex(rows, presets).dropped, [{ id: 'lost/nowhere', e: 'no.such-effect' }]);
    assert.equal(ids('coin', { ...opts, presets: [] })[0], ids('coin')[0], 'an effect before a preset on a tie');
  });

  test('Chinese phrases', () => {
    assert.equal(ids('暴风雪')[0], 'weather.blizzard');
    assert.equal(ids('爆炸')[0], 'explosion.blast');
    assert.equal(ids('金色烟花')[0], 'zh/烟花');
    assert.ok(ids('金币').includes('pickup.coin'));
  });

  test('at most PRESET_CAP presets under one key', () => {
    const many: PresetRow[] = Array.from({ length: PRESET_CAP + 50 }, (_, i) => ({ id: `p/${i}`, e: 'pickup.coin', k: [`spark number ${i}`] }));
    const index = buildIndex(rows, many);
    const list = index.postings.get('spark') ?? [];
    const presetsIn = list.filter((v, i) => i % 2 === 0 && v >= index.effects.length).length;
    assert.equal(presetsIn, PRESET_CAP);
  });

  test('at most EFFECT_CAP effects under one key, those scoring most kept; stop words are no keys', () => {
    const many: FindRow[] = Array.from({ length: EFFECT_CAP + 10 }, (_, i) => ({ id: `ambient.e${i}`, title: i < 5 ? 'Glow' : `Thing ${i}`, use: 'a soft glow' }));
    const index = buildIndex(many);
    const glow = index.postings.get('glow') ?? [];
    assert.equal(glow.length, EFFECT_CAP * 2);
    const titled = new Set(index.effects.map((e, i) => (e.title === 'Glow' ? i : -1)).filter((i) => i >= 0));
    assert.deepEqual(glow.slice(0, 10).filter((_, i) => i % 2 === 0).sort(), [...titled].sort(), 'the five titled Glow come first');
    assert.equal(index.postings.has('a'), false);
  });

  test('the split index ranks exactly as rank() without prefixes', async () => {
    const index = buildIndex(rows, presets);
    for (const buckets of [1, 16, 64]) {
      for (const page of [1, 3, 256]) {
        const files = splitIndex(index, { revision: 'test', themes, elements, buckets, page });
        const store = {
          manifest: files.get('manifest.json') as FindManifest,
          get: async (path: string) => {
            if (!files.has(path)) throw new Error(`missing ${path}`);
            return JSON.parse(JSON.stringify(files.get(path)));
          },
        };
        for (const q of QUERIES) {
          const want = rank(rows, q, { ...opts, prefix: false, limit: 8 });
          const got = await findIndexed(q, store, { limit: 8 });
          assert.deepEqual(got, want, `"${q}" with ${buckets} buckets, ${page} rows a page`);
        }
      }
    }
  });

  test('a query reads one bucket per key, and Chinese keys share their first character\'s bucket', () => {
    assert.equal(bucketOf('z:暴风雪', 64), bucketOf('Z:暴', 64));
    assert.equal(bucketOf('coin', 64), bucketOf('coin', 64));
  });

  test('play options and the code line', () => {
    const neon = { id: 'neon' };
    const pixel = { id: 'pixel' };
    const ice = { id: 'ice' };
    const arrow = rank(rows, 'pixel icy arrow', opts)[0];
    assert.ok(arrow);
    const o = playOptions(arrow, { x: 10, y: 20 }, [neon, pixel], [ice]);
    assert.equal(o.theme, pixel);
    assert.equal(o.element, ice);
    assert.deepEqual(o.target, [130, 20]);
    assert.equal(o.x, 10);
    const ui = rank(rows, 'cooldown ready', opts)[0];
    assert.ok(ui);
    assert.equal(playOptions(ui, {}).text, '+10');
    assert.equal(playOptions({ options: { theme: 'nope' }, needs: [], target: false }).theme, undefined, 'an unknown theme id is dropped');
    assert.equal(playCode(rank(rows, 'red explosion', opts)[0] as never), "fx.play('explosion.blast', { x, y, colors: [\"#ff3030\"] });");
  });
});
