import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT, effectFile, fileHash, partEvidence } from './lib/evidence.mjs';
import { drawnParts, readRoles, roleProblems, rolesFile } from './lib/role-record.mjs';
import { assignRoles, decideRole } from './roles.mjs';
import { withRoles } from '../core/define.ts';
import { effectIndexSource } from './lib/effects.mjs';
import { bundle } from './lib/bundle.mjs';

const id = 'impact.test';
const file = effectFile(id);
const hash = '1'.repeat(64);
const shape = (draw, flags = []) => ({ kind: ['shape'], draw: [draw], flags });

test('rules use what the layer draws and distinguish a light from an illuminated object', () => {
  const ev = { parts: {
    torch: { kind: ['shape', 'light'], draw: ['torch#body', 'light'] },
    lamp: { kind: ['light'], draw: ['light'] },
    glow: shape('basic#glow'), burst: shape('basic#burst'), circle: shape('basic#ring', ['ground']),
    lining: shape('danger#warningBand'), outline: shape('basic#disc'), rune: shape('magic#rune'),
    motes: { kind: ['sprites'], draw: ['star'] }, stones: { kind: ['sim'], draw: ['sim'] },
    mystery: shape('effect#unidentified'), removed: { kind: [], draw: [] },
  } };
  const rec = assignRoles(id, ev, ['torch', 'lamp'], hash);
  assert.deepEqual({ ...rec.roles }, {
    torch: 'physical', lamp: 'light', glow: 'light', burst: 'cue', circle: 'cue', lining: 'cue', outline: 'cue',
    rune: 'ornament', motes: 'ornament', stones: 'physical', mystery: 'physical',
  });
  assert.equal(rec.by.torch, 'object');
  assert.equal(rec.by.mystery, 'undecided');
  assert.deepEqual(rec.undecided, ['mystery']);
  assert.deepEqual(roleProblems({ ...rec, undecided: undefined }, id, file, hash), []);
  assert.match(roleProblems({ ...rec, undecided: [] }, id, file, hash)[0], /undecided/);
  assert.match(roleProblems({ ...rec, roles: { ...rec.roles, mystery: 'cue' } }, id, file, hash)[0], /provisional/);
  assert.deepEqual(roleProblems(rec, id, file, hash, drawnParts(ev)), []);
  assert.equal(decideRole('water.test', 'ripples', shape('basic#ring', ['ground']))[0], 'physical');
  assert.equal(decideRole('ambient.test', 'strings', shape('instrument#strings'), true)[0], 'physical');
  assert.equal(decideRole('light.test', 'pool', shape('lamp#pool'))[0], 'light');
});

test('mixed layers keep the event; decorative lines and four-point sparkles are not impact cues', () => {
  assert.equal(decideRole('liquid.test', 'pool', { kind: ['shape', 'light'], draw: ['stream#pool', 'light'] })[0], 'physical');
  assert.equal(decideRole('summon.test', 'column', { kind: ['shape', 'sprites'], draw: ['basic#glow', 'mote'] })[0], 'physical');
  assert.equal(decideRole('energy.test', 'runeSparks', { kind: ['sprites'], draw: ['spark'] })[0], 'physical');
  assert.equal(decideRole('aura.test', 'rings', shape('orbit#orbitRings'))[0], 'ornament');
  assert.equal(decideRole('ice.test', 'glint', shape('basic#burst'))[0], 'ornament');
});

test('reflections and sound rings are consistent across drawings without relabelling hardware or water', () => {
  for (const name of ['rimGlint', 'glint', 'glints']) {
    assert.equal(decideRole('tech.test', name, { kind: ['sprites'], draw: ['flare'] })[0], 'light');
    assert.equal(decideRole('ambient.test', name, shape('scene#edge'))[0], 'light');
    assert.equal(decideRole('ice.test', name, shape('basic#burst'))[0], 'ornament');
  }
  for (const name of ['callRing', 'syllableRings', 'clinkRing', 'toneRings', 'humRings']) {
    assert.equal(decideRole('ambient.test', name, shape('echo#echoReel'))[0], 'cue');
  }
  assert.equal(decideRole('ambient.test', 'jointRings', shape('basic#ring'))[0], 'physical');
  assert.equal(decideRole('light.lens-flare', 'rings', shape('basic#ring'))[0], 'light');
  assert.equal(decideRole('water.test', 'rippleRing', shape('basic#ring'))[0], 'physical');
});

test('the checker rejects unknown and missing names, bad roles, missing reasons, stale hashes and wrong ids', () => {
  const rec = { v: 1, id, src: { [file]: hash }, roles: { lamp: 'bright', gone: 'physical' }, by: { gone: 'object', left: 'material' } };
  const problems = roleProblems(rec, id, file, hash, ['lamp', 'dust']);
  assert.deepEqual(problems, ['lamp: invalid role bright', 'lamp: missing rule', 'gone is not a part', 'left: rule without a role', 'dust: missing role']);
  assert.match(roleProblems(rec, id, file, '0'.repeat(64))[0], /stale/);
  assert.match(roleProblems(rec, 'impact.other', file, hash)[0], /expected/);
});

test('absence is optional, malformed and stale records are not published', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'role-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'registry/roles'), { recursive: true });
  mkdirSync(join(root, 'effects/impact'), { recursive: true });
  writeFileSync(join(root, file), 'one');
  assert.deepEqual(readRoles(root, file), { missing: true, problems: [] });
  writeFileSync(join(root, rolesFile(id)), '{');
  assert.deepEqual(readRoles(root, file).problems, ['cannot read JSON']);
  const rec = assignRoles(id, { parts: { warning: shape('basic#ring') } }, [], fileHash(root, file));
  writeFileSync(join(root, rolesFile(id)), JSON.stringify(rec));
  assert.deepEqual(readRoles(root, file).roles, { warning: 'cue' });
  writeFileSync(join(root, file), 'two');
  assert.equal(readRoles(root, file).roles, undefined);
  assert.match(readRoles(root, file).problems[0], /stale/);
});

test('an index attaches typed exports once without parsing or changing their bytes or identity', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'role-index-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['registry/roles', 'effects/impact', 'core']) mkdirSync(join(root, dir), { recursive: true });
  const url = (p) => pathToFileURL(join(root, p)).href;
  const source = (p) => pathToFileURL(join(ROOT, p)).href;
  writeFileSync(join(root, 'core/define.ts'), `export { withRoles } from '${source('core/define.ts')}';`);
  const original = Buffer.from(`import { defineEffect } from '${source('core/define.ts')}';
    import probe from '${source('effects/impact/hit-spark.ts')}';
    type Inputs = string;
    const typed = defineEffect<Inputs>({ ...probe, id: 'impact.test' }); export { typed as default };`);
  writeFileSync(join(root, file), original);
  const def = (await import(url(file))).default;
  assert.equal(def.roles, undefined);
  assert.equal(effectIndexSource([file], { root }), effectIndexSource([file]));
  assert.deepEqual(readFileSync(join(root, file)), original);
  const record = assignRoles(id, { parts: { badge: shape('magic#rune') } }, [], fileHash(root, file));
  writeFileSync(join(root, rolesFile(id)), JSON.stringify(record));
  const index = effectIndexSource([file], { root });
  assert.equal(index.match(/withRoles\(e0,/g).length, 1);
  writeFileSync(join(root, 'effects/index.ts'), index);
  assert.equal((await import(url('effects/index.ts'))).EFFECTS[0], def);
  assert.deepEqual(def.roles, { badge: 'ornament' });
  assert.equal(withRoles(def, def.roles), def);
  assert.ok(Object.isFrozen(def));
  assert.deepEqual(readFileSync(join(root, file)), original);
  assert.match(effectIndexSource(['effects/impact/hit-spark.ts'], { root: ROOT }), /withRoles\(e0, .*"burst":"cue"/);
});

test('live evidence includes variant-only layers and ground flags', async () => {
  assert.ok(drawnParts(await partEvidence('weather.sea-reflections')).includes('rain'));
  assert.ok((await partEvidence('ui.selection')).parts.floorRing.flags.includes('ground'));
});

test('an effect index bundled as the entry ships only the requested modules and their roles', async () => {
  const file = effectFile('impact.hit-spark');
  const js = await bundle('effects/index.ts', { only: [file], format: 'esm' });
  const { EFFECTS } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
  assert.deepEqual(EFFECTS.map((def) => def.id), ['impact.hit-spark']);
  assert.deepEqual(EFFECTS[0].roles, readRoles(ROOT, file).roles);
});
