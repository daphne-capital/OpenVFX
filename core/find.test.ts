// The one resolver: ranking, words that style a play, links (pairs, p and q), aliases, the never-empty fallback,
// blocked terms, Chinese, and the split index giving exactly what the
// in-memory ranking gives. Fixture: tools/fixtures/find.json (foundation's effects plus rows made for edge cases).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import {
  EFFECT_CAP, LINK_CAP, PRIORS, buildIndex, bucketOf, expandObjects, findIndexed, memoryIndex, plan, playCode, playOptions, rank, splitIndex, stem, styleFromWords, unmappedWords, words,
} from './find.ts';
import type { FindManifest, FindRow, IndexInput, KindRow, LinkRow } from './find.ts';

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tools', 'fixtures', 'find.json'), 'utf8')) as {
  rows: FindRow[]; links: LinkRow[]; kinds: KindRow[]; i18n: IndexInput['i18n']; themes: string[]; elements: string[]; queries: string[];
};
const { rows, links, kinds, i18n, themes, elements } = fixture;
const input: IndexInput = { links, kinds, i18n };
const opts = { themes, elements, input };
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
    assert.equal(rank(rows, 'xyzzy', opts)[0]?.kind, 'kind', 'never empty: the nearest kind');
  });

  const snow = { id: 'weather.snow', title: 'Snowfall', find: { en: ['snow'] }, quality: 0.406 };

  test('snow: a primary phrase corroborated by the short id beats mentions and a shared first keyword', () => {
    const found = rank([snow,
      { id: 'ambient.flakes', title: 'Words in soft flakes', find: { en: ['snow'] }, quality: 0.58 },
      { id: 'footstep.paws', title: 'Paw prints buried in snow', quality: 0.58 },
    ], 'snow');
    assert.deepEqual(found.map((m) => m.effect), ['weather.snow', 'ambient.flakes', 'footstep.paws']);
    assert.ok(found.every((m) => m.p === PRIORS.own));
  });

  test('snow: approval cannot put a weak mention above the primary keyword', () => {
    const found = rank([snow, { id: 'ambient.ash-fall', title: 'Falling ash', find: { en: ['ash', 'like snow'] }, quality: 1 }], 'snow');
    assert.equal(found[0]?.effect, snow.id);
    assert.equal(found[0]?.q, snow.quality);
    assert.ok(Math.abs(found[1]!.p - 0.512) < 1e-9);
    assert.equal(found[1]?.q, 1);
  });

  test('twenty primary keywords beat incidental title hits in memory and in a split index', async () => {
    const primary = {
      'weather.snow': 'snow', 'screen.flash': 'screen flash', 'dash.dodge-roll': 'dodge roll', 'weather.rain': 'rain',
      'lightning.strike': 'lightning strike', 'pickup.coin': 'coin pickup', 'transition.iris': 'screen transition',
      'impact.hit-spark': 'hit spark', 'explosion.blast': 'explosion', 'projectile.bolt': 'projectile', 'portal.swirl': 'portal',
      'shield.bubble': 'shield', 'slash.arc': 'slash', 'heal.aura': 'healing aura', 'arcane.cast-circle': 'spell circle',
      'fire.flame': 'fire', 'nature.vines': 'vines', 'ice.spikes': 'ice spikes', 'cosmic.black-hole': 'black hole', 'aura.pulse-ring': 'pulse aura',
    };
    const data = Object.entries(primary).flatMap(([id, phrase]) => [
      { id, title: phrase, find: { en: [phrase] }, quality: 0.58 },
      { id: `ambient.${id}`, title: `Scene with ${phrase}`, quality: 1 },
    ]);
    const files = splitIndex(buildIndex(data), { registry: 'primary', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [id, query] of Object.entries(primary)) {
      assert.equal(rank(data, query)[0]?.effect, id, query);
      assert.equal((await findIndexed(query, store))[0]?.effect, id, query);
    }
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

  test('links are found by their keywords and carry their options; unknown effects are dropped', () => {
    const [bead] = rank(rows, 'suanpan heaven bead slide', opts);
    assert.equal(bead?.kind, 'link');
    assert.equal(bead?.why, 'judged link abacus-counters/suanpan-heaven-bead-slide');
    assert.equal(bead?.p, 0.9);
    assert.equal(bead?.q, 1);
    assert.equal(bead?.id, 'abacus-counters/suanpan-heaven-bead-slide');
    assert.equal(bead?.effect, 'ui.ability-ready-pulse');
    assert.equal(bead?.options.variant, 'alert');
    assert.equal(rank(rows, 'ash storm', opts)[0]?.id, 'storms/ash-storm');
    const red = rank(rows, 'red rain of coins', opts)[0];
    assert.equal(red?.id, 'storms/rain-of-coins');
    assert.deepEqual(red?.options.colors, ['#ff3030'], 'words given win over the link');
    assert.deepEqual(buildIndex(rows, input).dropped, [{ id: 'lost/nowhere', e: 'no.such-effect' }]);
  });

  test('results carry p, q and why, and rank by p * q among equal matches', () => {
    const coin = rank(rows, 'coin', opts);
    assert.equal(coin[0]?.id, 'pickup.coin');
    assert.equal(coin[0]?.p, PRIORS.own);
    assert.equal(coin[0]?.why, 'own keyword');
    const burst = coin.find((m) => m.id === 'death.coin-burst');
    assert.ok(burst && Math.abs(burst.q - 0.58) < 1e-9, 'q is the record quality');
    for (let i = 1; i < coin.length; i += 1) {
      const [a, b] = [coin[i - 1]!, coin[i]!];
      assert.ok(a.matched > b.matched || a.p * a.q >= b.p * b.q - 1e-3, `${a.id} before ${b.id}`);
    }
    const treasure = rank(rows, 'treasure', opts);
    assert.deepEqual(treasure.map((m) => [m.effect, m.level]), [['pickup.coin', 'compiled'], ['death.coin-burst', 'compiled']]);
    assert.match(treasure[0]!.why, /^compiled head:treasure/);
  });

  test('a pair link plays as one combination', () => {
    const [pair] = rank(rows, 'storm of coins', opts);
    assert.equal(pair?.kind, 'link');
    assert.deepEqual(pair?.steps.map((s) => s.effect), ['weather.blizzard', 'pickup.coin']);
    assert.deepEqual(pair?.steps.map((s) => s.options), [{ variant: 'ashstorm' }, { colors: ['#ffd700'] }]);
    assert.equal(playCode(pair as never), "fx.compose([{ effect: 'weather.blizzard', variant: \"ashstorm\" }, { effect: 'pickup.coin', colors: [\"#ffd700\"] }], { x, y, text: '+10' });");
  });

  test('ids resolve through aliases; objects: false turns off the object parts', () => {
    assert.equal(ids('explosion.big-blast')[0], 'explosion.blast');
    const [big] = rank(rows, 'big boom', opts);
    assert.equal(big?.effect, 'explosion.blast');
    assert.deepEqual(buildIndex(rows, { aliases: { 'old.coin': 'pickup.coin', 'old.none': 'no.such' } }).aliases, { 'explosion.big-blast': 'explosion.blast', 'old.coin': 'pickup.coin' });
    const [treasure] = rank(rows, 'treasure', opts);
    assert.deepEqual(treasure?.options, { parts: { sparkles: { off: true }, motes: { off: true } } });
    assert.deepEqual(expandObjects({ objects: false, scale: 2 }, undefined), { objects: false, scale: 2 }, 'kept for a player that knows it');
    const bare = rows.map((r) => (r.id === 'pickup.coin' ? { ...r, bare: 'n' } : r));
    assert.deepEqual(rank(bare, 'treasure', { ...opts, input: { links } })[0]?.options, {}, 'objects stay on an effect that draws nothing without them');
  });

  test('never empty: the nearest kind, or the first, with its words as options', () => {
    const [glow] = rank(rows, 'red luminance', opts);
    assert.equal(glow?.level, 'kind');
    assert.equal(glow?.effect, 'heal.aura');
    assert.equal(glow?.p, PRIORS.kind);
    assert.deepEqual(glow?.options.colors, ['#ff3030']);
    const [none] = rank(rows, 'qwertyuiop', opts);
    assert.equal(none?.level, 'kind');
    assert.equal(none?.p, PRIORS.none);
    assert.equal(rank(rows, '', opts).length, 1);
    const [cat] = rank(rows, 'zzz', { themes, elements });
    assert.equal(cat?.level, 'kind', 'without kinds each category is one');
  });

  test('a weak material hit yields a styled kind lead, with the literal alternative retained', async () => {
    const data = [
      { id: 'space.well', title: 'Gravity well', elemental: true },
      { id: 'fire.pillar', title: 'Fire pillar', elemental: true },
      { id: 'air.burst', title: 'Air burst', elemental: true },
    ];
    const input = { kinds: [
      { id: 'spray', words: ['particles'], lead: 'air.burst', modes: ['spark-fan'] },
      { id: 'vortex', words: ['swirl'], lead: 'space.well', modes: ['eddy-pair'] },
    ] };
    const elements = ['fire', 'lightning', 'water'];
    const o = { themes, elements, input, prefix: false };
    const files = splitIndex(buildIndex(data, input), { registry: 'shapes', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    const query = 'blue fire tornado';
    const matches = rank(data, query, o);
    const first = matches[0]!;
    assert.equal(first.effect, 'space.well');
    assert.equal(first.p, PRIORS.kind);
    assert.match(first.why, /composed kind vortex.*material fire.*colors.*element/);
    assert.deepEqual(first.options, { colors: ['#0080ff'], element: 'fire' });
    assert.equal(matches[1]?.effect, 'fire.pillar');
    assert.match(playCode(first), /OpenVFX\.ELEMENTS\.find.*'fire'/);
    for (const q of [query, 'tiny slow green sparks', 'pixel steam eddy pair', 'electric spark fan']) {
      assert.deepEqual(await findIndexed(q, store), rank(data, q, o), q);
    }
    const sparks = rank(data, 'tiny slow green sparks', o)[0]!;
    assert.equal(sparks.id, 'spray');
    assert.equal(sparks.options.scale, 0.35);
    assert.equal(sparks.options.speed, 0.5);
    assert.deepEqual(sparks.options.colors, ['#22dd55']);
    const eddy = rank(data, 'pixel steam eddy pair', o)[0]!;
    assert.match(eddy.why, /mode eddy pair.*material steam/);
    assert.equal(eddy.options.element, 'water');
    assert.equal(eddy.options.theme, 'pixel');
    assert.equal(eddy.options.variant, undefined, 'a kind mode is not a made-up variant');
    assert.equal(rank(data, 'fire pillar', o)[0]?.kind, 'effect');
  });

  test('manner styles a direct result; a lone modifier is still searchable', () => {
    const data = [{ id: 'flight.bolt', title: 'Bolt', target: true }, { id: 'time.slow', title: 'Slow' }];
    const m = rank(data, 'tiny slow dense violent narrow leftward bolt')[0]!;
    assert.equal(m.id, 'flight.bolt');
    assert.deepEqual(m.options, { scale: 0.35, speed: 0.5, density: 1.8, intensity: 2, stretch: [1, 0.55], rotation: Math.PI });
    assert.deepEqual(playOptions(m, { x: 12, y: 4 }).target, [-108, 4]);
    assert.deepEqual(playOptions(m, { target: [5, 7] }).target, [5, 7]);
    assert.match(playCode(m), /target: \[x - 120, y\]/);
    assert.equal(rank(data, 'slow')[0]?.effect, 'time.slow');
  });

  test('weak fallback needs subject evidence and respects non-elemental leads and explicit colours', () => {
    const data = [{ id: 'air.haze', title: 'Haze' }, { id: 'scene.lantern', title: 'Lantern', use: 'glow' }];
    const input = { kinds: [{ id: 'glow', words: ['glow'], lead: 'air.haze' }] };
    const o = { input, elements: ['poison'], prefix: false };
    assert.equal(rank(data, 'glow', o)[0]?.effect, 'air.haze');
    assert.equal(rank(data, 'glow through cathedral windows', o)[0]?.effect, 'scene.lantern');
    const [lead] = rank(data, 'red poison glow', o);
    assert.deepEqual(lead?.options, { colors: ['#ff3030'] });
    assert.equal(rank(data, 'red poison glow', { ...o, limit: 0 }).length, 0);
  });

  test('other languages rank as their English words do', () => {
    assert.equal(ids('moneda')[0], 'pickup.coin');
    assert.equal(rank(rows, 'bola de fuego', opts)[0]?.effect, rank(rows, 'fireball', opts)[0]?.effect);
    const [roja] = rank(rows, 'red explosión', opts);
    assert.equal(roja?.effect, 'explosion.blast');
    assert.deepEqual(roja?.options, { colors: ['#ff3030'] });
    assert.equal(ids('爆発')[0], 'explosion.blast');
    assert.equal(ids('回復')[0], 'heal.aura');
    assert.equal(ids('lluvia de monedas')[0], 'storms/rain-of-coins', 'several English words: what all of them find');
    assert.equal(buildIndex(rows, { i18n, block: ['moneda'] }).postings.has('moneda'), false);
  });

  test('memory search loads selected namespaces once and serialization still includes the others', () => {
    const data = [{ id: 'sky.light', title: 'Light', find: { ru: ['свет'], ja: ['光線'], fr: ['lumière'], es: ['luz'] } }];
    const input = { dictionaries: { ja: { 光: ['light'] }, fr: { lumiere: ['light'] } } };
    const { index, lookup } = memoryIndex(data, input);
    const standard = rank(data, 'light', { input });
    assert.equal(standard[0]?.effect, 'sky.light');
    assert.ok(![...index.postings.keys()].some((key) => /^[a-z]{2}:/.test(key)));
    assert.equal(rank(data, 'свет', { input })[0]?.lang, 'ru');
    const first = index.postings.get('ru:свет');
    assert.ok(first);
    assert.strictEqual(memoryIndex(data, input).index, index);
    assert.equal(rank(data, 'lumière', { input, lang: 'fr' })[0]?.lang, 'fr');
    assert.strictEqual(lookup.get('ru:свет'), first);
    assert.ok(index.postings.has('fr:lumiere'));
    assert.ok(!index.postings.has('ja:Z:光線') && !index.postings.has('es:luz'));
    assert.deepEqual(rank(data, 'light', { input }), standard);
    const options = { registry: 'lazy', themes, elements };
    assert.deepEqual(splitIndex(index, options), splitIndex(buildIndex(data, input), options));
    assert.equal(rank(data, '光線', { input, lang: 'ja' })[0]?.lang, 'ja');
    assert.ok(index.postings.has('ja:Z:光線'));
    assert.strictEqual(index.dictionaries?.ja, index.dictionaries?.ja);
  });

  test('translated tokens use their own script and agree across both indexes', async () => {
    const translated = {
      es: ['explosión de la torre'], pt: ['fumaça do chão'], fr: ['l’éclat du soleil'], de: ['der weiße Blitz'],
      ru: ['зелёный огонёк'], ar: ['نَـار ساطعة'], ja: ['青いカミナリ'], ko: ['번쩍이는하늘'],
    };
    const data = [{ id: 'other.lead', title: 'Lead' }, { id: 'spark.light', title: 'Light', find: translated }];
    const index = buildIndex(data);
    for (const k of ['es:de', 'es:la', 'pt:do', 'fr:du', 'de:der']) assert.equal(index.postings.has(k), false, k);
    const files = splitIndex(index, { registry: 'locales', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [lang, q] of Object.entries({ es: 'explosion', 'pt-BR': 'fumaca', fr: 'éclat', de: 'weisse', ru: 'ОГОНЕК', ar: 'نار', ja: 'いカミ', ko: '이는하' })) {
      const matches = rank(data, q, { lang });
      assert.equal(matches[0]?.effect, 'spark.light', q);
      assert.equal(matches[0]?.level, 'own', q);
      assert.deepEqual(await findIndexed(q, store, { lang }), matches, q);
    }
  });

  test('a translated name keeps standard API and description matches without prefix noise', async () => {
    const data = [
      { id: 'wind.fan', title: 'Fan', find: { es: ['abanico'] }, variants: ['abanico'] },
      { id: 'scene.dancer', title: 'Dancer', params: ['abanico'] },
      { id: 'scene.stage', title: 'Stage', use: 'An abanico appears' },
      { id: 'scene.prefix', title: 'Abanicoscope' },
      { id: 'scene.rejected', title: 'Rejected', parts: ['abanico'], quality: 0 },
    ];
    const files = splitIndex(buildIndex(data), { registry: 'names', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const lang of [undefined, 'es']) {
      const found = rank(data, 'abanico', { lang });
      assert.deepEqual(found.map((m) => m.effect), ['wind.fan', 'scene.dancer', 'scene.stage']);
      assert.deepEqual(found.map((m) => m.lang), ['es', undefined, undefined]);
      assert.deepEqual(await findIndexed('abanico', store, { lang }), found);
      assert.deepEqual(rank(data, 'abanico', { lang, limit: 1 }), found.slice(0, 1));
    }
  });

  test('standard hits protect false friends and the word table unless a language is explicit', async () => {
    const translated = { de: ['gift', 'brand', 'bad'], es: ['red', 'sin', 'once', 'moneda'], fr: ['pain'], ja: ['金币'] };
    const english = { id: 'scene.words', title: 'Words', find: { en: ['gift', 'brand', 'bad', 'red', 'sin', 'once', 'pain'] } };
    const base = [...rows, english, { id: 'scene.other', title: 'Other' }];
    const data = [...rows, english, { id: 'scene.other', title: 'Other', find: translated }];
    const files = splitIndex(buildIndex(data, input), { registry: 'friends', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [lang, terms] of Object.entries(translated)) for (const q of terms) {
      const expected = rank(base, q, opts);
      for (const locale of [undefined, 'en', 'zh']) assert.deepEqual(rank(data, q, { ...opts, lang: locale }), expected, q);
      assert.deepEqual(await findIndexed(q, store), rank(base, q, { ...opts, prefix: false }), q);
      const local = rank(data, q, { ...opts, lang });
      assert.equal(local[0]?.effect, 'scene.other', q);
      assert.deepEqual(local[0]?.options, {}, q);
      assert.deepEqual(await findIndexed(q, store, { lang }), local, q);
    }
    for (const q of QUERIES) assert.deepEqual(rank(data, q, opts), rank(base, q, opts), q);
    for (const q of ['bola de fuego', 'pickup.coin']) {
      assert.deepEqual(rank(data, q, { ...opts, lang: 'es' }), rank(base, q, opts));
      assert.deepEqual(await findIndexed(q, store, { lang: 'es' }), rank(base, q, { ...opts, prefix: false }));
    }
  });

  test('detects distinctive scripts, keeps Han standard and falls back on a script miss', async () => {
    const data = [
      { id: 'storm.rain', title: 'Rain', find: { zh: ['大雨'] } },
      { id: 'air.dust', title: 'Dust', find: { ru: ['пыль'], ar: ['غبار'], ko: ['먼지'], ja: ['砂ぼこり', 'ホコリ', '大雨'] } },
    ];
    const files = splitIndex(buildIndex(data), { registry: 'scripts', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [q, lang] of Object.entries({ ПЫЛЬ: 'ru', 'غُـبار': 'ar', 먼지: 'ko', 砂ぼこり: 'ja', ホコリ: 'ja' })) {
      const hits = rank(data, q);
      assert.equal(hits[0]?.lang, lang);
      assert.equal(hits[0]?.effect, 'air.dust');
      assert.deepEqual(await findIndexed(q, store), hits);
      assert.equal(rank(data, q, { lang: 'en' })[0]?.lang, undefined);
    }
    for (const q of ['大雨', 'rain снег']) {
      const hits = rank(data, q);
      assert.equal(hits[0]?.effect, 'storm.rain');
      assert.ok(!Object.hasOwn(hits[0]!, 'lang'));
      assert.deepEqual(await findIndexed(q, store), hits);
    }
  });

  test('Latin detection compares coverage including function words, with stable ties', async () => {
    const data = [
      { id: 'sky.rain', title: 'Rain' },
      { id: 'sky.first', title: 'First', find: { es: ['bruma espesa', 'chispa', 'nube tenue', 'luz'] } },
      { id: 'sky.second', title: 'Second', find: { pt: ['bruma', 'chispa', 'nube clara azul', 'luz brilhante'] } },
      { id: 'sky.third', title: 'Third', find: { fr: ['étincelles', 'chispa', 'luz brillante'] } },
      { id: 'sky.fourth', title: 'Fourth', find: { de: ['lichtblitz', 'chispa'] } },
    ];
    const files = splitIndex(buildIndex(data), { registry: 'rescue', themes, elements });
    const paths: string[] = [];
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => { paths.push(path); return JSON.parse(files.get(path)!); } };
    for (const [q, lang] of Object.entries({ bruma: 'pt', 'bruma com': 'pt', 'nube clara': 'pt', chispa: 'es', étincelles: 'fr', lichtblitz: 'de', 'luz brillante': 'fr' })) {
      const hits = rank(data, q);
      assert.equal(hits[0]?.lang, lang, q);
      assert.deepEqual(await findIndexed(q, store), hits, q);
      assert.equal(rank(data, q, { lang: 'en' })[0]?.lang, undefined);
    }
    for (const q of ['rain', 'rain chispa']) {
      paths.length = 0;
      const expected = await findIndexed(q, store, { lang: 'en' });
      const standard = paths.splice(0);
      assert.deepEqual(await findIndexed(q, store), expected);
      if (q === 'rain') assert.deepEqual(paths, standard, 'known tokens need no identification');
      else {
        assert.ok(standard.every((path) => paths.includes(path)));
        assert.deepEqual(paths.filter((p) => p.startsWith('dict/id.')), [`dict/id.${store.manifest.hints}.json`]);
      }
      assert.deepEqual(rank(data, q), expected);
    }
    assert.deepEqual(rank(data, 'qzxv'), rank(data, 'qzxv', { lang: 'en' }));
  });

  test('unknown Latin and Han words can select a translation while covered standard queries stay', async () => {
    const data = [
      { id: 'sky.rain', title: 'Rain', use: 'natural', find: { zh: ['大雨'] } },
      { id: 'glow.aura', title: 'Aura de luz' },
      { id: 'blast.wave', title: 'Wave', find: { ja: ['衝撃波', '大雨'], fr: ['onde de choc'], es: ['aura de curación', 'natural brillante', 'bruma intensa al amanecer'] } },
    ];
    const files = splitIndex(buildIndex(data), { registry: 'weak', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [q, lang] of Object.entries({ 衝撃波: 'ja', 'onde de choc': 'fr', 'aura de curación': 'es', 'bruma intensa': 'es' })) {
      const hits = rank(data, q);
      assert.equal(hits[0]?.lang, lang, q);
      assert.equal(hits[0]?.effect, 'blast.wave', q);
      assert.deepEqual(await findIndexed(q, store), hits, q);
      assert.deepEqual(await findIndexed(q, store, { lang: 'zh' }), rank(data, q, { lang: 'zh' }), q);
    }
    for (const q of ['大雨', 'natural', 'rain bruma']) {
      const expected = rank(data, q, { lang: 'en' });
      assert.deepEqual(rank(data, q), expected, q);
      assert.deepEqual(await findIndexed(q, store), expected, q);
    }
  });

  test('a unique rare style word can break a coverage tie but a shared or frequent one cannot', async () => {
    const data = [{ id: 'sky.burst', title: 'Explosion' }, { id: 'sky.thing', title: 'Rouge Gift' },
      { id: 'sky.present', title: 'Gift' }];
    const input = { dictionaries: { fr: { explosion: ['explosion'], rouge: ['red'] }, de: { gift: ['poison'], explosion: ['explosion'] } } };
    const opts = { input, themes, elements, prefix: false };
    const files = splitIndex(buildIndex(data, input), { registry: 'style', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    const red = rank(data, 'explosion rouge', opts);
    assert.equal(red[0]?.lang, 'fr');
    assert.deepEqual(red[0]?.options.colors, ['#ff3030']);
    assert.deepEqual(await findIndexed('explosion rouge', store), red);
    assert.deepEqual(rank(data, 'gift explosion', opts), rank(data, 'gift explosion', { ...opts, lang: 'en' }));
    const shared = { dictionaries: { ...input.dictionaries, es: { rouge: ['red'], explosion: ['explosion'] } } };
    assert.equal(rank(data, 'explosion rouge', { ...opts, input: shared })[0]?.lang, undefined);
  });

  test('a translated primary name beats the same phrase in a later position', async () => {
    const data = [
      { id: 'air.wave', title: 'Air', quality: 0.58, find: { ru: ['волна воздуха', 'ударная волна'] } },
      { id: 'blast.wave', title: 'Wave', quality: 0.52, find: { ru: ['ударная волна', 'взрыв'] } },
    ];
    const files = splitIndex(buildIndex(data), { registry: 'names', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    const hits = rank(data, 'ударная волна');
    assert.deepEqual(hits.map((m) => m.effect), ['blast.wave', 'air.wave']);
    assert.equal(hits[0]?.p, hits[1]?.p);
    assert.deepEqual(await findIndexed('ударная волна', store), hits);
  });

  test('dictionary alternatives carry style options and load only the selected dictionary', async () => {
    const data = [{ id: 'sky.star', title: 'Star' }, { id: 'blast.wave', title: 'Explosion', elemental: true }];
    const input = { dictionaries: {
      es: { estallido: ['explosion'], roja: ['red'], grande: ['big'], helada: ['icy'] },
      fr: { détonation: ['explosion'], rouge: ['red'] },
    } };
    const files = splitIndex(buildIndex(data, input), { registry: 'dict', themes, elements: ['ice'] });
    const calls: string[] = [];
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => { calls.push(path); return JSON.parse(files.get(path)!); } };
    await findIndexed('explosion', store);
    assert.equal(calls.some((p) => p.startsWith('dict/')), false);
    const q = 'estallido roja grande';
    const hits = rank(data, q, { input, lang: 'es', elements: ['ice'] });
    assert.equal(hits[0]?.effect, 'blast.wave');
    assert.deepEqual(hits[0]?.options, { colors: ['#ff3030'], scale: 1.5 });
    assert.deepEqual(await findIndexed(q, store, { lang: 'es' }), hits);
    assert.ok(calls.includes(`dict/es.${store.manifest.slices.es}.json`));
    assert.ok(calls.some((p) => p.startsWith('dict/es/')));
    assert.ok(!calls.some((p) => p.startsWith('dict/fr') || p.startsWith('dict/id')));
    assert.equal(rank(data, 'estallido helada', { input, lang: 'es', elements: ['ice'] })[0]?.options.element, 'ice');
  });

  test('Spanish and Portuguese use English glosses only after language selection and keep literal names', async () => {
    const data = [
      { id: 'sky.light', title: 'Light', find: { es: ['onda solar'], pt: ['onda solar'] } },
      { id: 'sky.ring', title: 'Ring', find: { en: ['solar ring'] } },
    ];
    const words = { onda: ['ring', 'circle'], solar: ['solar'], anillo: ['ring', 'circle'], grande: ['big'] };
    const input = { dictionaries: { es: words, pt: words } };
    const files = splitIndex(buildIndex(data, input), { registry: 'gloss', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const lang of ['es', 'pt']) {
      const opts = { input, themes, elements, lang, prefix: false };
      assert.equal(rank(data, 'onda solar', opts)[0]?.effect, 'sky.light');
      const hits = rank(data, 'solar anillo grande', opts);
      assert.equal(hits[0]?.effect, 'sky.ring');
      assert.equal(hits[0]?.matched, 2);
      assert.equal(hits[0]?.options.scale, 1.5);
      assert.equal(hits[0]?.lang, lang);
      assert.deepEqual(await findIndexed('solar anillo grande', store, { lang }), hits);
    }
  });

  test('dictionary stops, two-word units and Japanese unknown spans are distinct', async () => {
    const data = [{ id: 'sky.ring', title: 'Ring' }, { id: 'sky.light', title: 'Light', find: { ja: ['光線'] } }];
    const input = { dictionaries: { es: { 'luz intensa': ['ring'], luz: ['light'], tambien: [] }, ja: { 光: ['light'], の: [], 輪: ['ring'] } } };
    assert.deepEqual(unmappedWords('光の未知輪', 'ja', input.dictionaries.ja), ['未知']);
    assert.deepEqual(unmappedWords('también luz intensa', 'es', input.dictionaries.es), []);
    const files = splitIndex(buildIndex(data, input), { registry: 'units', themes, elements });
    const store = { manifest: JSON.parse(files.get('manifest.json')!), get: async (path: string) => JSON.parse(files.get(path)!) };
    for (const [lang, q] of [['es', 'también luz intensa'], ['ja', '光線の輪']] as const) {
      const hits = rank(data, q, { input, lang, prefix: false });
      if (lang === 'es') assert.equal(hits[0]?.effect, 'sky.ring');
      assert.deepEqual(await findIndexed(q, store, { lang }), hits);
    }
  });

  test('dictionary word forms, compounds, particles and Japanese segments reach English tokens', () => {
    const data = [{ id: 'sky.ring', title: 'Ring' }, { id: 'sky.light', title: 'Light' }];
    const cases: [string, string, string, string][] = [
      ['es', 'anillo', 'anillos', 'ring'], ['es', 'luminoso', 'luminosas', 'light'],
      ['pt', 'clarão', 'clarões', 'light'], ['pt', 'luz', 'luzes', 'light'],
      ['fr', 'signal', 'signaux', 'light'], ['fr', 'anneau', 'anneaux', 'ring'],
      ['de', 'licht', 'lichter', 'light'], ['de', 'leuchte', 'leuchten', 'light'],
      ['ru', 'кольцо', 'кольцами', 'ring'], ['ru', 'свет', 'светом', 'light'],
      ['ar', 'إضاءة', 'والاضاءه', 'light'], ['ar', 'حلقة', 'بالحلقة', 'ring'],
      ['ko', '빛', '빛으로', 'light'], ['ko', '고리', '고리는', 'ring'],
      ['ja', '光', '光の', 'light'], ['ja', 'リング', 'リングが', 'ring'],
    ];
    for (const [lang, key, q, english] of cases) {
      const input = { dictionaries: { [lang]: { [key]: [english] } } };
      const hit = rank(data, q, { lang, input })[0];
      assert.equal(hit?.effect, `sky.${english}`, q);
      assert.equal(hit?.lang, lang, q);
    }
    const input = { dictionaries: { de: { schockwelle: ['shockwave'], ring: ['ring'] }, ko: { 빨간색: ['red'], 빛: ['light'] } } };
    assert.equal(rank(data, 'schockwellenring', { lang: 'de', input })[0]?.effect, 'sky.ring');
    assert.deepEqual(rank(data, '빨간 빛', { lang: 'ko', input })[0]?.options.colors, ['#ff3030']);
  });

  test('blocked terms are never indexed', () => {
    const blocked = buildIndex(rows, { links, block: ['suanpan', 'ash storm'] });
    assert.equal(blocked.postings.has('suanpan'), false);
    assert.equal(blocked.postings.has('=ash storm'), false);
    assert.equal(blocked.postings.has('heaven'), true);
  });

  test('Chinese phrases', () => {
    assert.equal(ids('暴风雪')[0], 'weather.blizzard');
    assert.equal(ids('爆炸')[0], 'explosion.blast');
    assert.equal(ids('金色烟花')[0], 'zh/烟花');
    assert.ok(ids('金币').includes('pickup.coin'));
  });

  test('at most LINK_CAP links under one key, the most probable kept', () => {
    const many: LinkRow[] = Array.from({ length: LINK_CAP + 50 }, (_, i) => ({ id: `p/${i}`, e: 'pickup.coin', k: [`spark number ${i}`], p: i === LINK_CAP + 49 ? 1 : 0.5, level: 'compiled' }));
    const index = buildIndex(rows, { links: many });
    const list = index.postings.get('spark') ?? [];
    const linksIn = list.filter((v, i) => i % 2 === 0 && v >= index.effects.length);
    assert.equal(linksIn.length, LINK_CAP);
    assert.equal(index.links[linksIn[0]! - index.effects.length]?.id, `p/${LINK_CAP + 49}`);
  });

  test('pruning a common key keeps the earliest tie and a stronger candidate that arrives last', () => {
    const k = ['sunstreak'];
    const many: LinkRow[] = Array.from({ length: 10 }, (_, i) => ({
      id: `p/${i}`, e: 'pickup.coin', k, p: i === 9 ? 1 : 0.5, level: 'compiled',
    }));
    for (const cap of [2, 2.5]) {
      const index = buildIndex(rows, { links: many, cap });
      const top = (index.postings.get(k[0]!) ?? []).filter((_, i) => i % 2 === 0);
      assert.deepEqual(top.map((n) => index.links[n - index.effects.length]?.id), ['p/9', 'p/0']);
    }
    assert.equal(buildIndex(rows, { links: many, cap: 0 }).postings.has(k[0]!), false);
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
    const index = buildIndex(rows, input);
    for (const buckets of [1, 16, 600]) {
      for (const page of [1, 3, 256]) {
        const files = splitIndex(index, { registry: 'test', themes, elements, buckets, page });
        const manifest = JSON.parse(files.get('manifest.json')!) as FindManifest;
        assert.equal(files.get(`m/${manifest.revision}.json`), files.get('manifest.json'), 'a pinned copy of the manifest');
        if (buckets === 600) assert.ok(manifest.tables.t && !manifest.files.t, 'a large group lists its hashes in tables');
        for (const [path, text] of files) if (!path.endsWith('manifest.json') && !path.startsWith('m/')) assert.match(path, /\.[0-9a-f]{8}\.json$/);
        const store = {
          manifest,
          get: async (path: string) => {
            if (!files.has(path)) throw new Error(`missing ${path}`);
            return JSON.parse(files.get(path)!);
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

  test('each answer once: an effect found by its own words and by a link with the same options is listed once', async () => {
    const same: LinkRow = { id: 'tag:pickup.coin:en:c:1', k: ['coin pickup'], e: 'pickup.coin', o: {}, p: 0.5, level: 'compiled' };
    const gem: LinkRow = { id: 'tag:pickup.coin#gem:en:c:1', k: ['coin pickup'], e: 'pickup.coin', o: { variant: 'gem' }, p: 0.5, level: 'compiled' };
    const o = { ...opts, input: { ...input, links: [...links, same, gem] }, prefix: false, limit: 8 };
    const got = rank(rows, 'coin pickup', o);
    const coins = got.filter((m) => m.effect === 'pickup.coin');
    assert.equal(coins.filter((m) => Object.keys(m.options).length === 0).length, 1, 'the plain coin once, at its better place');
    assert.ok(coins.some((m) => (m.options.colors as string[] | undefined)?.[0] === '#ffd700'), 'the gold coin of another link is another answer');
    assert.equal(coins[0]?.level, 'own', 'the own words rank it first and the duplicate link is dropped');
    assert.equal(coins.filter((m) => m.options.variant === 'gem').length, 1, 'the same effect with another variant is another answer');
    assert.ok(got.length <= 8);
    const files = splitIndex(buildIndex(rows, o.input), { registry: 'test', themes, elements, buckets: 16, page: 3 });
    const manifest = JSON.parse(files.get('manifest.json')!) as FindManifest;
    const store = { manifest, get: async (path: string) => JSON.parse(files.get(path)!) };
    assert.deepEqual(await findIndexed('coin pickup', store, { limit: 8 }), got, 'the split index drops the same duplicates');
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
