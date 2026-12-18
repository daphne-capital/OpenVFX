import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVfx, describeEffect } from '../core/index.ts';
import { THEMES } from '../themes/index.ts';
import { cinematic } from '../themes/cinematic.ts';
import { ELEMENTS } from '../elements/index.ts';
import blast from '../effects/explosion/blast.ts';
import { EFFECTS, samples } from './stage/blocks.ts';
import { materialOrder } from './lib/custom.mjs';
import { frameBytes, seedCount } from './lib/seeds.mjs';
import { scanEffect } from './lib/scan.mjs';
import { effectSources } from './lib/records.mjs';
import { runtimeSets, walk } from './lib/registry.mjs';
import { bundle } from './lib/bundle.mjs';

function draw(def, time, opts = {}, style = {}) {
  const fx = createVfx({ theme: THEMES[0], effects: [def], unit: 1, lights: true, ...opts });
  fx.play(def, { seed: 9, ...style });
  fx.setTime(time);
  return fx.frame();
}

const looks = [...THEMES, cinematic].flatMap(theme => [null, ...ELEMENTS].map(element => ({ theme, element })));
for (const [i, def] of EFFECTS.entries()) {
  test(`${def.title}: named, ordered, seeded and repeatable in every look`, () => {
    const t = samples[i][1];
    assert.equal(seedCount(def), 12);
    const checks = [];
    materialOrder(def, looks, (id, ok, message) => { assert.ok(ok, message); checks.push(id); });
    assert.deepEqual(checks, ['material-order']);
    for (const look of looks) for (const reducedMotion of [false, true]) {
      const { layers } = describeEffect(def, look.theme, { element: look.element, reduced: reducedMotion });
      assert.ok(layers.length && layers.every(l => /^sample[A-Z]/.test(l.name ?? '')));
      assert.ok(layers.every(l => l.kind === 'light' || l.material));
      const frame = () => frameBytes(draw(def, t, { ...look, reducedMotion }));
      const first = frame();
      assert.ok(first.length > 0);
      assert.deepEqual(first, frame());
    }
  });
}

const sheet = { image: { width: 64, height: 64 }, grid: { columns: 2, rows: 2 }, frames: 4, matter: true, fps: 'life' };
test('matter slots use sheets, keep plain sprite pictures separate and obey parts and budgets', () => {
  const fire = EFFECTS.find(e => e.title === 'fireBurst');
  const slots = describeEffect(fire, cinematic).sheetSlots;
  assert.deepEqual(slots, ['rolling-smoke', 'puff', 'fireball']);
  const shapes = Object.fromEntries(slots.map(s => [s, sheet]));
  const at = style => draw(fire, 0.31, { theme: cinematic }, style);
  assert.deepEqual(frameBytes(at({})), frameBytes(at({ shapes: { puff: { image: sheet.image } } })));
  assert.equal(at({ shapes }).markCount, 5);
  assert.equal(at({ shapes, parts: { sampleSmoke: { off: true } } }).markCount, 1);
  assert.ok(draw(fire, 0.31, { budget: { particles: 2 } }, { shapes }).markCount <= 2);
  const sparks = EFFECTS.find(e => e.title === 'sparkStreaks');
  assert.equal(draw(sparks, 0.17, {}, { density: 0 }).markCount, 0);
  assert.notDeepEqual(frameBytes(draw(sparks, 0.17)), frameBytes(draw(sparks, 0.17, {}, { wind: 8, gravity: -1 })));
});

for (const title of ['sparkStreaks', 'debrisChips', 'embers']) {
  test(`${title}: spatial spray keeps its groups and budget`, () => {
    const def = EFFECTS.find(e => e.title === title);
    const summary = describeEffect(def, THEMES[0]);
    assert.equal(summary.layers.length, title === 'sparkStreaks' ? 3 : 2);
    assert.ok(summary.layers.every(l => l.from3d?.shape === 'sphere'));
    if (title === 'embers') assert.deepEqual(summary.sheetSlots, ['ember']);
    if (title === 'debrisChips') assert.deepEqual(summary.fieldPaths, ['debris']);
    const p = createVfx({ theme: THEMES[0], effects: [def], unit: 1, budget: { particles: 9 } });
    p.play(def, { seed: 9 }); p.setTime(.19);
    const view = { right: [1,0,0], up: [0,1,0], normal: [0,0,1], groundX: [1,0,0], groundY: [0,0,-1], groundN: [0,1,0] };
    const f = p.frame(view);
    const fields = f.items.filter(i => i.kind === 'field');
    assert.ok(f.markCount + fields.reduce((n, i) => n + i.count, 0) <= 9);
    if (title === 'debrisChips') assert.ok(fields.length && fields.every(i => i.data[90] === 2));
    else assert.ok(Array.from({ length: f.markCount }, (_, i) => f.marks[i * 20 + 2]).some(z => Math.abs(z) > .001));
    assert.equal(p.frame(view, false, { flatParticles: true, skipPaths: true }).items.some(i => i.kind === 'field'), false);
  });
}

test('scan, gate records, registry and subset bundle follow transitive blocks', async () => {
  const file = 'effects/fire/crust-blister-burst.ts';
  const scan = scanEffect(file);
  assert.deepEqual(scan.findings, []);
  assert.ok(scan.blocks.includes('blocks/smoke.ts'));
  assert.ok(scan.shapes.includes('shapes/matter.ts'));
  const files = effectSources('fire.crust-blister-burst');
  assert.deepEqual(files, [file, ...scan.shapes, ...scan.blocks]);
  assert.deepEqual([...files].sort(), walk([file], 'effect:fire.crust-blister-burst', runtimeSets().owner).files);
  const code = await bundle('tools/stage/stage.ts', { only: [file] });
  assert.match(code, /rolling-smoke/);
  assert.match(code, /crust-blister-burst/);
  assert.doesNotMatch(code, /lightning\.floor-flash/);
});

test('an effect without blocks has no extra files, summary fields or frame changes', () => {
  assert.deepEqual(scanEffect('effects/explosion/blast.ts').blocks, []);
  assert.deepEqual(effectSources(blast.id).sort(), ['effects/explosion/blast.ts', 'shapes/basic.ts', 'shapes/warp.ts']);
  const summary = describeEffect(blast, cinematic);
  assert.ok(!('sheetSlots' in summary));
  assert.ok(summary.layers.every(l => !('sheet' in l)));
  for (const t of [0.04, 0.27, 0.53]) {
    assert.deepEqual(frameBytes(draw(blast, t)), frameBytes(draw(blast, t, {}, { shapes: { fireball: sheet, energy: sheet } })));
  }
});
