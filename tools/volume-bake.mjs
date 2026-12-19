#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { metadata, optionsFrom } from './simbake.mjs';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';

import { VOLUME_SHEETS } from '../core/volume.ts';
import { shipped } from './lib/simbake-presets.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('node tools/volume-bake.mjs --ship | --verify | <fluid preset|dust-ring> [--seed N] [--frames 2..36] [--out dir] [--software]');
} else if (args.length === 1 && ['--ship', '--verify'].includes(args[0])) {
  const verify = args[0] === '--verify';
  const names = VOLUME_SHEETS;
  let total = 0;
  for (const name of names) total += await bake([name, '--frames', String(name === 'rolling-smoke' ? 24 : shipped[name]), '--software', '--out', 'sheets/volumes'], verify);
  console.log(`${verify ? 'Verified' : 'Wrote'} ${names.length} volumes, ${total} bytes`);
} else await bake(args);

async function bake(args, verify = false) {
  const options = optionsFrom([args[0], '--frames', '24', '--out', '.work/volume-bake', ...args.slice(1)]);
  const plan = metadata(options);
  const { preset, seed, frames, loop } = plan;
  if ((!plan.solver.grid && preset !== 'dust-ring') || frames > 36) throw new Error('Use a fluid preset or dust-ring with at most 36 frames');
  const script = await bundle('tools/stage/volume-bake.ts', { only: [], globalName: 'volume' });
  const { page, problems, close } = await openPage({ script, software: options.software });
  try {
    const raw = Buffer.from(await page.evaluate(m => volume.bake(m), plan), 'base64');
    if (problems.length) throw new Error(problems.join('\n'));
    if (raw.length !== frames * 32 * 32 * 24 || !raw.some(x => x)) throw new Error('Empty or incomplete density grid');
    const gzip = gzipSync(raw, { level: 9 });
    gzip[9] = 255; // No platform identifier in shipped gzip headers.
    const data = gzip.toString('base64');
    const json = JSON.stringify({ version: 1, preset, seed, grid: [32, 32, 24], frames, loop, encoding: 'r8-gzip-base64', data }) + '\n';
    const path = join(options.out, `${preset}.json`);
    if (verify) {
      if (!readFileSync(path).equals(Buffer.from(json))) throw new Error(`${path} differs from the software bake`);
    } else {
      mkdirSync(options.out, { recursive: true });
      writeFileSync(path, json);
    }
    console.log(`${path}: ${frames} frames, ${raw.length} voxels, ${Buffer.byteLength(json)} bytes`);
    return Buffer.byteLength(json);
  } finally { await close(); }
}
