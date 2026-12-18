// The gate's `seeds` check (tools/lib/seeds.mjs): what an effect draws must depend on its seed, so that two plays of
// it in a game are not the same picture.
// Run: node --test tools/lib/seeds.test.mjs
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { defineEffect } from '../../core/index.ts';
import { SEEDS, seedCount } from './seeds.mjs';

const probe = (build, over = {}) => defineEffect({
  id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these tests.',
  find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing: 'once', duration: 1,
  extent: 2, params: {}, build, ...over,
});

describe('seeds: the seed must reach the drawing', () => {
  test('an effect that draws nothing from fx.rand is the same frame for every seed', () => {
    const fixed = probe((fx) => {
      fx.ribbon({ name: 'line', dur: 1, color: 'primary', path: (s) => [s * 2 - 1, 0], width: () => 0.1 });
    });
    assert.equal(seedCount(fixed), 1);
  });

  test('one value from fx.rand is enough', () => {
    const varied = probe((fx) => {
      const lift = fx.rand.range(-0.2, 0.2);
      fx.ribbon({ name: 'line', dur: 1, color: 'primary', path: (s) => [s * 2 - 1, lift], width: () => 0.1 });
    });
    assert.equal(seedCount(varied), SEEDS);
  });

  test('a variation that shows only late in the play is found by scanning the frames', () => {
    // Nothing differs at 0.3 of the run, the usual sample: the seeded part is drawn only in the last quarter.
    const late = probe((fx) => {
      const lift = fx.rand.range(-0.2, 0.2);
      fx.ribbon({ name: 'line', dur: 1, color: 'primary', path: (s) => [s * 2 - 1, 0], width: () => 0.1 });
      fx.ribbon({ name: 'tail', at: 0.75, dur: 0.25, color: 'accent', path: (s) => [s * 2 - 1, lift], width: () => 0.1 });
    });
    assert.equal(seedCount(late), SEEDS);
  });

  test('a looping effect is judged over its standard run', () => {
    const loop = probe((fx) => {
      const phase = fx.rand.range(0, 6.28);
      fx.ribbon({ name: 'wave', dur: 1, color: 'primary', path: (s, u) => [s * 2 - 1, 0.3 * Math.sin(phase + u * 6.28)], width: () => 0.1 });
    }, { timing: 'loop', release: 0.5 });
    assert.equal(seedCount(loop), SEEDS);
  });
});
