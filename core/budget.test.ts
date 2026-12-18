import assert from 'node:assert/strict';
import { test } from 'node:test';
import flame from '../effects/fire/flame.ts';
import pillar from '../effects/fire/pillar.ts';
import spark from '../effects/impact/hit-spark.ts';
import blizzard from '../effects/weather/blizzard.ts';
import { glow, screenTint } from '../shapes/basic.ts';
import { neon } from '../themes/index.ts';
import { defineEffect } from './define.ts';
import type { Frame } from './frame.ts';
import { MARK_FLOATS, RIBBON_FLOATS } from './glsl.ts';
import { createVfx } from './player.ts';
import type { EffectDef, Fx, Handle, VfxOptions } from './types.ts';

function probe(build: (fx: Fx) => void, timing: 'once' | 'loop' = 'once', category = 'impact'): EffectDef {
  return defineEffect({
    id: `${category}.probe`, title: 'Budget probe', category, events: ['probe'], timing, duration: 10, release: 0.2, attack: 0,
    use: 'Check how the player shares the frame between effects.', find: { en: ['test', 'budget', 'probe'], zh: ['测试', '探针'] },
    extent: 2, params: {}, build,
  });
}

const grains = { name: 'dust', count: 20, sprite: 'disc', color: 'primary', size: 1, life: 10, alphaOver: 1 } as const;
const hit = probe((fx) => fx.sprites(grains));
const loop = probe((fx) => fx.sprites(grains), 'loop', 'weather');
const ambient = probe((fx) => fx.sprites(grains), 'once', 'ambient');
const player = (budget?: VfxOptions['budget']) => createVfx({ theme: neon, effects: [hit, loop, ambient], budget, lights: true });
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-5, `${actual} != ${expected}`);

function counts(f: Frame): number[] {
  const xs = [0, 0, 0];
  for (let i = 0; i < f.markCount; i++) {
    const x = Math.round(f.marks[i * MARK_FLOATS]!);
    xs[x] = xs[x]! + 1;
  }
  return xs;
}

test('200 requests: cap before sprite work, keep accepted handles and reuse slots on kill, completion and clear', () => {
  let visits = 0;
  const heavy = probe((fx) => fx.sprites({ ...grains, count: 10000, each() { visits++; } }));
  const v = player({ effects: 30, particles: 75 });
  const plays = Array.from({ length: 200 }, () => v.play(heavy));
  assert.equal(v.active, 30);
  assert.equal(plays.filter((h) => h.alive).length, 30);
  assert.equal(v.frame().markCount, 75);
  assert.equal(visits, 75);
  const refused = plays[30]!;
  assert.equal(refused.id, 0);
  refused.kill(); refused.moveTo(0, 0); refused.stop(); refused.style({ density: 2 });
  plays[0]!.kill();
  assert.equal(v.active, 29);
  assert.ok(v.cue('probe').alive);
  assert.equal(v.active, 30);
  assert.ok(!v.play(loop).alive);
  assert.ok(v.frame().markCount <= 75);
  v.update(11);
  assert.equal(v.active, 0);
  const h = v.play(loop);
  assert.ok(h.alive);
  v.clear();
  assert.ok(!h.alive);
  assert.equal(v.active, 0);
});

test('one-shots keep priority over loops and ambient plays regardless of draw order; density returns as they end', () => {
  const v = player({ particles: 30 });
  const a = v.play(loop, { x: 0, order: 10 });
  assert.deepEqual(counts(v.frame()), [20, 0, 0]);
  const b = v.play(ambient, { x: 1 });
  assert.deepEqual(counts(v.frame()), [15, 15, 0]);
  const c = v.play(hit, { x: 2, order: -2, delay: 0.1 });
  assert.deepEqual(counts(v.frame()), [15, 15, 0]);
  v.update(0.15);
  assert.deepEqual(counts(v.frame()), [5, 5, 20]);
  c.style({ density: 0.5 });
  assert.deepEqual(counts(v.frame()), [10, 10, 10]);
  c.kill(); b.kill();
  assert.deepEqual(counts(v.frame()), [20, 0, 0]);
  assert.ok(a.alive);
  const tiny = player({ particles: 1 });
  tiny.play(hit, { x: 1 }); tiny.play(hit, { x: 2 }); tiny.play(loop);
  assert.deepEqual(counts(tiny.frame()), [0, 0, 1]);
});

test('a mid-frame restyle keeps the prepared field allocation', () => {
  const v = player({ particles: 3 });
  let target: Handle;
  v.play(probe((fx) => fx.sprites({ ...grains, count: 1, each() { target.style({ density: 2 }); } })));
  target = v.play(probe((fx) => fx.field(grains)));
  for (let i = 0; i < 2; i++) {
    const f = v.frame();
    assert.equal(f.markCount, 1);
    assert.equal(f.items.find((item) => item.kind === 'field')?.count, 2);
  }
});

test('short hits displace the oldest fires at capacity, never another hit', (t) => {
  for (const fire of [pillar, flame]) {
    const v = createVfx({ theme: neon, effects: [fire, spark], budget: { effects: 3 } });
    const fires = Array.from({ length: 3 }, (_, x) => v.play(fire, { x }));
    v.update(0.5);
    assert.ok(fires.every((h) => h.alive));
    const hits = Array.from({ length: 5 }, (_, i) => {
      const h = i === 0 ? v.cue('hit.light') : v.play(spark.id);
      assert.equal(v.active, 3);
      if (i === 0) assert.deepEqual(fires.map((f) => f.alive), [false, true, true]);
      return h;
    });
    t.diagnostic(`${fire.id}: ${hits.filter((h) => h.alive).length}/5 hits admitted`);
    assert.deepEqual(hits.map((h) => h.alive), [true, true, true, false, false]);
    v.update(0.05);
    assert.ok(v.frame().markCount > 0);
    v.update(0.5);
    assert.equal(v.active, 0);
    assert.ok(v.play(fire).alive);
  }
});

test('a failed short hit cannot evict a loop or borrow its reserved slot twice', () => {
  const v = createVfx({ theme: neon, effects: [loop, spark], budget: { effects: 1 }, on: { warn() {} } });
  const h = v.play(loop);
  let nested: Handle | undefined;
  const broken = { ...spark, build() { nested = v.play(spark); throw new Error('broken build'); } };
  assert.ok(!v.play(broken).alive);
  assert.equal(nested?.alive, false);
  assert.ok(h.alive);
  assert.ok(v.play(spark).alive);
  assert.ok(!h.alive);
  assert.equal(v.active, 1);
});

test('delays, releases, combo children, cues and chained onEnd callbacks share the same live cap', () => {
  const v = createVfx({ theme: neon, effects: [hit, loop], budget: { effects: 1 }, combos: {
    pair: { steps: [{ effect: hit.id }, { effect: loop.id }] },
  } });
  const group = v.play('pair');
  assert.ok(group.alive);
  assert.equal(v.active, 1);
  group.kill();
  let next: Handle | undefined;
  const h = v.play(loop, { delay: 0.1, onEnd: () => { next = v.cue('probe'); } });
  assert.equal(v.cue('probe').alive, false);
  v.update(0.2);
  h.stop();
  assert.equal(v.play(hit).alive, false);
  v.update(0.25);
  assert.ok(next?.alive);
  assert.equal(v.active, 1);
  assert.equal(player({ effects: 0 }).play(hit).alive, false);
});

test('an in-progress build reserves one slot even when it calls play again, and releases it on failure', () => {
  const v = createVfx({ theme: neon, effects: [hit], budget: { effects: 1 }, on: { warn() {} } });
  let nested: Handle | undefined;
  const outer = v.play(probe(() => { nested = v.play(hit); }));
  assert.ok(outer.alive);
  assert.equal(nested?.alive, false);
  assert.equal(v.active, 1);
  outer.kill();
  assert.equal(v.play(probe(() => { throw new Error('broken build'); })).alive, false);
  assert.ok(v.play(hit).alive);
});

test('a particle slot pays for a visible mark, not an expired burst or a clipped flake', (t) => {
  for (const particles of [Infinity, 1500, 300]) {
    const v = createVfx({ theme: neon, effects: [blizzard], unit: 30, yDown: true, seed: 2, budget: { particles } });
    for (let i = 0; i < 6; i++) v.play(blizzard, { x: 40 + i * 80, y: 150, seed: 42 + i, offset: 3 + i * 0.5, params: { density: 2.2 } });
    for (let i = 0; i < 90; i++) v.update(1 / 60);
    const n = v.frame().markCount;
    t.diagnostic(`cap ${particles}: ${n} marks`);
    assert.ok(n <= particles);
    assert.ok(n >= (particles === Infinity ? 2000 : 0.95 * particles));
    assert.equal(v.frame().markCount, n);
  }
  const v = player({ particles: 10 });
  v.play(probe((fx) => {
    fx.sprites({ ...grains, count: 500, emit: 0.1, life: 0.2 });
    fx.sprites({ ...grains, count: 40, each(p) { if (p.i % 2) p.alpha = 0; } });
  }));
  v.update(0.5);
  assert.equal(v.frame().markCount, 10);
});

test('an expired flipbook shape frees the only particle slot', () => {
  const v = player({ particles: 1 });
  const sprite = { image: { width: 64, height: 32 }, grid: { columns: 2, rows: 1 } };
  v.play(probe((fx) => {
    fx.sprites(grains);
    fx.shape(glow, { name: 'halo', size: 1, color: 'primary', dur: 0.25 });
  }), { parts: { halo: { sprite } } });
  for (const age of [0.25, 0.5, 0.125]) {
    v.setTime(age);
    const f = v.frame();
    assert.equal(f.markCount, 1);
    assert.equal(!!f.items[0]?.tex, age <= 0.25);
  }
});

test('a layer waiting for its start or stop does not take slots away from a visible burst', () => {
  const v = player({ particles: 10 });
  const h = v.play(probe((fx) => {
    fx.sprites({ ...grains, at: 1, count: 100 });
    fx.sprites({ ...grains, when: 'stop', count: 100 });
    fx.sprites({ ...grains, count: 10 });
  }, 'loop'));
  v.update(0.5);
  assert.equal(v.frame().markCount, 10);
  v.setTime(1.25);
  assert.equal(v.frame().markCount, 10);
  h.stop();
  assert.equal(v.frame().markCount, 10);
});

test('a simulation cannot reorder partially emitted sprites under a generous cap', () => {
  const mixed = probe((fx) => {
    fx.sim({ name: 'custom', init: () => ({}), step() {}, draw(_, pen) {
      pen.mark({ sprite: 'disc', x: 0, y: 0, size: 1, color: 'primary' });
    } });
    fx.sprites({ ...grains, emit: 1, speed: 1 });
  });
  const snapshot = (budget?: VfxOptions['budget']) => {
    const v = player(budget);
    v.play(mixed, { seed: 41 });
    v.update(0.5);
    const f = v.frame();
    assert.equal(f.markCount, 11);
    return f.marks.slice(0, f.markCount * MARK_FLOATS);
  };
  assert.deepEqual(snapshot({ particles: 10000 }), snapshot());
});

test('sim output, blend wrappers and a shape replaced by a mark obey the same cap without resetting sim state', () => {
  let initialised = 0;
  const mix = probe((fx) => {
    fx.sim({ name: 'custom', init() { initialised++; return { steps: 0 }; }, step(s) { s.steps++; },
      draw(s, pen) {
        for (let i = 0; i < 200; i++) pen.mark({ sprite: 'disc', x: s.steps, y: i, size: 1, color: 'primary' });
      },
    });
    fx.sprites(grains);
    fx.shape(glow, { name: 'halo', size: 1, color: 'primary' });
  });
  for (const cap of [0, 1, 6, 40]) {
    const v = player({ particles: cap });
    const h = v.play(mix, { blend: 'screen', parts: { halo: { sprite: 'disc' } } });
    const before = initialised;
    v.update(1 / 60);
    assert.equal(v.frame().markCount, cap);
    assert.equal(v.frame().markCount, cap);
    v.update(1 / 60);
    if (cap >= 6) assert.equal(v.frame().marks[0], 2);
    assert.equal(initialised, before + 1);
    assert.ok(h.alive);
  }
});

test('thinning a blizzard from 1 to 0.5 and back preserves every retained particle at the same age', (t) => {
  const v = createVfx({ theme: neon, effects: [blizzard], budget: { frameMs: 20 } });
  v.play(blizzard, { seed: 9 });
  const snapshot = () => {
    v.setTime(2);
    const f = v.frame();
    const marks = new Set<string>();
    for (let i = 0; i < f.markCount; i++) marks.add(f.marks.subarray(i * MARK_FLOATS, (i + 1) * MARK_FLOATS).join(','));
    return marks;
  };
  const full = snapshot();
  for (let i = 0; i < 12; i++) v.update(0.03);
  assert.equal(v.budgetLevel, 0.5);
  const half = snapshot();
  assert.ok(half.size > 0 && half.size < full.size);
  const shared = [...half].filter((p) => full.has(p)).length;
  t.diagnostic(`${shared}/${half.size} retained marks identical to full frame (${full.size})`);
  assert.equal(shared, half.size);
  for (let i = 0; i < 120; i++) v.update(0.01);
  assert.equal(v.budgetLevel, 1);
  assert.deepEqual(snapshot(), full);
});

test('adaptive level scales running and new plays, not the game density; recovery needs sustained headroom', () => {
  const v = player({ frameMs: 20 });
  const step = (n: number, ms: number) => { for (let i = 0; i < n; i++) v.update(ms / 1000); };
  v.setOptions({ density: 0.5 });
  const h = v.play(loop, { density: 2 });
  assert.equal(v.frame().markCount, 20);
  step(5, 30);
  assert.equal(v.budgetLevel, 1);
  step(1, 30);
  assert.equal(v.budgetLevel, 0.75);
  assert.equal(v.frame().markCount, 15);
  step(30, 30);
  assert.equal(v.budgetLevel, 0.25);
  v.play(loop);
  assert.equal(v.frame().markCount, 8);
  step(90, 20);
  assert.equal(v.budgetLevel, 0.25);
  step(44, 10);
  assert.equal(v.budgetLevel, 0.25);
  step(10, 10);
  assert.equal(v.budgetLevel, 0.5);
  step(100, 10);
  assert.equal(v.budgetLevel, 1);
  assert.equal(v.frame().markCount, 30);
  assert.equal(v.options.density, 0.5);
  assert.ok(h.alive);
});

test('frameMs settles under feedback from twelve dense blizzards and recovers when the load clears', (t) => {
  const target = 16.7;
  for (const ratio of [1.1, 1.4, 3]) {
    const v = createVfx({ theme: neon, effects: [blizzard], budget: { frameMs: target } });
    for (let i = 0; i < 12; i++) v.play(blizzard, { seed: 42 + i, offset: 3 + i * 0.25, params: { density: 2.2 } });
    let dt = 1 / 60, cost = 0, changes = 0, late = 0;
    for (let i = 0; i < 1200; i++) {
      const previous = v.budgetLevel;
      v.update(dt);
      const marks = v.frame().markCount;
      if (i === 0) cost = (ratio * target - 2) / marks;
      dt = (2 + cost * marks) / 1000;
      if (v.budgetLevel !== previous) {
        changes++;
        if (i >= 300) late++;
      }
    }
    t.diagnostic(`${ratio}x: ${changes} changes, ${late} after settling, final level ${v.budgetLevel}`);
    assert.ok(late <= 3);
    assert.equal(v.budgetLevel, ratio === 1.1 ? 0.75 : ratio === 1.4 ? 0.5 : 0.25);
    for (let i = 0; i < 180; i++) v.update(0.007);
    assert.equal(v.budgetLevel, 1);
  }
});

test('automatic quality also reduces work when the particle cap is already saturated', () => {
  const v = player({ particles: 80, frameMs: 20 });
  const heavy = probe((fx) => fx.sprites({ ...grains, count: 500 }), 'loop');
  for (let i = 0; i < 4; i++) v.play(heavy);
  for (const count of [80, 60, 40, 20]) {
    assert.equal(v.frame().markCount, count);
    for (let i = 0; i < 6; i++) v.update(0.03);
  }
  for (let i = 0; i < 180; i++) v.update(0.01);
  assert.equal(v.frame().markCount, 80);
});

test('seeks, repeated frames, invalid updates and jitter near the target do not drive adaptation', () => {
  const v = player({ frameMs: 20 });
  v.play(loop);
  for (let i = 0; i < 100; i++) {
    v.update(i % 2 ? 0.018 : 0.022);
    v.update(Infinity); v.update(NaN); v.update(0); v.update(-0.1);
    v.setTime(i % 2); v.frame(); v.frame();
  }
  assert.equal(v.budgetLevel, 1);
});

const bright = probe((fx) => {
  fx.sprites({ ...grains, count: 1, glow: 1 });
  fx.sprites({ ...grains, count: 1, glow: 0 });
  fx.shape(glow, { size: 1, color: 'primary', glow: 1 });
  fx.ribbon({ path: (s) => [s, 0], segments: 2, width: 0.1, glow: 1, color: 'primary' });
  fx.light({ color: 'primary', intensity: 2, radius: 1 });
  fx.post(screenTint, { flash: true, alpha: 0.5 });
});

test('twenty stacked effects share one continuous light gain; plain marks and flashSafe are independent', () => {
  const v = createVfx({ effects: [bright], theme: { ...neon, glow: 1 }, lights: true, budget: { brightness: 6 } });
  const h = v.play(bright);
  assert.equal(v.frame().marks[15], 1);
  for (let i = 1; i < 20; i++) v.play(bright);
  for (let i = 0; i < 2; i++) {
    const f = v.frame();
    assert.equal(f.lights.length, 20);
    assert.equal(f.vertCount, 20 * 24);
    near(f.lights[0]!.intensity, 0.1);
    near(f.marks[15]!, 0.05);
    near(f.marks[MARK_FLOATS + 15]!, 1);
    for (let n = 0; n < f.vertCount; n++) near(f.verts[n * RIBBON_FLOATS + 11]!, 0.05);
    let flashes = 0;
    for (const item of f.items) if (item.kind === 'shape') {
      if (item.screen) { flashes++; near(item.t[3], 0.5); }
      else near(item.t[3], 0.05);
    }
    assert.equal(flashes, 3);
  }
  assert.ok(h.alive);
  const dark = player({ brightness: 0 });
  dark.play(bright);
  const f = dark.frame();
  assert.equal(f.marks[15], 0);
  assert.equal(f.marks[MARK_FLOATS + 15], 1);
  assert.equal(f.lights[0]!.intensity, 0);
});

test('mixed light fades its additive share faster than its ordinary coverage without exceeding the cap', () => {
  const mixed = probe((fx) => {
    fx.sprites({ ...grains, count: 1, glow: 0.5 });
    fx.shape(glow, { size: 1, color: 'primary', glow: 0.5 });
    fx.ribbon({ path: (s) => [s, 0], segments: 2, width: 0.1, glow: 0.5, color: 'primary' });
    fx.light({ color: 'primary', intensity: 2, radius: 1 });
  });
  for (const gain of [1, 0.9, 0.25, 0.01, 0]) {
    const v = createVfx({ effects: [mixed], theme: { ...neon, glow: 1 }, lights: true, budget: { brightness: 4 * gain } });
    v.play(mixed);
    const check = (alpha: number, add: number) => {
      near(alpha * add, 0.5 * gain);
      near(alpha * (1 - add), 0.5 * Math.sqrt(gain));
    };
    for (let repeat = 0; repeat < 2; repeat++) {
      const f = v.frame();
      near(f.lights[0]!.intensity, 2 * gain);
      check(f.marks[15]!, f.marks[16]!);
      for (let i = 0; i < f.vertCount * RIBBON_FLOATS; i += RIBBON_FLOATS) check(f.verts[i + 11]!, f.verts[i + 3]!);
      const shape = f.items.find((item) => item.kind === 'shape');
      assert.ok(shape);
      check(shape.t[3], shape.add);
    }
  }
});

test('without a budget, an empty budget or generous limits produce identical frame bytes and events', () => {
  function snapshot(budget?: VfxOptions['budget']) {
    const v = player(budget);
    for (let i = 0; i < 8; i++) v.play(bright, { seed: i, offset: i / 100, density: 1.5 });
    for (let i = 0; i < 20; i++) v.update(0.04);
    const f = v.frame();
    assert.equal(v.budgetLevel, 1);
    assert.equal(f.markCount, 32);
    return [f.marks.slice(0, f.markCount * MARK_FLOATS), f.verts.slice(0, f.vertCount * RIBBON_FLOATS), f.items, f.lights];
  }
  const baseline = snapshot();
  assert.deepEqual(snapshot({}), baseline);
  assert.deepEqual(snapshot({ particles: 100, effects: 10, brightness: 100, frameMs: 50 }), baseline);
  assert.deepEqual(snapshot({ particles: NaN, effects: -1, brightness: Infinity, frameMs: 0 }), baseline);
});

test('a play ended to make room reports its end once and fires nothing more; the game\'s own kill stays silent', () => {
  const sounds: string[] = [];
  const long = probe((fx) => { fx.sprites(grains); fx.sound('charge', { loop: true, at: 0.05 }); });
  const v = createVfx({ theme: neon, effects: [long, spark], budget: { effects: 1 }, on: { sound: (e) => sounds.push(e.name) } });
  let ends = 0;
  const first = v.play(long, { onEnd: () => { ends += 1; } });
  assert.ok(v.play(spark).alive);
  assert.ok(!first.alive);
  assert.equal(ends, 0);
  v.update(0.1);
  assert.equal(ends, 1);
  assert.ok(!sounds.includes('charge'), 'a loop sound of the replaced play started after it was ended');
  v.update(0.1);
  assert.equal(ends, 1);

  let told = 0;
  const own = createVfx({ theme: neon, effects: [long], on: { sound: (e) => sounds.push(e.name) } });
  own.play(long, { onEnd: () => { told += 1; } }).kill();
  own.update(0.1);
  assert.equal(told, 0);
  assert.ok(!sounds.includes('charge'));
});

test('a chain whose playing step is replaced is not left waiting', () => {
  const v = createVfx({ theme: neon, effects: [hit, spark], budget: { effects: 1 } });
  const chain = v.sequence([{ effect: hit.id }, { effect: spark.id }]);
  assert.ok(chain.alive);
  assert.ok(v.play(spark).alive);
  v.update(0.01);
  // The second step found the one slot taken by the hit that replaced the first, so the chain is over.
  assert.ok(!chain.alive);
  v.update(1);
  assert.equal(v.active, 0);
});

test('a NaN in one effect\'s light leaves the frame as it is instead of spreading to the others', () => {
  const bad = probe((fx) => fx.sprites({ ...grains, name: 'bad', sprite: 'glow', alphaOver: () => Number.NaN }));
  const good = probe((fx) => fx.sprites({ ...grains, name: 'good', sprite: 'glow' }), 'once', 'weather');
  const v = createVfx({ theme: neon, effects: [bad, good], budget: { brightness: 1 }, lights: true });
  v.play(good, { x: 1 });
  v.play(bad, { x: 2 });
  v.update(0.1);
  const f = v.frame();
  let finite = 0; let lit = 0;
  for (let i = 0; i < f.markCount; i++) {
    if (Number.isFinite(f.marks[i * MARK_FLOATS + 15]!)) finite += 1;
    if (f.marks[i * MARK_FLOATS + 16]! > 0) lit += 1;
  }
  assert.ok(lit > 0, 'the probe draws no added light, so it tests nothing');
  assert.ok(finite >= 20, `${finite} marks kept a finite alpha`);
});
