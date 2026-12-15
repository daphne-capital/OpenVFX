// Resource ownership and subset builds. These checks run without launching a browser or loading the catalogue.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { defineEffect } from '../../core/define.ts';
import { createVfx } from '../../core/player.ts';
import { neon } from '../../themes/neon.ts';
import { customiseExample } from '../vfx.mjs';
import { selectedEffectFiles, warmSelection } from './effects.mjs';

test('a subset has sorted, unique, existing effect files and cannot import outside its category', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'openvfx-subset-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'effects', 'aura');
  mkdirSync(dir, { recursive: true });
  const ok = ['effects/aura/a-1.ts', 'effects/aura/z.ts'];
  const other = ['effects/aura/index.ts', 'effects/aura/z.test.ts', 'effects/aura/../other.ts', 'effects/aura/bad\'name.ts'];
  for (const path of [...ok, ...other, 'effects/aura/unrelated.ts']) writeFileSync(join(root, path), '');
  const requested = [ok[1], ok[0], ok[1], ...other, 'effects/aura/missing.ts', 'effects/gone/a.ts', null];
  assert.deepEqual(selectedEffectFiles(requested, root), ok);
  assert.deepEqual(selectedEffectFiles([], root), []);
});

test('named warm-ups avoid the inventory and sampling limits the bundle when the library pass is off', () => {
  const noScan = () => assert.fail('unexpected catalogue scan');
  const named = { only: 'aura.z,aura.a-1' };
  const ids = ['aura.z', 'aura.a-1'];
  assert.deepEqual(warmSelection(named, noScan), { ids, only: ['effects/aura/z.ts', 'effects/aura/a-1.ts'], whole: false });
  assert.deepEqual(warmSelection({ ...named, library: true }, noScan), { ids, only: undefined, whole: true });
  assert.deepEqual(warmSelection({}, noScan), { whole: true });
  const list = () => Array.from({ length: 10 }, (_, i) => `effects/aura/a-${i}.ts`);
  const sample = warmSelection({ sample: '3', 'no-library': true }, list);
  assert.deepEqual(sample.ids, ['aura.a-0', 'aura.a-3', 'aura.a-6']);
  assert.deepEqual(sample.only, [list()[0], list()[3], list()[6]]);
  assert.equal(sample.total, 10);
  assert.equal(warmSelection({ sample: 3 }, list).only, undefined);
  assert.equal(warmSelection({ sample: 24, 'no-library': true }, list).ids.length, 10);
  assert.throws(() => warmSelection({ sample: 'bad' }, noScan), /--sample needs a number/);
});

test('the generated first-part example visibly changes a shadow independent of its paint role', () => {
  const def = defineEffect({
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A shadow with a named layer for checking generated examples.',
    find: { en: ['probe', 'shadow', 'test'], zh: ['\u63a2\u9488', '\u6d4b\u8bd5'] }, events: ['hit.light'],
    duration: 1, timing: 'once', extent: 4, params: {},
    build(fx) {
      fx.sprites({ name: 'shadow', sprite: 'disc', color: 'dark', count: 1, life: 1, size: 0.2, speed: 0, alphaOver: 1 });
    },
  });
  const line = customiseExample({ ...def, parts: [{ name: 'shadow', kinds: ['sprites'] }] });
  const { parts } = new Function('fx', 'x', 'y', 'return ' + line)({ play: (_, options) => options }, 0, 0);
  const alpha = (style) => {
    const fx = createVfx({ theme: neon, effects: [def], seed: 7 });
    fx.play(def.id, style);
    fx.update(1 / 60);
    const f = fx.frame();
    assert.equal(f.markCount, 1);
    return f.marks[15];
  };
  assert.ok(alpha({ parts }) < alpha({}), 'the first part dims even if changing the palette cannot reach it');
});

test('generated parameter values stay in range and differ from the default after rounding', () => {
  for (const [min, value, max] of [[1, 1, 2], [1.0001, 1.0002, 1.0009], [1.0, 1.0, 1.00005]]) {
    const line = customiseExample({ id: 'aura.probe', params: { size: { min, default: value, max } } });
    const { params } = new Function('fx', 'x', 'y', 'return ' + line)({ play: (_, options) => options }, 0, 0);
    assert.ok(params.size >= min && params.size <= max, line);
    assert.notEqual(params.size, value, line);
  }
});

test('page setup closes the browser on every failure and preserves the original error', async (t) => {
  const previous = process.env.OPENVFX_BROWSER;
  // A known executable for the path check. Playwright's launch method is replaced before openPage is called.
  process.env.OPENVFX_BROWSER = process.execPath;
  const { openPage } = await import('./browser.mjs?fake');
  if (previous === undefined) delete process.env.OPENVFX_BROWSER;
  else process.env.OPENVFX_BROWSER = previous;
  const failure = new Error('page setup failed');
  let failAt;
  let closed = 0;
  const step = (name) => { if (name === failAt) throw failure; };
  const page = {
    on() {},
    async setContent() { step('html'); },
    async addScriptTag() { step('script'); },
  };
  t.mock.method(chromium, 'launch', async () => ({
    async newPage() { step('page'); return page; },
    async close() { closed += 1; if (failAt === 'script') throw new Error('disconnected'); },
  }));
  for (failAt of ['page', 'html', 'script']) {
    closed = 0;
    await assert.rejects(openPage({ script: 'test' }), (err) => err === failure);
    assert.equal(closed, 1, failAt);
  }
  failAt = null;
  closed = 0;
  const view = await openPage({ script: 'test' });
  assert.equal(view.page, page);
  assert.equal(closed, 0, 'a successful caller keeps the page until close');
  await view.close();
  assert.equal(closed, 1);
});
