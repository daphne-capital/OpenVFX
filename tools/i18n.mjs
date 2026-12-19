#!/usr/bin/env node
// Import, validate and measure per-language search data.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { importPhrases, phraseLanguages, readPhrases } from './lib/i18n.mjs';
import { benchmarkRows, importBenchmark, importDictionaries, measureBench, readDictionaries } from './lib/dictionaries.mjs';

const usage = 'Usage: node tools/i18n.mjs import <dir> | import-dict <dir>... | import-bench <dir> [--set b] | check | report | bench [--set b] [--misses]';
async function run() {
  const [command, ...args] = process.argv.slice(2);
  const at = args.indexOf('--set');
  if (at >= 0 && (!['bench', 'import-bench'].includes(command) || !args[at + 1])) throw new Error(usage);
  const set = at >= 0 ? args.splice(at, 2)[1] : 'a';
  const [dir, extra] = args;
  const imports = { import: importPhrases, 'import-dict': importDictionaries, 'import-bench': importBenchmark };
  if ((extra && command !== 'import-dict') || (command === 'bench' ? dir && dir !== '--misses' : Object.hasOwn(imports, command) ? !dir : dir || !['check', 'report'].includes(command))) throw new Error(usage);
  if (command === 'bench') {
    const { readInputs } = await import('./lib/keywords.mjs');
    const { rank, unmappedWords, memoryIndex } = await import('../core/find.ts');
    const { ELEMENTS } = await import('../elements/index.ts');
    const { rows, themes, input } = await readInputs();
    const opts = { input, themes, elements: ELEMENTS.map((e) => e.id), prefix: false, limit: 3 };
    const { index } = memoryIndex(rows, input);
    const results = await measureBench(benchmarkRows(ROOT, set), (q, lang) => rank(rows, q, { ...opts, lang }),
      (q, lang) => unmappedWords(q, lang, index.dictionaries?.[lang]));
    console.log('Language  Queries  explicit @1/@3  automatic @1/@3');
    for (const [lang, { count, scores }] of Object.entries(results)) {
      const pct = scores.map((n) => `${(100 * n / count).toFixed(1)}%`);
      console.log(`${lang}  ${count}  ${pct[0]}/${pct[1]}  ${pct[2]}/${pct[3]}`);
    }
    if (dir === '--misses') for (const [lang, { misses }] of Object.entries(results)) {
      if (!misses.length) continue;
      console.log(`${lang}: ${misses.length} automatic top-3 misses where English hit`);
      for (const { q, reason, gaps, first, language } of misses.slice(0, 15)) {
        console.log(`  ${q} -> ${first} (${language}); ${reason}${gaps.length ? ': ' + gaps.join(', ') : ''}`);
      }
    }
    return;
  }
  if (dir) {
    const sources = command === 'import-dict' ? args.map((d) => resolve(d)) : [resolve(dir), set];
    console.log(`${imports[command](ROOT, ...sources)} files updated`);
    if (command === 'import-bench') return;
  }
  const { effects, aliases } = JSON.parse(readFileSync(join(ROOT, 'registry/index.json'), 'utf8'));
  const warnings = [];
  const phrases = readPhrases(ROOT, effects, aliases, warnings);
  const dictionaries = readDictionaries(ROOT);
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  if (command === 'report') {
    const served = effects.filter((row) => row.quality !== 0);
    for (const lang of phraseLanguages) {
      const found = served.map(({ id }) => phrases.get(id)?.[lang]).filter(Boolean);
      console.log(`${lang}: ${found.length}/${served.length} effects, ${found.reduce((n, a) => n + a.length, 0)} phrases, ${served.length - found.length} missing, ${Object.keys(dictionaries[lang] ?? {}).length} dictionary entries`);
    }
  } else console.log(`OK: ${phrases.size} effects, ${Object.keys(dictionaries).length} dictionaries, ${warnings.length} warnings`);
}
try { await run(); }
catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
