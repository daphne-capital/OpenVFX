// The keyword index build: judged links over compiled candidates, p from calibration, stale and graded-n links left
// out, kinds and blocked terms, hashed file names written once, unreferenced files removed, and a no-change rebuild
// that stops after hashing its inputs.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import * as find from '../../core/find.ts';
import { KEYWORD_DIR, buildKeywords, keywordRow, readInputs, refText } from './keywords.mjs';
import { forgetHashes, linkHash } from './links.mjs';

const root = mkdtempSync(join(tmpdir(), 'openvfx-keywords-'));
after(() => rmSync(root, { recursive: true, force: true }));

const effects = [
  { id: 'pickup.coin', title: 'Coin pickup', category: 'pickup', use: 'A coin is collected.', find: { en: ['coin'], zh: ['金币'] }, events: ['pickup.coin'], parts: ['coin', 'sparkles'], params: { count: {} }, variants: [{ name: 'gem', about: 'A gem.' }], timing: 'once', duration: 1, needs: ['text'], elemental: false, target: false },
  { id: 'explosion.blast', title: 'Explosion', category: 'explosion', use: 'A blast.', find: { en: ['boom'], zh: ['爆炸'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: true, target: false },
  { id: 'weather.rain', title: 'Rain', category: 'weather', use: 'Rain falls.', find: { en: ['rain'] }, events: [], parts: [], params: {}, variants: [], timing: 'loop', duration: 2, needs: [], elemental: false, target: false },
];

function write(path, value) {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
}
const indexDir = () => join(root, 'registry', KEYWORD_DIR);
function store() {
  const dir = indexDir();
  return { manifest: JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')), get: async (p) => JSON.parse(readFileSync(join(dir, p), 'utf8')) };
}

for (const e of effects) write(`effects/${e.id.replace('.', '/')}.ts`, `// ${e.id}\n`);
write('effects/hidden/unserved.ts', '// not passing the gate\n');
forgetHashes();
const h = (e, o) => linkHash(root, e, o);
write('registry/index.json', { name: 'openvfx', revision: 'reg1', themes: ['neon', 'pixel'], aliases: { 'older.coin': 'pickup.coin' }, effects: [...effects, { id: 'hidden.unserved', title: 'Unserved storm', category: 'hidden', quality: 0 }] });
write('registry/effects/pickup.coin.json', { ...effects[0], quality: 0.58, objects: ['coin'], objectsFrom: 'tags', aliases: ['old.coin'] });
write('catalog/domains/abacus.json', { id: 'abacus', title: 'Abacus counting', families: [{ id: 'rods', title: 'Wooden Bead Rods', ideas: [{ id: 'bead-slide', title: 'Suanpan Heaven Bead Slide' }] }] });
write('catalog/presets/abacus.json', { v: 1, links: [
  { k: 'idea:abacus/bead-slide', e: 'pickup.coin', o: { variant: 'gem' }, g: 'y', j: 'audit:strong', h: h('pickup.coin', { variant: 'gem' }) },
  { k: 'idea:abacus/no-such-idea', e: 'explosion.blast', o: {}, g: 'c', j: 'text:small', h: h('explosion.blast', {}) },
  { k: 'idea:abacus/turned-down', e: 'weather.rain', o: {}, g: 'n', j: 'text:small', h: h('weather.rain', {}) },
  { k: 'idea:abacus/stale-one', e: 'weather.rain', o: {}, g: 'y', j: 'audit:strong', h: 'old' },
  { k: 'idea:abacus/bad', e: 7 },
] });
write('keywords/links/head.json', { v: 1, links: [
  { k: 'head:storm of coins', e: ['weather.rain', 'pickup.coin'], o: [{}, { objects: false }], g: 'y', j: 'audit:strong', h: h(['weather.rain', 'pickup.coin'], [{}, { objects: false }]) },
  { k: 'head:older coin', e: 'older.coin', o: {}, g: 'y', j: 'audit:strong', h: 'no-file-for-an-alias' },
  { k: 'head:secretbrand', e: 'explosion.blast', o: {}, g: 'y', j: 'audit:strong', h: h('explosion.blast', {}) },
] });
write('registry/compiled/abacus.json', { v: 1, links: [
  { k: 'idea:abacus/bead-slide', e: 'pickup.coin', o: { variant: 'gem' }, rule: 'words', h: h('pickup.coin', { variant: 'gem' }) },
  { k: 'idea:abacus/stale-one', e: 'weather.rain', o: {}, rule: 'words', h: h('weather.rain', {}) },
  { k: 'idea:abacus/ember-shower', e: 'explosion.blast', o: { colors: ['#ff8800'] }, rule: 'kind', h: 'x' },
  { k: 'idea:abacus/old-pickup', e: 'older.coin', o: {}, rule: 'words', h: 'x' },
] });
write('registry/calibration.json', { v: 1, judges: { 'audit:strong': { y: { p: 0.9 } }, 'text:small': { y: { p: 0.26 }, c: { p: 0.04 } } }, compiled: { words: { p: 0.3 }, kind: { p: 0.15 } } });
write('kinds/burst.json', { v: 1, id: 'burst', title: 'Burst', words: ['explosion', 'pop'], lead: 'explosion.blast' });
write('keywords/block.json', { v: 1, names: ['secretbrand'], checked: [] });
write('keywords/i18n/es.json', { v: 1, lang: 'es', terms: { lluvia: ['rain'], 'marca secreta': ['secretbrand'] } });

describe('keyword index build', () => {
  test('links: judged replaces compiled, stale and graded n left out, p from calibration', async () => {
    const r = await readInputs(root);
    assert.equal(r.counts.judged, 7);
    assert.equal(r.counts.compiled, 4);
    assert.equal(r.counts.replaced, 1);
    assert.equal(r.counts.stale, 2, 'a judged link whose hash is not current (tools/lib/links.mjs) is stale');
    assert.equal(r.counts.rejected, 1);
    const by = new Map(r.input.links.map((l) => [`${l.id} ${l.level}`, l]));
    assert.equal(by.get('idea:abacus/bead-slide judged')?.p, 0.9);
    assert.equal(by.has('idea:abacus/bead-slide compiled'), false);
    assert.equal(by.get('idea:abacus/stale-one compiled')?.p, 0.3, 'the stale judged link falls back to the candidate');
    assert.equal(by.get('idea:abacus/no-such-idea judged')?.p, 0.04);
    assert.deepEqual(by.get('idea:abacus/bead-slide judged')?.k, ['Suanpan Heaven Bead Slide']);
    assert.deepEqual(by.get('idea:abacus/no-such-idea judged')?.k, ['no such idea'], 'no catalogue title: the id\'s words');
    assert.match(r.warnings[0], /1 link\(s\) left out as malformed/);
    assert.equal(keywordRow({ ...effects[0], quality: 0.5 }).quality, 0.5);
    assert.deepEqual(refText('cell:explosion/pixel', { kinds: [] }).k, ['pixel explosion', 'explosion pixel']);
  });

  test('builds, reads back with p, q, why, pairs, aliases, kinds and blocked terms', async () => {
    const r = await buildKeywords({ root });
    assert.equal(r.changed, true);
    assert.ok(r.written > 0);
    const s = store();
    assert.equal(s.manifest.registry, 'reg1');
    assert.ok(existsSync(join(indexDir(), 'm', `${s.manifest.revision}.json`)));
    const [bead] = await find.findIndexed('pixel suanpan heaven bead slide', s);
    assert.equal(bead.kind, 'link');
    assert.equal(bead.effect, 'pickup.coin');
    assert.equal(bead.p, 0.9);
    assert.ok(Math.abs(bead.q - 0.58) < 1e-9);
    assert.equal(bead.why, 'judged link idea:abacus/bead-slide');
    assert.deepEqual(bead.options, { variant: 'gem', theme: 'pixel' });
    const [pair] = await find.findIndexed('storm of coins', s);
    assert.deepEqual(pair.steps.map((x) => x.effect), ['weather.rain', 'pickup.coin']);
    assert.equal((await find.findIndexed('old pickup', s))[0].effect, 'pickup.coin', 'older.coin resolved through the index.json alias table');
    assert.equal(s.manifest.aliases['older.coin'], 'pickup.coin');
    assert.equal(s.manifest.aliases['old.coin'], 'pickup.coin');
    assert.notEqual((await find.findIndexed('unserved storm', s))[0].effect, 'hidden.unserved', 'quality 0 is never served');
    assert.deepEqual(pair.steps[1].options, { parts: { coin: { off: true } } }, 'objects: false as the object parts off');
    assert.equal((await find.findIndexed('ember shower', s))[0].why, 'compiled idea:abacus/ember-shower');
    assert.equal((await find.findIndexed('secretbrand', s))[0].level, 'kind', 'a blocked term finds nothing of its own');
    assert.equal((await find.findIndexed('lluvia', s))[0].effect, 'weather.rain', 'a term of keywords/i18n finds what its English word finds');
    const [kind] = await find.findIndexed('red pop', s);
    assert.equal(kind.level, 'kind');
    assert.equal(kind.effect, 'explosion.blast');
    assert.deepEqual(kind.options.colors, ['#ff3030']);
  });

  test('a rebuild with nothing changed stops early; a change writes only new files and removes unreferenced ones', async () => {
    const first = store().manifest.revision;
    const again = await buildKeywords({ root });
    assert.equal(again.changed, false);
    assert.equal(again.revision, first);
    const forced = await buildKeywords({ root, force: true });
    assert.equal(forced.written, 0, 'every hashed file is already there');
    write('keywords/links/cat.json', { v: 1, links: [{ k: 'cat:weather', e: 'weather.rain', o: {}, g: 'y', j: 'audit:strong', h: h('weather.rain', {}) }] });
    const changed = await buildKeywords({ root });
    assert.equal(changed.changed, true);
    assert.notEqual(changed.revision, first);
    assert.equal(changed.revisions, 2, 'the earlier revision is kept for pinned games');
    const pinned = JSON.parse(readFileSync(join(indexDir(), 'm', `${first}.json`), 'utf8'));
    assert.equal((await find.findIndexed('suanpan bead slide', { manifest: pinned, get: store().get }))[0].effect, 'pickup.coin', 'the pinned revision still answers');
    const pruned = await buildKeywords({ root, keep: 1 });
    assert.ok(pruned.removed > 0);
    assert.deepEqual(readdirSync(join(indexDir(), 'm')), [`${changed.revision}.json`]);
  });

  test('an incomplete local index repairs itself and a forced build replaces damaged pages', async () => {
    const dir = join(indexDir(), 'l');
    const file = join(dir, readdirSync(dir)[0]);
    const text = readFileSync(file, 'utf8');
    rmSync(file);
    assert.equal((await buildKeywords({ root })).written, 1);
    assert.equal(readFileSync(file, 'utf8'), text);
    writeFileSync(file, '[]');
    assert.equal((await buildKeywords({ root, force: true })).written, 1);
    assert.equal(readFileSync(file, 'utf8'), text);
  });

  test('catalogue titles and record changes invalidate the index but a planning report does not', async () => {
    write('registry/compiled/gaps.json', { gaps: [{ k: 'cat:weather' }] });
    assert.equal((await buildKeywords({ root })).changed, false);
    write('catalog/domains/abacus.json', { id: 'abacus', title: 'Abacus', families: [{ id: 'rods', ideas: [{ id: 'bead-slide', title: 'Counting rods' }] }] });
    assert.equal((await buildKeywords({ root })).changed, true);
    assert.equal((await find.findIndexed('counting rods', store()))[0].effect, 'pickup.coin');
    write('registry/effects/pickup.coin.json', { ...effects[0], quality: 0 });
    assert.equal((await buildKeywords({ root })).changed, true);
    assert.notEqual((await find.findIndexed('counting rods', store()))[0].effect, 'pickup.coin');
  });

  test('an audit overrides a text judgement and every equivalent candidate, even when listed first', async () => {
    const l = { k: 'cat:weather', e: 'weather.rain', o: {}, h: h('weather.rain', {}) };
    write('keywords/links/cat.json', { links: [{ ...l, j: 'audit:judge', g: 'n' }, { ...l, j: 'text:small', g: 'y' }] });
    write('registry/compiled/sets/cat.json', { links: [{ ...l, rule: 'words' }, { ...l, rule: 'kind' }] });
    const result = await readInputs(root);
    assert.equal(result.input.links.some((row) => row.id === l.k), false);
    assert.equal(result.counts.replaced, 3);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /1 link\(s\) left out as malformed/);
  });
});
