import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { FIELD_PATH_NAMES, decodeFieldPath } from '../core/field-paths.ts';
import { bakePath } from './pathbake.mjs';
import { DEFAULTS } from './bake.mjs';
import { describePortable } from './lib/portable-effect.mjs';
import { fieldPoints } from './lib/field.mjs';
import { seek, stage } from './lib/behave.mjs';

const probe = path => ({ id: 'impact.spray', category: 'impact', timing: 'once', duration: 2, extent: 3, params: {}, events: [],
  build(fx) { fx.field({ name: 'spray', path, count: 100000, life: 2, sprite: 'disc', size: 0.02, color: 'primary', alphaOver: 1 }); } });

test('shipped paths rebake byte for byte, reject truncation and keep the floor', () => {
  for (const name of FIELD_PATH_NAMES) {
    const { bin, json } = bakePath(name);
    const base = join(import.meta.dirname, '..', 'paths', name);
    assert.deepEqual(json, readFileSync(`${base}.json`));
    assert.deepEqual(bin, readFileSync(`${base}.bin`));
    assert.ok(bin.length + json.length < 1000000);
    assert.throws(() => decodeFieldPath(name, JSON.parse(json), bin.subarray(4)), /Invalid field path/);
    const path = decodeFieldPath(name, JSON.parse(json), bin);
    const y = i => bin[i + 1] + 256 * ((bin[i + 3] >> 2) & 3) - 512;
    for (let i = 0; i < bin.length; i += 4) assert.ok(y(i) >= 0);
    if (name === 'debris') {
      let rebounds = 0;
      for (let i = 4; i < bin.length - 4; i += 4) {
        const t = (i / 4) % path.samples;
        if (t && t + 1 < path.samples && y(i - 4) > 0 && !y(i) && y(i + 4) > 0) rebounds++;
      }
      assert.ok(rebounds > 0);
    }
  }
});

test('twelve seeds vary each baked set and the gate weights its bounded sample', () => {
  for (const name of FIELD_PATH_NAMES) {
    const def = probe(name), seen = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const item = seek(stage(def, { seed }), def, 0.81).items[0];
      assert.equal(item.path.name, name);
      const { points, count, bad } = fieldPoints(item);
      assert.equal(count, 100000); assert.equal(points.length, 1024); assert.equal(bad, 0);
      seen.add(JSON.stringify(points.slice(0, 8).map(p => [p.x, p.y])));
    }
    assert.equal(seen.size, 12);
  }
});

test('portable fields retain their named bake in the isolated layer plan', () => {
  const { data, plan } = describePortable(probe('vortex'), { ...DEFAULTS, fps: 8, cell: 96 });
  assert.equal(plan.record[0].path, 'vortex');
  assert.equal(data.layers[0].kind, 'field');
  assert.equal(data.layers[0].sheet, `${plan.name}.layer-0.json`);
});
