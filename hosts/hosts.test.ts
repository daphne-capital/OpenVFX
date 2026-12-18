// What the hosts add to a play, checked in Node without a browser: chains and groups on every player a host hands a
// game, clip areas moved with a camera, follow() and live restyling through a host, the game's own audio routed past
// the engine's presets, the synth doing nothing where there is no Web Audio, and the shader warm-up as far as it can
// be followed without a graphics context (docs/WARM-UP.md). Browser checks: tools/hosts-check.mjs (the example games),
// tools/sound-check.mjs (the synth itself) and tools/warm-check.mjs (the warm-up, timed).
//   node --test hosts/hosts.test.ts
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import * as THREE from 'three';
import { defineEffect, defineShape } from '../core/define.ts';
import { programsOf } from '../core/describe.ts';
import type { ClipArea, Frame } from '../core/frame.ts';
import { createVfx } from '../core/player.ts';
import type { Vfx } from '../core/player.ts';
import type { ProgramUse } from '../core/glsl.ts';
import type { EffectDef, Fx, Handle, SoundEvent, Timing } from '../core/types.ts';
import { createGl2Renderer } from '../render/gl2/renderer.ts';
import { ring } from '../shapes/basic.ts';
import { ripple } from '../shapes/warp.ts';
import { neon } from '../themes/neon.ts';
import { mountCanvas } from './canvas.ts';
import { createCanvas2dBridge } from './canvas2d.ts';
import { mountOpenGamesCanvas } from './opengames-canvas.ts';
import { createOpenGamesBridge, mountOpenGames2D } from './opengames2d.ts';
import type { AudioLike, EnginePreset, FrameLike } from './opengames2d.ts';
import { clipThrough, transformFrame, withCamera } from './overlay.ts';
import type { Affine } from './overlay.ts';
import { createSynth, fetchSoundFiles } from './sound.ts';
import { mountThree } from './three.ts';

function probe(id: string, build: (fx: Fx) => void, timing: Timing = 'once', duration = 1): EffectDef {
  const cyclic = timing !== 'once' && timing !== 'transition';
  return defineEffect({
    id, title: 'Probe', category: 'aura', use: 'A probe effect that exists only for these host tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: ['hit.light'], timing,
    duration, release: cyclic ? 0.5 : undefined, extent: 4,
    params: { amount: { default: 1, min: 0, max: 4, about: 'A number for the probe.' } }, build,
  });
}

const dot = (fx: Fx): void => fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 2, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
const first = probe('aura.first', dot, 'once', 0.5);
const second = probe('aura.second', dot, 'once', 0.5);
const hum = probe('aura.hum', (fx) => {
  fx.sound('hit');
  fx.sound('rain', { loop: true });
  dot(fx);
}, 'sustained', 1);
const EFFECTS = [first, second, hum];

/** The first mark of a frame: where it is and its colour. */
function mark(f: Frame): { x: number; y: number; r: number; g: number; b: number } {
  assert.ok(f.markCount > 0, 'something is drawn');
  return { x: f.marks[0] ?? NaN, y: f.marks[1] ?? NaN, r: f.marks[12] ?? NaN, g: f.marks[13] ?? NaN, b: f.marks[14] ?? NaN };
}
const near = (a: number, b: number, what: string, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} vs ${b}`);

/** A player with no sequence or compose of its own, as a hand-built wrapper would be; it records each play and cue. */
function bare(vfx: Vfx, calls: string[]): Vfx {
  return {
    play: (effect, o) => {
      calls.push(`play ${typeof effect === 'string' ? effect : effect.id}`);
      return vfx.play(effect, o);
    },
    cue: (event, o) => {
      calls.push(`cue ${event}`);
      return vfx.cue(event, o);
    },
    update: (dt) => vfx.update(dt),
    setTime: (t) => vfx.setTime(t),
    frame: (view, seamless) => vfx.frame(view, seamless),
    clear: () => vfx.clear(),
    has: (effect) => vfx.has(effect),
    get time() { return vfx.time; },
    get active() { return vfx.active; },
    get look() { return vfx.look; },
    get options() { return vfx.options; },
  };
}

describe('withCamera (hosts/overlay.ts)', () => {
  const zoom: Affine = { a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 };

  test('has sequence and compose, built on its own play and cue', () => {
    const calls: string[] = [];
    const seen = withCamera(bare(createVfx({ theme: neon, effects: EFFECTS, unit: 1, yDown: true, seed: 1 }), calls), () => zoom);
    let ended = 0;
    const chain = seen.sequence([{ effect: 'aura.first' }, { effect: 'aura.second' }], { x: 5, y: 6, onEnd: () => { ended += 1; } });
    seen.update(0.25);
    near(mark(seen.frame()).x, 2 * 5 + 10, 'the step is drawn through the camera');
    seen.update(0.5);
    assert.deepEqual(calls, ['play aura.first', 'play aura.second'], 'each step went through the wrapper');
    seen.update(0.5);
    assert.equal(ended, 1);
    assert.equal(chain.alive, false);
    const group = seen.compose([{ effect: 'aura.first' }, { event: 'hit.light' }], { x: 1, y: 1 });
    assert.deepEqual(calls.slice(2), ['play aura.first', 'cue hit.light']);
    assert.equal(seen.active, 2);
    group.kill();
    seen.update(0.1);
    assert.equal(seen.active, 0);
  });

  test('a clip area moves with the camera, a copy each frame, never the play\'s own', () => {
    const vfx = createVfx({ theme: neon, effects: EFFECTS, unit: 1, yDown: true, seed: 1 });
    const seen = withCamera(vfx, () => zoom);
    vfx.play('aura.first', { x: 50, y: 25, clip: { box: [0, 0, 100, 50], soft: 3 } });
    vfx.update(0.1);
    for (let i = 0; i < 3; i += 1) {
      const clip = seen.frame().items[0]?.clip;
      assert.deepEqual(clip && { cx: clip.cx, cy: clip.cy, hx: clip.hx, hy: clip.hy, soft: clip.soft }, { cx: 110, cy: 70, hx: 100, hy: 50, soft: 6 }, `frame ${i}: moved once, not again`);
    }
    const own = vfx.frame().items[0]?.clip;
    assert.deepEqual(own && [own.cx, own.cy, own.hx, own.hy, own.soft], [50, 25, 50, 25, 3], 'the play\'s own area is untouched');
    near(mark(seen.frame()).x, 110, 'the effect and its clip moved alike');
  });

  test('items of one play share one moved area, and a play with no clip gets none', () => {
    const both = probe('aura.both', (fx) => {
      dot(fx);
      fx.shape(ring, { size: 1, color: 'primary' });
    });
    const vfx = createVfx({ theme: neon, effects: [both], unit: 1, yDown: true, seed: 1 });
    vfx.play('aura.both', { x: 0, y: 0, seed: 1 });
    vfx.play('aura.both', { x: 3, y: 3, seed: 2, clip: { circle: [3, 3, 2] } });
    vfx.play('aura.both', { x: 3, y: 3, seed: 3, clip: { circle: [3, 3, 2] } });
    vfx.update(0.1);
    const f = transformFrame(vfx.frame(), zoom);
    const clips = f.items.map((i) => i.clip);
    assert.equal(clips.length, 6, 'a mark run and a shape for each play');
    assert.deepEqual(clips.slice(0, 2), [undefined, undefined]);
    assert.ok(clips[2] && clips[2] === clips[3], 'the two items of one play share one moved area');
    assert.ok(clips[4] && clips[4] === clips[5] && clips[4] !== clips[2], 'another play, another area');
    near(clips[2]?.hx ?? 0, 4, 'a circle\'s radius scales with the zoom');
    near(clips[2]?.cx ?? 0, 16, 'its centre moves');
  });

  test('clipThrough: exact for scroll and zoom and for a turned circle; a turned box is the box around it', () => {
    const box: ClipArea = { circle: false, cx: 10, cy: 0, hx: 4, hy: 2, soft: 1, invert: true };
    const quarter: Affine = { a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 };
    const turned = clipThrough(box, quarter);
    assert.deepEqual([turned.cx, turned.cy, turned.hx, turned.hy, turned.invert], [0, 10, 2, 4, true], 'a quarter turn swaps the sides');
    const tilt = Math.PI / 6;
    const r: Affine = { a: Math.cos(tilt), b: Math.sin(tilt), c: -Math.sin(tilt), d: Math.cos(tilt), e: 5, f: 0 };
    const circle = clipThrough({ ...box, circle: true, hx: 3, hy: 3 }, r);
    near(Math.hypot(circle.cx - 5, circle.cy), 10, 'the centre turns'); near(circle.hx, 3, 'the radius stays');
    const around = clipThrough(box, r);
    near(around.hx, 4 * Math.cos(tilt) + 2 * Math.sin(tilt), 'half width of the box around the turned box');
    near(around.hy, 4 * Math.sin(tilt) + 2 * Math.cos(tilt), 'half height');
  });

  test('follow() answers in world coordinates and the effect is drawn through the camera', () => {
    const vfx = createVfx({ theme: neon, effects: EFFECTS, unit: 1, yDown: true, seed: 1 });
    const seen = withCamera(vfx, () => zoom);
    let at: [number, number] = [1, 1];
    seen.play('aura.first', { follow: () => at });
    seen.update(0.1);
    at = [7, 3];
    seen.update(0.1);
    const m = mark(seen.frame());
    near(m.x, 2 * 7 + 10, 'x'); near(m.y, 2 * 3 + 20, 'y');
  });
});

describe('the OpenGames bridge (hosts/opengames2d.ts)', () => {
  const juice = { shake() {}, hitstop() {} };
  const frameAt = (time: number, reducedMotion = false): FrameLike => ({ time, reducedMotion, juice });
  function bridge(on: Parameters<typeof createOpenGamesBridge>[0]['on'] = {}) {
    const made: Vfx[] = [];
    const b = createOpenGamesBridge({ theme: neon, effects: EFFECTS, unit: 1, seed: 1, on }, (o) => {
      const v = createVfx({ ...o, yDown: true });
      made.push(v);
      return v;
    });
    b.update(frameAt(10));
    return { b, made };
  }

  test('sequence and compose play through the bridge, on the game\'s clock', () => {
    const { b } = bridge();
    let ended = 0;
    const chain = b.sequence([{ effect: 'aura.first' }, { effect: 'aura.second', after: 0.2 }], { x: 4, y: 2, colors: '#00ff00', onEnd: () => { ended += 1; } });
    b.update(frameAt(10.1));
    assert.equal(b.vfx.frame().markCount, 1, 'the second waits out its 0.2 s');
    near(mark(b.vfx.frame()).g, 1, 'the shared colour');
    b.update(frameAt(10.3));
    assert.equal(b.vfx.frame().markCount, 2, 'the second started 0.2 s after the first');
    b.update(frameAt(11.5));
    assert.equal(ended, 1);
    assert.equal(chain.alive, false);
    const group = b.compose([{ effect: 'aura.first' }, { effect: 'aura.second', x: 9 }], { x: 1, y: 1 });
    b.update(frameAt(11.6));
    assert.equal(b.vfx.active, 2);
    group.style({ colors: '#ff0000' });
    near(mark(b.vfx.frame()).r, 1, 'the group restyled');
  });

  test('a rebuild for reduced motion ends every chain with the effects, instead of leaving it waiting', () => {
    const { b, made } = bridge();
    const chain = b.sequence([{ effect: 'aura.first' }, { effect: 'aura.second' }, { effect: 'aura.first' }]);
    b.update(frameAt(10.1));
    assert.equal(chain.alive, true);
    b.update(frameAt(10.2, true));
    assert.equal(made.length, 2, 'the player was rebuilt');
    assert.equal(chain.alive, false, 'the chain ended with it');
    b.update(frameAt(12, true));
    assert.equal(b.vfx.active, 0, 'and no later step started on the new player');
    const restart = b.sequence([{ effect: 'aura.first' }, { effect: 'aura.second' }]);
    b.update(frameAt(12.1, true));
    b.update(frameAt(1, true));
    assert.equal(restart.alive, false, 'a restart of the game\'s clock ends it too');
  });

  test('a handle from the bridge restyles live, and follow() is asked on the game\'s clock', () => {
    const { b } = bridge();
    let at: [number, number] = [2, 2];
    const h: Handle = b.play('aura.first', { follow: () => at, colors: '#0000ff' });
    b.update(frameAt(10.1));
    near(mark(b.vfx.frame()).x, 2, 'where follow() said');
    at = [6, 1];
    h.style({ colors: '#ff0000' });
    b.update(frameAt(10.2));
    const m = mark(b.vfx.frame());
    near(m.x, 6, 'it followed'); near(m.y, 1, 'y'); near(m.r, 1, 'and took the new colour'); near(m.b, 0, 'blue gone');
  });

  test('the game\'s own audio goes to the synth, never to an engine preset; built-in names still do', async () => {
    const sfx: EnginePreset[] = [];
    const heard: SoundEvent[] = [];
    const { b } = bridge({ sound: (e) => heard.push(e) });
    const audio: AudioLike = { sfx: (p) => { sfx.push(p); }, getVolumes: () => ({ master: 1, sfx: 1, muted: false }) };
    b.useAudio(audio);
    b.play('aura.hum', { hold: Infinity, sounds: { hit: { url: '/sfx/clang.ogg', volume: 0.5 } } });
    b.update(frameAt(10.1));
    assert.deepEqual(sfx, [], 'no preset for the game\'s own file');
    assert.deepEqual([b.stats.assetSounds, b.stats.synthSounds, b.stats.engineSounds], [1, 1, 0], 'hit: the game\'s file; rain loops: the synth');
    assert.equal(b.stats.lastSound, 'rain -> synth');
    assert.deepEqual(heard.map((e) => [e.name, e.asset?.url ?? null]), [['hit', '/sfx/clang.ogg'], ['rain', null]]);
    b.play('aura.hum', { hold: Infinity });
    b.update(frameAt(10.2));
    assert.deepEqual(sfx, ['hit'], 'a built-in name with a matching preset still uses it');
    assert.deepEqual(await b.preload(['/sfx/clang.ogg']), [], 'nothing to fetch in Node, and it never rejects');
    assert.deepEqual(await b.preload('/sfx/one.ogg'), [], 'a single URL is one URL');
    b.dispose();
  });
});

test('player sound events carry seed, scale and intensity without synth.follow', () => {
  const heard: SoundEvent[] = [];
  const fx = createVfx({ theme: neon, effects: EFFECTS, on: { sound: (e) => heard.push(e) } });
  fx.play('aura.hum', { seed: 0, scale: 1.6, intensity: 1.3 });
  fx.update(1 / 60);
  assert.deepEqual(heard.map((e) => [e.seed, e.scale, e.intensity]), [[0, 1.6, 1.3], [0, 1.6, 1.3]]);
  fx.play('aura.hum');
  fx.update(1 / 60);
  assert.deepEqual(heard.slice(2).map((e) => [e.seed, e.scale, e.intensity]), [[undefined, 1, 1], [undefined, 1, 1]]);
});

describe('the synth where there is no Web Audio (hosts/sound.ts)', () => {
  test('the game\'s own audio, preload and stop do nothing and never throw', async () => {
    const warnings: string[] = [];
    const s = createSynth({ warn: (m) => warnings.push(m) });
    s.play({ name: 'hit', asset: { url: '/sfx/clang.ogg' } });
    s.play({ name: 'rain', loop: true, id: 3, asset: { buffer: { not: 'an AudioBuffer' } } });
    s.stop(3);
    assert.deepEqual(await s.preload(['/sfx/clang.ogg', '/sfx/clang.ogg', '']), []);
    assert.deepEqual(await fetchSoundFiles(['/sfx/clang.ogg']), []);
    assert.equal(s.context, null, 'no audio was touched');
    assert.equal(s.playing, 0);
    assert.deepEqual(warnings, []);
    s.dispose();
    assert.deepEqual(await s.preload(['/sfx/clang.ogg']), [], 'after dispose too');
  });
});

describe('shader warm-up (docs/WARM-UP.md)', () => {
  // An effect that needs three programs: instanced marks, one shape and text.
  const trio = probe('aura.trio', (fx) => {
    dot(fx);
    fx.shape(ring, { name: 'ring', size: 1, color: 'primary' });
    fx.text({ name: 'label', text: '+1', size: 0.5, color: 'primary' });
  });
  const game = { theme: neon, effects: [trio, first] };
  const asked = [...programsOf(game)].length;

  /** Just enough of a THREE.WebGLRenderer for a warm-up: it notes what it is asked to build and into what. */
  function fakeWebgl(parallel = true) {
    const log = { compiled: [] as { meshes: number; lights: number; scene: unknown; target: unknown }[], targets: [] as unknown[] };
    let current: unknown = null;
    const webgl = {
      extensions: { has: (name: string) => parallel && name === 'KHR_parallel_shader_compile' },
      getRenderTarget: () => current,
      getActiveCubeFace: () => 0,
      getActiveMipmapLevel: () => 0,
      getCurrentViewport: (out: THREE.Vector4) => out.set(0, 0, 640, 360),
      getPixelRatio: () => 1,
      setRenderTarget(target: unknown) {
        current = target;
        log.targets.push(target);
      },
      compileAsync(what: THREE.Object3D, _camera: THREE.Camera, scene: unknown) {
        let meshes = 0;
        let lights = 0;
        what.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) meshes += 1;
        });
        what.traverseVisible((o) => {
          if ((o as THREE.Light).isLight) lights += 1;
        });
        log.compiled.push({ meshes, lights, scene, target: current });
        return Promise.resolve(what);
      },
    };
    return { webgl: webgl as unknown as THREE.WebGLRenderer, log };
  }

  const meshes = (host: ReturnType<typeof mountThree>): THREE.Mesh[] =>
    host.renderer.object.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh === true);
  /** What three does with each visible mesh as it renders a frame, as far as the host can tell. */
  const render = (host: ReturnType<typeof mountThree>, webgl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): number => {
    let drawnNow = 0;
    for (const m of meshes(host)) {
      if (!m.visible) continue;
      m.onBeforeRender(webgl, scene, camera, m.geometry, m.material as THREE.Material, null as unknown as THREE.Group);
      drawnNow += 1;
    }
    return drawnNow;
  };
  const stage = () => ({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() });

  test('three: emissive gain configures the warmed materials without adding programs', async () => {
    for (const emissiveGain of [undefined, 1, 0, 6]) {
      const { webgl } = fakeWebgl();
      const host = mountThree(THREE, { ...game, ...stage(), webgl, emissiveGain });
      const report = await host.warmed;
      assert.equal(report.asked, asked);
      assert.equal(report.built, asked);
      const active = emissiveGain !== undefined && emissiveGain !== 1;
      for (const mesh of meshes(host)) {
        const m = mesh.material as THREE.ShaderMaterial;
        assert.equal('VFX_EMISSIVE' in m.defines, active);
        assert.equal(m.uniforms.uEmissiveGain?.value, active ? emissiveGain : undefined);
      }
      host.dispose();
    }
  });

  test('three: soft particles use the drawing camera and viewport, not the bias or the ground', async () => {
    const effect = probe('aura.contact', (fx) => {
      dot(fx);
      fx.shape(ring, { name: 'floor', size: 1, color: 'primary', space: 'ground' });
    });
    const { webgl } = fakeWebgl();
    const { scene, camera } = stage();
    camera.position.z = 5;
    const depth = new THREE.DepthTexture(640, 360);
    let freed = false;
    depth.addEventListener('dispose', () => { freed = true; });
    const host = mountThree(THREE, { scene, camera, webgl, theme: neon, effects: [effect],
      size: () => ({ width: 640, height: 360 }), softParticles: { depth, distance: 0.4 } });
    assert.equal((await host.warmed).built, 2);
    host.vfx.play(effect);
    host.seek(0.1);
    const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.2, 80);
    assert.equal(render(host, webgl, scene, lens), 2);
    const materials = meshes(host).map((m) => m.material as THREE.ShaderMaterial);
    for (const mesh of meshes(host)) {
      const m = mesh.material as THREE.ShaderMaterial;
      assert.equal(m.uniforms.uSceneDepth?.value, depth);
      assert.deepEqual(m.uniforms.uContactViewport?.value.toArray(), [0, 0, 640, 360]);
      const fade = mesh.geometry instanceof THREE.InstancedBufferGeometry ? 0.4 : 0;
      assert.deepEqual(m.uniforms.uSoft?.value.toArray(), [0.2, 80, fade]);
    }
    host.dispose();
    assert.equal(freed, false);
    for (const m of materials) assert.equal(m.uniforms.uSceneDepth?.value, null);
    depth.dispose();
  });

  test('three: warm and play just the warp or just its fallback, never both', async () => {
    const wave = probe('aura.wave', (fx) => fx.post(ripple, {
      name: 'bend', anchored: true, fallback: { shape: ring, spec: { size: 1, color: 'primary' } },
    }));
    const texture = new THREE.Texture();
    let freed = false;
    texture.addEventListener('dispose', () => { freed = true; });
    for (const sceneColor of [undefined, texture]) {
      const { webgl } = fakeWebgl();
      const { scene, camera } = stage();
      camera.position.z = 5;
      const host = mountThree(THREE, { scene, camera, webgl, effects: [wave], theme: neon, sceneColor, emissiveGain: 3 });
      const report = await host.warmed;
      assert.equal(report.asked, 1);
      assert.equal(report.built, 1);
      assert.equal(host.vfx.options.sceneImage, !!sceneColor);
      host.vfx.play(wave);
      host.seek(0.2);
      assert.equal(host.renderer.drawn, 1);
      assert.equal(render(host, webgl, scene, camera), 1);
      assert.equal(host.renderer.unprimed, 0);
      assert.equal(meshes(host).length, 1);
      const m = meshes(host)[0]?.material as THREE.ShaderMaterial;
      assert.equal(m.uniforms.uScene?.value, sceneColor);
      assert.equal(m.depthTest, !sceneColor);
      assert.equal('VFX_EMISSIVE' in m.defines, !sceneColor);
      host.dispose();
      assert.equal(freed, false);
      if (sceneColor) assert.equal(m.uniforms.uScene?.value, null);
    }
    texture.dispose();
  });

  test('the probe needs the three programs it was written to need', () => {
    assert.equal(asked, 3);
  });

  test('the OpenGames bridge keeps the host\'s warm option from the player', () => {
    let seen: Record<string, unknown> = {};
    const b = createOpenGamesBridge({ ...game, warm: { blends: ['screen'] } }, (o) => {
      seen = o as unknown as Record<string, unknown>;
      return createVfx({ ...o, yDown: true });
    });
    assert.equal('warm' in seen, false);
    b.dispose();
  });

  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: Error) => void;
    const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail; });
    return { promise, resolve, reject };
  }

  test('three: dispose detaches immediately but keeps materials until the last concurrent compile settles', async () => {
    const { scene, camera } = stage();
    const { webgl } = fakeWebgl();
    const builds: (() => void)[] = [];
    const started = deferred<void>();
    const both = deferred<void>();
    webgl.compileAsync = (what) => new Promise((resolve) => {
      builds.push(() => resolve(what));
      if (builds.length === 1) started.resolve();
      if (builds.length === 2) both.resolve();
    });
    const host = mountThree(THREE, { ...game, scene, camera, webgl });
    await started.promise;
    const again = host.warm(webgl);
    await both.promise;
    const materials = new Set(meshes(host).map((m) => m.material as THREE.ShaderMaterial));
    assert.ok(materials.size > 0);
    let released = 0;
    for (const m of materials) m.addEventListener('dispose', () => { released += 1; });
    host.dispose();
    host.dispose();
    assert.equal(host.renderer.object.parent, null);
    assert.equal(host.renderer.object.children.length, 0);
    assert.equal(host.renderer.unprimed, 0);
    const late = createVfx(game);
    late.play(first.id);
    late.update(0.1);
    host.renderer.update(late.frame(), camera);
    assert.equal(host.renderer.object.children.length, 0, 'a late frame cannot allocate new materials');
    assert.equal(released, 0, 'three still polls those materials');
    builds[1]?.();
    await again;
    assert.equal(released, 0, 'the first compile is still running');
    builds[0]?.();
    await host.warmed;
    assert.equal(released, materials.size, 'every material released once');
    assert.equal(host.renderer.unprimed, 0);
  });

  test('three: a rejected compile also releases materials retired during warm-up', async () => {
    const { scene, camera } = stage();
    const { webgl } = fakeWebgl();
    const started = deferred<void>();
    const build = deferred<THREE.Object3D>();
    webgl.compileAsync = () => { started.resolve(); return build.promise; };
    const host = mountThree(THREE, { ...game, scene, camera, webgl });
    await started.promise;
    const material = meshes(host)[0]?.material as THREE.ShaderMaterial;
    let releases = 0;
    material.addEventListener('dispose', () => { releases += 1; });
    host.dispose();
    assert.equal(releases, 0);
    const warn = console.warn;
    const messages: string[] = [];
    try {
      console.warn = (s: string) => void messages.push(s);
      build.reject(new Error('interrupted'));
      const report = await host.warmed;
      assert.equal(report.failed.length, asked);
      assert.match(messages.join(' '), /interrupted/);
      assert.equal(releases, 1);
    } finally {
      console.warn = warn;
    }
  });

  test('three, handed the game\'s renderer: every program is built at mount, then each gets one empty draw', async () => {
    const { scene, camera } = stage();
    const { webgl, log } = fakeWebgl();
    const host = mountThree(THREE, { ...game, scene, camera, webgl });
    const report = await host.warmed;
    assert.deepEqual([report.asked, report.built, report.failed.length, report.parallel], [asked, asked, 0, true]);
    assert.equal(log.compiled.length, 1);
    assert.equal(log.compiled[0]?.scene, scene, 'built for the scene the effects are in: its lights and fog are part of a program');
    assert.ok((log.compiled[0]?.meshes ?? 0) >= asked);
    assert.equal(host.renderer.unprimed, asked);
    for (let left = asked; left > 0; left -= 1) {
      host.update(1 / 60);
      assert.equal(host.renderer.drawn, 0, 'an empty draw is not one of the frame\'s own');
      assert.equal(render(host, webgl, scene, camera), 1, 'one program a frame');
      assert.equal(host.renderer.unprimed, left - 1);
    }
    host.update(1 / 60);
    assert.equal(meshes(host).filter((m) => m.visible).length, 0, 'then an idle host shows nothing again');
    host.dispose();
  });

  test('three: a mesh shown for its first draw is shrunk to a point', async () => {
    const { scene, camera } = stage();
    const { webgl } = fakeWebgl();
    const host = mountThree(THREE, { ...game, scene, camera, webgl });
    await host.warmed;
    for (let i = 0; i < asked; i += 1) {
      host.update(1 / 60);
      for (const m of meshes(host).filter((x) => x.visible)) {
        const u = (m.material as THREE.ShaderMaterial).uniforms;
        const g = m.geometry as THREE.InstancedBufferGeometry;
        if (u.uU) {
          assert.equal((u.uU.value as THREE.Vector3).length() + (u.uV?.value as THREE.Vector3).length(), 0, 'a quad with no width and no height');
        } else if (g.isInstancedBufferGeometry) {
          assert.equal(g.instanceCount, 1);
          const data = (g.getAttribute('a0') as THREE.InterleavedBufferAttribute).data.array;
          assert.ok([...data.subarray(0, 20)].every((v) => v === 0), 'one mark of zeros');
        } else {
          assert.equal(g.drawRange.count, 3);
        }
      }
      render(host, webgl, scene, camera);
    }
    host.dispose();
  });

  test('three, not handed a renderer: one mesh is shown, and the frame that draws it starts the build of the rest', async () => {
    const { scene, camera } = stage();
    const host = mountThree(THREE, { ...game, scene, camera });
    const report = await host.warmed;
    assert.deepEqual([report.asked, report.built], [asked, 0], 'nothing can be built before a frame is rendered');
    assert.equal(host.renderer.unprimed, 1);
    host.update(1 / 60);
    const { webgl, log } = fakeWebgl();
    assert.equal(render(host, webgl, scene, camera), 1);
    assert.equal(host.renderer.unprimed, asked, 'while the build is under way, every program is still to come');
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(log.compiled.length, 1, 'built once the frame was over, with the renderer that drew it');
    for (let i = 0; i < asked + 1; i += 1) {
      host.update(1 / 60);
      render(host, webgl, scene, camera);
    }
    assert.equal(host.renderer.unprimed, 0);
    host.dispose();
  });

  test('three: programs are built again for a render target, said ahead or met in a frame', async () => {
    const target = { isWebGLRenderTarget: true } as unknown as THREE.WebGLRenderTarget;
    const said = stage();
    const a = fakeWebgl();
    const hostA = mountThree(THREE, { ...game, ...said, webgl: a.webgl, warmTarget: target });
    await hostA.warmed;
    assert.equal(a.log.compiled[0]?.target, target, 'the target is current while the programs are set up');
    assert.deepEqual(a.log.targets, [target, null], 'and what was current before is put back');
    hostA.dispose();

    const met = stage();
    const b = fakeWebgl();
    const hostB = mountThree(THREE, { ...game, ...met, webgl: b.webgl });
    await hostB.warmed;
    assert.equal(b.log.compiled.length, 1);
    b.webgl.setRenderTarget(target);
    hostB.update(1 / 60);
    render(hostB, b.webgl, met.scene, met.camera);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(b.log.compiled.length, 2, 'drawn into a target for the first time: built for that way too');
    assert.equal(b.log.compiled[1]?.target, target);
    hostB.update(1 / 60);
    render(hostB, b.webgl, met.scene, met.camera);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(b.log.compiled.length, 2, 'and only once');
    hostB.dispose();
  });

  test('three with a light pool: three is handed the meshes without the lights, which the scene already counts', async () => {
    const { scene, camera } = stage();
    const { webgl, log } = fakeWebgl();
    const host = mountThree(THREE, { ...game, scene, camera, webgl, lights: true });
    await host.warmed;
    assert.ok(host.renderer.lights.length > 0);
    assert.equal(log.compiled[0]?.lights, 0);
    assert.ok((log.compiled[0]?.meshes ?? 0) >= asked);
    host.dispose();
  });

  test('three: a pass that draws every mesh with its own material gives no program its first draw', async () => {
    const { scene, camera } = stage();
    const { webgl } = fakeWebgl();
    const host = mountThree(THREE, { ...game, scene, camera, webgl });
    await host.warmed;
    host.update(1 / 60);
    const override = new THREE.MeshBasicMaterial();
    for (const m of meshes(host)) if (m.visible) m.onBeforeRender(webgl, scene, camera, m.geometry, override, null as unknown as THREE.Group);
    assert.equal(host.renderer.unprimed, asked);
    host.dispose();
  });

  test('three: warm false builds nothing ahead and shows nothing; host.warm() still does it when asked', async () => {
    const { scene, camera } = stage();
    const { webgl, log } = fakeWebgl(false);
    const host = mountThree(THREE, { ...game, scene, camera, webgl, warm: false });
    const report = await host.warmed;
    assert.deepEqual([report.asked, report.built], [0, 0]);
    host.update(1 / 60);
    assert.equal(meshes(host).filter((m) => m.visible).length, 0);
    assert.equal(log.compiled.length, 0);
    const later = await host.warm(webgl);
    assert.deepEqual([later.asked, later.built, later.parallel], [asked, asked, false]);
    host.dispose();
  });

  test('three: a renderer that cannot build ahead is reported, never thrown', async () => {
    const { scene, camera } = stage();
    const { webgl } = fakeWebgl();
    (webgl as unknown as { compileAsync: () => Promise<never> }).compileAsync = () => Promise.reject(new Error('no'));
    const warn = console.warn;
    const warnings: string[] = [];
    console.warn = (m: string) => warnings.push(m);
    try {
      const host = mountThree(THREE, { ...game, scene, camera, webgl });
      const report = await host.warmed;
      assert.deepEqual([report.built, report.failed.length], [0, asked]);
      assert.equal(warnings.length, 1);
      host.dispose();
    } finally {
      console.warn = warn;
    }
  });
});

describe('shader warm-up of a very large game (render/gl2/renderer.ts)', () => {
  const COMPLETION_STATUS = 0x91b1;
  const LINK_STATUS = 0x8b82;
  /**
   * Just enough of a WebGL2 context for a warm-up, with KHR_parallel_shader_compile: a program is ready the third
   * time it is asked about. It counts the programs sent to be built whose result nobody has read yet.
   */
  function fakeGl(loseAfter = Infinity): { gl: WebGL2RenderingContext; state: { linked: number; most: number; waiting: number } } {
    const state = { linked: 0, most: 0, waiting: 0 };
    const asks = new Map<object, number>();
    const own: Record<string, unknown> = {
      getExtension: (name: string) => (name === 'KHR_parallel_shader_compile' ? {} : null),
      isContextLost: () => state.linked >= loseAfter,
      createShader: () => ({}),
      createProgram: () => ({}),
      linkProgram: (program: object) => {
        state.linked += 1;
        state.waiting += 1;
        state.most = Math.max(state.most, state.waiting);
        asks.set(program, 0);
      },
      getProgramParameter: (program: object, what: number) => {
        if (what === COMPLETION_STATUS) {
          asks.set(program, (asks.get(program) ?? 0) + 1);
          return (asks.get(program) ?? 0) >= 3;
        }
        if (what === LINK_STATUS) state.waiting -= 1;
        return true;
      },
      LINK_STATUS,
    };
    const gl = new Proxy(own, { get: (target, key) => (key in target ? target[key as string] : typeof key === 'string' && key === key.toUpperCase() ? 1 : () => null) });
    return { gl: gl as unknown as WebGL2RenderingContext, state };
  }
  test('a canvas clock stops on disposal even when a frame is running', async () => {
    const frames = new Map<number, FrameRequestCallback>();
    const before = ['requestAnimationFrame', 'cancelAnimationFrame'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
    let next = 0;
    globalThis.requestAnimationFrame = (call) => { frames.set(++next, call); return next; };
    globalThis.cancelAnimationFrame = (id) => { frames.delete(id); };
    const tick = () => {
      const frame = frames.get(next);
      assert.ok(frame);
      frames.delete(next);
      frame(performance.now());
    };
    try {
      const { gl } = fakeGl();
      const canvas = { width: 1, height: 1, getContext: () => gl } as unknown as HTMLCanvasElement;
      const options = { effects: [], theme: neon, warm: false };
      const host = mountCanvas(canvas, options);
      const stop = host.start();
      host.start();
      assert.equal(frames.size, 1, 'repeated start does not multiply the clock speed');
      tick();
      stop();
      assert.equal(frames.size, 0);
      host.start();
      stop();
      assert.equal(frames.size, 1, 'an old handle cannot stop a later loop');
      host.dispose();
      assert.equal(frames.size, 0, 'pending animation cancelled');
      host.start();
      assert.equal(frames.size, 0);
      const active = mountCanvas(canvas, options);
      active.render = () => active.dispose();
      active.start();
      tick();
      assert.equal(frames.size, 0, 'an in-flight frame did not restart the loop');
      await Promise.all([host.warmed, active.warmed]);
    } finally {
      for (const [key, descriptor] of before) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    }
  });

  test('disposing hidden Canvas 2D hosts frees their contexts, never the stage context', async () => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const released = new Set<WebGL2RenderingContext>();
    let count = 0;
    const makeGl = () => {
      const { gl } = fakeGl();
      const extension = gl.getExtension.bind(gl);
      Object.assign(gl, {
        isContextLost: () => released.has(gl),
        getExtension: (name: string) => name !== 'WEBGL_lose_context' ? extension(name) : {
          loseContext: () => { count += 1; released.add(gl); },
        },
      });
      return gl;
    };
    let canvases = 0;
    const canvas = () => {
      canvases += 1;
      const gl = makeGl();
      return { getContext: () => gl } as unknown as HTMLCanvasElement;
    };
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: canvas } });
    try {
      const bridge = createCanvas2dBridge();
      bridge.dispose();
      bridge.dispose();
      assert.equal(count, 1);
      const late = createVfx({ theme: neon, effects: [first] });
      await bridge.warm(late);
      bridge.draw({} as CanvasRenderingContext2D, late);
      assert.equal(canvases, 1, 'disposal does not start the context-loss fallback');
      const shared = makeGl();
      const game = { effects: [], theme: neon, warm: false };
      const direct = mountOpenGames2D({ gl: shared, drawCustom() {} }, game);
      direct.dispose();
      await direct.warmed;
      assert.ok(!released.has(shared));
      const host = mountOpenGamesCanvas({
        width: 80, height: 80, ctx: {} as CanvasRenderingContext2D, canvas: canvas(), worldToScreen: (x, y) => ({ x, y }),
      }, game);
      host.dispose();
      host.dispose();
      await host.warmed;
      assert.equal(count, 2, 'one release per private context');
    } finally {
      if (previous) Object.defineProperty(globalThis, 'document', previous);
      else Reflect.deleteProperty(globalThis, 'document');
    }
  });

  test('disposal inside the warm-up iterator cancels linking and any late draw', async () => {
    const { gl, state } = fakeGl();
    const renderer = createGl2Renderer(gl);
    let deleted = 0;
    let polls = 0;
    gl.deleteProgram = () => { deleted += 1; };
    const query = gl.getProgramParameter.bind(gl);
    gl.getProgramParameter = (program, name) => {
      if (deleted) polls += 1;
      return query(program, name);
    };
    function* requests(): Generator<ProgramUse> {
      yield { kind: 'marks' };
      renderer.dispose();
      yield { kind: 'ribbon' };
    }
    await renderer.warm(requests());
    const late = createVfx({ theme: neon, effects: [first] });
    late.play(first.id);
    late.update(0.1);
    renderer.draw(late.frame(), { width: 64, height: 64, viewProj: new Float32Array(16) });
    renderer.dispose();
    assert.equal(state.linked, 1);
    assert.equal(deleted, 1);
    assert.equal(polls, 0);
    assert.equal(renderer.unprimed, 0);
    assert.equal(renderer.programs, 0);
  });

  test('concurrent warm-ups respect the renderer budget and both wait for shared programs', async () => {
    const { gl, state } = fakeGl();
    const renderer = createGl2Renderer(gl);
    const first = renderer.warm(uses.slice(0, 60));
    const shared = renderer.warm(uses.slice(0, 2)).then(() => {
      assert.ok(renderer.programs >= 2, 'a requested program is still compiling');
    });
    const others = renderer.warm(uses.slice(60, 120));
    await Promise.all([first, shared, others]);
    assert.equal(state.linked, 120);
    assert.equal(renderer.programs, 120);
    assert.ok(state.most <= 32, `too many programs in flight: ${state.most}`);
    renderer.dispose();
  });

  // 300 programs: more than any one game's effects need, and what a page that loads the whole library asks for.
  const uses: ProgramUse[] = Array.from({ length: 300 }, (_, i) => ({
    kind: 'shape', shape: defineShape({ name: `warm-many-${i}`, about: 'A shape that exists only for this test.', params: {}, glsl: 'vec4 shape(vec2 uv) { return vec4(1.0); }' }),
  }));

  test('hundreds of programs are all built, at most 32 being built at once', async () => {
    const { gl, state } = fakeGl();
    const renderer = createGl2Renderer(gl);
    const report = await renderer.warm(uses);
    assert.equal(report.asked, 300);
    assert.equal(report.built, 300);
    assert.deepEqual(report.failed, []);
    assert.equal(report.lost, undefined);
    assert.equal(state.linked, 300);
    assert.equal(state.waiting, 0, 'every result was read');
    assert.ok(state.most <= 32, `${state.most} programs were being built at once`);
    assert.ok(state.most >= 16, `only ${state.most} at once: the warm-up of a large game would take needlessly long`);
    assert.equal(renderer.unprimed, 300);
  });

  test('a context lost on the way ends the warm-up, says so in the report and warns once', async () => {
    const { gl } = fakeGl(40);
    const renderer = createGl2Renderer(gl);
    const warned: string[] = [];
    const warn = console.warn;
    console.warn = (text: string) => void warned.push(String(text));
    let report;
    try {
      report = await renderer.warm(uses);
    } finally {
      console.warn = warn;
    }
    assert.equal(report.lost, true);
    assert.ok(report.asked >= 40 && report.asked < 300, `${report.asked} asked for`);
    assert.equal(warned.length, 1);
    assert.match(warned[0] ?? '', /^OpenVFX: the WebGL context was lost while the shaders were warming up, after \d+ of them were asked for \(being built then: shape:warm-many-/);
  });

  /**
   * fakeGl with what the light path asks a context for (DrawOptions.hdr): a half-float target when `float`, and a
   * note of every framebuffer bound and of every uLight an item program was sent.
   */
  function lightGl(float: boolean) {
    const { gl } = fakeGl();
    const log = { bound: [] as unknown[], light: [] as number[][], deleted: 0, targets: 0 };
    const target = { name: 'the caller\'s target' };
    const extension = gl.getExtension.bind(gl);
    gl.getExtension = ((name: string) => (float && name === 'EXT_color_buffer_float' ? {} : extension(name))) as typeof gl.getExtension;
    gl.createTexture = () => ({}) as WebGLTexture;
    gl.createFramebuffer = () => { log.targets += 1; return {} as WebGLFramebuffer; };
    gl.deleteFramebuffer = () => { log.deleted += 1; };
    gl.checkFramebufferStatus = () => gl.FRAMEBUFFER_COMPLETE;
    // Every constant of the fake is 1, so a question cannot be told from another: the answer serves as the bound
    // framebuffer and, read by index, as a viewport.
    gl.getParameter = () => Object.assign(target, { 0: 0, 1: 0, 2: 64, 3: 64 });
    gl.getUniformLocation = ((_program: WebGLProgram, name: string) => name) as unknown as typeof gl.getUniformLocation;
    gl.bindFramebuffer = (_point, framebuffer) => { log.bound.push(framebuffer); };
    gl.uniform4f = (location, x, y, z, w) => { if ((location as unknown) === 'uLight') log.light.push([x, y, z, w]); };
    return { gl, log, target };
  }
  // An effect that needs two programs: instanced marks and one shape. (A text needs a page to be drawn at all.)
  const pair = probe('aura.light-pair', (fx) => {
    dot(fx);
    fx.shape(ring, { name: 'ring', size: 1, color: 'primary' });
  });
  const lightFrame = () => {
    const fx = createVfx({ theme: neon, effects: [pair] });
    fx.play(pair.id);
    fx.update(0.1);
    return fx.frame();
  };
  const view = { width: 64, height: 64, viewProj: new Float32Array(16) };

  test('the light path is off unless asked for: no target is made and no program hears of it', () => {
    const { gl, log } = lightGl(true);
    const renderer = createGl2Renderer(gl);
    const frame = lightFrame();
    renderer.draw(frame, view);
    const usual = renderer.calls;
    renderer.draw(frame, { ...view, hdr: 0 });
    renderer.draw(frame, { ...view, hdr: Number.NaN });
    assert.equal(renderer.lit, false);
    assert.equal(renderer.calls, usual);
    assert.equal(renderer.programs, 2);
    assert.deepEqual(log, { bound: [], light: [], deleted: 0, targets: 0 });
    renderer.dispose();
  });

  test('the light path draws the items twice, then lays the light on the target it was given', () => {
    const { gl, log, target } = lightGl(true);
    const renderer = createGl2Renderer(gl);
    const frame = lightFrame();
    renderer.draw(frame, view);
    const usual = renderer.calls;
    renderer.draw(frame, { ...view, hdr: 1 });
    assert.equal(renderer.lit, true);
    assert.equal(renderer.programs, 2 + 4, 'its own four programs are counted');
    assert.equal(renderer.unprimed, 0, 'and have drawn');
    // A 64 x 64 picture: the layer and five smaller targets (32, 16, 8, 4, 2).
    assert.equal(log.targets, 6);
    // Both passes over the items, then bright, four down, four up and the one that lays it on.
    assert.equal(renderer.calls, 2 * usual + 1 + 4 + 4 + 1);
    // Each of the two item programs is told the body pass and then the light pass, with the gain of hdr 1.
    assert.deepEqual(log.light.map((l) => l[0]), [1, 1, 2, 2]);
    assert.ok(log.light.every((l) => l[1] === 3));
    assert.equal(log.bound.at(-1), target, 'the caller\'s target is bound again');
    assert.equal(log.bound.at(-2), target);
    // Twice as hard, and off again: the programs are told, and the targets are kept for the next lit frame.
    log.light.length = 0;
    renderer.draw(frame, { ...view, hdr: 5 });
    assert.ok(log.light.every((l) => l[1] === 6), 'hdr is held to 2');
    log.light.length = 0;
    renderer.draw(frame, view);
    assert.equal(renderer.lit, false);
    assert.equal(renderer.calls, usual);
    assert.deepEqual(log.light, [[0, 0, 0, 0], [0, 0, 0, 0]]);
    assert.equal(log.targets, 6);
    // A picture of another size gets new targets and frees the old ones.
    renderer.draw(frame, { ...view, width: 16, height: 16, hdr: 1 });
    assert.equal(log.deleted, 6);
    assert.equal(log.targets, 6 + 4);
    renderer.dispose();
    assert.equal(log.deleted, 6 + 4);
    assert.equal(renderer.programs, 0);
  });

  test('a blend that works on the picture is no light: a frame of nothing else is drawn the usual way', () => {
    const { gl, log } = lightGl(true);
    const renderer = createGl2Renderer(gl);
    const fx = createVfx({ theme: neon, effects: [pair] });
    fx.play(pair.id, { blend: 'screen' });
    fx.update(0.1);
    renderer.draw(fx.frame(), { ...view, hdr: 1 });
    assert.equal(renderer.lit, false);
    assert.equal(renderer.programs, 2, 'nothing of the light path was built for it');
    assert.equal(log.targets, 0);
    renderer.dispose();
  });

  test('a context that cannot draw to a half-float target draws the usual way, and says so', () => {
    const { gl, log } = lightGl(false);
    const renderer = createGl2Renderer(gl);
    const frame = lightFrame();
    assert.equal(renderer.prepareHdr(), false);
    renderer.draw(frame, view);
    const usual = renderer.calls;
    renderer.draw(frame, { ...view, hdr: 1 });
    assert.equal(renderer.lit, false);
    assert.equal(renderer.calls, usual);
    assert.equal(renderer.programs, 2);
    assert.deepEqual(log, { bound: [], light: [], deleted: 0, targets: 0 });
    renderer.dispose();
  });

  test('prepareHdr builds the light path ahead; the next draw of any frame gives its programs their first draw', () => {
    const { gl, log, target } = lightGl(true);
    const renderer = createGl2Renderer(gl);
    assert.equal(renderer.prepareHdr(), true);
    assert.equal(renderer.prepareHdr(), true);
    assert.equal(renderer.programs, 4);
    assert.equal(renderer.unprimed, 4);
    assert.equal(log.targets, 0, 'no target before a picture\'s size is known');
    renderer.draw(createVfx({ theme: neon, effects: [pair] }).frame(), view);
    assert.equal(renderer.unprimed, 0);
    assert.equal(renderer.lit, false, 'an empty frame is not lit');
    assert.equal(log.light.length, 0);
    assert.equal(log.bound.at(-1), target);
    renderer.dispose();
    assert.equal(renderer.prepareHdr(), false, 'not after disposal');
  });
});

describe('shader warm-up in a real browser (tools/warm-check.mjs)', () => {
  // OPENVFX_NO_BROWSER=1 turns the browser checks off, as it does for the gate's picture checks.
  const off = process.env.OPENVFX_NO_BROWSER === '1' ? 'OPENVFX_NO_BROWSER=1: browser checks skipped' : false;

  // A sample of the installed effects (all of them, when there are 24 or fewer): this test is about the warm-up, and
  // the full run takes 10 minutes with 400 effects. Whether each single effect's shaders build on a given machine, and
  // what the whole library costs on one host, is for the full run: node tools/warm-check.mjs --accept.
  test('after the warm-up, playing an installed effect builds no program', { skip: off, timeout: 900_000 }, (t) => {
    const run = spawnSync(process.execPath, [join('tools', 'warm-check.mjs'), '--accept', '--sample', '24', '--no-library'], {
      cwd: join(import.meta.dirname, '..'), encoding: 'utf8', timeout: 840_000,
    });
    if (run.status === 3) {
      t.skip(run.stdout.trim());
      return;
    }
    assert.equal(run.status, 0, `tools/warm-check.mjs --accept failed:\n${run.stdout.slice(-3000)}\n${run.stderr.slice(-2000)}`);
    assert.match(run.stdout, /built 0 program\(s\)/);
  });
});
