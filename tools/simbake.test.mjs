import test from 'node:test';
import assert from 'node:assert/strict';
import { metadata, optionsFrom, pack } from './simbake.mjs';
import { mixFrames, resample } from './stage/simbake.ts';
import { decodePng, encodePng } from './lib/sheet.mjs';

test('default sheet, automatic sizing and explicit rectangular layout', () => {
  assert.deepEqual(optionsFrom(['puff']), { preset: 'puff', frames: 64, columns: 8, rows: 8,
    cell: 128, seed: 1, preview: false, software: false, out: '.work/simbake' });
  assert.equal(optionsFrom(['plume', '--frames', '65']).columns, 9);
  assert.deepEqual(optionsFrom(['flame', '--preview', '--frames', '9', '--grid', '5x2', '--cell', '256',
    '--software', '--seed', '0', '--out', 'folder with spaces']), { preset: 'flame', frames: 9, columns: 5,
    rows: 2, seed: 0, preview: true, software: true, cell: 256, out: 'folder with spaces' });
});

test('invalid requests fail before opening a browser', () => {
  for (const bad of ['', 'toString', 'smog', 'puff --frames 0', 'puff --frames 2.5', 'puff --frames 257',
    'wisp --cell 512', 'wisp --seed 4294967296', 'wisp --seed -1', 'puff --grid 9x7', 'puff --grid 64x2 --cell 256',
    'flame --grid 8,8', 'flame --preview yes', 'flame --out --preview', 'flame --software --unknown']) {
    assert.throws(() => optionsFrom(bad.split(' ')), bad);
  }
});

test('metadata is serializable and describes the raw texture, simulation and seam', () => {
  for (const name of ['plume', 'puff', 'wisp', 'fireball', 'flame']) {
    const m = metadata(optionsFrom([name]));
    assert.deepEqual(JSON.parse(JSON.stringify(m)), m);
    assert.equal(m.preset, name);
    assert.equal(m.version, 1);
    assert.deepEqual(m.grid, { columns: 8, rows: 8, order: 'row-major, top left' });
    assert.equal(m.cell, 128);
    assert.equal(m.frames / m.fps, 2);
    assert.equal(m.loop, ['plume', 'flame'].includes(name));
    assert.equal(m.solver.overlap > 0, m.loop);
    assert.equal(m.seam !== 'none', m.loop);
    assert.equal(m.premultiplied, false);
    assert.deepEqual(Object.keys(m.channels), ['r','g','b','a']);
    assert.deepEqual(m.solver.grid, [64, 64, 48]);
    assert.equal(m.solver.emitters.length, 9);
  }
});

test('seed controls emitters, phase and turbulence independently of output options', () => {
  const plan = (...args) => metadata(optionsFrom(['fireball', ...args]));
  const a = plan('--seed', '4294967295');
  assert.equal(a.seed, 4294967295);
  assert.deepEqual(a.solver, plan('--seed', '4294967295', '--preview', '--cell', '256').solver);
  for (const key of ['phase', 'noiseSeed', 'emitters']) assert.notDeepEqual(a.solver[key], plan().solver[key]);
});

test('row-major atlas retains straight channels and leaves unused cells blank through PNG', () => {
  const atlas = Buffer.alloc(4 * 4 * 4);
  for (let i = 0; i < 3; i++) {
    const data = Buffer.from(Array.from({ length: 4 }, (_, j) => [i+1, j, 255, i+1]).flat());
    pack(atlas, data, i, { cell: 2, grid: { columns: 2 } });
  }
  const decoded = decodePng(encodePng(4, 4, atlas));
  assert.deepEqual(Buffer.from(decoded.data), atlas);
  assert.deepEqual([...atlas.subarray(24, 28)], [2, 2, 255, 2]);
  assert.deepEqual([...atlas.subarray(52, 56)], [3, 3, 255, 3]);
  assert.deepEqual([...atlas.subarray(56)], Array(8).fill(0));
});

test('six-way resampling keeps red independent of alpha and ignores uncovered light', () => {
  const a = Uint8Array.of(20, 40, 60, 200), b = Uint8Array.of(240, 20, 80, 0);
  assert.deepEqual([...mixFrames(a, b, .5, true)], [20, 40, 60, 100]);
  assert.deepEqual([...resample([a, b], 2, 0, 3, true)[1]], [20, 40, 60, 100]);
});

test('straight heat and light are coverage weighted, even at zero opacity', () => {
  const clear = Uint8Array.of(0, 0, 255, 0), bright = Uint8Array.of(200, 240, 60, 200);
  assert.deepEqual([...mixFrames(clear, bright, .5)], [100, 240, 60, 100]);
  assert.deepEqual([...mixFrames(clear, clear, .5)], [0, 0, 0, 0]);
});

test('loop crosses directly to the continuation, not a repeated end frame; bursts include both ends', () => {
  const samples = Array.from({ length: 6 }, (_, j) => Uint8Array.of(255, j*10, 0, 255));
  const heat = (overlap, count) => resample(samples, 4, overlap, count).map(pixel => pixel[1]);
  assert.deepEqual(heat(2, 4), [40, 30, 20, 30]);
  assert.deepEqual(heat(2, 8), [40, 35, 30, 25, 20, 25, 30, 35]);
  assert.deepEqual(heat(0, 3), [0, 15, 30]);
});
