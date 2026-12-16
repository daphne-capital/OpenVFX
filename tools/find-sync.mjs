#!/usr/bin/env node
// tools/vfx.mjs is downloaded alone and imports nothing, so it carries a copy of core/find.ts, the one search
// resolver, as plain JavaScript between two marker lines. This writes that copy from the TypeScript, or with --verify
// says whether it is current (tools/find.test.mjs runs the same check).
//   node tools/find-sync.mjs            rewrite the copy in tools/vfx.mjs
//   node tools/find-sync.mjs --verify   exit 1 when the copy is stale
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';

const ROOT = join(import.meta.dirname, '..');
export const BEGIN = '// ---- core/find.ts, copied as JavaScript by node tools/find-sync.mjs: do not edit here ----';
export const END = '// ---- end of the copy of core/find.ts ----';

/** core/find.ts as plain JavaScript with no exports, as vfx.mjs holds it. */
export function findCopy(root = ROOT) {
  const { code } = transformSync(readFileSync(join(root, 'core', 'find.ts'), 'utf8'), { loader: 'ts', format: 'esm', target: 'es2022', charset: 'utf8' });
  return code.replace(/^export /gm, '').trimEnd();
}

/** The copy currently in tools/vfx.mjs, or null when the markers are missing. */
export function currentCopy(root = ROOT) {
  const text = readFileSync(join(root, 'tools', 'vfx.mjs'), 'utf8');
  const a = text.indexOf(`${BEGIN}\n`);
  const b = text.indexOf(`\n${END}`);
  return a < 0 || b < a ? null : text.slice(a + BEGIN.length + 1, b);
}

function write(root = ROOT) {
  const path = join(root, 'tools', 'vfx.mjs');
  const text = readFileSync(path, 'utf8');
  const a = text.indexOf(`${BEGIN}\n`);
  const b = text.indexOf(`\n${END}`);
  if (a < 0 || b < a) throw new Error('tools/vfx.mjs has no find.ts copy markers');
  const next = `${text.slice(0, a + BEGIN.length + 1)}${findCopy(root)}${text.slice(b)}`;
  if (next !== text) writeFileSync(path, next);
  return next !== text;
}

if (import.meta.filename === process.argv[1]) {
  if (process.argv.includes('--verify')) {
    const ok = currentCopy() === findCopy();
    console.log(ok ? 'tools/vfx.mjs holds the current copy of core/find.ts.' : 'tools/vfx.mjs holds a stale copy of core/find.ts: run node tools/find-sync.mjs');
    process.exitCode = ok ? 0 : 1;
  } else console.log(write() ? 'Rewrote the copy of core/find.ts in tools/vfx.mjs.' : 'tools/vfx.mjs already holds the current copy of core/find.ts.');
}
