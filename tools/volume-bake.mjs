#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { metadata, optionsFrom } from './simbake.mjs';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('node tools/volume-bake.mjs --ship | <fluid preset> [--seed N] [--frames 2..32] [--out dir] [--software]');
} else if (args.length === 1 && args[0] === '--ship') {
  for (const name of ['rolling-smoke', 'plume']) await bake([name, '--software', '--out', 'sheets/volumes']);
} else await bake(args);

async function bake(args) {
  const options = optionsFrom([args[0], '--frames', '24', '--out', '.work/volume-bake', ...args.slice(1)]);
  const plan = metadata(options);
  const { preset, seed, frames, loop } = plan;
  if (!plan.solver.grid || frames > 32) throw new Error('Use a fluid preset with at most 32 frames');
  const script = await bundle('tools/stage/volume-bake.ts', { only: [], globalName: 'volume' });
  const { page, problems, close } = await openPage({ script, software: options.software });
  try {
    const raw = Buffer.from(await page.evaluate(m => volume.bake(m), plan), 'base64');
    if (problems.length) throw new Error(problems.join('\n'));
    if (raw.length !== frames * 32 * 32 * 24 || !raw.some(x => x)) throw new Error('Empty or incomplete density grid');
    const data = gzipSync(raw, { level: 9 }).toString('base64');
    const json = JSON.stringify({ version: 1, preset, seed, grid: [32, 32, 24], frames, loop, encoding: 'r8-gzip-base64', data }) + '\n';
    mkdirSync(options.out, { recursive: true });
    const path = join(options.out, `${preset}.json`);
    writeFileSync(path, json);
    console.log(`${path}: ${frames} frames, ${raw.length} voxels, ${Buffer.byteLength(json)} bytes`);
  } finally { await close(); }
}
