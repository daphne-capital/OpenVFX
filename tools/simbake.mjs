#!/usr/bin/env node
// Offline volume baker. Keep data out of canvas colour management and alpha conversions.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { encodePng } from './lib/sheet.mjs';
import { LIGHT_CELL } from './stage/simbake-light.ts';
import { shipped } from './lib/simbake-presets.mjs';

// Distances in voxels, velocities in voxels/step, decay factors per step.
const recipes = {
  fireball: { y: 21, radius: 8.3, speed: 1.88, rise: .91, buoyancy: .087, curl: .4, cooling: .939, retention: .977, opacity: .34, heat: 2.1, burst: 8, drag: .96, warmup: 0, lift: 0, bend: 0 },
  plume: { y: 7, radius: 5.2, speed: .57, rise: 1.61, buoyancy: .069, curl: .45, cooling: .962, retention: .984, opacity: .33, heat: .17, burst: 0, drag: .982, warmup: 77, lift: .044, bend: .102 },
  puff: { y: 20, radius: 7, speed: 2.27, rise: .35, buoyancy: .018, curl: .43, cooling: .94, retention: .968, opacity: .39, heat: .15, burst: 7, drag: .949, warmup: 0, lift: 0, bend: 0 },
  flame: { y: 8, radius: 7.5, speed: .68, rise: 1.86, buoyancy: .089, curl: .47, cooling: .959, retention: .916, opacity: .39, heat: 1.97, burst: 0, drag: .983, warmup: 51, lift: .047, bend: .12 },
  wisp: { y: 7, radius: 2.5, speed: .06, rise: 2.25, buoyancy: .068, curl: .37, cooling: .969, retention: .985, opacity: .54, heat: .18, burst: 38, drag: .994, warmup: 0, lift: .083, bend: .19 },
  'rolling-smoke': { y: 23, radius: 8.6, speed: 1.7, rise: .48, buoyancy: .053, curl: .59, cooling: .94, retention: .982, opacity: .61, heat: .17, burst: 9, drag: .952, warmup: 0, lift: 0, bend: 0, radial: 1 },
  dust: { y: 13, radius: 6.8, speed: 2.76, rise: .96, buoyancy: -.056, curl: .29, cooling: .956, retention: .956, opacity: .34, heat: .36, burst: 6, drag: .94, warmup: 0, lift: 0, bend: 0, radial: 1, flatten: 1 },
  steam: { y: 6, radius: 3.8, speed: .24, rise: 2.14, buoyancy: .08, curl: .37, cooling: .94, retention: .965, opacity: .32, heat: .13, burst: 0, drag: .99, warmup: 58, lift: .088, bend: .21 },
  energy: { y: 9, radius: 2.9, speed: .25, rise: 1.84, buoyancy: .055, curl: .53, cooling: .988, retention: .972, opacity: .6, heat: 1.76, burst: 0, drag: .988, warmup: 60, lift: .09, bend: .36 },
  ember: { y: 20, radius: 5.5, speed: .87, rise: .79, buoyancy: .07, curl: .6, cooling: .942, retention: .854, opacity: .53, heat: 2.64, burst: 0, drag: .97, warmup: 38, lift: .027, bend: .12 },
  crown: { model: 'splash', jets: 17, gravity: 1.46, spread: .34 },
  droplets: { model: 'splash', jets: 58, gravity: 1.3, spread: .48 },
  'dust-ring': { model: 'front', jets: 100, drag: 2.5, spread: .38 },
  shock: { model: 'front', jets: 140, drag: 1.8, spread: .45 },
};

const help = `Usage: node tools/simbake.mjs <${Object.keys(recipes).join('|')}> [options]
  node tools/simbake.mjs --ship|--verify [--out sheets] [--preview]
  Rebuild or byte-compare the shipped pairs and lighting, one at a time. Previews go to .preview/sheets/.
  --seed 1          unsigned 32-bit seed
  --frames 64       2..256 samples of the same simulation
  --cell 128        128 or 256 pixels
  --grid 8x8        columns x rows (auto square if omitted)
  --out dir         default .work/simbake
  --preview         also write a two-background .look.jpg
  --sixway          also bake <preset>.six.png (included in --ship and --verify)
  --software        force software WebGL2
Writes <preset>.png (linear data, not sRGB) and <preset>.json. See docs/FLIPBOOKS.md for playback.`;

export function optionsFrom(argv) {
  const [preset, ...flags] = argv;
  if (!Object.hasOwn(recipes, preset)) throw new Error(`Unknown preset: ${preset ?? '(missing)'}`);
  const o = { preset, seed: 1, cell: 128, frames: 64, out: '.work/simbake', preview: false, software: false };
  let grid;
  for (let i = 0; i < flags.length; i++) {
    const flag = flags[i];
    if (flag === '--preview' || flag === '--software' || flag === '--sixway') { o[flag.slice(2)] = true; continue; }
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
  const loop = recipe.burst === 0;
  return {
    version: 1, preset, seed, grid: { columns, rows, order: 'row-major, top left' }, cell, frames, fps: frames / 2,
    loop, seam: loop ? 'smoothstep crossfade from 24 continuation steps into the first 24; endpoint excluded' : 'none',
    channels: { r: 'density (coverage)', g: 'temperature', b: 'overhead transmittance at visible matter', a: 'density (copy of R)' },
    premultiplied: false, encoding: 'linear UNORM8; no sRGB conversion',
    solver: recipe.model ? { ...recipe, steps: frames, overlap: 0, noiseSeed: seed } : {
      grid: [64, 64, 48], steps: 64, stepsPerSecond: 32, pressureIterations: 10, overlap: loop ? 24 : 0,
      radial: Number(preset === 'fireball' || preset === 'puff'), flatten: Number(preset === 'puff'), ...recipe,
      emitters, phase: random() * 6.283185, noiseSeed: state },
  };
}

/** Copy a top-down RGBA frame into the atlas without altering transparent pixels. */
export function pack(atlas, frame, index, { grid, cell }) {
  const stride = grid.columns * cell * 4;
  const start = Math.floor(index / grid.columns) * cell * stride + index % grid.columns * cell * 4;
  for (let y = 0; y < cell; y++) frame.copy(atlas, start + y * stride, y * cell * 4, (y + 1) * cell * 4);
}

export async function bake(options, meta = metadata(options)) {
  const script = await bundle('tools/stage/simbake.ts', { only: [], globalName: 'sim' });
  const { page, problems, close } = await openPage({ script, software: options.software });
  const { columns, rows, cell, frames } = options;
  const atlas = Buffer.alloc(columns * rows * cell * cell * 4);
  const lighting = options.sixway && Buffer.alloc(columns * rows * 2 * LIGHT_CELL ** 2 * 4);
  let preview;
  try {
    await page.evaluate(([m, lit]) => sim.run(m, lit), [meta, !!lighting]);
    for (let i = 0; i < frames; i++) {
      const frame = Buffer.from(await page.evaluate(n => sim.frame(n), i), 'base64');
      if (frame.length !== cell * cell * 4) throw new Error(`Incomplete frame ${i}`);
      pack(atlas, frame, i, meta);
      if (lighting) for (const side of [0, 1]) {
        const panel = Buffer.from(await page.evaluate(([n, s]) => sim.frame(n, s), [i, side]), 'base64');
        if (panel.length !== LIGHT_CELL ** 2 * 4) throw new Error('Incomplete lighting panel');
        pack(lighting, panel, i + side * columns * rows, { grid: meta.grid, cell: LIGHT_CELL });
      }
    }
    if (options.preview) preview = Buffer.from(await page.evaluate(() => sim.preview()), 'base64');
    if (problems.length) throw new Error(problems.join('\n'));
  } finally { await close(); }
  const png = encodePng(columns * cell, rows * cell, atlas);
  const six = lighting && encodePng(columns * LIGHT_CELL, 2 * rows * LIGHT_CELL, lighting);
  return { png, six, json: Buffer.from(JSON.stringify(meta, null, 2) + '\n'), preview };
}

export function shippingOptions(preset) {
  return optionsFrom([preset, '--frames', String(shipped[preset]), '--software', '--sixway', '--out', 'sheets']);
}

async function writeOrVerify(options, mode, remaining) {
  const start = performance.now();
  const { preset, frames, out } = options;
  const { png, six, json, preview } = await bake(options);
  const bytes = png.length + json.length;
  if (mode && (bytes > 400000 || bytes + (six?.length ?? 0) > remaining)) throw new Error(`${preset}: ${bytes} bytes + ${six?.length ?? 0} lighting bytes exceeds the shipping budget`);
  const base = join(out, preset);
  if (mode !== '--verify') mkdirSync(out, { recursive: true });
  for (const [ext, data] of Object.entries({ png, json, ...(six && { 'six.png': six }) })) {
    const file = `${base}.${ext}`;
    if (mode !== '--verify') writeFileSync(file, data);
    else if (!data.equals(readFileSync(file))) throw new Error(`Re-bake differs: ${file}`);
  }
  if (preview) {
    const directory = mode ? '.preview/sheets' : out;
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, `${preset}.look.jpg`), preview);
  }
  console.log(`${base}.png (${png.length} bytes, ${bytes} with JSON, ${frames} frames, ${((performance.now() - start) / 1000).toFixed(2)}s)${preview ? `  ${mode ? '.preview/sheets/' + preset : base}.look.jpg` : ''}`);
  if (six) console.log(`${base}.six.png (${six.length} bytes)`);
  return bytes + (six?.length ?? 0);
}

async function batch([mode, ...args]) {
  let out = 'sheets', preview = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--preview') preview = true;
    else if (args[i] === '--out' && args[i+1] && !args[i+1].startsWith('--')) out = args[++i];
    else throw new Error(`Invalid ${mode} argument: ${args[i]}`);
  }
  let total = 0;
  for (const preset of Object.keys(shipped)) {
    total += await writeOrVerify({ ...shippingOptions(preset), out, preview }, mode, 6000000 - total);
  }
  console.log(`${mode === '--verify' ? 'Verified' : 'Wrote'} ${Object.keys(shipped).length} pairs with lighting, ${total} bytes`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help')) console.log(help);
  else if (['--ship', '--verify'].includes(argv[0])) await batch(argv).catch(error => { console.error(error.message); process.exitCode = 1; });
  else {
    let options;
    try { options = optionsFrom(argv); }
    catch (error) { console.error(`${error.message}\n${help}`); process.exitCode = 2; }
    if (options) await writeOrVerify(options).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}
