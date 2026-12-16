#!/usr/bin/env node
// Build the split keyword index, registry/k/v1/, from the registry, the judged links, the compiled candidates and the
// calibration (tools/lib/keywords.mjs lists every input). Run after `node tools/registry.mjs`, or as
// `node tools/registry.mjs --keywords`. Writes only files whose content changed and removes those no kept revision
// names; with nothing changed it stops after hashing its inputs.
//
//   node tools/keywords.mjs [--force] [--keep <n>] [--root <dir>] [--registry <dir>] [--json]
//
// --keep <n> keeps only the newest n revisions' manifests (and their files); by default every revision stays, so a
// game pinned to one keeps getting the same answers.
import { join, resolve } from 'node:path';
import { buildKeywords } from './lib/keywords.mjs';
import { ROOT } from './lib/effects.mjs';

export async function main(argv) {
  const flag = (name) => {
    const at = argv.indexOf(name);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  const keep = flag('--keep') === undefined ? Infinity : Number(flag('--keep'));
  if (!(keep >= 1)) {
    console.error('--keep takes a number of revisions, at least 1');
    return 2;
  }
  const root = resolve(flag('--root') ?? ROOT);
  const registry = resolve(flag('--registry') ?? join(root, 'registry'));
  const r = await buildKeywords({ root, registry, force: argv.includes('--force'), keep });
  if (argv.includes('--json')) {
    console.log(JSON.stringify(r));
    return 0;
  }
  for (const w of r.warnings) console.warn(`warning: ${w}`);
  const c = r.counts ?? {};
  if (!r.changed) {
    console.log(`Keyword index revision ${r.revision}: no changes (${r.ms.total} ms).`);
    return 0;
  }
  console.log(`Keyword index revision ${r.revision}: ${c.effects} effects, ${c.links} links (${c.judged} judged, ${c.compiled} compiled, ${c.replaced} replaced, ${c.stale} stale, ${c.rejected} graded n), ${c.kinds} kinds, ${c.terms} translated terms in ${c.languages} language(s), ${c.keys} keys in ${c.files} files.`);
  console.log(`Wrote ${r.written} files, removed ${r.removed}, ${r.revisions} revision(s) kept; ${r.ms.total} ms (read ${r.ms.read}, index ${r.ms.index}, split ${r.ms.split}, write ${r.ms.write}).`);
  return 0;
}

if (import.meta.filename === process.argv[1]) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (error) => {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    process.exitCode = 1;
  });
}
