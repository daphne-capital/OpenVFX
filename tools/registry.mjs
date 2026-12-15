#!/usr/bin/env node
// Generate the registry from the code: effects/index.ts, registry/index.json, runtime.json, effects/<id>.json,
// coverage.json and llms.txt. Same tree in, byte-identical files out.
//   node tools/registry.mjs               write the generated files
//   node tools/registry.mjs --verify      write nothing; exit 1 and list every generated file that is stale (for CI)
//   node tools/registry.mjs --out <dir>   write a complete static registry for publishing, with a copy of every
//                                         source file it names under <dir>/files/, so the fetch tool needs nothing else
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ROOT, writeEffectIndex } from './lib/effects.mjs';
import { buildRegistry } from './lib/registry.mjs';

/** Files only this generator writes into registry/. Anything else there (signatures.json, gate/) belongs to the gate. */
const OWNED_DIR = 'registry/effects';

function read(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
}

function writeAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

/** Effect records under `root` that the current code no longer produces. */
function strayRecords(outputs, root = ROOT) {
  const dir = join(root, OWNED_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => `${OWNED_DIR}/${f}`).filter((p) => !outputs.has(p)).sort();
}

/**
 * Generated files under `root` that differ from `outputs`, and records that should no longer exist. The gate's
 * files (registry/gate/, registry/signatures.json) are measurements, not generated here, so they are never compared.
 */
export function staleFiles(outputs, root = ROOT) {
  const stale = [];
  for (const [path, text] of outputs) if (read(join(root, path)) !== text) stale.push(path);
  for (const stray of strayRecords(outputs, root)) stale.push(`${stray} (no longer generated)`);
  return stale;
}

export async function generate() {
  const built = await buildRegistry();
  const changed = [];
  for (const [path, text] of built.outputs) {
    // effects/index.ts is written by the one function every tool shares, so there is a single writer for it.
    if (path === 'effects/index.ts') {
      if (writeEffectIndex()) changed.push(path);
      continue;
    }
    const full = join(ROOT, path);
    if (read(full) !== text) {
      writeAtomic(full, text);
      changed.push(path);
    }
  }
  for (const stray of strayRecords(built.outputs)) {
    rmSync(join(ROOT, stray));
    changed.push(`${stray} (removed)`);
  }
  return { ...built, changed };
}

export async function verify() {
  const built = await buildRegistry();
  return { ...built, stale: staleFiles(built.outputs) };
}

/**
 * Write a publishable registry into `out`: the generated files without the registry/ prefix, the gate results,
 * the fetch tool as vfx.mjs, and files/<path> for every source file named. Refuses a non-empty folder that is
 * not an earlier OpenVFX registry, so a wrong path cannot wipe something else.
 */
export async function publish(out) {
  const built = await buildRegistry();
  const target = resolve(out);
  if (existsSync(target) && readdirSync(target).length > 0) {
    const previous = read(join(target, 'index.json'));
    let ours = false;
    try {
      ours = JSON.parse(previous ?? '').name === 'openvfx';
    } catch {
      ours = false;
    }
    if (!ours) throw new Error(`${out} is not empty and is not an OpenVFX registry; choose an empty folder`);
    for (const part of ['files', 'effects', 'gate']) rmSync(join(target, part), { recursive: true, force: true });
  }
  let count = 0;
  for (const [path, text] of built.outputs) {
    if (!path.startsWith('registry/')) continue;
    writeAtomic(join(target, path.slice('registry/'.length)), text);
    count += 1;
  }
  for (const source of built.sources) {
    writeAtomic(join(target, 'files', source), readFileSync(join(ROOT, source)));
    count += 1;
  }
  writeAtomic(join(target, 'vfx.mjs'), readFileSync(join(ROOT, 'tools', 'vfx.mjs')));
  count += 1;
  const gate = join(ROOT, 'registry', 'gate');
  if (existsSync(gate)) {
    cpSync(gate, join(target, 'gate'), { recursive: true });
    count += readdirSync(gate).length;
  }
  return { ...built, out: target, count };
}

async function main(argv) {
  const outAt = argv.indexOf('--out');
  if (argv.includes('--verify')) {
    const { stale, warnings } = await verify();
    for (const w of warnings) console.warn(`warning: ${w}`);
    if (stale.length > 0) {
      console.error(`The registry is stale. Run node tools/registry.mjs. Stale files:\n${stale.map((s) => `  ${s}`).join('\n')}`);
      return 1;
    }
    console.log('The registry is up to date.');
    return 0;
  }
  if (outAt >= 0) {
    const out = argv[outAt + 1];
    if (!out || out.startsWith('--')) {
      console.error('--out needs a folder');
      return 2;
    }
    const result = await publish(out);
    for (const w of result.warnings) console.warn(`warning: ${w}`);
    console.log(`Wrote ${result.count} files to ${result.out} (${result.index.counts.effects} effects, revision ${result.index.revision}).`);
    return 0;
  }
  const { changed, index, warnings } = await generate();
  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`Registry ${index.version} revision ${index.revision}: ${index.counts.effects} effects (${index.counts.verified} verified), ${index.counts.runtimeSets} runtime sets, ${index.counts.files} source files.`);
  console.log(changed.length > 0 ? `Updated: ${changed.join(', ')}` : 'No changes.');
  return 0;
}

if (import.meta.filename === process.argv[1]) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
