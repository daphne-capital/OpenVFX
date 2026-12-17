import assert from 'node:assert/strict';
import { test } from 'node:test';
import audio from '../effects/ambient/audio-reactive.ts';
import orbit from '../effects/aura/orbit-motes.ts';
import rune from '../effects/aura/rune-ring.ts';
import spark from '../effects/impact/hit-spark.ts';
import bounce from '../effects/light/crystal-bounce.ts';
import moth from '../effects/nature/moth-landing.ts';
import bolt from '../effects/projectile/bolt.ts';
import grenade from '../effects/projectile/grenade-lob.ts';
import dust from '../effects/smoke/dust-cloud.ts';
import meter from '../effects/tech/multimeter-needle-sweep.ts';
import warp from '../effects/teleport/warp-in.ts';
import iris from '../effects/transition/iris.ts';
import thruster from '../effects/vehicle/thruster.ts';
import { glow } from '../shapes/basic.ts';
import { neon } from '../themes/index.ts';
import { createVfx } from './player.ts';
import type { EffectDef, SignalEvent, StandardEvent } from './types.ts';

function listen() {
  const events: StandardEvent[] = [];
  const vfx = createVfx({ theme: neon, effects: [], onStandard: e => events.push(e) });
  const times = (name: string) => events.filter(e => e.name === name).map(e => +e.time.toFixed(6));
  return { events, vfx, times };
}

test('one long update: start, hit, maximum light and end have scheduled game times and effect ages', () => {
  const { events, vfx, times } = listen();
  const h = vfx.play(bolt, { delay: 0.2, speed: 2 });
  vfx.frame();
  vfx.update(0.1);
  assert.equal(events.length, 0);
  vfx.update(1);
  assert.deepEqual(events.map(e => e.name), ['start', 'impact', 'peak', 'end']);
  assert.ok(events.every(e => e.id === h.id && e.effect === bolt.id));
  assert.deepEqual(times('start'), [0.2]);
  assert.deepEqual(times('impact'), [0.41]);
  assert.equal(events[1]?.age, 0.42);
  assert.ok(Math.abs(events[2]!.age - 0.45) < 0.002);
  assert.deepEqual(times('end'), [0.7]);
  assert.equal(vfx.frame().lights.length, 0);
});

test('the light estimate follows the built parameters; a style change cannot give a second peak', () => {
  const { events, vfx, times } = listen();
  const h = vfx.play(bolt, { variant: 'needle' });
  vfx.update(0.3);
  assert.deepEqual(times('impact'), [0.22]);
  assert.ok(Math.abs(events[2]!.age - 0.25) < 0.002);
  h.style({ level: 0.4, speed: 0.5 });
  vfx.update(2);
  assert.equal(times('peak').length, 1);
  assert.deepEqual(times('end'), [1.7]);
});

test('loop: one peak per period through a coarse update, none during release', () => {
  const { events, vfx, times } = listen();
  const h = vfx.play(rune, { hold: 12, speed: 2 });
  vfx.update(11.99);
  assert.deepEqual(times('peak'), [0.75, 3.75, 6.75, 9.75]);
  vfx.update(0.35);
  assert.ok(h.alive);
  vfx.update(0.02);
  assert.deepEqual(times('end'), [12.35]);
  assert.equal(events.at(-1)?.name, 'end');
  assert.equal(h.alive, false);
});

test('sustained: manual stop starts the release, then end and onEnd', () => {
  const { events, vfx, times } = listen();
  let done = false;
  const h = vfx.play(orbit, { onEnd() { done = events.at(-1)?.name === 'end'; } });
  vfx.update(1);
  h.stop();
  vfx.update(0.64);
  assert.deepEqual(times('peak'), [1]);
  assert.deepEqual(times('end'), []);
  vfx.update(0.02);
  assert.deepEqual(times('end'), [1.65]);
  assert.equal(done, true);
});

test('reactive: level, hold and release with a peak at the very start of each period', () => {
  const { events, vfx, times } = listen();
  vfx.play(thruster, { hold: 2, level: 0.75 });
  vfx.update(3);
  assert.deepEqual(events.map(e => e.name), ['start', 'peak', 'peak', 'end']);
  assert.deepEqual(times('peak'), [0, 1]);
  assert.deepEqual(times('end'), [2.4]);
});

test('aliases distinguish landings from arrivals, retain useful cues and never double count hit-pause', () => {
  const { vfx, times, events } = listen();
  for (const def of [moth, warp, grenade, spark, iris]) vfx.play(def);
  vfx.update(3);
  assert.deepEqual(times('impact'), [0, 0.68, 1.25, 1.464]);
  assert.deepEqual(times('arrive'), [0.3]);
  assert.equal(times('covered').length, 1);
  assert.equal(times('end').length, 5);
  assert.deepEqual(events.map(e => e.time), events.map(e => e.time).sort((a, b) => a - b));
});

test('authored peak wins, and an authored end of travel is not the end of the play', () => {
  const { vfx, times } = listen();
  vfx.play(meter);
  vfx.update(2);
  assert.deepEqual(times('peak'), [0.34]);
  vfx.play(bounce);
  vfx.update(2);
  assert.deepEqual(times('travel-end'), [2.98]);
  assert.deepEqual(times('end'), [1.35, 3.5]);
});

test('setTime skips passed cues, permits replay, and kill/clear never synthesize end', () => {
  const { vfx, events, times } = listen();
  const h = vfx.play(bolt);
  vfx.setTime(0.6);
  vfx.update(0.1);
  assert.deepEqual(events, []);
  vfx.setTime(0);
  vfx.update(0.1);
  h.kill();
  vfx.update(1);
  vfx.play(rune);
  vfx.clear();
  vfx.update(10);
  assert.deepEqual(times('start'), [0]);
  assert.equal(events.length, 1);
});

test('a hold ending exactly at the first peak includes it, even at zero', () => {
  for (const [def, hold] of [[orbit, 1], [thruster, 0]] as const) {
    const { vfx, times } = listen();
    vfx.play(def, { hold });
    vfx.update(2);
    assert.deepEqual(times('peak'), [hold]);
  }
});

test('a short play peaks at stop, and a late start skips earlier periods', () => {
  const { events, vfx, times } = listen();
  const h = vfx.play(orbit);
  vfx.update(0.25);
  h.stop();
  vfx.update(0.75);
  assert.deepEqual(times('peak'), [0.25]);
  vfx.play(rune, { offset: 600 });
  vfx.update(2);
  assert.deepEqual(times('start'), [0, 1]);
  assert.deepEqual(times('peak'), [0.25, 2.5]);
  assert.equal(events.at(-1)?.age, 601.5);
});

test('a drum hit alone is not a collision, and a throwing listener cannot swallow onEnd', () => {
  const warnings: string[] = []; let done = false;
  const { times, vfx } = listen();
  vfx.play(audio, { hold: 1 });
  vfx.update(2);
  assert.deepEqual(times('impact'), []);
  const player = createVfx({ theme: neon, effects: [bolt], on: { warn: m => warnings.push(m) },
    onStandard() { throw Error('listener failed'); } });
  player.play(bolt, { onEnd() { done = true; } });
  player.update(1);
  assert.equal(done, true);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /listener failed/);
});

test('the old per-play and host signal stream is identical with or without standard events', () => {
  const run = (enabled: boolean) => {
    const own: string[] = []; const host: SignalEvent[] = []; const standard: StandardEvent[] = [];
    const vfx = createVfx({ theme: neon, effects: [], on: { signal: e => host.push(e) },
      ...(enabled ? { onStandard: (e: StandardEvent) => standard.push(e) } : {}) });
    vfx.play(bolt, { onSignal: name => own.push(name) });
    vfx.update(0.419);
    assert.deepEqual(host, []);
    vfx.update(0.002);
    assert.deepEqual(own, ['hit']);
    vfx.update(1);
    return { own, host, standard };
  };
  const before = run(false);
  assert.deepEqual(before, { own: ['hit'], host: [{ name: 'hit', effect: bolt.id, id: 1 }], standard: [] });
  const after = run(true);
  assert.deepEqual(after.host, before.host);
  assert.deepEqual(after.own, before.own);
  assert.equal(after.standard.length, 4);
});

test('no lights: measure a separate build once, cache it, and fall back when there is no drawing', () => {
  const { vfx, times } = listen();
  let calls = 0;
  const def: EffectDef = { ...bolt, build(fx) {
    fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 1, color: 'primary', alphaOver: 1, sizeOver: u => {
      calls++;
      return 1 - Math.abs(u - 0.75);
    } });
  } };
  vfx.play(def);
  vfx.update(1);
  assert.ok(calls > 0);
  const measured = calls;
  vfx.play(def);
  vfx.update(1);
  assert.equal(calls, measured);
  vfx.play({ ...bolt, build() {} });
  vfx.update(1);
  assert.deepEqual(times('peak'), [0.75, 1.75, 2.3]);
});

test('dust cloud peaks with its expanding particles, not its initial light', () => {
  const { vfx, times } = listen();
  vfx.play(dust, { seed: 1 });
  vfx.update(dust.duration);
  assert.equal(times('peak').length, 1);
  assert.ok(Math.abs(times('peak')[0]! - 1.29) < 0.08);
});

const swell = (u: number) => 1 - Math.abs(u - 0.75);
const drawings: Record<string, EffectDef['build']> = {
  particles: fx => fx.sprites({ sprite: 'disc', count: 1, life: 1, size: 1, color: 'primary', alphaOver: 1,
    each(p) { p.size *= swell(p.u); } }),
  ribbons: fx => fx.ribbon({ path: (s, u) => [s * swell(u), 0], width: 1, color: 'primary', taper: () => 1 }),
  shapes: fx => fx.shape(glow, { size: [2, 1], color: 'primary', alpha: swell }),
  simulation: fx => fx.sim({ init: () => 0, step() {}, draw(_s, pen, t) {
    pen.mark({ x: 0, y: 0, size: swell(t), sprite: 'disc', color: 'primary' });
  } }),
};
for (const [kind, draw] of Object.entries(drawings)) {
  test(`peak measures drawn ${kind} despite a much earlier light`, () => {
    const { vfx, times } = listen();
    const def: EffectDef = { ...bolt, build(fx) {
      draw(fx);
      fx.light({ color: 'core', radius: 3, intensity: u => 100 * (1 - u) });
    } };
    vfx.play(def);
    vfx.update(1);
    assert.deepEqual(times('peak'), [0.75]);
  });
}

test('peak cache distinguishes theme objects, even with the same theme id', () => {
  const alternate = { ...neon, chunk: neon.chunk * 2 };
  let samples = 0;
  const def: EffectDef = { ...bolt, build(fx) {
    const centre = fx.look.theme.chunk === neon.chunk ? 0.25 : 0.75;
    fx.shape(glow, { size: 1, color: 'core', alpha: u => { samples++; return 1 - Math.abs(u - centre); } });
  } };
  const { vfx, times } = listen();
  for (const theme of [neon, alternate]) { vfx.play(def, { theme }); vfx.update(1); }
  const measured = samples;
  for (const theme of [alternate, neon]) { vfx.play(def, { theme }); vfx.update(1); }
  assert.deepEqual(times('peak'), [0.25, 1.75, 2.75, 3.25]);
  assert.equal(samples, measured);
});

test('a nested update cannot reuse the cue buffer still being delivered', () => {
  const seen: StandardEvent[] = [];
  const vfx = createVfx({ theme: neon, effects: [], onStandard(e) {
    seen.push(e);
    if (seen.length === 1) { vfx.play(bolt); vfx.update(1); }
  } });
  vfx.play(bolt);
  vfx.update(1);
  for (let i = 0; i < 50; i++) vfx.update(0.01);
  vfx.play(bolt);
  vfx.update(1);
  assert.deepEqual(seen.map(e => e.id), [1, 2, 2, 2, 2, 1, 1, 1, 3, 3, 3, 3]);
  for (const id of [1, 2, 3]) {
    assert.deepEqual(seen.filter(e => e.id === id).map(e => e.name), ['start', 'impact', 'peak', 'end']);
  }
});
