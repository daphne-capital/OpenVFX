#!/usr/bin/env node
// Build the prebuilt JavaScript: the library as plain .js files a web page loads with a script tag and no build step.
// The files are generated from the TypeScript source, go under dist/ and are never committed. Same tree in,
// byte-identical files out. tools/lib/prebuilt.mjs says what is in the folder.
//   node tools/prebuilt.mjs               write dist/prebuilt/v<major>/ and print the sizes
//   node tools/prebuilt.mjs --out <dir>   write <dir>/v<major>/ (node tools/registry.mjs --out <registry> --js writes
//                                         <registry>/dist/v<major>/ as part of a published registry)
//   node tools/prebuilt.mjs --verify      write nothing; exit 1 and list every file in the folder that is missing,
//                                         different or no longer built (add --out <dir> to check another folder)
//   node tools/prebuilt.mjs --json        print the sizes as JSON
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib/effects.mjs';
import { lineOf, sizesOf, verifyPrebuilt, writePrebuilt } from './lib/prebuilt.mjs';

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const row = (label, f) => `  ${label.padEnd(44)} ${kb(f.bytes).padStart(10)}   ${kb(f.gzip).padStart(9)} gzipped`;

/** The sizes as lines of text: minified bytes and gzipped bytes. */
export function sizeLines(sizes) {
  const lines = [
    row('openvfx.js (runtime, no effect)', sizes.runtime),
    row('openvfx.all.js (runtime and every effect)', sizes.all),
  ];
  if (sizes.classicEffects) {
    lines.push(row(`smallest effect script: ${sizes.classicEffects.smallest.path}`, sizes.classicEffects.smallest));
    lines.push(row(`largest effect script: ${sizes.classicEffects.largest.path}`, sizes.classicEffects.largest));
    lines.push(row(`smallest effect module: ${sizes.moduleEffects.smallest.path}`, sizes.moduleEffects.smallest));
    lines.push(row(`largest effect module: ${sizes.moduleEffects.largest.path}`, sizes.moduleEffects.largest));
  }
  lines.push(row(`shared chunks (${sizes.chunks.files} files)`, sizes.chunks));
  for (const c of sizes.chunks.list) lines.push(row(`  ${c.path}`, c));
  if (sizes.firstPage) {
    lines.push(`  A first page (${sizes.firstPage.start.join(', ')} and one effect):`);
    for (const which of ['smallest', 'largest']) {
      const p = sizes.firstPage[which];
      lines.push(row(`  modules, ${p.modules.effect} (${p.modules.files} files)`, p.modules));
      lines.push(row(`  classic, openvfx.js and ${p.classic.effect}`, p.classic));
    }
    lines.push(row('  classic, openvfx.all.js alone', sizes.all));
  }
  return lines;
}

async function main(argv) {
  const at = argv.indexOf('--out');
  if (at >= 0 && !argv[at + 1]) throw new Error('--out needs a folder');
  const out = at >= 0 ? resolve(argv[at + 1]) : join(ROOT, 'dist', 'prebuilt');
  const shown = relative(ROOT, out).startsWith('..') ? out : relative(ROOT, out).split('\\').join('/');
  if (argv.includes('--verify')) {
    const result = await verifyPrebuilt(out);
    if (result.problems.length > 0) {
      console.error(`${shown}/${lineOf(result.version)}/ is not what this tree builds:`);
      for (const line of result.problems) console.error(`  ${line}`);
      console.error('Run: node tools/prebuilt.mjs');
      process.exitCode = 1;
      return;
    }
    console.log(`${shown}/${lineOf(result.version)}/ matches this tree (revision ${result.revision}).`);
    return;
  }
  const built = await writePrebuilt(out);
  const sizes = sizesOf(built.manifest);
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ version: built.version, revision: built.revision, sizes }, null, 2));
    return;
  }
  console.log(`Wrote ${built.files.size} files to ${shown}/${lineOf(built.version)}/ (version ${built.version}, revision ${built.revision}, ${kb(sizes.total.bytes)}).`);
  for (const line of sizeLines(sizes)) console.log(line);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
