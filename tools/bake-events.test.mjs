import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comboEvents, loadCombo, loadDef, optionsFrom, planCombo, planSheet, sheetEvents } from './bake.mjs';

async function sheet(id, args) {
  const o = optionsFrom(args);
  const plan = planSheet(await loadDef(id), o);
  return { plan, ...sheetEvents(plan, o) };
}

test('bake: standard events are opt-in and do not replace declared or fired signals', async () => {
  const style = JSON.stringify({ speed: 2, level: 0.5 });
  const off = await sheet('projectile.bolt', { style });
  const on = await sheet('projectile.bolt', { style, 'standard-events': true });
  assert.equal(on.plan.play.intensity, 0.625);
  assert.deepEqual(off.standard, []);
  assert.deepEqual(on.fired, off.fired);
  assert.deepEqual(on.declared, off.declared);
  assert.ok(on.declared.some(e => e.name === 'hit' && e.time === 0.21));
  assert.deepEqual(on.standard.map(e => e.name), ['start', 'impact', 'peak', 'end']);
  assert.deepEqual(on.standard[1], { type: 'signal', standard: true, name: 'impact', time: 0.21 });
  assert.equal(on.standard.at(-1).time, 0.5);
});

test('bake: held sheets end after the outro, and the second verification play adds no duplicates', async () => {
  const { plan, standard } = await sheet('aura.orbit-motes', { 'standard-events': true });
  assert.equal(standard.filter(e => e.name === 'start').length, 1);
  assert.equal(standard.filter(e => e.name === 'end').length, 1);
  assert.ok(Math.abs(standard.at(-1).time - plan.timeline.length) < 1e-6);
  assert.equal(standard.filter(e => e.name === 'peak' && e.time >= plan.timeline.sections.loop.start && e.time < plan.timeline.stopAt).length, 1);
});

test('bake: a combo still advances on the original signal and gets cues for each member', async () => {
  const combo = { chain: true, steps: [{ effect: 'projectile.bolt' }, { effect: 'impact.hit-spark', after: 'hit' }] };
  const o = optionsFrom({ combo: JSON.stringify(combo), name: 'shot', 'standard-events': true });
  const plan = planCombo(await loadCombo(o.combo), o);
  const { standard, fired } = comboEvents(plan, o);
  assert.ok(fired.some(e => e.type === 'signal' && e.name === 'hit'));
  assert.deepEqual(standard.filter(e => e.name === 'start').map(e => e.time), plan.members.map(m => m.start));
  assert.equal(standard.filter(e => e.name === 'end').length, 2);
});

test('bake: non-bakeable transitions also have standard timing data', async () => {
  const { standard, plan } = await sheet('transition.iris', { 'standard-events': true });
  assert.equal(plan.bakeable, false);
  assert.ok(standard.some(e => e.name === 'covered'));
  assert.equal(standard.at(-1).time, 1.2);
});
