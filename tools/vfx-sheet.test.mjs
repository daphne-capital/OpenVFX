import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from './vfx.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('add checks a local pair before writing, locks both files and verifies binary changes', async t => {
  const root = mkdtempSync(join(tmpdir(), 'vfx-sheet-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'files'));
  const runtime = JSON.stringify({ sets: { core: { files: [] } } });
  writeFileSync(join(root, 'runtime.json'), runtime);
  writeFileSync(join(root, 'index.json'), JSON.stringify({ name: 'openvfx', format: 1, runtime: { sha256: hash(runtime) }, effects: [] }));
  const metadata = JSON.stringify({ preset: 'fireball', grid: { columns: 8, rows: 8 } });
  const json = join(root, 'fireball.json');
  writeFileSync(json, metadata);
  const add = () => main(['add', '--sheet', json, '--from', root, '--to', root], () => {});
  await assert.rejects(add(), /Missing sheet file/);
  const bytes = Buffer.from([137, 80, 78, 71, 0, 255]);
  writeFileSync(join(root, 'fireball.png'), bytes);
  assert.equal(await add(), 0);
  const lock = JSON.parse(readFileSync(join(root, 'vfx/vfx.lock.json'), 'utf8'));
  assert.equal(lock.files['sheets/fireball.png'].sha256, hash(bytes));
  assert.equal(lock.files['sheets/fireball.json'].sha256, hash(metadata));
  const verify = () => main(['verify', '--to', root], () => {});
  assert.equal(await verify(), 0);
  writeFileSync(join(root, 'vfx/sheets/fireball.png'), 'changed');
  assert.notEqual(await verify(), 0);
});

test('named sheets check both hashes before writing and copy only the requested pair', async t => {
  const root = mkdtempSync(join(tmpdir(), 'vfx-named-sheet-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const assets = join(root, 'files', 'sheets');
  mkdirSync(assets, { recursive: true });
  const runtime = JSON.stringify({ sets: { core: { files: [] } } });
  writeFileSync(join(root, 'runtime.json'), runtime);
  const sheets = [];
  for (const preset of ['rolling-smoke', 'flame']) for (const ext of ['json', 'png', 'six.png']) {
    const file = `${preset}.${ext}`;
    const bytes = Buffer.from(ext === 'json' ? JSON.stringify({ preset }) : [137, 80, 78, 71, 0, 255]);
    sheets.push({ path: `sheets/${file}`, bytes: bytes.length, sha256: hash(bytes) });
    // No flame files on disk: installing the other preset must never read these.
    if (preset !== 'flame') writeFileSync(join(assets, file), bytes);
  }
  writeFileSync(join(root, 'index.json'), JSON.stringify({ name: 'openvfx', format: 1, runtime: { sha256: hash(runtime) }, effects: [], sheets }));
  const add = name => main(['add', '--sheet', name, '--from', root, '--to', root], () => {});
  const png = join(assets, 'rolling-smoke.png'), clean = readFileSync(png);
  writeFileSync(png, 'broken');
  await assert.rejects(add('rolling-smoke'), /Checksum mismatch/);
  assert.equal(existsSync(join(root, 'vfx')), false);
  await assert.rejects(add('unknown'), /No shipped sheet/);
  writeFileSync(png, clean);
  assert.equal(await add('rolling-smoke'), 0);
  assert.deepEqual(readdirSync(join(root, 'vfx', 'sheets')).sort(), ['rolling-smoke.json', 'rolling-smoke.png']);
  const lit = () => main(['add', '--sheet', 'rolling-smoke', '--sixway', '--from', root, '--to', root], () => {});
  const six = join(assets, 'rolling-smoke.six.png');
  writeFileSync(six, 'broken');
  await assert.rejects(lit(), /Checksum mismatch/);
  assert.equal(existsSync(join(root, 'vfx', 'sheets', 'rolling-smoke.six.png')), false);
  writeFileSync(six, clean);
  assert.equal(await lit(), 0);
  assert.deepEqual(readFileSync(join(root, 'vfx', 'sheets', 'rolling-smoke.six.png')), clean);
  assert.equal(await main(['verify', '--to', root], () => {}), 0);
});

test('field paths install just the named pair and reject unknown names and bad hashes', async t => {
  const root = mkdtempSync(join(tmpdir(), 'vfx-path-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'files', 'paths');
  mkdirSync(dir, { recursive: true });
  const runtime = JSON.stringify({ sets: { core: { files: [] } } });
  writeFileSync(join(root, 'runtime.json'), runtime);
  const fieldPaths = ['debris.json', 'debris.bin', 'extra.bin'].map(file => {
    const bytes = Buffer.from(file);
    writeFileSync(join(dir, file), bytes);
    return { path: `paths/${file}`, sha256: hash(bytes), bytes: bytes.length };
  });
  writeFileSync(join(root, 'index.json'), JSON.stringify({ name: 'openvfx', format: 1, runtime: { sha256: hash(runtime) }, effects: [], fieldPaths }));
  const add = name => main(['add', '--path', name, '--to', root, '--from', root], () => {});
  await assert.rejects(add('extra'), /No shipped field path/);
  writeFileSync(join(dir, 'debris.bin'), 'broken');
  await assert.rejects(add('debris'), /Checksum mismatch/);
  assert.equal(existsSync(join(root, 'vfx')), false);
  writeFileSync(join(dir, 'debris.bin'), 'debris.bin');
  assert.equal(await add('debris'), 0);
  assert.deepEqual(readdirSync(join(root, 'vfx', 'paths')).sort(), ['debris.bin', 'debris.json']);
  assert.equal(await main(['verify', '--to', root], () => {}), 0);
});
