import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Frame } from '../core/frame.ts';
import { FIELD_FLOATS } from '../core/field.ts';
import { liveAssets } from './lib/live-assets.ts';
import { frameClock } from './lib/clock.ts';
import { hostQuality } from './lib/quality.ts';

test('presets, pins and individual switches select the intended work', () => {
  for (const [quality, expected] of [['lite', [false, false, false, 0, 4]], ['balanced', [true, true, true, 0, 4]],
    ['high', [true, true, true, 3, 8]], ['best', [true, true, true, 16, 14]]] as const) {
    const q = hostQuality({ quality, lights: true });
    assert.deepEqual([q.spatial, q.paths, q.sixWay, q.limits[2], q.lights], expected);
  }
  const q = hostQuality({ quality: 'best', sixWay: false, paths: false, particles3d: false, budget: { sheetLights: 2 } });
  assert.deepEqual([q.sixWay, q.paths, q.spatial, q.lights], [false, false, false, 2]);
  q.preset = 'lite'; assert.equal(q.level, 3);
  assert.equal(hostQuality({ governor: 10 }).level, 10);
});

test('Best marches at full resolution while Auto tops out at the High volume pass', () => {
  const high = hostQuality({ quality: 'high' });
  const best = hostQuality({ quality: 'best' });
  const auto = hostQuality({ quality: 'auto', profile: { quality: 'high' }, governor: false });
  assert.deepEqual(high.limits.slice(0, 3), [28, 2, 3]);
  assert.deepEqual(best.limits.slice(0, 3), [40, 1, 16]);
  assert.deepEqual(auto.limits, high.limits);
});

test('fake clock: flat start, headroom, hysteresis, overload and recovery', () => {
  let now = 0;
  const q = hostQuality({ profile: { quality: 'high' }, budget: { frameMs: 20 }, sharedGovernor: false }, () => now);
  const advance = (n: number, ms: number, size = 500) => { for (let i = 0; i < n; i++) { now += ms; q.sample(size); } };
  advance(1, 10); assert.equal(q.level, 3);
  advance(44, 10); assert.equal(q.level, 3);
  advance(1, 10); assert.equal(q.level, 4);
  advance(300, 10); assert.equal(q.level, 9);
  advance(30, 20); advance(4, 35); assert.equal(q.level, 9);
  advance(60, 35); assert.equal(q.level, 0);
  advance(100, 20); assert.equal(q.level, 0);
  advance(600, 10); assert.equal(q.level, 9);
  advance(1, 10, 199); assert.equal(q.level, 3);
  advance(1, 10, 200); assert.equal(q.level, 9);
});

test('one page samples once, shares allowances and leaves small previews flat', t => {
  const previous = globalThis.requestAnimationFrame;
  let next: FrameRequestCallback | undefined, now = 0;
  globalThis.requestAnimationFrame = callback => { next = callback; return 1; };
  t.after(() => { if (previous) globalThis.requestAnimationFrame = previous; else Reflect.deleteProperty(globalThis, 'requestAnimationFrame'); });
  const make = () => hostQuality({ profile: { quality: 'high' } }, () => now);
  const a = make(), b = make(), small = make();
  for (let i = 0; i < 300; i++) {
    next?.(now); now += 10;
    a.sample(); b.sample(); small.sample(160);
  }
  assert.equal(a.level, 9); assert.equal(b.level, 9); assert.equal(small.level, 3);
  a.spend(2, 6); assert.deepEqual(b.grant(3, 8), [1, 2]);
  assert.ok(a.upload()); assert.ok(!b.upload());
});

test('two hosts share one meter; stopping both leaves no frame scheduled; restarting one schedules exactly one', t => {
  const frames = new Map<number, FrameRequestCallback>();
  let next = 0;
  for (const key of ['requestAnimationFrame', 'cancelAnimationFrame'] as const) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  }
  globalThis.requestAnimationFrame = cb => { frames.set(++next, cb); return next; };
  globalThis.cancelAnimationFrame = id => { frames.delete(id); };
  const a = hostQuality({}), b = hostQuality({});
  const one = frameClock(() => { a.sample(); a.spend(2, 0); }, true);
  const two = frameClock(() => { b.sample(); assert.equal(b.grant(3, 0)[0], 1); }, true);
  const stopA = one.start(), stopB = two.start();
  assert.equal(frames.size, 1);
  const tick = frames.get(next)!;
  frames.delete(next); tick(4000);
  assert.equal(frames.size, 1);
  stopA(); assert.equal(frames.size, 1);
  stopB(); assert.equal(frames.size, 0);
  one.start(); one.start(); assert.equal(frames.size, 1);
  one.dispose(); two.dispose(); assert.equal(frames.size, 0);
});

test('lite fetches nothing; live fields share one failed pair and keep the analytic fallback', async t => {
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => { requests.push(url); throw new Error('offline'); });
  const frame = new Frame();
  for (let i = 0; i < 2; i++) {
    const data = new Float32Array(FIELD_FLOATS); data[90] = 2;
    frame.items.push({ kind: 'field', count: 1, data });
  }
  const a = liveAssets(), b = liveAssets();
  a.prepare(frame, false, false, () => true); assert.equal(requests.length, 0);
  a.prepare(frame, false, 'missing-paths', () => true);
  await new Promise(resolve => setImmediate(resolve));
  b.prepare(frame, false, 'missing-paths', () => true);
  assert.deepEqual(requests, ['missing-paths/debris.json', 'missing-paths/debris.bin']);
  assert.ok(frame.items.every(i => i.kind === 'field' && !i.path && i.data[63] === 0));
});
