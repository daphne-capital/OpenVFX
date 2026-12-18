// Localised phrase sources, separate from the term-to-English translation tables.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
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
