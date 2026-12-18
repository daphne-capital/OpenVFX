#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { fileOfEffect, ROOT } from './lib/effects.mjs';
import { recommended, report } from './lib/dedupe.mjs';
import { renderSheet, lookOf } from './render.mjs';

const dir = join(ROOT, '.preview', 'dedupe');
const file = join(dir, 'report.json');
const { positionals: [command, a, b, extra], values } = parseArgs({ allowPositionals: true, options: {
  kind: { type: 'string' }, 'min-score': { type: 'string' }, json: { type: 'boolean' }, yes: { type: 'boolean' },
} });
if (command === 'report' && !a) {
  const min = Number(values['min-score'] ?? recommended);
  if (!(min >= 0 && min <= 1)) throw new Error('Expected --min-score between 0 and 1');
  const result = await report(values.kind, min);
  mkdirSync(dir, { recursive: true });
  const text = JSON.stringify(result, null, 2);
  writeFileSync(file, text + '\n');
  if (values.json) console.log(text);
  else {
    console.log(`${result.effects} effects, ${result.signatures} signatures. Weights:`, result.weights);
    console.log('Pairs in 0.05 bins starting at 0 (last includes 1):', result.distribution.map((b) => b.pairs).join(' '));
    console.table(result.totals);
    for (const c of result.clusters.slice(0, 10)) console.log(`${c.confidence} ${c.id} <- ${c.members.map((m) => m.id).join(', ')}`);
    console.log(file);
  }
} else if (command === 'sheet' && a && !b) {
  const c = JSON.parse(readFileSync(file, 'utf8')).clusters.find((c) => c.id === a);
  if (!c || !/^[a-z]+\.[a-z0-9-]+$/.test(a)) throw new Error('Use a keeper id from the latest report');
  const ids = [c.keeper.id, ...c.members.map((r) => r.id)];
  const out = join(dir, `${c.id}.png`);
  const defs = [];
  for (const id of ids) {
    if (!/^[a-z]+\.[a-z0-9-]+$/.test(id)) throw new Error('Invalid effect id in report');
    defs.push((await import(pathToFileURL(join(ROOT, fileOfEffect(id))).href)).default);
  }
  const fractions = [0.2, 0.5, 0.8];
  const time = fractions.flatMap((f) => defs.map((d) => d.duration * f));
  const rows = fractions.flatMap(() => ids.map((effect) => ({ effect, theme: 'neon', bg: 'dark', label: effect })));
  await renderSheet(rows, { out, cell: 222, grid: { time, title: 'Keeper first | 20%, 50%, 80% of duration', columns: ids.length } });
  console.log(lookOf(out));
} else if (command === 'merge' && a && b && !extra) {
  const { merge } = await import('./lib/dedupe-merge.mjs');
  console.log(await merge(ROOT, a, b, { yes: values.yes }));
} else throw new Error('dedupe.mjs report [--kind k] [--min-score s] [--json] | sheet <keeper> | merge <keeper> <member> [--yes]');
