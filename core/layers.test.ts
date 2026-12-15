// The layer compiler turns specs into draw functions of (seed, age). These tests drive it through the public player,
// with small probe effects whose right answer can be worked out by hand: counts, emit windows, lifetimes, timing
// modes, loops and seams, stop layers, release, attack, text, trails, sims, density and intensity.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { neon, toon } from '../themes/index.ts';
import { glow } from '../shapes/basic.ts';
import bolt from '../effects/projectile/bolt.ts';
import { defineEffect } from './define.ts';
import { ease } from './curve.ts';
import { createVfx, resolveLook, view2d } from './player.ts';
import type { Frame } from './frame.ts';
import type { EffectDef, Fx, ParamSpec, PlayOptions, Theme, Timing } from './types.ts';

interface Probe {
  timing?: Timing;
  duration?: number;
  release?: number;
  attack?: number;
  params?: Record<string, ParamSpec>;
  build(fx: Fx): void;
}

function probe(p: Probe): EffectDef {
  const cyclic = p.timing === 'loop' || p.timing === 'sustained' || p.timing === 'reactive';
  return defineEffect({
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing: p.timing ?? 'once',
    duration: p.duration ?? 2, release: p.release ?? (cyclic ? 0.5 : undefined), attack: p.attack, extent: 4,
    params: p.params ?? {}, build: p.build,
  });
}

function start(def: EffectDef, o: PlayOptions = {}, sys: { theme?: Theme; density?: number; reduced?: boolean } = {}) {
  const vfx = createVfx({ theme: sys.theme ?? neon, effects: [def], unit: 1, density: sys.density, reducedMotion: sys.reduced });
  const handle = vfx.play(def, { seed: 3, ...o });
  return { vfx, handle };
}

interface Mark { x: number; y: number; size: number; alpha: number; r: number; g: number; b: number; rand: number; u: number }
function marksOf(f: Frame): Mark[] {
  const out: Mark[] = [];
  for (let i = 0; i < f.markCount; i += 1) {
    const m = f.marks.subarray(i * 20, i * 20 + 20);
    out.push({
      x: m[0] ?? 0, y: m[1] ?? 0, size: Math.hypot(m[8] ?? 0, m[9] ?? 0), alpha: m[15] ?? 0,
      r: m[12] ?? 0, g: m[13] ?? 0, b: m[14] ?? 0, rand: m[18] ?? 0, u: m[19] ?? 0,
    });
  }
  return out;
}

function countAt(def: EffectDef, t: number, o: PlayOptions = {}, sys: { density?: number; reduced?: boolean } = {}): number {
  const { vfx } = start(def, o, sys);
  vfx.setTime(t);
  return vfx.frame().markCount;
}

function shapeAt(def: EffectDef, t: number): { u: number; alpha: number } | null {
  const { vfx } = start(def);
  vfx.setTime(t);
  const item = vfx.frame().items.find((i) => i.kind === 'shape');
  return item && item.kind === 'shape' ? { u: item.t[1], alpha: item.t[3] } : null;
}

const still = { sprite: 'disc' as const, size: 0.1, color: 'core' as const, alphaOver: 1, speed: 0 };

describe('sprites: bursts', () => {
  test('a burst with no emit window releases exactly `count` particles at once', () => {
    const def = probe({ duration: 6, build: (fx) => fx.sprites({ ...still, count: 25, life: 5 }) });
    for (const t of [0.001, 1, 4.9]) assert.equal(countAt(def, t), 25, `at ${t}s`);
    assert.equal(countAt(def, 5.1), 0, 'gone after its life');
  });

  test('count 0, rate 0 and negative counts draw nothing at any time', () => {
    for (const spec of [{ count: 0 }, { rate: 0 }, { count: -4 }]) {
      const def = probe({ build: (fx) => fx.sprites({ ...still, life: 1, ...spec }) });
      for (const t of [0, 0.1, 0.5, 1.5]) assert.equal(countAt(def, t), 0, `${JSON.stringify(spec)} at ${t}s`);
    }
  });

  test('an emit window spreads the births evenly across it', () => {
    const def = probe({ duration: 6, build: (fx) => fx.sprites({ ...still, count: 100, emit: 1, life: 5 }) });
    for (let t = 0.05; t < 1; t += 0.1) {
      const n = countAt(def, t);
      assert.ok(Math.abs(n - 100 * t) <= 1, `${n} born by ${t.toFixed(2)}s, expected about ${(100 * t).toFixed(0)}`);
    }
    assert.equal(countAt(def, 1.01), 100);
  });

  test('`at` delays the layer', () => {
    const def = probe({ build: (fx) => fx.sprites({ ...still, at: 0.5, count: 10, life: 1 }) });
    assert.equal(countAt(def, 0.49), 0);
    assert.equal(countAt(def, 0.51), 10);
    assert.equal(countAt(def, 1.49), 10);
    assert.equal(countAt(def, 1.51), 0);
  });

  test('every particle dies within its picked life and none earlier than the shortest', () => {
    const def = probe({ build: (fx) => fx.sprites({ ...still, count: 50, life: [0.2, 0.4] }) });
    assert.equal(countAt(def, 0.19), 50);
    const mid = countAt(def, 0.3);
    assert.ok(mid > 5 && mid < 45, `${mid} alive half-way through the life range`);
    assert.equal(countAt(def, 0.401), 0);
  });

  test('`each` has the last word on every particle', () => {
    const def = probe({ build: (fx) => fx.sprites({ ...still, count: 8, life: 1, each: (p) => { p.alpha = 0.5; p.x = 1.5; } }) });
    const { vfx } = start(def);
    vfx.setTime(0.2);
    for (const m of marksOf(vfx.frame())) {
      assert.ok(Math.abs(m.alpha - 0.5) < 1e-6);
      assert.ok(Math.abs(m.x - 1.5) < 1e-6);
    }
  });

  test('a role gradient runs from the first role at birth to the last at death', () => {
    const def = probe({ build: (fx) => fx.sprites({ ...still, count: 1, life: 1, color: ['core', 'bad'] }) });
    const look = resolveLook(neon, null);
    const { vfx } = start(def);
    vfx.setTime(0.001);
    const [first] = marksOf(vfx.frame());
    vfx.setTime(0.999);
    const [last] = marksOf(vfx.frame());
    assert.ok(first && last);
    assert.ok(Math.abs(first.r - look.rgb.core[0]) < 0.01 && Math.abs(first.b - look.rgb.core[2]) < 0.01, 'starts as core');
    assert.ok(Math.abs(last.r - look.rgb.bad[0]) < 0.01 && Math.abs(last.b - look.rgb.bad[2]) < 0.01, 'ends as bad');
  });

  test('`world` particles stay where they were born when the effect moves', () => {
    const def = probe({
      build: (fx) => {
        fx.sprites({ ...still, count: 1, life: 1.5, world: true });
        fx.sprites({ ...still, count: 1, life: 1.5, size: 0.2 });
      },
    });
    const { vfx, handle } = start(def);
    vfx.update(0.1);
    handle.moveTo(5, 0);
    vfx.update(0.5);
    const [world, follow] = marksOf(vfx.frame());
    assert.ok(world && follow);
    assert.ok(Math.abs(world.x) < 0.5, `world particle at x ${world.x}`);
    assert.ok(Math.abs(follow.x - 5) < 1e-6, `following particle at x ${follow.x}`);
  });
});

describe('sprites: streams', () => {
  test('a stream keeps rate x life particles alive once it is full', () => {
    const def = probe({ duration: 8, build: (fx) => fx.sprites({ ...still, rate: 30, life: 2 }) });
    for (let t = 0.1; t < 2; t += 0.3) {
      const n = countAt(def, t);
      assert.ok(Math.abs(n - 30 * t) <= 1, `${n} alive at ${t.toFixed(1)}s while filling`);
    }
    for (const t of [2.5, 4, 7.9]) assert.equal(countAt(def, t), 60, `full at ${t}s`);
  });

  test('with a range of lives, the average alive is rate x mean life', () => {
    const def = probe({ duration: 20, build: (fx) => fx.sprites({ ...still, rate: 40, life: [1, 2] }) });
    let sum = 0;
    let n = 0;
    for (let t = 3; t < 19; t += 0.37) {
      sum += countAt(def, t);
      n += 1;
    }
    const mean = sum / n;
    assert.ok(Math.abs(mean - 60) < 4, `mean alive ${mean.toFixed(1)}, expected about 60`);
  });

  test('a one-shot stream stops emitting at the end of its `dur` and empties a life later', () => {
    const def = probe({ duration: 3, build: (fx) => fx.sprites({ ...still, rate: 40, life: 0.5, dur: 1 }) });
    assert.equal(countAt(def, 0.9), 20);
    const fading = countAt(def, 1.25);
    assert.ok(fading > 0 && fading < 20, `${fading} left a quarter-second after emission stopped`);
    assert.equal(countAt(def, 1.51), 0);
  });

  test('density scales counts and rates, keeps at least one particle, and reduced motion halves it', () => {
    const burst = probe({ build: (fx) => fx.sprites({ ...still, count: 100, life: 1 }) });
    assert.equal(countAt(burst, 0.5, {}, { density: 0.5 }), 50);
    assert.equal(countAt(burst, 0.5, {}, { density: 0.25 }), 25);
    assert.equal(countAt(burst, 0.5, {}, { density: 0.001 }), 1);
    assert.equal(countAt(burst, 0.5, {}, { reduced: true }), 50);
    assert.equal(countAt(burst, 0.5, {}, { density: 0.5, reduced: true }), 25);
    const stream = probe({ duration: 5, build: (fx) => fx.sprites({ ...still, rate: 40, life: 1 }) });
    assert.equal(countAt(stream, 3, {}, { density: 0.5 }), 20);
  });
});

describe('timing modes', () => {
  test('a shape shows from `at` for `dur`, with u running 0..1 across it', () => {
    const def = probe({ build: (fx) => fx.shape(glow, { at: 0.2, dur: 0.4, size: 1, color: 'core' }) });
    assert.equal(shapeAt(def, 0.19), null);
    assert.ok(Math.abs((shapeAt(def, 0.3)?.u ?? -1) - 0.25) < 1e-9);
    assert.ok(Math.abs((shapeAt(def, 0.59)?.u ?? -1) - 0.975) < 1e-9);
    assert.equal(shapeAt(def, 0.61), null);
  });

  test('without `dur` a one-shot layer runs to the end of the effect', () => {
    const def = probe({ duration: 2, build: (fx) => fx.shape(glow, { at: 0.5, size: 1, color: 'core' }) });
    assert.ok(Math.abs((shapeAt(def, 1.25)?.u ?? -1) - 0.5) < 1e-9);
  });

  test('a loop repeats every period: the same u one period later', () => {
    const def = probe({ timing: 'loop', duration: 1, attack: 0.01, build: (fx) => fx.shape(glow, { size: 1, color: 'core' }) });
    for (const t of [0.3, 0.77]) {
      const a = shapeAt(def, t + 1);
      const b = shapeAt(def, t + 2);
      assert.ok(a && b && Math.abs(a.u - t) < 1e-9 && Math.abs(b.u - t) < 1e-9, `u at ${t + 1}s and ${t + 2}s`);
    }
  });

  test('a looping burst comes back every period; `loop: false` plays once', () => {
    const def = probe({
      timing: 'loop', duration: 1, build: (fx) => {
        fx.sprites({ ...still, count: 10, life: 0.5 });
        fx.sprites({ ...still, count: 4, life: 0.5, loop: false });
      },
    });
    assert.equal(countAt(def, 0.1), 14);
    assert.equal(countAt(def, 1.1), 10);
    assert.equal(countAt(def, 3.1), 10);
    assert.equal(countAt(def, 0.6), 0);
  });

  test('in seamless mode a loop repeats every period exactly, byte for byte', () => {
    const def = probe({
      timing: 'loop', duration: 1, attack: 0.2, build: (fx) => {
        fx.sprites({ sprite: 'spark', count: 12, emit: 0.4, life: [0.3, 0.6], speed: [1, 2], size: 0.1, color: ['core', 'primary'] });
        fx.sprites({ sprite: 'mote', rate: 20, life: [0.25, 0.5], speed: [0.5, 1], size: 0.1, color: 'accent' });
        fx.shape(glow, { size: (u) => 1 + 0.2 * Math.sin(u * Math.PI * 2), color: 'core' });
      },
    });
    for (const t of [0.35, 0.5, 0.95]) {
      const a = start(def);
      a.vfx.setTime(t + 1);
      const fa = a.vfx.frame(view2d(false), true);
      const ma = Array.from(fa.marks.subarray(0, fa.markCount * 20));
      const b = start(def);
      b.vfx.setTime(t + 3);
      const fb = b.vfx.frame(view2d(false), true);
      const mb = Array.from(fb.marks.subarray(0, fb.markCount * 20));
      assert.equal(ma.length, mb.length, `marks at ${t + 1}s and ${t + 3}s`);
      let worst = 0;
      for (let i = 0; i < ma.length; i += 1) worst = Math.max(worst, Math.abs((ma[i] ?? 0) - (mb[i] ?? 0)));
      assert.ok(worst < 1e-5, `largest difference ${worst}`);
    }
  });

  test('in seamless mode a stream of short-lived particles does not repeat inside the loop, only with it', () => {
    // Every drop lives half the loop. Drawn alike in every generation, the loop baked as two identical halves.
    const def = probe({
      timing: 'loop', duration: 1, attack: 0, build: (fx) => {
        fx.sprites({ sprite: 'mote', rate: 24, life: 0.5, speed: [0.5, 2], spread: 360, size: 0.1, color: 'accent' });
        fx.shape(glow, { loop: true, dur: 0.25, size: (u) => 1 + u, color: 'core' });
      },
    });
    const marksAt = (t: number, seamless: boolean): number[] => {
      const s = start(def);
      s.vfx.setTime(t);
      const f = s.vfx.frame(view2d(false), seamless);
      const shapes = f.items.flatMap((i) => (i.kind === 'shape' ? Array.from(i.t).slice(2, 3) : []));
      return [...Array.from(f.marks.subarray(0, f.markCount * 20)), ...shapes];
    };
    const worst = (a: number[], b: number[]): number => {
      assert.equal(a.length, b.length);
      let w = 0;
      for (let i = 0; i < a.length; i += 1) w = Math.max(w, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
      return w;
    };
    for (const t of [2.1, 2.35, 2.8]) {
      assert.ok(worst(marksAt(t, true), marksAt(t + 0.5, true)) > 1e-3, `half a loop on from ${t}s the particles are others`);
      assert.ok(worst(marksAt(t, true), marksAt(t + 1, true)) < 1e-5, `one loop on from ${t}s they are the same`);
      assert.ok(worst(marksAt(t, true), marksAt(t + 3, true)) < 1e-5, `three loops on from ${t}s they are the same`);
      // Live play never repeats: every generation is its own.
      assert.ok(worst(marksAt(t, false), marksAt(t + 1, false)) > 1e-3, `live, one loop on from ${t}s they are others`);
    }
    // A stream whose life does not divide the loop keeps the old behaviour: every generation alike.
    const odd = probe({ timing: 'loop', duration: 1, attack: 0, build: (fx) => fx.sprites({ sprite: 'mote', rate: 24, life: 0.3, speed: [0.5, 2], spread: 360, size: 0.1, color: 'accent' }) });
    const oddAt = (t: number): number[] => {
      const s = start(odd);
      s.vfx.setTime(t);
      const f = s.vfx.frame(view2d(false), true);
      return Array.from(f.marks.subarray(0, f.markCount * 20));
    };
    assert.ok(worst(oddAt(2.1), oddAt(2.4)) < 1e-5);
  });

  test('`when: \'stop\'` layers wait for stop() and run from it; their default length is the release', () => {
    const def = probe({ timing: 'sustained', duration: 1, release: 0.8, build: (fx) => fx.shape(glow, { when: 'stop', at: 0.2, size: 1, color: 'core' }) });
    const { vfx, handle } = start(def);
    vfx.setTime(3);
    assert.equal(vfx.frame().items.length, 0, 'nothing before stop');
    handle.stop();
    vfx.setTime(3.19);
    assert.equal(vfx.frame().items.length, 0, 'nothing before its `at`');
    vfx.setTime(3.5);
    const item = vfx.frame().items[0];
    assert.ok(item && item.kind === 'shape' && Math.abs(item.t[1] - 0.5) < 1e-9, 'half-way through release - at');
  });

  test('after stop() looping layers fade over the release and the effect ends', () => {
    const def = probe({ timing: 'loop', duration: 1, release: 0.8, build: (fx) => fx.shape(glow, { size: 1, color: 'core' }) });
    const { vfx, handle } = start(def);
    vfx.update(2);
    handle.stop();
    const alphas: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      vfx.update(0.1);
      const item = vfx.frame().items[0];
      alphas.push(item && item.kind === 'shape' ? item.t[3] : 0);
    }
    for (let i = 1; i < alphas.length; i += 1) assert.ok((alphas[i] ?? 0) <= (alphas[i - 1] ?? 0), `alpha rises during release: ${alphas.join(', ')}`);
    vfx.update(0.2);
    assert.equal(vfx.active, 0);
    assert.equal(handle.alive, false);
  });

  test('looping shapes fade in over `attack`', () => {
    const def = probe({ timing: 'loop', duration: 1, attack: 1, build: (fx) => fx.shape(glow, { size: 1, color: 'core' }) });
    const a = shapeAt(def, 0.25)?.alpha ?? -1;
    assert.ok(Math.abs(a - ease.smooth(0.25)) < 1e-9, `alpha ${a}`);
  });

  // types.ts: "attack: seconds the looping layers take to fade in". Ribbons, trails, shapes, posts and lights apply it;
  // sprite layers (and sims and text) do not, so a looping burst pops in at full strength on the first frame.
  test('looping sprite layers fade in over `attack` too', () => {
    const def = probe({ timing: 'loop', duration: 1, attack: 1, build: (fx) => fx.sprites({ ...still, count: 10, life: 1 }) });
    const { vfx } = start(def);
    vfx.setTime(0.05);
    const top = Math.max(...marksOf(vfx.frame()).map((m) => m.alpha));
    assert.ok(top <= ease.smooth(0.05) + 1e-6, `particle alpha ${top} at 0.05 s of a 1 s attack`);
  });
});

describe('looping text', () => {
  test('a looping text layer fades in over `attack` like the other looping layers', () => {
    const def = probe({ timing: 'loop', duration: 1, attack: 1, build: (fx) => fx.text({ text: 'x', size: 0.5, color: 'gold' }) });
    const { vfx } = start(def);
    vfx.setTime(0.25);
    const item = vfx.frame().items.find((i) => i.kind === 'text');
    assert.ok(item && item.kind === 'text');
    assert.ok(Math.abs(item.rgba[3] - ease.smooth(0.25)) < 1e-9, `text alpha ${item.rgba[3]}`);
  });
});

describe('ribbons, text and signals', () => {
  test('a ribbon draws only between its tail and head, and nothing when they meet', () => {
    const def = probe({
      build: (fx) => fx.ribbon({ path: (s) => [s * 4 - 2, 0], head: (u) => u, tail: 0, width: 0.2, color: 'core', taper: () => 1 }),
    });
    const { vfx } = start(def);
    vfx.setTime(0.0001);
    assert.equal(vfx.frame().vertCount, 0, 'head and tail together: nothing');
    vfx.setTime(1);
    const f = vfx.frame();
    let maxX = -Infinity;
    for (let i = 0; i < f.vertCount; i += 1) maxX = Math.max(maxX, f.verts[i * 12] ?? 0);
    assert.ok(Math.abs(maxX - (-2 + 4 * 0.5)) < 1e-4, `head reaches x ${maxX} half-way`);
  });

  test('text shows the play label by default, its own text when given, and nothing for an empty label', () => {
    const def = probe({ build: (fx) => fx.text({ size: 0.5, color: 'gold' }) });
    const own = probe({ build: (fx) => fx.text({ text: 'LEVEL UP', size: 0.5, color: 'gold' }) });
    const textOf = (d: EffectDef, label: string): string | null => {
      const { vfx } = start(d, { text: label });
      vfx.setTime(0.5);
      const item = vfx.frame().items.find((i) => i.kind === 'text');
      return item && item.kind === 'text' ? item.text : null;
    };
    assert.equal(textOf(def, '+25'), '+25');
    assert.equal(textOf(own, '+25'), 'LEVEL UP');
    assert.equal(textOf(def, ''), null);
  });

  test('text stays upright in a y-down host whatever the rotation', () => {
    const def = probe({ build: (fx) => fx.text({ size: 1, color: 'gold' }) });
    const vfx = createVfx({ theme: neon, effects: [def], unit: 10, yDown: true });
    vfx.play(def, { rotation: 1.2, text: 'x' });
    vfx.setTime(0.5);
    const item = vfx.frame().items.find((i) => i.kind === 'text');
    assert.ok(item && item.kind === 'text');
    assert.ok(Math.abs(item.v[0]) < 1e-9 && item.v[1] < 0, `up axis ${item.v.join(', ')} points up the screen`);
  });

  test('a trail ends where the moving effect is (smooth theme)', () => {
    checkTrailHead(neon);
  });

  // The trail is laid along originAt(run.age), the stepped age, while the effect itself is placed at
  // originAt(rawAge). In a 15 fps theme the bolt's trail runs up to half a step ahead of or behind its head.
  test('a trail ends where the moving effect is (stepped theme)', () => {
    checkTrailHead(toon);
  });
});

function checkTrailHead(theme: Theme): void {
  for (const t of [0.1, 0.2, 0.3]) {
    const vfx = createVfx({ theme, effects: [bolt], unit: 1 });
    vfx.play(bolt, { seed: 1 });
    vfx.setTime(t);
    const f = vfx.frame();
    const ribbon = f.items.find((i) => i.kind === 'ribbon');
    assert.ok(ribbon && ribbon.kind === 'ribbon');
    // The two vertices with s = 1 and side = +/-1 are the head end of the strip.
    let hx = 0;
    let n = 0;
    for (let v = ribbon.first; v < ribbon.first + ribbon.count; v += 1) {
      if (f.verts[v * 12 + 4] === 1 && f.verts[v * 12 + 5] !== 0) {
        hx += f.verts[v * 12] ?? 0;
        n += 1;
      }
    }
    // The bolt's head is a shape that rides the flight path: the last shape drawn before it lands, at the effect's origin.
    const head = f.items.filter((i) => i.kind === 'shape' && !i.screen).at(-1);
    const origin = head && head.kind === 'shape' ? (head.pos[0] ?? Number.NaN) : Number.NaN;
    assert.ok(n > 0 && Math.abs(hx / n - origin) < 0.02, `${theme.id} at ${t}s: trail head x ${(hx / n).toFixed(3)}, effect at x ${origin.toFixed(3)}`);
  }
}

describe('sims', () => {
  interface Dots { xs: number[] }
  const simDef = probe({
    timing: 'loop', duration: 2, attack: 0.01, build: (fx) => fx.sim<Dots>({
      init: () => ({ xs: [] }),
      step(s, dt, _t, rng) {
        if (s.xs.length < 40) s.xs.push(rng.range(-1, 1));
        for (let i = 0; i < s.xs.length; i += 1) s.xs[i] = ((s.xs[i] ?? 0) + dt * (0.5 + rng.next())) % 3;
      },
      draw(s, pen) {
        for (const x of s.xs) pen.mark({ x, y: 0, size: 0.1, sprite: 'disc', color: 'core' });
      },
    }),
  });

  function stepped(t: number): number[] {
    const { vfx } = start(simDef);
    while (vfx.time < t - 1e-9) {
      vfx.update(1 / 60);
      vfx.frame();
    }
    const f = vfx.frame();
    return Array.from(f.marks.subarray(0, f.markCount * 20));
  }

  function jumped(t: number, via: number[] = []): number[] {
    const { vfx } = start(simDef);
    for (const v of via) {
      vfx.setTime(v);
      vfx.frame();
    }
    vfx.setTime(t);
    const f = vfx.frame();
    return Array.from(f.marks.subarray(0, f.markCount * 20));
  }

  test('a sim seeked forward, or backward, equals the sim stepped there', () => {
    const t = 5;
    const step = stepped(t);
    assert.deepEqual(jumped(t), step, 'one jump');
    assert.deepEqual(jumped(t, [8, 2]), step, 'forward past it, back, forward again');
  });

  // types.ts SimSpec: "on a backward seek it is replayed from zero"; the file's own rule is that a seek equals a step.
  // A jump of more than 3600 steps restarts the sim from init() one minute before the target, with a fresh random
  // stream, so the picture after a long seek differs from the picture after playing there.
  test('a sim seeked past one minute equals the sim stepped there', () => {
    const t = 61;
    assert.deepEqual(jumped(t), stepped(t));
  });

  // SimIo.stopped: a sim learns that stop() happened, so it can stop shedding particles during the release. Each step
  // adds one particle until then; marks carry io.sinceStop in y so the comparisons cover it too.
  interface Shed { xs: number[] }
  const shedDef = probe({
    timing: 'sustained', duration: 1, release: 1, attack: 0.01, build: (fx) => fx.sim<Shed>({
      init: () => ({ xs: [] }),
      step(s, dt, _t, rng, io) {
        if (!io.stopped) s.xs.push(rng.range(-1, 1));
        for (let i = 0; i < s.xs.length; i += 1) s.xs[i] = (s.xs[i] ?? 0) + dt * 0.2;
      },
      draw(s, pen, _t, io) {
        for (const x of s.xs) pen.mark({ x, y: io.sinceStop, size: 0.1, sprite: 'disc', color: io.stopped ? 'accent' : 'core' });
      },
    }),
  });
  const marks = (f: Frame): number[] => Array.from(f.marks.subarray(0, f.markCount * 20));

  test('a sim is told about the stop: no new particles after it, and sinceStop counts the seconds', () => {
    const { vfx, handle } = start(shedDef);
    let stopT = 0;
    const counts: number[] = [];
    for (let i = 1; i <= 54; i += 1) {
      vfx.update(1 / 60);
      if (i === 30) {
        handle.stop();
        stopT = vfx.time;
      }
      const f = vfx.frame();
      if (i === 36 || i === 54) counts.push(f.markCount);
    }
    assert.equal(counts[0], counts[1], `particles still added after the stop: ${counts.join(' -> ')}`);
    assert.ok((counts[0] ?? 0) >= 29 && (counts[0] ?? 0) <= 31, `about 30 steps before the stop: ${counts[0]}`);
    const f = vfx.frame();
    const y = f.marks[1] ?? Number.NaN;
    assert.ok(Math.abs(y - (vfx.time - stopT)) < 1 / 60 + 1e-9, `sinceStop ${y} at ${vfx.time - stopT} s after the stop`);
  });

  test('stopping on a held frame preserves the aim and live inputs of earlier sim steps', () => {
    const def = probe({
      timing: 'sustained', duration: 1, release: 1,
      build: (fx) => fx.sim<{ x: number; y: number }[]>({
        init: () => [],
        step(points, _dt, _t, _rng, io) {
          if (!io.stopped) points.push({ x: io.target[0], y: io.input('height', -1) });
        },
        draw(points, pen, _t, io) {
          for (const p of points) pen.mark({ ...p, size: 0.1, sprite: 'disc', color: 'primary' });
          pen.mark({ x: io.target[0], y: io.input('height', -1), size: 0.2, sprite: 'disc', color: 'primary' });
        },
      }),
    });
    const run = (drawFirst: boolean, rewind = false) => {
      const { vfx, handle } = start(def, {}, { theme: toon });
      vfx.setTime(0.2);
      vfx.frame();
      handle.aim(1, 0);
      handle.set('height', 2);
      vfx.setTime(0.4);
      vfx.frame();
      handle.aim(2, 0);
      handle.set('height', 3);
      if (rewind) {
        vfx.setTime(0.6);
        vfx.frame();
        vfx.setTime(0.4);
        vfx.frame();
      }
      handle.style({ colors: '#22ee99' });
      // At the start of a 15 fps frame the held drawing has already simulated two more steps.
      vfx.setTime(8 / 15);
      if (drawFirst) vfx.frame();
      handle.stop();
      vfx.frame();
      handle.aim(3, 0);
      handle.set('height', 4);
      vfx.setTime(0.65);
      return marksOf(vfx.frame()).map(({ x, y }) => [x, y]);
    };
    const expected = run(false);
    assert.equal(expected.length, 33);
    assert.deepEqual(expected[0], [0, -1]);
    assert.deepEqual(expected[14], [1, 2]);
    assert.deepEqual(expected[26], [2, 3]);
    assert.deepEqual(expected[32], [3, 4], 'draw sees the latest controls');
    assert.deepEqual(run(true), expected, 'a release must not move earlier particles');
    assert.deepEqual(run(true, true), expected, 'rewinding and restyling keep earlier controls');
  });

  test('a stopped sim seeked equals the sim stepped, even when the stop becomes known after later steps ran', () => {
    const { vfx: a, handle } = start(shedDef);
    let stopT = 0;
    for (let i = 1; i <= 48; i += 1) {
      a.update(1 / 60);
      if (i === 30) {
        handle.stop();
        stopT = a.time;
      }
      a.frame();
    }
    const step = marks(a.frame());
    // Straight there: setTime to the stop, stop(), setTime on.
    const { vfx: b, handle: hb } = start(shedDef);
    b.setTime(stopT);
    hb.stop();
    b.setTime(a.time);
    assert.deepEqual(marks(b.frame()), step, 'seeked');
    // Drawn past the stop first, then back to it, stopped, and forward: the steps after the stop run again.
    const { vfx: c, handle: hc } = start(shedDef);
    c.setTime(0.7);
    c.frame();
    c.setTime(stopT);
    hc.stop();
    c.setTime(a.time);
    assert.deepEqual(marks(c.frame()), step, 'drawn past the stop before it was known');
  });
});

describe('close: how a looping layer ends', () => {
  const shapeNow = (f: Frame): { half: number; alpha: number; p0: number } | null => {
    const item = f.items.find((i) => i.kind === 'shape');
    return item && item.kind === 'shape' ? { half: Math.hypot(item.u[0], item.u[1], item.u[2]), alpha: item.t[3], p0: item.p[0] ?? 0 } : null;
  };
  const near = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, expected ${b}`);

  test('`close.size` alone shrinks a shape over the release and does not fade it', () => {
    const def = probe({ timing: 'sustained', duration: 1, release: 0.8, build: (fx) => fx.shape(glow, { size: 2, color: 'core', close: { size: (e) => 1 - e } }) });
    const { vfx, handle } = start(def);
    vfx.setTime(1.5);
    const before = shapeNow(vfx.frame());
    assert.ok(before);
    near(before.half, 2, 'size before the stop');
    near(before.alpha, 1, 'alpha before the stop');
    handle.stop();
    vfx.setTime(1.5 + 0.2);
    const quarter = shapeNow(vfx.frame());
    assert.ok(quarter);
    near(quarter.half, 1.5, 'size a quarter into the release');
    near(quarter.alpha, 1, 'alpha a quarter into the release');
    vfx.setTime(1.5 + 0.6);
    const late = shapeNow(vfx.frame());
    assert.ok(late);
    near(late.half, 0.5, 'size three quarters into the release');
    near(late.alpha, 1, 'alpha three quarters into the release');
  });

  test('`close.alpha` takes the place of the default fade, and `close.p` scales a shape input', () => {
    const name = Object.keys(glow.params)[0];
    assert.ok(name, 'the probe shape has an input');
    const base = glow.params[name] ?? 0;
    assert.ok(base !== 0, 'and its default is not 0');
    const def = probe({
      timing: 'loop', duration: 1, release: 1,
      build: (fx) => fx.shape(glow, { size: 1, color: 'core', close: { alpha: (e) => 1 - e * e, p: { [name]: (e) => 1 - e } } }),
    });
    const { vfx, handle } = start(def);
    vfx.setTime(2);
    near(shapeNow(vfx.frame())?.p0 ?? NaN, base, 'input before the stop');
    handle.stop();
    vfx.setTime(2.5);
    const half = shapeNow(vfx.frame());
    assert.ok(half);
    near(half.alpha, 0.75, 'alpha half-way');
    near(half.half, 1, 'size is left alone');
    near(half.p0, base * 0.5, 'input half-way');
  });

  test('`close.size` shrinks particles in flight without fading them', () => {
    const def = probe({ timing: 'loop', duration: 1, release: 1, build: (fx) => fx.sprites({ ...still, count: 6, life: 1, close: { size: (e) => 1 - e } }) });
    const { vfx, handle } = start(def);
    vfx.setTime(1.25);
    const before = marksOf(vfx.frame());
    assert.ok(before.length > 0);
    handle.stop();
    vfx.setTime(1.25 + 0.5);
    const after = marksOf(vfx.frame());
    assert.ok(after.length > 0, 'particles in flight are still drawn');
    for (const m of after) {
      near(m.size, (before[0]?.size ?? 0) * 0.5, 'particle size half-way');
      near(m.alpha, before[0]?.alpha ?? 0, 'particle alpha');
    }
  });

  test('a `when: \'stop\'` layer ignores `close`, and a seek equals stepping', () => {
    const def = probe({
      timing: 'sustained', duration: 1, release: 0.6,
      build: (fx) => {
        fx.shape(glow, { size: 1, color: 'core', close: { size: (e) => 1 - e } });
        fx.shape(glow, { when: 'stop', size: 3, color: 'core', close: { size: 0, alpha: 0 } });
      },
    });
    const stepped = start(def);
    for (let i = 0; i < 60; i += 1) stepped.vfx.update(1 / 60);
    stepped.handle.stop();
    for (let i = 0; i < 18; i += 1) stepped.vfx.update(1 / 60);
    const seeked = start(def);
    seeked.vfx.setTime(1);
    seeked.handle.stop();
    seeked.vfx.setTime(1 + 18 / 60);
    const halves = (f: Frame): number[] => f.items.flatMap((i) => (i.kind === 'shape' ? [Math.hypot(i.u[0], i.u[1], i.u[2])] : []));
    const a = halves(stepped.vfx.frame());
    const b = halves(seeked.vfx.frame());
    assert.equal(a.length, 2);
    near(a[0] ?? NaN, 0.5, 'the standing shape, half-way');
    near(a[1] ?? NaN, 3, 'the stop layer keeps its size');
    for (let i = 0; i < a.length; i += 1) near(b[i] ?? NaN, a[i] ?? NaN, 'seek equals stepping');
  });
});
