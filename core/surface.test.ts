import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import dust from '../effects/footstep/dust.ts';
import splash from '../effects/footstep/splash.ts';
import ice from '../effects/ice/hockey-stop-ice-spray.ts';
import metal from '../effects/impact/bullet-ricochet.ts';
import hit from '../effects/impact/hit-spark.ts';
import chips from '../effects/impact/surface-hit.ts';
import grass from '../effects/nature/leaf-dust-puff.ts';
import { neon } from '../themes/index.ts';
import { createVfx, view2d } from './player.ts';
import { SURFACES } from './surface.ts';
import type { EffectDef, PlayOptions, Surface, VfxOptions } from './types.ts';

const effects = [hit, metal, chips, dust, splash, ice, grass];
const expected: Record<Surface, [EffectDef, number, number, string?]> = {
  metal: [metal, 0.72, 1], stone: [chips, 0.65, 0.7, 'concrete'], dirt: [chips, 0.7, 0.85, 'dirt'],
  sand: [dust, 1.45, 1.15, 'sand'], water: [splash, 1.15, 1], wood: [chips, 0.78, 0.85, 'wood'],
  flesh: [splash, 1.32, 1], ice: [ice, 0.75, 0.95], grass: [grass, 0.85, 1], snow: [dust, 1.45, 1.15, 'snow'],
};
const surfaces = Object.keys(expected) as Surface[];
const player = (options: Partial<VfxOptions> = {}) => createVfx({ theme: neon, effects, lights: true, ...options });
const blank: EffectDef = { ...hit, build() {} };

test('all material reactions name installed, one-shot registry effects and real variants', async () => {
  const path = new URL('../registry/index.json', import.meta.url);
  // On a fresh checkout build in memory, without writing generated files into the tree.
  const registry: { effects: { id: string; timing: string; variants: { name: string }[] }[] } = existsSync(path)
    ? JSON.parse(readFileSync(path, 'utf8'))
    : (await (await import(new URL('../tools/lib/registry.mjs', import.meta.url).href)).buildRegistry()).index;
  assert.deepEqual(Object.keys(SURFACES).sort(), [...surfaces].sort());
  for (const surface of surfaces) {
    const { effect, style } = SURFACES[surface];
    const entry = registry.effects.find((e) => e.id === effect);
    assert.ok(entry, `${surface}: ${effect} is missing from the registry`);
    assert.equal(entry.timing, 'once');
    const [def, scale, intensity, variant] = expected[surface];
    assert.deepEqual([effect, style.scale, style.intensity, style.variant], [def.id, scale, intensity, variant]);
    if (variant) assert.ok(entry.variants.some((v) => v.name === variant), `${effect}: ${variant}`);
    assert.ok(style.colors ?? (variant && def.variants?.[variant]?.colors), `${surface} has its own colours`);
  }
});

for (const surface of surfaces) {
  test(`${surface}: same frames as the main play plus the styled companion, including after a move and resize`, () => {
    const warnings: string[] = [];
    const actual = player({ on: { warn: (m) => warnings.push(m) } });
    const manual = player();
    const place = { seed: 7, x: 2, y: -4, z: 3, scale: 1.25, intensity: 1.2, speed: 0.8, delay: 0.06 };
    const main: PlayOptions = { ...place, direction: [-1, 0, 0], target: [1, 2], colors: '#ff00aa', variant: 'heavy' };
    const h = actual.play(hit.id, { ...main, surface, surfaceNormal: [0, 1] });
    const a = manual.play(hit, main);
    const b = manual.play(expected[surface][0], { ...place, colors: main.colors, direction: [0, 1, 0], shared: SURFACES[surface].style });
    assert.equal(h.id, a.id);
    assert.equal(actual.active, 2);
    for (const time of [0.03, 0.19, 0.32]) {
      if (time === 0.32) for (const member of [h, a, b]) {
        member.moveTo(6, 7, 8);
        member.style({ scale: 2 });
      }
      actual.setTime(time);
      manual.setTime(time);
      assert.deepEqual(actual.frame(), manual.frame(), `frame at ${time}`);
    }
    assert.deepEqual(warnings, []);
    h.kill();
    assert.equal(h.alive, false);
    actual.update(0.01);
    assert.equal(actual.active, 0);
  });
}

for (const route of ['companion style', 'global style', 'play colors', 'handle.style'] as const) {
  test(`${route} recolours the material reaction`, () => {
    const colors = ['#00ff00', '#00aa00', '#ccffcc'];
    const styles = route === 'companion style' ? { [metal.id]: { colors } } : route === 'global style' ? { '*': { colors } } : {};
    const fx = player({ styles });
    const h = fx.play(blank, { seed: 4, surface: 'metal', colors: route === 'play colors' ? colors : undefined });
    if (route === 'handle.style') h.style({ colors });
    h.style({ scale: 1.5 });
    fx.setTime(0.15);
    const { marks, markCount } = fx.frame();
    assert.ok(markCount > 0);
    for (let i = 0; i < markCount; i += 1) {
      const rgb = marks.subarray(i * 20 + 12, i * 20 + 15);
      assert.ok(rgb[1]! > rgb[0]! && rgb[1]! > rgb[2]!, `expected green sparks, got ${rgb}`);
    }
  });
}

test('powder spreads along the ground at the contact and the flesh spray has visible drops', () => {
  for (const surface of ['sand', 'snow', 'flesh'] as const) {
    const fx = player({ yDown: true, unit: 48 });
    fx.play(blank, { surface, surfaceNormal: [0, -1], seed: 21 });
    fx.setTime(0.18);
    const { items, marks, markCount } = fx.frame();
    if (surface === 'flesh') {
      assert.ok(markCount >= 10);
      assert.ok(Math.hypot(marks[4]!, marks[5]!) > 6, 'a distinct droplet, not a pinprick');
    } else {
      const cloud = items.find((item) => item.kind === 'shape');
      assert.ok(cloud);
      const width = Math.hypot(cloud.u[0], cloud.v[0]);
      const height = Math.hypot(cloud.u[1], cloud.v[1]);
      assert.ok(width > 2 * height && Math.abs(cloud.pos[1]) < height / 2, surface);
    }
  }
});

test('every spray actually travels out along the normal, including upward- and backward-authored particles', () => {
  for (const surface of surfaces) {
    const fx = player({ yDown: true });
    fx.play(blank, { surface, direction: [0, 1, 0], surfaceNormal: [-1, 0], seed: 1 });
    fx.update(0.13);
    const { marks, markCount } = fx.frame();
    let x = 0; let y = 0;
    for (let i = 0; i < markCount; i += 1) { x += marks[20 * i]!; y += marks[20 * i + 1]!; }
    assert.ok(-x > Math.abs(y), `${surface}: expected a leftward spray, got (${x}, ${y})`);
  }
});

test('normal falls back to direction, then host rotation, then view up; world vectors follow the camera', () => {
  for (const yDown of [true, false]) {
    const up = yDown ? -1 : 1;
    for (const options of [{}, { rotation: up * Math.PI / 2 }, { direction: [0, up, 0] as const, rotation: 0 }]) {
      const fx = player({ yDown });
      fx.play(blank, { ...options, surface: 'metal', seed: 1 });
      fx.update(0.12);
      assert.ok(fx.frame().marks[1]! * up > 0);
    }
  }
  const fx = player();
  fx.play(blank, { surface: 'metal', surfaceNormal: [0, 0, 1], seed: 1 });
  fx.update(0.12);
  assert.ok(fx.frame({ ...view2d(false), right: [0, 0, 1], normal: [-1, 0, 0] }).marks[2]! > 0);
  assert.ok(fx.frame({ ...view2d(false), up: [0, 0, 1], normal: [0, -1, 0] }).marks[2]! > 0);
});

test('no surface leaves the hit frames and subsequent seeds alone; non-contacts ignore surfaces', () => {
  const actual = player(); const plain = player({ effects: [hit] });
  for (const def of [hit, { ...hit, category: 'heal', events: ['heal'] }, { ...hit, category: 'ui' },
    { ...hit, category: 'text' }, { ...hit, category: 'screen' }, { ...hit, category: 'slash', events: ['hit.miss'] }]) {
    const h = actual.play(def, def === hit ? {} : { surface: 'water' });
    assert.equal(h.id, plain.play(hit).id);
    actual.update(0.035); plain.update(0.035);
    assert.deepEqual(actual.frame(), plain.frame());
  }
});

test('a companion does not change later play ids or unseeded frames', () => {
  for (const seed of [undefined, 7]) {
    const fx = player({ seed: 17 }); const plain = player({ seed: 17 });
    const contact = fx.play(hit, { surface: 'stone', seed });
    const single = plain.play(hit, { seed });
    assert.equal(contact.id, single.id);
    assert.equal(fx.active, 2);
    const next = fx.play(hit); const reference = plain.play(hit);
    assert.equal(next.id, reference.id);
    contact.kill(); single.kill();
    fx.update(0.12); plain.update(0.12);
    assert.deepEqual(fx.frame(), plain.frame());
  }
});

test('playing the material effect itself never adds a second copy', () => {
  for (const surface of surfaces) {
    const [def] = expected[surface];
    for (const effect of [def.id, { ...def }]) {
      const fx = player(); const plain = player();
      fx.play(effect, { surface }); plain.play(effect);
      assert.equal(fx.active, 1, surface);
      fx.update(0.1); plain.update(0.1);
      assert.deepEqual(fx.frame(), plain.frame(), surface);
    }
  }
});

test('a shared surface belongs to the first contact, including in nested combos and timed sequences', () => {
  const lead = { ...blank, category: 'heal', events: ['heal'] };
  const steps = [{ effect: lead }, { event: 'strike', x: 10, after: 0 }, { effect: blank, x: 80, after: 0 }];
  for (const mode of ['compose', 'sequence', 'combo'] as const) {
    const fx = player({
      events: { strike: { effect: blank.id }, pair: { effect: 'pair', surface: 'water' } },
      effects: [blank, splash],
      combos: { pair: { steps: [{ effect: 'inner' }, steps[2]!] }, inner: { steps: steps.slice(0, 2) } },
    });
    if (mode === 'combo') fx.cue('pair');
    else fx[mode](steps, { surface: 'water' });
    assert.equal(fx.active, 4, mode);
    fx.update(0.1);
    assert.equal(fx.frame().items.find((item) => item.kind === 'shape')?.pos[0], 10, mode);
  }
});

test('a sequence remembers a shared contact after it ends; explicit step surfaces are independent', () => {
  const fx = player();
  fx.sequence([{ effect: hit }, { effect: hit }], { surface: 'stone' });
  assert.equal(fx.active, 2);
  fx.update(0.8);
  assert.equal(fx.active, 1);
  fx.clear();
  fx.compose([{ effect: hit, surface: 'metal' }, { effect: hit }, { effect: hit }], { surface: 'water' });
  assert.equal(fx.active, 5);
});

test('contact categories and events work by definition, even when the game gives the cue a different name', () => {
  for (const category of ['impact', 'footstep', 'explosion']) {
    const fx = player();
    fx.play({ ...blank, category, events: [] }, { surface: 'stone' });
    assert.equal(fx.active, 2, category);
  }
  for (const event of ['hit.light', 'bullet.impact', 'land', 'land.heavy', 'footstep', 'explode.small', 'barrel.explode', 'shield.hit']) {
    const fx = player({ effects: [{ ...blank, category: 'earth', events: [event] }, chips] });
    fx.cue(event, { surface: 'dirt' });
    assert.equal(fx.active, 2, event);
  }
});

test('cue bindings, per-play overrides and combo steps share placement and scale without leaking hit parameters', () => {
  const warnings: string[] = [];
  const fx = player({
    events: {
      strike: { effect: hit.id, surface: 'wood', surfaceNormal: [1, 0], scale: 2, params: { sparks: 22 } },
      pair: { effect: 'pair', surface: 'metal', scale: 2 },
    },
    combos: { pair: { steps: [{ effect: hit.id, params: { sparks: 22 } }] } },
    on: { warn: (m) => warnings.push(m) },
  });
  for (const [event, surface, override] of [['strike', 'wood', false], ['strike', 'snow', true], ['pair', 'metal', false]] as const) {
    const manual = player();
    const o = { seed: 5, x: 2, y: 4, scale: 1.5 };
    fx.cue(event, override ? { ...o, surface, surfaceNormal: [0, 1] } : o);
    manual.play(hit, { ...o, scale: 3, params: { sparks: 22 } });
    manual.play(expected[surface][0], { ...o, scale: 3, rotation: surface === 'wood' ? 0 : Math.PI / 2, shared: SURFACES[surface].style });
    fx.update(0.125); manual.update(0.125);
    assert.equal(fx.active, 2);
    const frame = fx.frame(); const ref = manual.frame();
    assert.deepEqual(frame.items, ref.items);
    assert.deepEqual(frame.marks.slice(0, frame.markCount * 20), ref.marks.slice(0, ref.markCount * 20));
    fx.clear();
  }
  assert.deepEqual(warnings, []);
});

test('one end callback waits for the last member; stop reaches both releases, kill and clear cancel the callback', () => {
  let ends = 0;
  const options: PlayOptions = { surface: 'stone', onEnd: () => { ends += 1; } };
  const fx = player();
  const h = fx.play(hit, options);
  fx.update(0.55);
  assert.equal(h.alive, true);
  assert.equal(ends, 0);
  fx.update(0.2);
  assert.equal(ends, 1);
  const loops = player({ effects: [{ ...chips, timing: 'loop', release: 0.2 }] });
  const both = loops.play({ ...hit, timing: 'loop', release: 0.1 }, options);
  both.stop();
  loops.update(0.25);
  assert.equal(loops.active, 0);
  assert.equal(ends, 2);
  fx.play(hit, options).kill();
  fx.update(1);
  fx.play(hit, options);
  fx.clear();
  fx.update(1);
  assert.equal(ends, 2);
});

test('the main style sets the delay and relative scale; live parameter changes stay on their own effect', () => {
  const warnings: string[] = [];
  const fx = player({ styles: { [hit.id]: { scale: 2, delay: 0.2 } }, on: { warn: (m) => warnings.push(m) } });
  const manual = player();
  const h = fx.play(hit, { surface: 'metal', seed: 1, direction: [1, 0, 0] });
  const o = { seed: 1, direction: [1, 0, 0] as const, scale: 2, delay: 0.2 };
  manual.play(hit, { ...o, params: { embers: 7 } });
  manual.play(metal, { ...o, shared: SURFACES.metal.style });
  h.style({ params: { embers: 7 } });
  fx.update(0.1); manual.update(0.1);
  assert.equal(fx.frame().markCount, 0);
  fx.update(0.2); manual.update(0.2);
  assert.deepEqual(warnings, []);
  assert.deepEqual(fx.frame(), manual.frame());
});

test('follow samples the contact once per update, including while only the longer companion is left', () => {
  let calls = 0;
  const fx = player();
  fx.play({ ...blank, duration: 0.15 }, { surface: 'water', follow: () => [++calls, 4] });
  for (let i = 1; i <= 3; i += 1) {
    fx.update(0.1);
    const ring = fx.frame().items.find((item) => item.kind === 'shape');
    assert.equal(calls, i);
    assert.equal(ring?.pos[0], i);
  }
});

test('unknown material names warn once per name, including the empty string, without changing the hit', () => {
  const warnings: string[] = [];
  const fx = player({ on: { warn: (m) => warnings.push(m) } });
  const plain = player();
  for (const surface of ['stoen', '', 'stoen', '', 'constructor', 'constructor']) {
    fx.play(hit, { surface: surface as Surface }); plain.play(hit);
  }
  fx.update(0.1); plain.update(0.1);
  assert.deepEqual(fx.frame(), plain.frame());
  assert.equal(warnings.length, 3);
  assert.match(warnings[0]!, /surface "stoen"/);
  assert.match(warnings[1]!, /surface ""/);
  assert.match(warnings[2]!, /surface "constructor"/);
});

test('a missing companion warns once and leaves the hit intact; add installs it without a restart', () => {
  const warnings: string[] = [];
  const fx = player({ effects: [hit], on: { warn: (m) => warnings.push(m) } });
  const plain = player();
  for (let i = 0; i < 2; i += 1) { fx.play(hit, { surface: 'water' }); plain.play(hit); }
  assert.deepEqual(fx.frame(), plain.frame());
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /footstep\.splash/);
  fx.add(splash);
  fx.play(hit, { surface: 'water' });
  assert.equal(fx.active, 4);
});
