#!/usr/bin/env node
// Write the plain JavaScript mirror of the registry: a second registry whose files are JavaScript, made from the
// TypeScript files with the TypeScript compiler, for games with no build step (node vfx.mjs add --js installs from
// it). The mirror is generated, never edited and never committed. Same registry in, byte-identical files out.
//   node tools/plain.mjs                    write registry/js/ from this checkout's registry (node tools/registry.mjs
//                                           writes that one; npm install runs it)
//   node tools/plain.mjs --verify           write nothing; exit 1 and list every file of the mirror that is stale
//   node tools/plain.mjs --registry <dir>   the same for the registry in <dir>, such as one written by
//                                           node tools/registry.mjs --out <dir>: its mirror goes to <dir>/js/
// tools/lib/plain.mjs holds the code and says what the mirror contains.
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { PLAIN_DIR, stalePlain, writePlain } from './lib/plain.mjs';

function main(argv) {
  let dir = join(ROOT, 'registry');
  let given = false;
  let check = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--verify') check = true;
    else if (arg === '--registry') {
      const value = argv[(i += 1)];
      if (!value || value.startsWith('--')) {
        console.error('--registry needs a folder');
        return 2;
      }
      dir = value;
      given = true;
    } else {
      console.error(`Unknown argument ${arg}. Usage: node tools/plain.mjs [--verify] [--registry <dir>]`);
      return 2;
    }
  }
  if (check) {
    const stale = stalePlain(dir);
    if (stale.length > 0) {
      console.error(`The plain JavaScript mirror is stale. Run node tools/plain.mjs${given ? ` --registry ${dir}` : ''}. Stale files:\n${stale.map((s) => `  ${s}`).join('\n')}`);
      return 1;
    }
    console.log('The plain JavaScript mirror is up to date.');
    return 0;
  }
  const result = writePlain(dir);
  console.log(`Plain JavaScript mirror revision ${result.revision}: ${result.index.counts.effects} effects, ${result.index.counts.files} files, in ${join(dir, PLAIN_DIR)}.`);
  console.log(result.changed.length > 0 ? `Updated ${result.changed.length} of ${result.count} files.` : 'No changes.');
  return 0;
}

if (import.meta.filename === process.argv[1]) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
