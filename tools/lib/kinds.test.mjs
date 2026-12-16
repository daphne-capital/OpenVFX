// The kinds (kinds/<kind>.json and tools/lib/kinds.mjs), quality() (tools/lib/records.mjs), the registry's keyword
// fields and alias table (tools/lib/registry.mjs) and the gate's keyword checks (tools/check.mjs), run on copies of the
// gate's clean fixture with the fields added. No browser.
//   node --test tools/lib/kinds.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { discsWithCentreDot, keywordChecks, kindIds, kindProblems, readKinds } from './kinds.mjs';
import { GATE_VERSION, QUALITY, quality, readTags } from './records.mjs';
import { aliasTable, keywordFields } from './registry.mjs';
import { pathToFileURL } from 'node:url';
import { ROOT } from './effects.mjs';
import { readFixture } from './test-kit.mjs';

const kind = (over = {}) => ({
  v: 1, id: 'glow', title: 'Soft glow pool', about: 'A radial light.', draws: 'a radial light', words: ['glow'],
  params: { radius: 'how far it reaches' }, modes: ['breathing'], lead: 'light.lamp', not: [], ...over,
});

describe('kinds', () => {
  test('the repository has the 42 measured kinds, each well formed, with a lead that is a real effect id or null', () => {
    const kinds = readKinds();
    assert.equal(kinds.size, 42);
    assert.ok(kinds.has('glow') && kinds.has('vapour') && kinds.has('flame'));
    assert.ok(!kinds.has('other'), 'the one-offs are not a kind');
    for (const k of kinds.values()) assert.deepEqual(kindProblems(k, k.id), [], k.id);
    assert.deepEqual(kindIds(), [...kinds.keys()]);
  });

  test('kindProblems names each mistake; readKinds refuses a broken file instead of skipping it', () => {
    assert.deepEqual(kindProblems(kind(), 'glow'), []);
    assert.ok(kindProblems(kind({ id: 'Glow' }), 'Glow').some((p) => p.includes('"id"')));
    assert.ok(kindProblems(kind(), 'rings').some((p) => p.includes('file name')));
    assert.ok(kindProblems(kind({ params: { 'pulse rate': 'x' } })).some((p) => p.includes('camelCase')));
    assert.ok(kindProblems(kind({ modes: ['Flicker Lamp'] })).some((p) => p.includes('modes')));
    assert.ok(kindProblems(kind({ lead: 'nope' })).some((p) => p.includes('lead')));
    assert.ok(kindProblems(kind({ v: 2 })).some((p) => p.includes('"v"')));
    const root = mkdtempSync(join(tmpdir(), 'kinds-'));
    try {
      mkdirSync(join(root, 'kinds'));
      writeFileSync(join(root, 'kinds', 'glow.json'), JSON.stringify(kind()));
      assert.deepEqual([...readKinds(root).keys()], ['glow']);
      writeFileSync(join(root, 'kinds', 'rings.json'), JSON.stringify(kind()));
      assert.throws(() => readKinds(root), /rings\.json/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('the keyword checks (pure)', () => {
  const base = { kinds: ['glow', 'rings'], parts: ['lantern', 'glow', 'motes'], liveIds: ['light.lamp', 'light.other'] };
  const by = (checks) => Object.fromEntries(checks.map((c) => [c.id, c.level]));

  test('an effect that declares nothing gets the warning no-kind and nothing that fails', () => {
    const got = by(keywordChecks({ ...base, def: { id: 'light.lamp' } }));
    assert.deepEqual(got, { 'no-kind': 'warn', 'disc-hole-zero': 'pass' });
  });

  test('a declared kind must exist, objects must be parts, and it must still draw without them unless tagged bare: n', () => {
    const good = { id: 'light.lamp', kind: 'glow', objects: ['lantern'], aliases: ['light.old-lamp'] };
    assert.deepEqual(by(keywordChecks({ ...base, def: good, bareDraws: true })), { 'kind-known': 'pass', 'objects-real': 'pass', 'objects-off-draws': 'pass', 'alias-free': 'pass', 'disc-hole-zero': 'pass' });
    assert.equal(by(keywordChecks({ ...base, def: { ...good, kind: 'fire' }, bareDraws: true }))['kind-known'], 'fail');
    assert.equal(by(keywordChecks({ ...base, def: { ...good, objects: ['table'] } }))['objects-real'], 'fail');
    assert.equal(by(keywordChecks({ ...base, def: { ...good, objects: ['table'] } }))['objects-off-draws'], undefined, 'not asked about parts it does not have');
    assert.equal(by(keywordChecks({ ...base, def: good, bareDraws: false }))['objects-off-draws'], 'fail');
    assert.equal(by(keywordChecks({ ...base, def: good, bareDraws: false, tags: { bare: 'n' } }))['objects-off-draws'], 'pass');
    assert.equal(by(keywordChecks({ ...base, def: good, bareDraws: false, tags: { bare: 'c' } }))['objects-off-draws'], 'fail');
    assert.equal(by(keywordChecks({ ...base, def: { ...good, objects: [] } }))['objects-off-draws'], undefined, 'no objects, nothing to switch off');
  });

  test('a former id must not be a live id', () => {
    assert.equal(by(keywordChecks({ ...base, def: { id: 'light.lamp', kind: 'glow', aliases: ['light.other'] } }))['alias-free'], 'fail');
  });

  test('disc-hole-zero: a hole left out, at 0, or passing through 0 warns; a negative or real hole does not', () => {
    assert.equal(discsWithCentreDot([{ hole: undefined }]).length, 1);
    assert.equal(discsWithCentreDot([{ hole: 0 }]).length, 1);
    assert.equal(discsWithCentreDot([{ hole: (u) => (u < 0.5 ? 0 : 0.3) }]).length, 1);
    assert.equal(discsWithCentreDot([{ hole: -0.1 }, { hole: 0.4 }, { hole: (u) => 0.2 + u }]).length, 0);
    const got = keywordChecks({ ...base, def: { id: 'light.lamp' }, discs: [{ part: 'glow', hole: undefined }] }).find((c) => c.id === 'disc-hole-zero');
    assert.equal(got.level, 'warn');
    assert.match(got.detail, /glow/);
  });
});

describe('quality', () => {
  const gate = (over = {}) => ({ gate: GATE_VERSION, pass: true, looked: true, warned: [], ...over });
  const approve = { verdict: 'approve', author: 'a', reviewer: 'b' };

  test('the table: approved 1, rejected 0, not passing never served, else the first-pass rate less what is known', () => {
    assert.deepEqual(quality({ gate: gate(), review: approve }).q, 1);
    assert.equal(quality({ gate: gate(), review: { verdict: 'reject', author: 'a', reviewer: 'b' } }).q, 0);
    assert.deepEqual(quality({ gate: null }), { q: 0, served: false, why: ['no gate record'] });
    assert.equal(quality({ gate: gate(), gateChanged: true }).served, false);
    assert.equal(quality({ gate: gate({ looked: false }) }).served, false);
    assert.equal(quality({ gate: gate(), review: { verdict: 'requested' } }).q, QUALITY.firstPass);
    assert.equal(quality({ gate: gate({ gate: GATE_VERSION - 1 }), review: approve }).q, QUALITY.approvedOldGate);
    assert.equal(quality({ gate: gate(), review: approve, reviewChanged: true }).q, QUALITY.firstPass, 'an approval of other sources does not count');
    assert.equal(quality({ gate: gate(), review: { verdict: 'approve', author: 'a', reviewer: 'A' } }).q, QUALITY.firstPass, 'nor a self-approval');
  });

  test('a picture screen grade raises (y) or lowers (n) it while there is no verdict, and never reaches an approval', () => {
    const first = quality({ gate: gate() }).q;
    assert.ok(quality({ gate: gate(), screen: 'y' }).q > first);
    assert.ok(quality({ gate: gate(), screen: 'y' }).q < 1);
    assert.equal(quality({ gate: gate(), screen: 'c' }).q, first);
    assert.ok(quality({ gate: gate(), screen: 'n' }).q < first);
    assert.equal(quality({ gate: gate(), screen: 'n', review: approve }).q, 1, 'a verdict wins');
    assert.equal(quality({ gate: gate(), screen: 'y', review: { verdict: 'reject', author: 'a', reviewer: 'b' } }).q, 0);
  });

  test('an old gate, a warning and a known defect each lower it; no-kind does not', () => {
    const q = (o) => quality({ gate: gate(o.gate), review: null, defects: o.defects }).q;
    const first = q({});
    assert.equal(q({ gate: { warned: ['no-kind'] } }), first);
    assert.ok(q({ gate: { gate: 5 } }) < first);
    assert.ok(q({ gate: { warned: ['has-event'] } }) < first);
    assert.ok(q({ gate: { warned: ['disc-hole-zero'] } }) < q({ gate: { warned: ['has-event'] } }), 'a defect costs more than a plain warning');
    assert.ok(q({ defects: ['seam-hidden'] }) < first);
    assert.ok(q({ gate: { warned: ['a', 'b', 'c', 'd', 'e', 'f'] } }) >= first * QUALITY.warnedFloor - 1e-9, 'warnings have a floor');
  });
});

describe('the registry bridge', () => {
  const kinds = ['glow', 'rings', 'vapour'];
  const tags = (over = {}) => ({ v: 1, id: 'light.lamp', src: {}, kind: 'rings', kind2: 'vapour', objects: ['lantern', 'gone'], bare: 'y', cats: { y: [], c: [] }, themes: {}, by: 'text:test', at: '2026-12-16', ...over });

  test('reads registry/tags/<id>.json under a root, and only a record of that id', () => {
    const root = mkdtempSync(join(tmpdir(), 'tags-'));
    try {
      mkdirSync(join(root, 'registry', 'tags'), { recursive: true });
      writeFileSync(join(root, 'registry', 'tags', 'light.lamp.json'), JSON.stringify(tags()));
      writeFileSync(join(root, 'registry', 'tags', 'light.wrong.json'), JSON.stringify(tags()));
      assert.equal(readTags('light.lamp', root).kind, 'rings');
      assert.equal(readTags('light.wrong', root), null, 'a record that names another id is not read');
      assert.equal(readTags('light.none', root), null);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('the effect file wins for each field it declares; until then the tags record, kept to real kinds and parts', () => {
    const parts = ['lantern', 'glow'];
    assert.deepEqual(keywordFields({ id: 'light.lamp' }, parts, tags(), kinds), {
      kind: 'rings', kind2: 'vapour', kindFrom: 'tags', objects: ['lantern'], objectsFrom: 'tags', aliases: [], bare: 'y',
    });
    assert.deepEqual(keywordFields({ id: 'light.lamp', kind: 'glow', objects: [], aliases: ['light.old'] }, parts, tags(), kinds), {
      kind: 'glow', kind2: 'vapour', kindFrom: 'effect', objects: [], objectsFrom: 'effect', aliases: ['light.old'], bare: 'y',
    });
    assert.deepEqual(keywordFields({ id: 'light.lamp' }, parts, null, kinds), {
      kind: null, kind2: null, kindFrom: null, objects: [], objectsFrom: null, aliases: [], bare: null,
    });
    assert.equal(keywordFields({ id: 'light.lamp' }, parts, tags({ kind: 'other' }), kinds).kind, null, 'a tagged kind that is not a kind');
    assert.equal(keywordFields({ id: 'light.lamp' }, parts, tags({ kind2: 'rings' }), kinds).kind2, null, 'kind2 is not the kind again');
  });

  test('the alias table maps former ids to effects and leaves out a live id or a former id claimed twice', () => {
    const { table, problems } = aliasTable([
      { id: 'light.a', aliases: ['light.old-a', 'light.b'] }, { id: 'light.b', aliases: ['light.twice'] }, { id: 'light.c', aliases: ['light.twice'] }, { id: 'light.d' },
    ]);
    assert.deepEqual(table, { 'light.old-a': 'light.a' });
    assert.equal(problems.length, 2);
  });
});

describe('the gate\'s keyword checks on real effect definitions', () => {
  // Copies of the gate's clean fixture with the fields added, two folders below the root so '../../core' resolves.
  const DIR = join(ROOT, '.preview', `kinds-test-${process.pid}`);
  const clean = readFixture('impact.fx-clean');
  const write = async (id, fields) => {
    mkdirSync(DIR, { recursive: true });
    const file = join(DIR, `${id.split('.')[1]}.ts`);
    writeFileSync(file, clean.replace("id: 'impact.fx-clean'", `id: '${id}'`).replace('extent: 1.6,', `extent: 1.6,\n  ${fields}`));
    return (await import(pathToFileURL(file).href)).default;
  };
  let gate;
  const defs = {};
  before(async () => {
    gate = await import(pathToFileURL(join(ROOT, 'tools', 'check.mjs')).href);
    defs.clean = await write('impact.fx-kw-clean', '');
    defs.good = await write('impact.fx-kw-good', "kind: 'rings', objects: ['ring'], aliases: ['impact.fx-kw-old'],");
    defs.bad = await write('impact.fx-kw-bad', "kind: 'nope', objects: ['table'], aliases: ['fire.flame'],");
    defs.all = await write('impact.fx-kw-all', "kind: 'spray', objects: ['ring', 'flares'],");
  });
  after(() => rmSync(DIR, { recursive: true, force: true }));
  const levels = (checks) => Object.fromEntries(checks.map((c) => [c.id, c.level]));
  const failed = (checks) => checks.filter((c) => c.level === 'fail').map((c) => c.id).sort();

  test('an effect that declares none gets only the warning no-kind', () => {
    assert.deepEqual(levels(gate.keywordsOf(defs.clean, { tags: null })), { 'no-kind': 'warn', 'disc-hole-zero': 'pass' });
  });

  test('good fields pass, and each bad field fails its own check, against the repository\'s kinds and ids', () => {
    assert.deepEqual(levels(gate.keywordsOf(defs.good, { tags: null })), { 'kind-known': 'pass', 'objects-real': 'pass', 'objects-off-draws': 'pass', 'alias-free': 'pass', 'disc-hole-zero': 'pass' });
    assert.deepEqual(failed(gate.keywordsOf(defs.bad, { tags: null })), ['alias-free', 'kind-known', 'objects-real']);
    assert.deepEqual(failed(gate.keywordsOf(defs.all, { tags: null })), ['objects-off-draws']);
    assert.deepEqual(failed(gate.keywordsOf(defs.all, { tags: { bare: 'n' } })), [], 'tagged bare: n, so drawing nothing without its objects is meant');
  });

  test('drawsWithoutObjects plays the effect with objects: false', () => {
    assert.equal(gate.drawsWithoutObjects(defs.good), true);
    assert.equal(gate.drawsWithoutObjects(defs.all), false);
  });
});
