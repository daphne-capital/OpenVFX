import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VOLUME_SHEETS } from '../core/volume.ts';
import { decodeVolume, skyField } from '../render/three/volume-cache.ts';
import { createVfx } from '../core/player.ts';
import { cinematic } from '../themes/cinematic.ts';
import { billow } from '../shapes/matter.ts';
import { optionsFrom } from './bake.mjs';
import { describePortable, portableSchema } from './lib/portable-effect.mjs';
import { validate } from './lib/sheet.mjs';
import { main } from './vfx.mjs';

test('volume sky sweep casts down and right without bleeding into neighbouring frames', () => {
  const frame = 32 * 32 * 24, pixels = new Uint8Array(frame * 2);
  const at = (x, y, z) => (z * 32 + y) * 32 + x;
  pixels[at(15, 30, 10)] = 255;
  pixels[at(31, 30, 1)] = 255;
  const sky = skyField(pixels);
  assert.equal(sky[at(15, 30, 10)], 255);
  assert.ok(sky[at(15, 29, 10)] < sky[at(16, 29, 10)]);
  assert.ok(sky[at(16, 29, 10)] < 255);
  assert.ok(sky[at(15, 29, 11)] < 255);
  assert.equal(sky[at(14, 29, 10)], 255);
  assert.equal(sky[at(0, 29, 2)], 255);
  assert.ok(sky.subarray(frame).every(v => v === 255));
});

test('shipped densities cover the matter inventory and match sheet playback', async () => {
  const directory = join(import.meta.dirname, '../sheets');
  assert.deepEqual(readdirSync(join(directory, 'volumes')).sort(), VOLUME_SHEETS.map(n => n + '.json').sort());
  for (const name of VOLUME_SHEETS) {
    const sheet = JSON.parse(readFileSync(join(directory, name + '.json'), 'utf8'));
    const bytes = readFileSync(join(directory, 'volumes', name + '.json'));
    assert.ok(bytes.length <= 175000, name);
    const data = JSON.parse(bytes);
    assert.equal(data.preset, name);
    assert.equal(data.seed, sheet.seed);
    const { frames, loop, pixels } = await decodeVolume(data);
    assert.equal(loop, sheet.loop);
    assert.equal(frames, name === 'rolling-smoke' ? 24 : sheet.frames);
    assert.ok(pixels.some(x => x > 0), name);
    if (!loop) {
      assert.ok(!pixels.subarray(0, 24576).some(Boolean), name);
      assert.ok(!pixels.subarray(-24576).some(Boolean), name);
    }
  }
});

test('only upright sheet layers in the block effects consume Best volume slots', async () => {
  const shapes = Object.fromEntries(VOLUME_SHEETS.map(volumeSequence => [volumeSequence, {
    image: { width: 256, height: 256 }, grid: { columns: 2, rows: 2 }, frames: 4, matter: true, volumeSequence,
  }]));
  const burst = ['fireball', 'puff', 'puff', 'puff', 'rolling-smoke'];
  for (const [id, sequences] of Object.entries({
    'explosion.energy-blast': [], 'explosion.shockwave': [], 'explosion.time-bomb': burst,
    'fire.crust-blister-burst': burst, 'fire.ignite': [], 'lightning.chain': [], 'lightning.floor-flash': [],
    'smoke.orange-backlit-cloud': ['puff', 'puff', 'puff', 'puff', 'rolling-smoke'],
  })) {
    const { default: def } = await import('../effects/' + id.replace('.', '/') + '.ts');
    const fx = createVfx({ effects: [def], theme: cinematic, unit: 1, budget: { volumes: 16 } });
    fx.play(def, { shapes, seed: 127 });
    let peak = [];
    for (let i = 1; i < 80; i++) {
      fx.setTime(def.duration * i / 80);
      const items = fx.frame(undefined, false, { volumes: true }).items.filter(item => item.kind === 'volume');
      if (items.length > peak.length) peak = items.map(item => item.sequence).sort();
    }
    assert.deepEqual(peak, sequences, id);
  }
});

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
  const volumes = ['plume', 'rolling-smoke', 'dust-ring'].map(name => {
    const path = `sheets/volumes/${name}.json`, bytes = JSON.stringify({ preset: name });
    writeFileSync(join(root, 'files', path), bytes);
    return { path, bytes: bytes.length, sha256: hash(bytes) };
  });
  writeFileSync(join(root, 'index.json'), JSON.stringify({ name: 'openvfx', format: 1, runtime: { sha256: hash(runtime) }, effects: [], volumes }));
  const add = name => main(['add', '--volume', name, '--from', root, '--to', root], () => {});
  await assert.rejects(add('../plume'), /--volume expects/);
  assert.equal(await add('plume'), 0);
  assert.equal(await add('dust-ring'), 0);
  const lock = JSON.parse(readFileSync(join(root, 'vfx/vfx.lock.json'), 'utf8'));
  assert.equal(lock.files[volumes[0].path].sha256, volumes[0].sha256);
  assert.equal(lock.files[volumes[1].path], undefined);
  assert.equal(lock.files[volumes[2].path].sha256, volumes[2].sha256);
});
