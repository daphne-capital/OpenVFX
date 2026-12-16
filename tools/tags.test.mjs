// Tests of tools/lib/evidence.mjs as tools/tags.mjs uses it: the rules a tags record keeps, the draw evidence, the
// objects-off check, and the seeded records.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  ROOT, bareCheck, bareGrade, loadDef, makeRecord, objectRules, partEvidence, recordProblems, splitKind, tagsFile,
} from './lib/evidence.mjs';

const ev = {
  parts: {
    kettle: { kind: ['shape'], draw: ['ambient-chores#chromeKettle'], motion: 'static' },
    haze: { kind: ['shape'], draw: ['ambient-chores#chromeKettle'], motion: 'in place' },
    lid: { kind: ['shape'], draw: ['ambient-chores#chromeKettle'], motion: 'moves (pos)' },
    lamp: { kind: ['shape'], draw: ['basic#disc'], motion: 'static' },
    dust: { kind: ['sprites'], draw: ['puff'], motion: 'moves (speed)' },
    cube: { kind: ['sim'], draw: ['sim'], motion: 'moves (simulated)' },
  },
  sameShape: [{ by: 'ambient-chores#chromeKettle', parts: ['kettle', 'haze', 'lid'] }],
};

test('object rules: matter and unknown parts dropped, doubtful parts flagged, a strong judge kept', () => {
  const r = objectRules({ objects: ['kettle', 'lid', 'lamp', 'dust', 'cube', 'nope'] }, ev, { kind: 'debris' });
  assert.deepEqual(r.objects, ['kettle', 'lid', 'lamp']);
  assert.deepEqual(r.fixes, ['dropped dust: drawn by sprites, effect matter', 'dropped cube: drawn by sim, effect matter', 'dropped nope: not a part']);
  assert.deepEqual(r.flags, ['split-shape:lid:ambient-chores#chromeKettle', 'moving-matter:lid', 'basic-shape:lamp']);
  assert.deepEqual(objectRules({ objects: ['dust'], by: 'audit:strong' }, ev).objects, ['dust']);
  assert.deepEqual(objectRules({ objects: ['kettle'] }, ev).flags, [], 'a static part split from its shape group is fine');
});

test('bare: the draw check corrects the answer', () => {
  assert.equal(bareGrade(true, { flags: [] }), 'y');
  assert.equal(bareGrade(true, { flags: ['nothing-left'] }), 'n');
  assert.equal(bareGrade(true, { flags: ['little-left'] }), 'c');
  assert.equal(bareGrade(false, { flags: ['plenty-left'] }), 'c');
  assert.equal(bareGrade(false, { flags: [] }), 'n');
  assert.equal(bareGrade('n', { flags: ['no-objects'] }), 'y');
  assert.deepEqual(splitKind('other:radial blast'), { kind: 'other', words: 'radial blast' });
  assert.deepEqual(splitKind('glow'), { kind: 'glow', words: null });
});

test('evidence of a real effect: one line per part and its same-shape group', async () => {
  const e = await partEvidence('ambient.chores');
  assert.deepEqual(Object.keys(e.parts).sort(), ['cloth', 'dust', 'gleam', 'haze', 'kettle', 'sparkle']);
  assert.match(e.parts.kettle.line, /^shape ambient-chores#chromeKettle \| static/);
  assert.match(e.parts.dust.line, /^sprites puff/);
  assert.deepEqual(e.sameShape, [{ by: 'ambient-chores#chromeKettle', parts: ['kettle', 'haze', 'gleam'] }]);
});

test('objects off: something left, nothing left', async () => {
  const def = await loadDef('ambient.chores');
  const some = await bareCheck(def, ['kettle']);
  assert.ok(some.share.weight > 0.05 && !some.flags.includes('nothing-left'));
  const all = await bareCheck(def, ['kettle', 'haze', 'gleam', 'cloth', 'dust', 'sparkle']);
  assert.ok(all.flags.includes('nothing-left'));
  assert.deepEqual((await bareCheck(def, [])).flags, ['no-objects']);
});

test('a record from an answer: rules applied, valid against the effect now', async () => {
  const { record } = await makeRecord({ id: 'ambient.chores', kind: 'sweep', kind2: 'creep', objects: ['kettle', 'cloth', 'dust'], bare: true, category: 'light', idCat: 'ambient' }, { by: 'text:test', at: 'now' });
  assert.deepEqual(record.objects, ['kettle', 'cloth']);
  assert.deepEqual(record.cats, { y: ['light'], c: ['ambient'] });
  assert.equal(record.bare, 'y');
  assert.deepEqual(recordProblems(record, { parts: ['kettle', 'haze', 'gleam', 'cloth', 'dust', 'sparkle'] }), []);
  assert.deepEqual(recordProblems({ ...record, bare: 'maybe', objects: ['pot'] }, { parts: ['kettle'] }), ['object pot is not a part', 'bare maybe is not y, c or n']);
});

test('the seeded record of an effect is current and valid', async () => {
  const rec = JSON.parse(readFileSync(join(ROOT, tagsFile('ambient.baroque')), 'utf8'));
  const e = await partEvidence('ambient.baroque');
  assert.deepEqual(recordProblems(rec, { parts: Object.keys(e.parts) }), []);
  assert.match(rec.by, /^(text|look):\S+$/, 'a seeded record names the model that made it');
});
