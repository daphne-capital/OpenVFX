#!/usr/bin/env node
// Measure real CLI output in-process, using only the checkout's registry. No install and no network.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BENCH_DIR } from './lib/bench.mjs';
import { ROOT } from './lib/effects.mjs';
import { expandSets } from './lib/registry.mjs';
import { main as vfx } from './vfx.mjs';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const size = (chars) => ({ chars, tokens: Math.ceil(chars / 4) });
export const textSize = (text) => size([...text].length);

/** Fifteen evenly spaced head terms (not aliases) and fifteen game requests, in file order. */
export function sample(root) {
  const queries = (name) => read(join(root, BENCH_DIR, 'queries', `${name}.json`)).queries;
  const pick = (list) => {
    if (list.length < 15) throw new Error('need at least 15 requests per sample file');
    return Array.from({ length: 15 }, (_, i) => list[Math.floor(i * list.length / 15)].q);
  };
  return [...pick(queries('head').filter((r) => r.from.startsWith('head:'))), ...pick(queries('agent'))];
}

/** A fresh TypeScript add: unique copied files only, not the generated index, lock or rewritten role map. */
export function copiedFiles(defaults, sets, record) {
  const names = ['core'];
  if (defaults?.host) names.push(`host:${defaults.host}`);
  if (defaults?.theme) names.push(defaults.theme === 'all' ? 'themes' : `theme:${defaults.theme}`);
  const files = new Map();
  for (const f of [...expandSets(sets, names).flatMap((n) => sets[n].files), ...record.files]) {
    const prev = files.get(f.path);
    if (prev && prev.sha256 !== f.sha256) throw new Error(`conflicting checksums for ${f.path}`);
    files.set(f.path, f);
  }
  if (record.roles) files.delete('core/role-data.ts');
  return { files: files.size, bytes: [...files.values()].reduce((sum, f) => sum + f.bytes, 0) };
}

export async function measure(root = ROOT) {
  const registry = join(root, 'registry');
  const { defaults, revision } = read(join(registry, 'index.json'));
  const { sets } = read(join(registry, 'runtime.json'));
  const guide = textSize(readFileSync(join(registry, 'llms.txt'), 'utf8'));
  const queries = sample(root);
  const cli = async (args) => {
    let stdout = '';
    await vfx([...args, '--from', root], (s) => { stdout += `${s}\n`; });
    return stdout;
  };
  // Read ids from structured results, never by parsing the human-readable lines being measured.
  const { results } = JSON.parse(await cli(['find', '--each', ...queries, '--json']));
  const batch = textSize(await cli(['find', '--each', ...queries, '--code']));
  const rows = [];
  for (const { query, matches } of results) {
    const id = matches[0]?.effect ?? null;
    const find = textSize(await cli(['find', '--each', query, '--code']));
    const info = id ? textSize(await cli(['info', id, '--to', root])) : null;
    const add = id ? copiedFiles(defaults, sets, read(join(registry, 'effects', `${id}.json`))) : null;
    rows.push({ query, id, find, info, add });
  }
  const hits = rows.filter((r) => r.id);
  const mean = (list, value) => Math.round(list.reduce((sum, r) => sum + value(r), 0) / list.length);
  return { revision, requests: rows.length, answered: hits.length, estimate: 'characters / 4, rounded up', guide, batch,
    mean: {
      find: size(mean(rows, (r) => r.find.chars)),
      batch: size(Math.round(batch.chars / rows.length)),
      info: hits.length ? size(mean(hits, (r) => r.info.chars)) : null,
      addBytes: hits.length ? mean(hits, (r) => r.add.bytes) : null,
    }, rows };
}

function table(r) {
  const row = (name, x) => `${name.padEnd(28)}${String(x?.chars ?? '-').padStart(10)}${String(x?.tokens ?? '-').padStart(10)}`;
  return [
    `${r.requests} requests, ${r.answered} top answers. Approximate tokens = ${r.estimate}.`,
    row('Text', { chars: 'chars', tokens: 'tokens' }),
    row('Find + code / request', r.mean.find),
    row('Batched find / request', r.mean.batch),
    row('Info / top answer', r.mean.info),
    row('Guide (llms.txt)', r.guide),
    `Fresh add / top answer: ${r.mean.addBytes ?? '-'} bytes copied (default runtime included; generated files excluded).`,
  ].join('\n');
}

export async function main(argv, out = console.log, measureLocal = measure) {
  const at = argv.indexOf('--max-guide');
  const limit = at < 0 ? Infinity : Number(argv[at + 1]);
  if (at >= 0 && (!Number.isSafeInteger(limit) || limit < 0)) throw new Error('--max-guide needs a nonnegative integer');
  const report = await measureLocal();
  out(argv.includes('--json') ? JSON.stringify(report, null, 1) : table(report));
  return report.guide.tokens > limit ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (e) => { console.error(e.message); process.exitCode = 2; });
}
