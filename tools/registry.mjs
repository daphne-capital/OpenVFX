#!/usr/bin/env node
// Generate the registry from the code: effects/index.ts, registry/index.json, runtime.json, effects/<id>.json,
// coverage.json, llms.txt, llms-full.txt and llms/<category>.txt. Same tree in, byte-identical files out.
//   node tools/registry.mjs               write the generated files
//   node tools/registry.mjs --verify      write nothing; exit 1 and list every generated file that is stale (for CI)
//   node tools/registry.mjs --out <dir>   write a complete static registry for publishing, with a copy of every
//                                         source file it names under <dir>/files/, so the fetch tool needs nothing else
//   node tools/registry.mjs --out <dir> --js   the same registry with its plain JavaScript beside it, for games with no
//                                         build step: <dir>/js/ (what vfx.mjs add --js installs, tools/lib/plain.mjs),
//                                         <dir>/dist/v<major>/ (files a page loads with a script tag,
//                                         tools/lib/prebuilt.mjs) and a "No build step" section in llms.txt. Without
//                                         --js the folder holds no JavaScript and llms.txt mentions none.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT, writeEffectIndex } from './lib/effects.mjs';
import { checkFit } from './lib/fit.mjs';
import { PLAIN_DIR, writePlain } from './lib/plain.mjs';
import { PREBUILT_DIR, writePrebuilt } from './lib/prebuilt.mjs';
import { buildRegistry } from './lib/registry.mjs';

/** Files only this generator writes into registry/. Anything else there (signatures.json, gate/) belongs to the gate. */
const OWNED_DIRS = { effects: '.json', llms: '.txt' };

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

/** Effect records and category guides under `root` that the current code no longer produces. */
function strayRecords(outputs, root = ROOT) {
  const stray = [];
  for (const [name, extension] of Object.entries(OWNED_DIRS)) {
    const dir = join(root, 'registry', name);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir)) {
      const path = `registry/${name}/${file}`;
      if (file.endsWith(extension) && !outputs.has(path)) stray.push(path);
    }
  }
  return stray.sort();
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

/**
 * The files among `sources` that hold a carriage return under `root`. .gitattributes makes every text file LF, so a
 * file with Windows line endings is one checkout's doing: publishing it would give the same commit a second set of
 * checksums, and a registry built from a fresh clone would not match the one that is live.
 */
export function windowsLineEndings(sources, root = ROOT) {
  return sources.filter((source) => readFileSync(join(root, source)).includes(13));
}

export async function verify() {
  const built = await buildRegistry();
  return { ...built, stale: staleFiles(built.outputs), fitProblems: checkFit().bad };
}

/**
 * Write a publishable registry into `out`: the generated files without the registry/ prefix, the gate results,
 * the fetch tool as vfx.mjs, and files/<path> for every source file named. Refuses a non-empty folder that is
 * not an earlier OpenVFX registry, so a wrong path cannot wipe something else. With `js`, the registry also carries
 * its plain JavaScript: the mirror in js/ and the prebuilt files in dist/v<major>/, both made from the files just
 * written, and llms.txt says how to use them. Without it, a js/ or dist/ folder an earlier run left is removed, so the
 * folder never holds JavaScript that llms.txt does not mention or that is older than the TypeScript.
 */
export async function publish(out, { js = false } = {}) {
  const built = await buildRegistry({ js });
  const crlf = windowsLineEndings(built.sources);
  if (crlf.length > 0) {
    throw new Error(`Not published: ${crlf.length} file(s) have Windows line endings in this checkout, and the repository's are LF, so their checksums would not be the commit's:\n${crlf.map((f) => `  ${f}`).join('\n')}\nWrite them again from the commit with: git checkout-index -f -u -- ${crlf.join(' ')}`);
  }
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
    for (const part of ['files', ...Object.keys(OWNED_DIRS), 'gate', ...(js ? [] : [PLAIN_DIR, PREBUILT_DIR])]) rmSync(join(target, part), { recursive: true, force: true });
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
  // Optional non-code pairs stay outside the JS mirror and prebuilt bundles.
  for (const { path } of [...built.index.sheets, ...built.index.volumes, ...built.index.fieldPaths]) {
    writeAtomic(join(target, 'files', path), readFileSync(join(ROOT, path)));
    count += 1;
  }
  writeAtomic(join(target, 'vfx.mjs'), readFileSync(join(ROOT, 'tools', 'vfx.mjs')));
  count += 1;
  // The keyword index (k/v1/) from the records just written, the judged links and any compiled candidates.
  // The publisher retains the imported effects and generated registry for its caller.
  // Collect temporary postings and dictionary strings more often in a separate heap,
  // then release it before building the JS mirror. Leave the maximum heap unchanged.
  const { stdout } = await promisify(execFile)(process.execPath, [
    '--heap-growing-percent=15', join(ROOT, 'tools', 'keywords.mjs'), '--registry', target, '--json',
  ], { windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  const keywords = JSON.parse(stdout);
  count += keywords.changed ? keywords.written + 1 : 0;
  const gate = join(ROOT, 'registry', 'gate');
  if (existsSync(gate)) {
    cpSync(gate, join(target, 'gate'), { recursive: true });
    count += readdirSync(gate).length;
  }
  if (js) {
    count += writePlain(target).count;
    count += (await writePrebuilt(join(target, PREBUILT_DIR), { revision: built.index.revision })).files.size;
  }
  return { ...built, out: target, count };
}

export function reportVerification({ stale, warnings, fitProblems }) {
  for (const line of fitProblems) console.warn(`warning: registry/fit/${line}`);
  for (const w of warnings) console.warn(`warning: ${w}`);
  if (stale.length > 0) {
    console.error(`The registry is stale. Run node tools/registry.mjs. Stale files:\n${stale.map((s) => `  ${s}`).join('\n')}`);
    return 1;
  }
  console.log('The registry is up to date.');
  return 0;
}

async function main(argv) {
  const outAt = argv.indexOf('--out');
  const js = argv.includes('--js');
  if (js && outAt < 0) {
    console.error('--js goes with --out <dir>: it adds the plain JavaScript to a published registry. In a checkout, run node tools/plain.mjs and node tools/prebuilt.mjs.');
    return 2;
  }
  if (argv.includes('--verify')) return reportVerification(await verify());
  if (outAt >= 0) {
    const out = argv[outAt + 1];
    if (!out || out.startsWith('--')) {
      console.error('--out needs a folder');
      return 2;
    }
    const result = await publish(out, { js });
    for (const w of result.warnings) console.warn(`warning: ${w}`);
    console.log(`Wrote ${result.count} files to ${result.out} (${result.index.counts.effects} effects, revision ${result.index.revision}${js ? ', with plain JavaScript' : ''}).`);
    return 0;
  }
  const { changed, index, warnings } = await generate();
  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`Registry ${index.version} revision ${index.revision}: ${index.counts.effects} effects (${index.counts.verified} verified), ${index.counts.runtimeSets} runtime sets, ${index.counts.files} source files.`);
  console.log(changed.length > 0 ? `Updated: ${changed.join(', ')}` : 'No changes.');
  // The keyword index (registry/k/v1/) is its own step, only when asked: node tools/keywords.mjs does the same.
  if (argv.includes('--keywords')) return (await import('./keywords.mjs')).main(argv.filter((a) => a !== '--keywords'));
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
