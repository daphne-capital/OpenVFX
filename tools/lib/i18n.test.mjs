// Localised phrase sources, separate from the term-to-English translation tables.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { benchmarkRows, importBenchmark, importDictionaries, measureBench, readDictionaries } from './dictionaries.mjs';
import { importPhrases, readPhrases } from './i18n.mjs';
import { inputsHash, readInputs } from './keywords.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'openvfx-phrases-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (path, data) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), JSON.stringify(data));
  };
  const rows = [{ id: 'weather.rain', title: 'Rain' }, { id: 'weather.fog', title: 'Fog' }];
  const aliases = { 'old.rain': 'weather.rain' };
  write('registry/index.json', { effects: rows, aliases });
  write('keywords/block.json', { names: ['blocked name'] });
  const chunk = (effects) => write('in/es/chunk-00.json', { v: 1, lang: 'es', chunk: '00', effects });
  return { root, rows, aliases, chunk, write, load: () => importPhrases(root, join(root, 'in')) };
}

test('dictionary import inverts shared words deterministically and rejects malformed entries', (t) => {
  const { root, write } = fixture(t);
  const put = (words) => write('dict/es/part-0.json', { v: 1, lang: 'es', part: 0, words });
  const load = () => importDictionaries(root, join(root, 'dict'));
  put({ wave: ['onda'], shockwave: ['onda', 'onda expansiva'] });
  assert.equal(load(), 1);
  assert.equal(load(), 0);
  assert.deepEqual(readDictionaries(root).es.onda, ['shockwave', 'wave']);
  for (const values of [[''], ['Onda'], ['onda muy grande'], ['雨'], ['a', 'b', 'c', 'd', 'e']]) {
    put({ wave: values });
    assert.throws(load, /part-0/);
  }
  assert.deepEqual(readDictionaries(root).es.onda, ['shockwave', 'wave']);
});

test('multiple dictionary sources merge and direct empty fills override inverted words', (t) => {
  const { root, write } = fixture(t);
  write('one/es/part-0.json', { v: 1, lang: 'es', part: 0, words: { rain: ['lluvia'], also: ['tambien'] } });
  write('two/es/part-13.json', { v: 1, lang: 'es', part: 13, words: { shower: ['lluvia'] } });
  write('more/gapfill-es.json', { v: 1, lang: 'es', words: { tambien: [], lluvia: ['drops'] } });
  const dirs = ['one', 'two', 'more'].map((d) => join(root, d));
  assert.equal(importDictionaries(root, ...dirs), 1);
  assert.equal(importDictionaries(root, ...dirs.reverse()), 0);
  assert.deepEqual(readDictionaries(root).es, { lluvia: ['drops', 'rain', 'shower'], tambien: [] });
});

test('translated bench keeps English grades separate and reports automatic misses', async (t) => {
  const { root, write } = fixture(t);
  write('bench/sample.json', { queries: [{ n: 1, q: 'rain', y: ['weather.rain'] }] });
  write('bench/out-es.json', { lang: 'es', queries: { 1: 'lluvia' } });
  assert.equal(importBenchmark(root, join(root, 'bench')), 2);
  write('bench/out-es.json', { lang: 'es', queries: { 1: 'aguacero' } });
  assert.equal(importBenchmark(root, join(root, 'bench'), 'b'), 2);
  assert.equal(benchmarkRows(root, 'b').es[0].q, 'aguacero');
  assert.throws(() => benchmarkRows(root, '../other'), /Invalid benchmark set/);
  const result = await measureBench(benchmarkRows(root), (q, lang) =>
    q === 'rain' || lang === 'es' ? [{ effect: 'weather.rain' }] : [{ effect: 'weather.fog' }]);
  assert.deepEqual(result.en.scores, [1, 1, 1, 1]);
  assert.deepEqual(result.es.scores, [1, 1, 0, 0]);
  assert.equal(result.es.misses[0].reason, 'language selection');
});

test('imports are stable, preserve other ids and refresh aliased keyword rows', async (t) => {
  const { root, rows, aliases, chunk, load } = fixture(t);
  chunk({ 'weather.rain': ['lluvia'], 'weather.fog': ['niebla'], 'old.rain': ['aguacero'], 'old.retired': ['cielo'] });
  assert.equal(load(), 2);
  assert.equal(load(), 0);
  const hash = inputsHash(root);
  chunk({ 'weather.rain': ['lluvia intensa'] });
  assert.equal(load(), 1);
  assert.notEqual(inputsHash(root), hash);
  const file = JSON.parse(readFileSync(join(root, 'keywords/i18n/phrases/es/weather.json'), 'utf8'));
  assert.deepEqual(Object.keys(file.effects), ['weather.fog', 'weather.rain']);
  assert.deepEqual(file.effects['weather.fog'], ['niebla']);
  const warnings = [];
  const phrases = readPhrases(root, rows, aliases, warnings);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /old\.retired/);
  assert.deepEqual(phrases.get('weather.rain').es, ['lluvia intensa', 'aguacero']);
  const read = await readInputs(root);
  assert.deepEqual(read.rows[0].find.es, phrases.get('weather.rain').es);
});

test('invalid chunks and category files fail before replacing good data', (t) => {
  const { root, rows, chunk, write, load } = fixture(t);
  chunk({ 'weather.rain': ['lluvia'] });
  load();
  for (const phrases of [[], Array(9).fill('hola'), ['  '], [1], ['雨'], ['lluvia', ' LLUVIA '], ['a blocked name']]) {
    chunk({ 'weather.rain': phrases });
    assert.throws(load, /weather\.rain/);
    assert.deepEqual(readPhrases(root, rows).get('weather.rain').es, ['lluvia']);
  }
  const file = { v: 1, lang: 'es', effects: { 'weather.rain': ['lluvia'] } };
  write('keywords/i18n/phrases/es/other.json', file);
  assert.throws(() => readPhrases(root, rows), /wrong category/);
  write('keywords/i18n/phrases/es/other.json', { ...file, lang: 'xx' });
  assert.throws(() => readPhrases(root, rows), /lang es/);
});
