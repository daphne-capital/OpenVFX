import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { SOUND_NAMES } from '../../core/types.ts';
import { expression, isHeavy } from './mix.ts';
import { RECIPES } from './recipes.ts';

describe('layered sound expression', () => {
  test('an explicit seed wins over the handle, including fractional and wide seeds', () => {
    for (const seed of [0, 0.25, 2 ** 32 + 1]) {
      const a = expression({ seed }, 0.5, 1, 0);
      const b = expression({ seed }, 0.5, 123, 0);
      assert.deepEqual(a, b);
      for (const key of ['pitch', 'gain', 'timing', 'filter'] as const) {
        assert.notEqual(a[key], expression({ seed: seed + 0.25 }, 0.5, 1, 0)[key]);
      }
      assert.notEqual(a.seed, expression({ seed }, 0.5, 1, 1).seed);
    }
    assert.notEqual(expression({}, 1, 1, 0).seed, expression({}, 1, 2, 0).seed);
  });

  test('size weights the return and sub without transposing the notes', () => {
    const small = expression({ scale: 0.25 }, 0.5, 1, 0);
    const large = expression({ scale: 2 }, 0.5, 1, 0);
    assert.ok(large.weight > small.weight && large.decay > small.decay);
    assert.equal(small.pitch, large.pitch);
    assert.deepEqual(large, expression({ scale: 100 }, 0.5, 1, 0));
    assert.deepEqual(expression({ intensity: NaN, scale: Infinity }, NaN, 0, 1), expression({}, 1, 0, 1));
  });

  test('force and theme colour the attack independently', () => {
    const a = expression({ intensity: 1 }, 0.5, 1, 0);
    const b = expression({ intensity: 2 }, 0.5, 1, 0);
    const c = expression({ intensity: 1 }, 1, 1, 0);
    assert.ok(b.edge > a.edge && c.edge > a.edge && c.filter > a.filter);
    assert.equal(a.pitch, b.pitch);
    assert.equal(a.pitch, c.pitch);
  });

  test('effect sound names resolve to recipes and ambient sounds hold like rain', () => {
    const ambient = ['hum', 'wind', 'fire', 'water'] as const;
    const cues = ['chime', 'splash', 'click', 'pickup', 'shimmer', 'tick', 'bubble', 'step', 'hiss', 'boom', 'drip'] as const;
    for (const name of [...ambient, ...cues]) {
      assert.ok(SOUND_NAMES.includes(name), name);
      assert.equal(typeof RECIPES[name].build, 'function', name);
    }
    for (const name of ambient) {
      const { hold, len } = RECIPES[name];
      assert.ok(hold !== undefined && hold > 0 && hold < len, name);
    }
  });

  test('only the heavy impact family ducks loops; every name still has a loop form', () => {
    assert.deepEqual(SOUND_NAMES.filter(isHeavy), ['heavy', 'explosion', 'thunder']);
    for (const name of SOUND_NAMES) {
      const r = RECIPES[name];
      assert.ok(r.len > 0 && r.level > 0);
      assert.notEqual(r.every === undefined, r.hold === undefined);
    }
  });
});
