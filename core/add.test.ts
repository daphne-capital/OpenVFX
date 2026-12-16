// vfx.add(): effects installed after the player was made play by id, answer game events, can be combo steps, and are
// warmed by the hosts. Adding is idempotent, so a page that loads the same effect twice is safe.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { EFFECTS } from '../effects/index.ts';
import { neon } from '../themes/index.ts';
import { warmAdded } from '../hosts/lib/warm.ts';
import { createVfx } from './player.ts';
import type { EffectDef } from './types.ts';

const blast = EFFECTS.find((e) => e.id === 'explosion.blast') as EffectDef;
const coin = EFFECTS.find((e) => e.id === 'pickup.coin') as EffectDef;

function player(extra: Record<string, unknown> = {}) {
  const warnings: string[] = [];
  const vfx = createVfx({ theme: neon, effects: [], on: { warn: (m) => warnings.push(m) }, ...extra });
  return { vfx, warnings };
}

describe('vfx.add', () => {
  test('the fixture effects exist', () => {
    assert.ok(blast && coin, 'explosion.blast and pickup.coin are in effects/');
  });

  test('an effect added later plays by id and draws', () => {
    const { vfx, warnings } = player();
    assert.equal(vfx.has('explosion.blast'), false);
    assert.equal(vfx.play('explosion.blast').alive, false, 'unknown before add');
    assert.equal(warnings.length, 1);
    assert.deepEqual(vfx.add([blast]), [blast]);
    assert.equal(vfx.has('explosion.blast'), true);
    const h = vfx.play('explosion.blast', { x: 0, y: 0 });
    assert.equal(h.alive, true);
    vfx.update(0.2);
    const f = vfx.frame();
    assert.ok(f.markCount + f.vertCount + f.items.length > 0, 'it draws');
    assert.ok(vfx.options.effects.includes(blast), 'options.effects lists it');
  });

  test('adding the same effect twice is safe; a different definition under a taken id is refused with a warning', () => {
    const { vfx, warnings } = player();
    assert.deepEqual(vfx.add(blast), [blast], 'one definition, not in a list');
    assert.deepEqual(vfx.add([blast, blast]), []);
    assert.equal(warnings.length, 0);
    const impostor = { ...blast } as EffectDef;
    assert.deepEqual(vfx.add([impostor]), []);
    assert.equal(warnings.length, 1);
    assert.equal(vfx.options.effects.length, 1);
  });

  test('what is not a definition is skipped with a warning', () => {
    const { vfx, warnings } = player();
    assert.deepEqual(vfx.add([null as unknown as EffectDef, { id: 'x' } as unknown as EffectDef, coin]), [coin]);
    assert.equal(warnings.length, 2);
  });

  test('an added effect answers its game events, after effects given at creation', () => {
    const { vfx } = player();
    assert.equal(vfx.cue('pickup.coin').alive, false);
    vfx.add(coin);
    assert.equal(vfx.cue('pickup.coin').alive, true);
    const other = { ...blast, id: 'explosion.other', events: ['pickup.coin'] } as EffectDef;
    vfx.add(other);
    vfx.clear();
    vfx.cue('pickup.coin');
    vfx.update(0.05);
    assert.equal(vfx.active, 1);
  });

  test('a combo can name an effect that is added later', () => {
    const { vfx, warnings } = player({ combos: { boom: { steps: [{ effect: 'explosion.blast' }, { effect: 'pickup.coin' }] } } });
    vfx.play('boom');
    vfx.update(0.05);
    assert.equal(vfx.active, 0, 'nothing to play yet');
    warnings.length = 0;
    vfx.add([blast, coin]);
    vfx.play('boom');
    vfx.update(0.05);
    assert.equal(vfx.active, 2);
    assert.deepEqual(warnings, []);
  });

  test('warmAdded hands only new definitions to the warm-up', () => {
    const warmed: string[][] = [];
    const vfx = warmAdded(createVfx({ theme: neon, effects: [blast] }), (added) => warmed.push(added.map((d) => d.id)));
    vfx.add([blast]);
    vfx.add([coin, blast]);
    vfx.add(coin);
    assert.deepEqual(warmed, [['pickup.coin']]);
    assert.equal(vfx.play('pickup.coin').alive, true);
  });

  test('a warm-up that throws or rejects does not break add', async () => {
    const a = warmAdded(createVfx({ theme: neon, effects: [] }), () => { throw new Error('lost'); });
    assert.deepEqual(a.add(blast), [blast]);
    const b = warmAdded(createVfx({ theme: neon, effects: [] }), () => Promise.reject(new Error('lost')));
    assert.deepEqual(b.add(blast), [blast]);
    await new Promise((r) => setTimeout(r, 0));
  });
});
