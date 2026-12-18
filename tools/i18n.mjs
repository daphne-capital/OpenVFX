#!/usr/bin/env node
// Import, validate or count the per-effect phrases in keywords/i18n/phrases/.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { importPhrases, phraseLanguages, readPhrases } from './lib/i18n.mjs';

const usage = 'Usage: node tools/i18n.mjs import <dir> | check | report';
try {
  const [command, dir, extra] = process.argv.slice(2);
  if (extra || (command === 'import' ? !dir : dir || !['check', 'report'].includes(command))) throw new Error(usage);
  const { effects, aliases } = JSON.parse(readFileSync(join(ROOT, 'registry/index.json'), 'utf8'));
  if (command === 'import') console.log(`${importPhrases(ROOT, resolve(dir))} category files updated`);
  const warnings = [];
  const phrases = readPhrases(ROOT, effects, aliases, warnings);
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  if (command === 'report') {
    const served = effects.filter((row) => row.quality !== 0);
    for (const lang of phraseLanguages) {
      const found = served.map(({ id }) => phrases.get(id)?.[lang]).filter(Boolean);
      console.log(`${lang}: ${found.length}/${served.length} effects, ${found.reduce((n, a) => n + a.length, 0)} phrases, ${served.length - found.length} missing`);
    }
  } else console.log(`OK: ${phrases.size} effects, ${warnings.length} warnings`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
