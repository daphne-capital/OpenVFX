#!/usr/bin/env node
// Offline volume baker. Keep data out of canvas colour management and alpha conversions.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { encodePng } from './lib/sheet.mjs';

// Distances in voxels, velocities in voxels/step, decay factors per step.
const recipes = {
  fireball: { y: 21, radius: 8.3, speed: 1.88, rise: .91, buoyancy: .087, curl: .4, cooling: .939, retention: .977, opacity: .34, heat: 2.1, burst: 8, drag: .96, warmup: 0, lift: 0, bend: 0 },
  plume: { y: 7, radius: 5.2, speed: .57, rise: 1.61, buoyancy: .069, curl: .45, cooling: .962, retention: .984, opacity: .33, heat: .17, burst: 0, drag: .982, warmup: 77, lift: .044, bend: .102 },
  puff: { y: 20, radius: 7, speed: 2.27, rise: .35, buoyancy: .018, curl: .43, cooling: .94, retention: .968, opacity: .39, heat: .15, burst: 7, drag: .949, warmup: 0, lift: 0, bend: 0 },
  flame: { y: 8, radius: 7.5, speed: .68, rise: 1.86, buoyancy: .089, curl: .47, cooling: .959, retention: .916, opacity: .39, heat: 1.97, burst: 0, drag: .983, warmup: 51, lift: .047, bend: .12 },
  wisp: { y: 7, radius: 2.5, speed: .06, rise: 2.25, buoyancy: .068, curl: .37, cooling: .969, retention: .985, opacity: .54, heat: .18, burst: 38, drag: .994, warmup: 0, lift: .083, bend: .19 },
};
const help = `Usage: node tools/simbake.mjs <${Object.keys(recipes).join('|')}> [options]
  --seed 1          unsigned 32-bit seed
  --frames 64       2..256 samples of the same simulation
  --cell 128        128 or 256 pixels
  --grid 8x8        columns x rows (auto square if omitted)
  --out dir         default .work/simbake
  --preview         also write a two-background .look.jpg
  --software        force software WebGL2
Writes <preset>.png (linear data, not sRGB) and <preset>.json. Plume and flame loop.`;

export function optionsFrom(argv) {
  const [preset, ...flags] = argv;
  if (!Object.hasOwn(recipes, preset)) throw new Error(`Unknown preset: ${preset ?? '(missing)'}`);
  const o = { preset, seed: 1, cell: 128, frames: 64, out: '.work/simbake', preview: false, software: false };
  let grid;
  for (let i = 0; i < flags.length; i++) {
    const flag = flags[i];
    if (flag === '--preview' || flag === '--software') { o[flag.slice(2)] = true; continue; }
    if (!['--frames', '--cell', '--seed', '--out', '--grid'].includes(flag)) throw new Error(`Unknown option: ${flag}`);
    const value = flags[++i];
    if (!value || value.startsWith('--')) throw new Error(`${flag} needs a value`);
    if (flag === '--out') o.out = value;
    else if (flag === '--grid') grid = value;
    else {
      if (!/^\d+$/.test(value)) throw new Error(`${flag} needs a whole number`);
      o[flag.slice(2)] = Number(value);
    }
  }
  if (![128, 256].includes(o.cell)) throw new Error('--cell is 128 or 256');
  if (o.frames < 2 || o.frames > 256) throw new Error('--frames is 2 to 256');
  if (o.seed > 0xffffffff) throw new Error('--seed must fit in 32 bits');
  const side = Math.ceil(Math.sqrt(o.frames));
  const match = /^(\d+)x(\d+)$/i.exec(grid ?? `${side}x${side}`);
  if (!match) throw new Error('--grid needs columns x rows, e.g. 8x8');
  const columns = Number(match[1]), rows = Number(match[2]);
  if (columns * rows < o.frames || columns * rows > 256 || Math.max(columns, rows) * o.cell > 8192) {
    throw new Error('--grid must fit all frames, at most 256 cells and 8192 pixels per side');
  }
  return { ...o, columns, rows };
}

export function metadata({ preset, seed, cell, frames, columns, rows }) {
  const recipe = recipes[preset];
  let state = seed;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const emitters = [[0, 0, 0, 1]];
  for (let i = 0; i < 8; i++) {
    const angle = (i + random() * .86) * Math.PI / 4;
    emitters.push([Math.cos(angle), random() * 1.6 - .7, Math.sin(angle), .44 + .47 * random()]);
  }
  const loop = !recipe.burst;
  return {
    version: 1, preset, seed, grid: { columns, rows, order: 'row-major, top left' }, cell, frames, fps: frames / 2,
    loop, seam: loop ? 'smoothstep crossfade from 24 continuation steps into the first 24; endpoint excluded' : 'none',
    channels: { r: 'density (coverage)', g: 'temperature', b: 'overhead transmittance at visible matter', a: 'density (copy of R)' },
    premultiplied: false, encoding: 'linear UNORM8; no sRGB conversion',
    solver: { grid: [64, 64, 48], steps: 64, stepsPerSecond: 32, pressureIterations: 10, overlap: loop ? 24 : 0,
      ...recipe, radial: Number(preset === 'fireball' || preset === 'puff'), flatten: Number(preset === 'puff'),
      emitters, phase: random() * 6.283185, noiseSeed: state },
  };
}

/** Copy a top-down RGBA frame into the atlas without altering transparent pixels. */
export function pack(atlas, frame, index, { grid, cell }) {
  const stride = grid.columns * cell * 4;
  const start = Math.floor(index / grid.columns) * cell * stride + index % grid.columns * cell * 4;
  for (let y = 0; y < cell; y++) frame.copy(atlas, start + y * stride, y * cell * 4, (y + 1) * cell * 4);
}

async function bake(options) {
  const start = performance.now();
  const meta = metadata(options);
  const script = await bundle('tools/stage/simbake.ts', { only: [], globalName: 'sim' });
  const { page, problems, close } = await openPage({ script, software: options.software });
  const { columns, rows, cell, frames, preset, out } = options;
  const atlas = Buffer.alloc(columns * rows * cell * cell * 4);
  let preview;
  try {
    await page.evaluate(m => sim.run(m), meta);
    for (let i = 0; i < frames; i++) {
      const frame = Buffer.from(await page.evaluate(n => sim.frame(n), i), 'base64');
      if (frame.length !== cell * cell * 4) throw new Error(`Incomplete frame ${i}`);
      pack(atlas, frame, i, meta);
    }
    if (options.preview) preview = Buffer.from(await page.evaluate(() => sim.preview()), 'base64');
    if (problems.length) throw new Error(problems.join('\n'));
  } finally { await close(); }
  const png = encodePng(columns * cell, rows * cell, atlas);
  mkdirSync(out, { recursive: true });
  const base = join(out, preset);
  writeFileSync(`${base}.png`, png);
  writeFileSync(`${base}.json`, JSON.stringify(meta, null, 2) + '\n');
  if (preview) writeFileSync(`${base}.look.jpg`, preview);
  console.log(`${base}.png (${png.length} bytes, ${frames} frames, ${((performance.now() - start) / 1000).toFixed(2)}s)${preview ? `  ${base}.look.jpg` : ''}`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help')) console.log(help);
  else {
    let options;
    try { options = optionsFrom(argv); }
    catch (error) { console.error(`${error.message}\n${help}`); process.exitCode = 2; }
    if (options) await bake(options).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}
