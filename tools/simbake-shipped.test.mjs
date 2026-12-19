import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bake, metadata, shippingOptions } from './simbake.mjs';
import { shipped } from './lib/simbake-presets.mjs';
import { decodePng } from './lib/sheet.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const directory = join(root, 'sheets');
const names = Object.keys(shipped);

test('shipped pairs match their plans, dimensions, channels and budgets', () => {
  // The folder holds the sheet pairs, their lighting companions and the volumes folder (tools/volume-bake.mjs).
  assert.deepEqual(readdirSync(directory).sort(), [...names.flatMap(n => [n + '.png', n + '.json', n + '.six.png']), 'volumes'].sort());
  let total = 0;
  for (const name of names) {
    const json = readFileSync(join(directory, name + '.json'));
    const png = readFileSync(join(directory, name + '.png'));
    const plan = JSON.parse(json);
    assert.deepEqual(plan, metadata(shippingOptions(name)), name);
    const { width, height, data } = decodePng(png);
    assert.equal(width, plan.cell * plan.grid.columns, name);
    assert.equal(height, plan.cell * plan.grid.rows, name);
    for (let i = 0; i < data.length; i += 4) if (data[i] !== data[i+3]) assert.fail(`${name}: density differs at ${i}`);
    assert.ok(json.length + png.length <= 400000, name);
    total += json.length + png.length;
  }
  assert.ok(total <= 6000000);
});

test('six-way panels share the frame grid, coverage and release cap', () => {
  let total = 0;
  for (const name of names) {
    const { grid } = metadata(shippingOptions(name));
    const bytes = readFileSync(join(directory, name + '.six.png'));
    total += bytes.length + readFileSync(join(directory, name + '.png')).length + readFileSync(join(directory, name + '.json')).length;
    const { width, height, data } = decodePng(bytes);
    assert.equal(width, 64*grid.columns);
    assert.equal(height, 128*grid.rows);
    const half = data.length / 2;
    const distinct = [false, false, false];
    for (let i = 0; i < half; i += 4) {
      if (data[i+3] !== data[i+half+3]) assert.fail(name + ' mismatched coverage');
      for (let c = 0; c < 3; c++) if (data[i+3] && data[i+c] !== data[i+half+c]) distinct[c] = true;
    }
    assert.ok(distinct.every(Boolean), name);
  }
  assert.ok(total <= 6000000);
});

test('bursts have empty ends and loop joins move like ordinary consecutive frames', () => {
  for (const name of names) {
    const { grid, cell, frames, loop } = metadata(shippingOptions(name));
    const { width, data } = decodePng(readFileSync(join(directory, name + '.png')));
    const offset = i => 4 * cell * (Math.floor(i / grid.columns) * width + i % grid.columns);
    const changes = [], mass = [];
    for (let i = 0; i < frames; i++) {
      const start = offset(i), next = offset((i + 1) % frames);
      let delta = 0, coverage = 0;
      for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
        const j = start + 4*(y*width + x), k = next + 4*(y*width + x);
        const a = data[j], b = data[k];
        coverage += a;
        delta += Math.abs(a - b);
        // The player blends heat and light by coverage.
        for (const c of [1, 2]) delta += Math.abs(a*data[j+c] - b*data[k+c]) / 255;
      }
      mass.push(coverage);
      changes.push(delta);
    }
    assert.ok(Math.max(...mass) > 0, name);
    if (loop) {
      const seam = changes.pop(), mean = changes.reduce((a, b) => a + b) / changes.length;
      assert.ok(seam > 0 && seam <= 1.5 * mean, `${name}: seam ${seam}, mean ${mean}`);
    } else assert.deepEqual([mass[0], mass.at(-1)], [0, 0], name);
  }
});

test('each recipe bakes the same tiny PNG and JSON twice', async () => {
  for (const preset of names) {
    const options = { ...shippingOptions(preset), cell: 24, frames: 4, columns: 2, rows: 2 };
    const plan = metadata(options);
    if (!plan.solver.model) Object.assign(plan.solver, {
      grid: [32, 32, 16], y: 10, steps: 5, warmup: 2, pressureIterations: 2, overlap: plan.loop ? 2 : 0,
    });
    const a = await bake(options, plan);
    const b = await bake(options, plan);
    assert.deepEqual(a, b, preset);
    assert.ok(decodePng(a.png).data.some(Boolean), preset);
  }
});

test('--verify rejects an altered file without replacing it', t => {
  const scratch = join(root, '.work', 'sheets');
  mkdirSync(scratch, { recursive: true });
  const out = mkdtempSync(join(scratch, 'verify-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const file = names[0] + '.png';
  const bytes = readFileSync(join(directory, file));
  bytes[bytes.length - 1] ^= 1;
  writeFileSync(join(out, file), bytes);
  const result = spawnSync(process.execPath, ['tools/simbake.mjs', '--verify', '--out', out], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Re-bake differs:/);
  assert.ok(result.stderr.includes(file));
  assert.deepEqual(readFileSync(join(out, file)), bytes);
});
