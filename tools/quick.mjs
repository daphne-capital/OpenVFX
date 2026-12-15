#!/usr/bin/env node
// Make an offline game folder with the same browser script as the complete prebuilt distribution.
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib/effects.mjs';
import { buildPrebuilt } from './lib/prebuilt.mjs';

const read = file => readFileSync(join(ROOT, file), 'utf8').replace(/\r\n?/g, '\n');

export function quickFiles(built, { preview = false } = {}) {
  const js = built.files.get('openvfx.all.js');
  const hash = createHash('sha256').update(js).digest('hex');
  // Target metadata uses the registry's source test. The minified build has no stable variable names.
  const aimed = built.manifest.effects.filter(e => /\bfx\.target\b/.test(read(e.module.replace(/\.js$/, '.ts'))));
  const targets = aimed.map(e => e.id).join(' ');
  const shared = read('tools/lib/quick-lookup.mjs').replace('export function createLookup', 'function createLookup');
  const embed = (file, marker) => {
    const source = read(file);
    if (!source.includes(marker)) throw new Error('Missing lookup marker in ' + file);
    return source.replace(marker, () => shared).replace('__OPENVFX_TARGETS__', targets);
  };
  const lookup = embed('tools/lib/quick-find.mjs', "import { createLookup } from './quick-lookup.mjs';")
    .replace('__OPENVFX_SHA256__', hash);
  const guide = read('docs/QUICK.md');
  const files = new Map([
    ['openvfx.all.js', js],
    ['find.mjs', Buffer.from(lookup)],
    ['llms.txt', Buffer.from(guide)],
    ['LICENSE', Buffer.from(read('LICENSE'))],
  ]);
  if (preview) {
    files.set('preview.html', Buffer.from(embed('tools/lib/quick-preview.html', '/* LOOKUP */')));
  }
  return files;
}

export function installQuick(files, game) {
  const id = createHash('sha256');
  for (const [name, data] of files) id.update(name).update('\0').update(data);
  const dir = join(game ?? join(ROOT, 'dist', 'quick', id.digest('hex').slice(0, 16)), 'vendor');
  const target = lstatSync(dir, { throwIfNoEntry: false });
  if (target && !target.isDirectory()) throw new Error(`${dir} must be a directory`);
  // Check the whole set before writing. Keep unrelated assets and never replace an existing game file.
  const missing = [];
  for (const [name, data] of files) {
    const path = join(dir, name);
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (!entry) missing.push([path, data]);
    else if (!entry.isFile() || !readFileSync(path).equals(data)) {
      throw new Error(`Different file at ${path}. Choose another folder with --out.`);
    }
  }
  mkdirSync(dir, { recursive: true });
  for (const [path, data] of missing) writeFileSync(path, data, { flag: 'wx' });
  return dir;
}

async function main(args) {
  const preview = args.includes('--preview');
  if (preview) args.splice(args.indexOf('--preview'), 1);
  if (args.length && (args.length !== 2 || args[0] !== '--out' || !args[1] || args[1].startsWith('-'))) {
    throw new Error('Usage: node tools/quick.mjs [--preview] [--out <game folder>]');
  }
  const built = await buildPrebuilt();
  const files = quickFiles(built, { preview });
  const dir = installQuick(files, args.length ? resolve(args[1]) : undefined);
  console.log(`${relative(ROOT, dir)} holds ${files.size} files and ${built.manifest.effects.length} effects. Only openvfx.all.js loads in the game.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
