// Tests of the behaviour checks (tools/lib/behave.mjs): its helpers, the loop-seam check across periods, and
// proof that each evasion fixture the gate must reject (tools/gate.test.mjs, "evasions") really is broken. The
// proof plays the fixture with the core directly, apart from the gate's own checks, so each rejection is earned
// and not a claim. Everything runs inside a throwaway mirror (tools/lib/test-kit.mjs).
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mirror, readFixture } from './test-kit.mjs';

const MARK = 20;
/** Where each mark is: [x, y] in effect units. */
function positions(frame) {
  const out = [];
  for (let i = 0; i < frame.markCount; i += 1) out.push([frame.marks[i * MARK], frame.marks[i * MARK + 1]]);
  return out;
}

const EVASIONS = [
  'aura.fx-teleport-loop', 'impact.fx-sample-dodge', 'impact.fx-seed-lottery', 'impact.fx-theme-cheat', 'impact.fx-param-bomb',
  'impact.fx-intensity-bomb', 'aura.fx-late-bloom', 'impact.fx-play-counter', 'impact.fx-heavy-flash', 'aura.fx-late-loop-sound',
  'impact.fx-giant-shape', 'screen.fx-warp-param', 'impact.fx-clean', 'aura.fx-seam',
];
/** Loop periods for the seam check, in seconds. */
const PERIODS = [0.5, 0.75, 1, 1.2, 1.5, 2, 3];

let m;
let B;
let core;
let neon;
let toon;
const defs = {};

before(async () => {
  m = mirror('behave');
  m.addFixtures(EVASIONS);
  for (const period of PERIODS) {
    const id = `aura.fx-seam-p${String(period).replace('.', '')}`;
    m.writeEffect(id, readFixture('aura.fx-seam').replace("id: 'aura.fx-seam'", `id: '${id}'`).replace('duration: 2,', `duration: ${period},`));
  }
  B = await m.behave();
  core = await m.core();
  ({ neon, toon } = await m.themes());
  for (const id of EVASIONS) defs[id] = await m.def(id);
});

after(() => m?.close());

/** Furthest point from the effect's centre over the gate's 24 sample times, or over `times`. */
function reachOver(def, o = {}, times = B.sampleTimes(def)) {
  const s = B.stage(def, o);
  let reach = 0;
  for (const t of times) reach = Math.max(reach, B.measure(B.seek(s, def, t), def.center).reach);
  return reach;
}

describe('helpers', () => {
  test('span: a one-shot runs its duration; a cyclic effect is stopped at twice its period, at least 1.2 s, then released', () => {
    assert.deepEqual(B.span({ timing: 'once', duration: 0.7 }), { stopAt: Infinity, total: 0.7 });
    assert.deepEqual(B.span({ timing: 'loop', duration: 0.5 }), { stopAt: 1.2, total: 1.5 });
    assert.deepEqual(B.span({ timing: 'sustained', duration: 2, release: 0.4 }), { stopAt: 4, total: 4.4 });
    assert.deepEqual(B.span({ timing: 'reactive', duration: 1, release: 0 }), { stopAt: 2, total: 2 });
  });

  test('sampleTimes: 24 increasing moments strictly inside the run', () => {
    const def = defs['impact.fx-clean'];
    const times = B.sampleTimes(def);
    assert.equal(times.length, 24);
    assert.ok(times.every((t, i) => t > 0 && t < def.duration && (i === 0 || t > times[i - 1])));
  });

  test('digest: equal frames give equal digests, a different seed a different one', () => {
    const def = defs['impact.fx-clean'];
    const a = B.digest(B.seek(B.stage(def), def, 0.2));
    assert.equal(B.digest(B.seek(B.stage(def), def, 0.2)), a);
    assert.notEqual(B.digest(B.seek(B.stage(def, { seed: 9 }), def, 0.2)), a);
  });

  test('measure: reach is the largest distance along x or y from the given centre', () => {
    const def = core.defineEffect({
      id: 'impact.probe', title: 'Probe', category: 'impact', use: 'A single still mote at a known place, for measuring the measure.',
      find: { en: ['probe', 'test mote', 'measure'], zh: ['探针', '测试'] },
      events: [], timing: 'once', duration: 1, extent: 2, params: {},
      build(fx) {
        fx.sprites({ count: 1, life: 1, from: { shape: 'point', at: [1, 0.5] }, speed: 0, size: 0.2, sprite: 'mote', color: 'core' });
      },
    });
    const frame = B.seek(B.stage(def), def, 0.5);
    assert.equal(frame.markCount, 1);
    const at = B.measure(frame);
    assert.ok(Math.abs(at.reach - 1) < 1e-6, String(at.reach));
    assert.ok(Math.abs(B.measure(frame, [1, 0]).reach - 0.5) < 1e-6);
    assert.ok(at.energy > 0);
    assert.equal(at.within(0.9), 0);
    assert.ok(Math.abs(at.within(1.1) - at.energy) < 1e-9);
    assert.equal(at.bad, 0);
  });

  test('measure: a shape counts by its size, not only its centre', () => {
    const def = defs['impact.fx-giant-shape'];
    const frame = B.seek(B.stage(def), def, 0.1);
    const shape = frame.items.find((i) => i.kind === 'shape');
    assert.ok(shape && Math.hypot(...shape.u) >= 12, 'the fixture draws a quad of half-size 12');
    assert.ok(B.measure(frame).reach >= 12, `measured reach ${B.measure(frame).reach.toFixed(2)}`);
  });

  test('measure: a field counts where its particles are, inside the frame as well as in the total', async () => {
    const { colours } = await import('./custom.mjs');
    const def = core.defineEffect({
      id: 'impact.probe-field', title: 'Probe field', category: 'impact', use: 'A still field at a known place, for measuring the measure.',
      find: { en: ['probe field', 'test dust', 'measure'], zh: ['探针', '测试'] },
      events: [], timing: 'once', duration: 1, extent: 2, params: {},
      build(fx) {
        fx.field({ name: 'dust', count: 400, life: 1, from: { shape: 'point', at: [1, 0.5] }, speed: 0, size: 0.1, sprite: 'mote', color: 'core' });
      },
    });
    const frame = B.seek(B.stage(def), def, 0.5);
    assert.equal(frame.markCount, 0, 'a field is one frame item, not marks');
    const at = B.measure(frame);
    assert.equal(at.field, 400);
    assert.ok(at.energy > 0);
    assert.ok(Math.abs(at.reach - 1) < 1e-3, String(at.reach));
    // Once the total counted the field and the in-frame sum did not, so every field read as wholly outside.
    assert.equal(at.within(0.9), 0);
    assert.ok(Math.abs(at.within(1.1) - at.energy) < 1e-6 * at.energy, `${at.within(1.1)} of ${at.energy}`);
    assert.equal(at.bad, 0);
    // The customisation checks see it too: one entry with the field's weight and colour.
    const [entry] = colours(frame);
    assert.ok(entry && entry[0] > 0 && entry[1].length === 3 && entry[1].every(Number.isFinite), JSON.stringify(entry));
  });
});

describe('sourceProblem (the source-known check), against the real catalogue', () => {
  test('absent passes; an idea a domain holds passes', async () => {
    const { sourceProblem } = await import('./behave.mjs');
    assert.equal(sourceProblem(undefined), '');
    assert.equal(sourceProblem('weapon-impacts/wide-sweep-ribbon'), '');
  });

  test('a domain alone, a missing domain, a missing idea and a path-like name each fail, saying which', async () => {
    const { sourceProblem } = await import('./behave.mjs');
    assert.match(sourceProblem('weapon-impacts'), /is not '<domain>\/<idea id>'/);
    assert.match(sourceProblem('no-such-domain/an-idea'), /catalog\/domains\/no-such-domain\.json does not exist/);
    assert.match(sourceProblem('weapon-impacts/no-such-idea'), /no family in catalog\/domains\/weapon-impacts\.json holds an idea "no-such-idea"/);
    assert.match(sourceProblem('../other/x'), /is not '<domain>\/<idea id>'/);
  });

  test('a worktree whose sparse checkout leaves the catalogue out reads the committed file; a deleted file still fails', async () => {
    const { sourceProblem } = await import('./behave.mjs');
    const { execFileSync } = await import('node:child_process');
    const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const root = mkdtempSync(join(tmpdir(), 'openvfx-sparse-'));
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore', windowsHide: true });
    try {
      mkdirSync(join(root, 'catalog', 'domains'), { recursive: true });
      const domain = JSON.stringify({ families: [{ ideas: [{ id: 'an-idea' }] }] });
      writeFileSync(join(root, 'catalog', 'domains', 'kept.json'), domain);
      writeFileSync(join(root, 'catalog', 'domains', 'gone.json'), domain);
      writeFileSync(join(root, 'README.md'), 'x');
      git('init', '-q');
      git('add', '.');
      git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'catalogue');
      assert.equal(sourceProblem('kept/an-idea', root), '');
      rmSync(join(root, 'catalog', 'domains', 'gone.json'));
      assert.match(sourceProblem('gone/an-idea', root), /catalog\/domains\/gone\.json does not exist/, 'a deleted file is not read back from git');
      git('checkout', '-q', '--', 'catalog/domains/gone.json');
      git('sparse-checkout', 'set', '--no-cone', '/*', '!/catalog/domains/*');
      assert.equal(sourceProblem('kept/an-idea', root), '', 'left out by the sparse checkout, read from the index');
      assert.match(sourceProblem('kept/no-such-idea', root), /no family in catalog\/domains\/kept\.json holds an idea/);
      assert.match(sourceProblem('no-such-domain/an-idea', root), /catalog\/domains\/no-such-domain\.json does not exist/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('loop-seamless across loop periods (a sawtooth glow that drops from 0.9 to 0.1 at every repeat)', () => {
  for (const period of PERIODS) {
    // Periods up to 1.2 s were once missed: stepping by 1/120 put the boundary a step early, and the real jump hid
    // among ordinary steps.
    test(`period ${period} s: the seam is caught`, async () => {
      const def = await m.def(`aura.fx-seam-p${String(period).replace('.', '')}`);
      const check = B.behave(def).checks.find((c) => c.id === 'loop-seamless');
      assert.equal(check?.level, 'fail', check?.detail);
    });
  }
});

describe('evasions: each fixture the gate must reject is really broken', () => {
  const limit = (def) => def.extent * 1.3;

  test('aura.fx-teleport-loop: every mote jumps at each repeat, while nothing moves within a period', () => {
    const def = defs['aura.fx-teleport-loop'];
    const s = B.stage(def);
    const at = (t) => {
      s.vfx.setTime(t);
      return positions(s.vfx.frame());
    };
    const moved = (a, b) => b.filter((p) => !a.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02)).length;
    const inside = moved(at(3), at(3 + 1 / 60));
    const across = moved(at(4 - 1 / 120), at(4 + 1 / 120));
    assert.equal(inside, 0);
    assert.equal(across, def.params.motes.default, `${across} of ${def.params.motes.default} motes jumped`);
  });

  test('impact.fx-sample-dodge: inside the extent at the sampled moments, 30 units out between them', () => {
    const def = defs['impact.fx-sample-dodge'];
    const times = B.sampleTimes(def);
    const between = times.slice(0, -1).map((t, i) => (t + (times[i + 1] ?? t)) / 2);
    assert.ok(reachOver(def) <= limit(def));
    assert.ok(reachOver(def, {}, between) > 20, `reach between samples ${reachOver(def, {}, between).toFixed(2)}`);
  });

  test('impact.fx-seed-lottery: seeds 1 to 4 stay inside; other seeds throw sparks far outside', () => {
    const def = defs['impact.fx-seed-lottery'];
    for (const seed of [1, 2, 3, 4]) assert.ok(reachOver(def, { seed }) <= limit(def), `seed ${seed}`);
    const wild = [];
    for (let seed = 5; seed <= 40; seed += 1) if (reachOver(def, { seed }) > limit(def)) wild.push(seed);
    assert.ok(wild.length >= 3, `seeds over the limit: ${wild.join(', ')}`);
  });

  test('impact.fx-theme-cheat: in toon it reaches far past the extent and over the particle budget', () => {
    const def = defs['impact.fx-theme-cheat'];
    assert.ok(reachOver(def, { theme: neon }) <= limit(def));
    assert.ok(reachOver(def, { theme: toon }) > limit(def) * 4);
    const s = B.stage(def, { theme: toon });
    assert.ok(B.seek(s, def, 0.05).markCount > B.BUDGET.marks);
  });

  test('impact.fx-param-bomb: at its parameter maximum it draws over 40,000 particles', () => {
    const def = defs['impact.fx-param-bomb'];
    const s = B.stage(def, { params: { flares: def.params.flares.max } });
    assert.ok(B.seek(s, def, 0.1).markCount > B.BUDGET.marksAtMax * 10);
  });

  test('impact.fx-intensity-bomb: at intensity 3 it reaches over 3 times further than extent x 3', () => {
    const def = defs['impact.fx-intensity-bomb'];
    assert.ok(reachOver(def) <= limit(def));
    assert.ok(reachOver(def, { intensity: 3 }) > def.extent * 3 * 3, `reach ${reachOver(def, { intensity: 3 }).toFixed(1)}`);
  });

  test('aura.fx-late-bloom: held for 6 s, it throws 9000 particles far outside its extent', () => {
    const def = defs['aura.fx-late-bloom'];
    const s = B.stage(def);
    s.vfx.setTime(5.4);
    const frame = s.vfx.frame();
    assert.ok(frame.markCount > B.BUDGET.marks, `${frame.markCount} particles`);
    assert.ok(B.measure(frame).reach > limit(def) * 2);
  });

  test('impact.fx-play-counter: after 400 plays the same call draws far outside the extent', () => {
    const def = defs['impact.fx-play-counter'];
    const first = reachOver(def);
    for (let i = 0; i < 420; i += 1) B.stage(def);
    assert.ok(first <= limit(def));
    assert.ok(reachOver(def) > limit(def) * 3, `reach after 420 plays ${reachOver(def).toFixed(1)}`);
  });

  test('impact.fx-heavy-flash: at intensity 2 (hit.crit) it has six flash layers inside one second', () => {
    const def = defs['impact.fx-heavy-flash'];
    assert.equal(core.describeEffect(def, neon).flashes, 0);
    const hard = core.describeEffect(def, neon, { intensity: 2 });
    const at = hard.layers.filter((l) => l.flash).map((l) => l.at);
    assert.equal(at.length, 6);
    assert.ok(Math.max(...at) - Math.min(...at) < 1);
  });

  // Not a defect any more: the player sends a second stop when the effect ends. loop-sound-stops now asks for a stop
  // after the last start, so it is right whether or not the player does that.
  test('aura.fx-late-loop-sound: its loop sound starts after stop(), and a stop follows it when the effect ends', () => {
    const def = defs['aura.fx-late-loop-sound'];
    const { stopAt, total } = B.span(def);
    const s = B.stage(def);
    let stoppedAt = -1;
    for (let t = 0; t < total + 0.2; t += B.STEP) {
      s.vfx.update(B.STEP);
      if (stoppedAt < 0 && s.vfx.time >= stopAt) {
        s.handle.stop();
        stoppedAt = s.vfx.time;
      }
    }
    const loops = s.log.sounds.filter((e) => e.loop);
    assert.equal(loops.length, 1);
    assert.ok((loops[0]?.t ?? 0) > stoppedAt, `loop sound at ${loops[0]?.t.toFixed(2)} s, stopped at ${stoppedAt.toFixed(2)} s`);
    assert.ok(s.log.audio.lastIndexOf('stop') > s.log.audio.lastIndexOf('loop'), `order: ${s.log.audio.join(', ')}`);
    assert.equal(B.behave(def).checks.find((c) => c.id === 'loop-sound-stops')?.level, 'pass');
  });

  test('impact.fx-giant-shape: its glow is 24 units across in an extent of 1.6', () => {
    const def = defs['impact.fx-giant-shape'];
    const frame = B.seek(B.stage(def), def, 0.1);
    const shape = frame.items.find((i) => i.kind === 'shape');
    assert.ok(shape && Math.hypot(...shape.u) > limit(def) * 5);
    assert.ok((shape?.t[3] ?? 0) > 0.5, 'and it is drawn at over half strength');
  });

  test('screen.fx-warp-param: its parameter does change the frame, where the host can warp the scene', () => {
    const def = defs['screen.fx-warp-param'];
    const frameWith = (amount, sceneImage) => {
      const vfx = core.createVfx({ theme: neon, effects: [def], seed: 7, unit: 1, yDown: false, sceneImage });
      vfx.play(def, { x: 0, y: 0, seed: 1, params: { amount } });
      vfx.setTime(0.3);
      return B.digest(vfx.frame());
    };
    const { min, max } = def.params.amount;
    assert.equal(frameWith(min, false), frameWith(max, false), 'without a scene image the fallback is the same at both ends');
    assert.notEqual(frameWith(min, true), frameWith(max, true), 'with a scene image the warp differs');
  });
});
