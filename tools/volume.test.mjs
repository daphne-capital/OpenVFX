import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { billow } from '../shapes/matter.ts';
import { optionsFrom } from './bake.mjs';
import { describePortable, portableSchema } from './lib/portable-effect.mjs';
import { validate } from './lib/sheet.mjs';
import { main } from './vfx.mjs';

test('portable volume layers schedule a baked fallback, not a runtime grid', () => {
  const def = {
    id: 'smoke.cloud', category: 'smoke', title: 'Cloud', timing: 'once', duration: 2, extent: 4,
    use: 'A lit cloud.', find: { en: ['cloud', 'smoke'], zh: ['烟', '云'] }, events: [], params: {},
    build(fx) { fx.volume({ name: 'cloud', material: 'smoke', size: 1, fallback: billow, sequence: 'plume' }); },
  };
  const { data } = describePortable(def, optionsFrom({ portable: true, fps: 10 }));
  assert.deepEqual(validate(portableSchema, data), []);
  const [layer] = data.layers;
  assert.equal(layer.kind, 'volume');
  assert.equal(layer.shape, 'billow');
  assert.match(layer.sheet, /layer-0\.json$/);
  assert.equal(layer.reason, 'Volume: fallback shape only');
});

test('volume installation locks only requested files and rejects unknown names', async t => {
  const root = mkdtempSync(join(tmpdir(), 'vfx-volume-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  const runtime = JSON.stringify({ sets: { core: { files: [] } } });
  mkdirSync(join(root, 'files/sheets/volumes'), { recursive: true });
  writeFileSync(join(root, 'runtime.json'), runtime);
  const volumes = ['plume', 'rolling-smoke'].map(name => {
    const path = `sheets/volumes/${name}.json`, bytes = JSON.stringify({ preset: name });
    writeFileSync(join(root, 'files', path), bytes);
    return { path, bytes: bytes.length, sha256: hash(bytes) };
  });
  writeFileSync(join(root, 'index.json'), JSON.stringify({ name: 'openvfx', format: 1, runtime: { sha256: hash(runtime) }, effects: [], volumes }));
  const add = name => main(['add', '--volume', name, '--from', root, '--to', root], () => {});
  await assert.rejects(add('../plume'), /--volume expects/);
  assert.equal(await add('plume'), 0);
  const lock = JSON.parse(readFileSync(join(root, 'vfx/vfx.lock.json'), 'utf8'));
  assert.equal(lock.files[volumes[0].path].sha256, volumes[0].sha256);
  assert.equal(lock.files[volumes[1].path], undefined);
});
