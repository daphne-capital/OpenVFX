// Bake through the CLI. To compare against another revision, point OPENVFX_BAKE_BASELINE at its
// output from the same three ids and flags below (without --lights). No images are checked in.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createVfx } from '../core/index.ts';
import { loadDef, optionsFrom, planSheet, SCHEMA } from './bake.mjs';
import { ROOT } from './lib/effects.mjs';
import { dedupeFrames, sampleTimes, validate } from './lib/sheet.mjs';
import { browserStatus } from './lib/test-kit.mjs';
import { planLoop } from './stage/bake-plan.ts';

const ids = ['lightning.strike', 'explosion.blast', 'portal.swirl'];
const settings = { cell: 96, fps: 12, margin: 0.5 };
const browser = await browserStatus();

test('changing lights prevent a pixel hold; a one-off light finishes before the loop', () => {
  const pixels = new Uint8Array(4);
  const frames = [1, 2, 2, 0].map((intensity) => ({ section: 'once', duration: 1, lights: intensity ? [{ intensity }] : [] }));
  const kept = dedupeFrames(frames, frames.map(() => pixels)).frames;
  assert.deepEqual(kept.map((f) => f.duration), [1, 2, 1]);
  assert.deepEqual(kept.map((f) => f.lights), [frames[0].lights, frames[1].lights, []]);
  const def = { attack: 0.25, duration: 1 };
  const layers = [{ kind: 'light', at: 0.5, dur: 1, loop: false, when: 'start' }];
  assert.equal(planLoop(def, layers).start, 0.25);
  assert.equal(planLoop(def, layers, true).start, 1.5);
});

// Sample the real player independently at the origin, not at the (possibly off-centre) sheet pivot.
async function checkCurve(sheet) {
  const def = await loadDef(sheet.effect.id);
  const plan = planSheet(def, optionsFrom({ ...settings, lights: true }));
  const vfx = createVfx({ effects: [def], theme: plan.theme, unit: plan.unit, yDown: true, lights: true });
  const handle = vfx.play(def, { seed: 1 });
  const times = sampleTimes(plan.timeline.frames, plan.stepped);
  let index = 0;
  let stopped = false;
  assert.equal(sheet.frames.length, sheet.frameCount);
  for (const frame of sheet.frames) {
    assert.ok(Array.isArray(frame.lights));
    for (let n = 0; n < (frame.held ?? 1); n++) {
      const { raw } = times[index++];
      if (plan.cyclic && !stopped && raw >= plan.timeline.stopAt) {
        vfx.setTime(plan.timeline.stopAt);
        handle.stop();
        stopped = true;
      }
      vfx.setTime(raw);
      const expected = vfx.frame(undefined, plan.cyclic).lights;
      assert.equal(frame.lights.length, expected.length, frame.name);
      frame.lights.forEach((light, i) => {
        assert.deepEqual(Object.keys(light).sort(), ['b', 'g', 'intensity', 'r', 'radius', 'x', 'y', 'z']);
        for (const [key, value] of Object.entries(expected[i])) {
          assert.equal(light[key], Number(light[key].toFixed(6)), key);
          assert.ok(Number.isFinite(light[key]) && Math.abs(light[key] - value) < 1e-6, `${frame.name} light ${i}: ${key}`);
        }
        // These three effects peak at most at 3; the general format does not cap brightness.
        assert.ok(light.intensity > 0 && light.intensity <= 3);
        assert.ok(light.radius > 0 && light.radius < 2 * sheet.cell.width);
        assert.ok(Math.hypot(light.x, light.y, light.z) < sheet.cell.width / 2);
      });
    }
  }
  assert.equal(index, times.length);
  assert.ok(sheet.frames.some((f) => f.lights.length > 0));
  assert.ok(sheet.frames.some((f) => f.lights.length === 0));
  if (plan.cyclic) {
    assert.ok(stopped);
    assert.ok(sheet.frames.some((f) => f.lights.length > 1));
    for (const section of ['intro', 'loop', 'outro']) assert.ok(sheet.frames.some((f) => f.section === section && f.lights.length));
  }
}

test('CLI bakes with and without --lights: schema, core samples and unchanged default files', {
  skip: browser.ok ? false : browser.reason,
}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-bake-contract-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const plain = join(dir, 'plain');
  const lit = join(dir, 'lit');
  const flags = Object.entries(settings).flatMap(([name, value]) => [`--${name}`, String(value)]);
  for (const out of [plain, lit]) {
    const args = [...(out === lit ? ['--lights'] : []), ...ids, '--software', ...flags, '--out', out];
    execFileSync(process.execPath, ['tools/bake.mjs', ...args], { cwd: ROOT, encoding: 'utf8' });
  }
  const baseline = process.env.OPENVFX_BAKE_BASELINE;
  const files = readdirSync(plain).sort();
  assert.deepEqual(readdirSync(lit).sort(), files);
  if (baseline) assert.deepEqual(readdirSync(baseline).sort(), files);
  for (const file of files) {
    const original = readFileSync(join(plain, file));
    if (baseline) assert.ok(original.equals(readFileSync(join(baseline, file))), `changed from baseline: ${file}`);
    if (!file.endsWith('.neon.json')) assert.ok(original.equals(readFileSync(join(lit, file))), file);
  }
  if (baseline) t.diagnostic(`${files.length} default files byte-identical to the pre-change bake`);
  for (const id of ids) {
    const file = `${id}.neon.json`;
    const bytes = readFileSync(join(plain, file), 'utf8');
    const original = JSON.parse(bytes);
    const sheet = JSON.parse(readFileSync(join(lit, file), 'utf8'));
    assert.deepEqual(validate(SCHEMA, original), []);
    assert.deepEqual(validate(SCHEMA, sheet), []);
    assert.ok(original.frames.every((f) => !Object.hasOwn(f, 'lights')));
    await checkCurve(sheet);
    const light = sheet.frames.find((f) => f.lights.length).lights[0];
    for (const [key, bad] of [['intensity', -1], ['radius', -1], ['r', 1.1], ['x', null]]) {
      const value = light[key];
      light[key] = bad;
      assert.ok(validate(SCHEMA, sheet).some((e) => e.includes(`.lights[0].${key}`)));
      light[key] = value;
    }
    assert.ok(sheet.omitted.some((item) => item.kind === 'light'));
    for (const [i, item] of sheet.omitted.entries()) {
      if (item.kind !== 'light') continue;
      assert.equal(item.why, 'The PNGs contain no dynamic lighting. Use frames[].lights to light the scene.');
      assert.equal(original.omitted[i].why, 'The canvas host draws no lights. A game with dynamic lights can add one here.');
      item.why = original.omitted[i].why; // Compare everything except the two explicitly checked additions.
    }
    for (const frame of sheet.frames) delete frame.lights;
    assert.equal(`${JSON.stringify(sheet, null, 2)}\n`, bytes, id);
  }
});
