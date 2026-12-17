import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT, effectFile, fileHash, partEvidence } from './lib/evidence.mjs';
import { drawnParts, readRoles, roleProblems, rolesFile } from './lib/role-record.mjs';
import { assignRoles, decideRole } from './roles.mjs';
import { withPartRoles } from './vfx.mjs';
import { effectIndexSource } from './lib/effects.mjs';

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

test('the checker rejects unknown and missing names, bad roles, missing reasons, stale hashes and wrong ids', () => {
  const rec = { v: 1, id, src: { [file]: hash }, roles: { lamp: 'bright', gone: 'physical' }, by: { gone: 'object', left: 'material' } };
  const problems = roleProblems(rec, id, file, hash, ['lamp', 'dust']);
  assert.deepEqual(problems, ['lamp: invalid role bright', 'lamp: missing rule', 'gone is not a part', 'left: rule without a role', 'dust: missing role']);
  assert.match(roleProblems(rec, id, file, '0'.repeat(64))[0], /stale/);
  assert.match(roleProblems(rec, 'impact.other', file, hash)[0], /expected/);
});

test('absence is optional, malformed and stale records are not published', (t) => {
  const base = join(ROOT, '.work', 'part-roles');
  mkdirSync(base, { recursive: true });
  const root = mkdtempSync(join(base, 'check-'));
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

test('typed exports carry the map once, while effects with no record keep their original bytes', () => {
  const original = Buffer.from('export default defineEffect<Inputs>({ id: \'impact.test\' });');
  const roles = { badge: 'ornament' };
  const annotated = withPartRoles(original, roles);
  assert.ok(annotated.toString().includes(`roles: ${JSON.stringify(roles)},`));
  assert.equal(withPartRoles(annotated, roles), annotated);
  assert.equal(withPartRoles(original, undefined), original);
  assert.match(effectIndexSource(['effects/impact/hit-spark.ts'], { root: ROOT }), /withRoles\(e0, .*"burst":"cue"/);
});

test('live evidence includes variant-only layers and ground flags', async () => {
  assert.ok(drawnParts(await partEvidence('weather.sea-reflections')).includes('rain'));
  assert.ok((await partEvidence('ui.selection')).parts.floorRing.flags.includes('ground'));
});
