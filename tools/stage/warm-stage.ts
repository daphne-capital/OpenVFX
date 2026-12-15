// Runs inside headless Chrome for tools/warm-check.mjs (run that; this file is bundled by it). It times the first
// play of an effect against later plays of the very same frames, in a WebGL2 context that has never drawn before,
// and counts the shader programs built on the way: by the host's warm-up, in the idle frames after it, and in the
// plays. The difference between the first play and a later one is the stall a game sees the first time it plays
// the effect.
//   ids:     the installed effects.
//   measure: one effect, one renderer ('gl2' through hosts/canvas.ts, 'three' through hosts/three.ts), once. The host
//            is mounted with that effect alone (and any played before it), as a game that installed it: so what is
//            measured does not change with the size of the library, and one effect's fault is not charged to another.
//   library: a host mounted with every effect at once, as a page that loads the whole library: what its warm-up costs.
import * as THREE from 'three';
import type { EffectDef, Handle, Theme } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import { mountThree } from '../../hosts/three.ts';
import { THEMES } from '../../themes/index.ts';

const WIDTH = 640;
const HEIGHT = 360;
const STEP = 1 / 60;
/** The longest play timed, in frames: a looping effect is stopped and released well inside it. */
const MAX_FRAMES = 360;
const byId = new Map<string, EffectDef>(EFFECTS.map((e) => [e.id, e]));

export const ids = (): string[] => EFFECTS.map((e) => e.id);

function theme(id: string): Theme {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown theme "${id}"`);
  return t;
}

/** What a context did, counted by wrapping its own functions. */
interface Counts { shaders: number; programs: number }

/**
 * A WebGL2 context on a canvas of its own that counts the shaders it compiles and the programs it links. With `salt`
 * every shader source gets a comment no context has seen, so neither the browser's nor the driver's shader cache can
 * hand back a program built for an earlier measurement: each one starts as cold as a player's first visit.
 */
function freshContext(salt: string | null, w: number, h: number, attributes: WebGLContextAttributes): { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; counts: Counts } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const gl = canvas.getContext('webgl2', attributes);
  if (!gl) throw new Error('no WebGL2 context');
  const counts: Counts = { shaders: 0, programs: 0 };
  const source = gl.shaderSource.bind(gl);
  const compile = gl.compileShader.bind(gl);
  const link = gl.linkProgram.bind(gl);
  if (salt !== null) gl.shaderSource = (shader, text) => source(shader, `${text}\n// ${salt}\n`);
  gl.compileShader = (shader) => {
    counts.shaders += 1;
    compile(shader);
  };
  gl.linkProgram = (program) => {
    counts.programs += 1;
    link(program);
  };
  return { canvas, gl, counts };
}

/** The moments one play is timed at: every 60th of a second to its end; a looping effect runs two periods, then stops. */
function timeline(def: EffectDef): { frames: number; stopFrame: number } {
  const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
  const stopAt = cyclic ? Math.min(Math.max(def.duration * 2, 1.2), 4) : Infinity;
  const total = cyclic ? stopAt + (def.release ?? 0.3) : def.duration;
  return { frames: Math.min(MAX_FRAMES, Math.ceil(total / STEP) + 2), stopFrame: cyclic ? Math.round(stopAt / STEP) : -1 };
}

export interface Measured {
  id: string;
  renderer: 'gl2' | 'three';
  /** Whether the context has KHR_parallel_shader_compile. */
  parallel: boolean;
  frames: number;
  /**
   * Milliseconds each frame took to draw and finish: in the first play, in the fastest of the later plays, and in
   * one more later play that is kept out of that fastest. That one is the control: it has nothing left to build, so
   * what it shows over `later` is what the machine's own unrest adds to any play measured this way.
   */
  first: number[];
  later: number[];
  control: number[];
  /**
   * Programs linked by the time the host said its warm-up was over. With the extension they are built off the page's
   * thread; any linked after that, in the idle frames before the first play, were built by a draw, on the page's thread.
   */
  programsWarmed: number;
  /** Programs linked and shaders compiled before the first play began (by a warm-up), during it, and during the later plays. */
  programsBefore: number;
  programsFirst: number;
  programsLater: number;
  shadersFirst: number;
  /** Milliseconds from mounting the host to the moment its warm-up was done; 0 without one. */
  warmMs: number;
  /** The longest the page's own thread was held in one piece while warming up (0 without a warm-up). */
  warmBlockMs: number;
  /** Empty frames drawn after the warm-up before the first play, each giving one program its first draw. */
  idleFrames: number;
  /** Colour values those empty frames left other than zero, added up over all of them: a first draw must touch no pixel. */
  idleTouched: number;
  /** What the host's warm-up said of itself: programs asked for, built, and the keys of those that failed. */
  warmAsked: number;
  warmBuilt: number;
  warmFailed: string[];
  /** The context was lost before the measurement was over: nothing above can be trusted then. */
  lost: boolean;
}

export interface MeasureOptions {
  theme?: string;
  /** Text appended to every shader source so no cache can answer; null measures with the caches as they are. */
  salt?: string | null;
  /** How many later plays the first is compared with. 0: none, when only the programs are counted. */
  later?: number;
  /**
   * Count programs only, as fast as it goes: a small picture, and no frame is waited for. The times that come back
   * then mean nothing. A program is counted when the page asks for it to be linked, so the count needs no waiting.
   */
  quick?: boolean;
  /** Let the host build its programs as it is mounted and wait for that before the first play. Default false. */
  warm?: boolean;
  /** After the warm-up, draw empty frames until every program has had its first draw. Default true. */
  idle?: boolean;
  /** Also build every program in these blends, and play the effect in `blend`. */
  blends?: ('multiply' | 'screen')[];
  blend?: 'multiply' | 'screen';
  /**
   * three only. `given` false: the host is not handed the WebGLRenderer and has to find it from the first frame.
   * `target`: the scene is drawn into a render target, as a post-processing composer does; 'said' tells the host
   * so, 'found' leaves it to find out. `lights`: effects light the scene from the host's pool of point lights.
   */
  given?: boolean;
  target?: 'said' | 'found';
  lights?: boolean;
  /** Effects played from start to end, untimed, before the first timed play: what a game that has played those sees. */
  prelude?: string[];
}

/** Play `def` from its start to its end `passes` times, timing every frame's draw. `draw` must finish the frame's work. */
function passes(def: EffectDef, count: number, play: () => Handle, restart: () => void, step: () => void, draw: () => void): number[][] {
  const { frames, stopFrame } = timeline(def);
  const out: number[][] = [];
  for (let p = 0; p < count; p += 1) {
    restart();
    const handle = play();
    const times: number[] = [];
    for (let f = 0; f < frames; f += 1) {
      if (f === stopFrame) handle.stop();
      step();
      const t0 = performance.now();
      draw();
      times.push(performance.now() - t0);
    }
    out.push(times);
  }
  return out;
}

/** Each frame's fastest time over the later plays: what the frame costs once nothing is left to build. */
function fastest(list: number[][]): number[] {
  const first = list[0] ?? [];
  return first.map((_, i) => Math.min(...list.map((times) => times[i] ?? Infinity)));
}

export async function measure(id: string, renderer: 'gl2' | 'three', o: MeasureOptions = {}): Promise<Measured> {
  const def = byId.get(id);
  if (!def) throw new Error(`Effect "${id}" is not in this bundle`);
  const th = theme(o.theme ?? 'neon');
  const later = Math.max(0, o.later ?? 3);
  const quick = o.quick === true;
  // The picture's size, shadowing the usual one: a program is built whatever the size of what is drawn with it.
  const W = quick ? WIDTH / 4 : WIDTH;
  const H = quick ? HEIGHT / 4 : HEIGHT;
  const pixel = new Uint8Array(4);
  const whole = new Uint8Array(W * H * 4);
  let idleTouched = 0;
  /** Count what is in `whole` (the picture just read back) that is not the empty picture's zero. */
  const count = (): void => {
    for (let i = 0; i < whole.length; i += 1) if (whole[i] !== 0) idleTouched += 1;
  };
  const before = (o.prelude ?? []).map((other) => byId.get(other)).filter((d): d is EffectDef => d !== undefined && d !== def);
  const common = { theme: th, effects: [def, ...before], seed: 7, flashSafe: false };
  const play = { seed: 1, text: '+25', x: W / 2, y: H / 2, ...(o.blend ? { blend: o.blend } : {}) };
  const warm = o.warm === true ? (o.blends ? { blends: o.blends } : true) : false;
  const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
  const { canvas, gl, counts } = freshContext(o.salt ?? null, W, H, { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  // Reading a pixel back makes the browser finish everything the frame asked for before the clock is read.
  const finish = (): void => {
    if (!quick) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };
  let run: (count: number) => number[][];
  let prelude: (other: EffectDef) => void;
  let dispose: () => void;
  let warmed: Promise<unknown> = Promise.resolve();
  /** Draw frames with nothing playing, as a game's loop does before its first effect, until no program waits for its first draw. */
  let idle: () => Promise<number> = async () => 0;
  const mounted = performance.now();
  if (renderer === 'gl2') {
    // The canvas is handed over as its own scene, so an effect's warp is drawn (and its program built) as in a game.
    const host = mountCanvas(canvas, { ...common, pixelRatio: 1, scene: () => canvas, warm });
    host.resize(W, H, 1);
    warmed = host.warmed;
    idle = async () => {
      let frames = 0;
      while (host.renderer.unprimed > 0 && frames < 500) {
        host.render();
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, whole);
        count();
        frames += 1;
      }
      return frames;
    };
    const restart = (): void => {
      host.vfx.clear();
      host.vfx.setTime(0);
    };
    const draw = (): void => {
      host.render();
      finish();
    };
    run = (count) => passes(def, count, () => host.vfx.play(def, play), restart, () => host.vfx.update(STEP), draw);
    prelude = (other) => void passes(other, 1, () => host.vfx.play(other, play), restart, () => host.vfx.update(STEP), draw);
    dispose = () => {
      host.dispose();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  } else {
    const webgl = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    webgl.outputColorSpace = THREE.SRGBColorSpace;
    webgl.toneMapping = THREE.NoToneMapping;
    webgl.setPixelRatio(1);
    webgl.setSize(W, H, false);
    webgl.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // One world unit per CSS pixel, y up, seen head-on: the flat scene tools/compare3.mjs compares with the canvas host.
    const camera = new THREE.OrthographicCamera(0, W, H, 0, 1, 1000);
    camera.position.set(0, 0, 500);
    const target = o.target ? new THREE.WebGLRenderTarget(W, H) : null;
    const render = (): void => {
      webgl.setRenderTarget(target);
      webgl.render(scene, camera);
      webgl.setRenderTarget(null);
      if (quick) return;
      if (target) webgl.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
      else finish();
    };
    // A first render of the empty scene, so what three sets up for itself is not counted as the effect's.
    render();
    const host = mountThree(THREE, {
      ...common, unit: 48, scene, camera, ground: 'screen', warm, lights: o.lights === true,
      ...(o.given === false ? {} : { webgl }), ...(o.target === 'said' ? { warmTarget: target } : {}),
    });
    warmed = host.warmed;
    idle = async () => {
      let frames = 0;
      const until = performance.now() + 20000;
      // Not handed the renderer, the host starts building only once a frame was drawn: so draw, and give it time.
      while (host.renderer.unprimed > 0 && performance.now() < until) {
        host.sync();
        render();
        if (target) webgl.readRenderTargetPixels(target, 0, 0, W, H, whole);
        else gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, whole);
        count();
        frames += 1;
        await sleep(1);
      }
      return frames;
    };
    const restart = (): void => {
      host.vfx.clear();
      host.vfx.setTime(0);
    };
    run = (count) => passes(def, count, () => host.vfx.play(def, play), restart, () => host.update(STEP), render);
    prelude = (other) => void passes(other, 1, () => host.vfx.play(other, play), restart, () => host.update(STEP), render);
    dispose = () => {
      host.dispose();
      target?.dispose();
      webgl.dispose();
      webgl.forceContextLoss();
    };
  }
  // While the host warms up, a timer measures how long the page's own thread is ever held in one piece.
  let block = 0;
  let beat = performance.now();
  const pulse = setInterval(() => {
    const t = performance.now();
    block = Math.max(block, t - beat);
    beat = t;
  }, 1);
  const said = (await warmed) as { asked?: number; built?: number; failed?: string[] } | undefined;
  clearInterval(pulse);
  const warmMs = o.warm === true ? performance.now() - mounted : 0;
  const programsWarmed = counts.programs;
  const idleFrames = o.idle === false || o.warm !== true ? 0 : await idle();
  for (const other of o.prelude ?? []) {
    const d = byId.get(other);
    if (d) prelude(d);
  }
  const programsBefore = counts.programs;
  const shadersBefore = counts.shaders;
  const first = run(1)[0] ?? [];
  const programsFirst = counts.programs - programsBefore;
  const shadersFirst = counts.shaders - shadersBefore;
  const rest = later > 0 ? run(later + 1) : [];
  const control = rest.shift() ?? [];
  // Everything asked for is carried out before the context goes, so a failure in it still reaches the page's console.
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const out: Measured = {
    id, renderer, parallel: gl.getExtension('KHR_parallel_shader_compile') !== null, frames: first.length,
    first, later: fastest(rest), control, programsWarmed, programsBefore, programsFirst, programsLater: counts.programs - programsBefore - programsFirst,
    shadersFirst, warmMs, warmBlockMs: o.warm === true ? block : 0, idleFrames, idleTouched,
    warmAsked: said?.asked ?? 0, warmBuilt: said?.built ?? 0, warmFailed: said?.failed ?? [], lost: gl.isContextLost(),
  };
  dispose();
  return out;
}

export interface Library {
  renderer: 'gl2' | 'three';
  effects: number;
  /** What the warm-up said: programs asked for and built, and the keys of those that failed. */
  asked: number;
  built: number;
  failed: string[];
  /** Milliseconds from mounting the host to the end of its warm-up, and the longest the page's thread was held in one piece. */
  warmMs: number;
  blockMs: number;
  /** Empty frames drawn afterwards until every program had its first draw. */
  idleFrames: number;
  /** The context was lost on the way. */
  lost: boolean;
}

/**
 * Mount one host with every effect but those in `without`, as a page that loads the whole library does, wait for its
 * warm-up and draw empty frames until every program has drawn once.
 */
export async function library(renderer: 'gl2' | 'three', o: { theme?: string; salt?: string | null; without?: string[] } = {}): Promise<Library> {
  const effects = EFFECTS.filter((e) => !o.without?.includes(e.id));
  const { canvas, gl } = freshContext(o.salt ?? null, WIDTH / 4, HEIGHT / 4, { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  const common = { theme: theme(o.theme ?? 'neon'), effects, seed: 7, flashSafe: false };
  let block = 0;
  let beat = performance.now();
  const pulse = setInterval(() => {
    const t = performance.now();
    block = Math.max(block, t - beat);
    beat = t;
  }, 1);
  const mounted = performance.now();
  let frame: () => void;
  let unprimed: () => number;
  let dispose: () => void;
  let warmed: Promise<{ asked: number; built: number; failed: string[] }>;
  if (renderer === 'gl2') {
    const host = mountCanvas(canvas, { ...common, pixelRatio: 1, scene: () => canvas });
    warmed = host.warmed;
    frame = () => host.render();
    unprimed = () => host.renderer.unprimed;
    dispose = () => {
      host.dispose();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  } else {
    const webgl = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    webgl.setPixelRatio(1);
    webgl.setSize(WIDTH / 4, HEIGHT / 4, false);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, WIDTH / 4, HEIGHT / 4, 0, 1, 1000);
    camera.position.set(0, 0, 500);
    webgl.render(scene, camera);
    const host = mountThree(THREE, { ...common, unit: 48, scene, camera, ground: 'screen', webgl });
    warmed = host.warmed;
    frame = () => {
      host.sync();
      webgl.render(scene, camera);
    };
    unprimed = () => host.renderer.unprimed;
    dispose = () => {
      host.dispose();
      webgl.dispose();
      webgl.forceContextLoss();
    };
  }
  const said = await warmed;
  clearInterval(pulse);
  const warmMs = performance.now() - mounted;
  let idleFrames = 0;
  const until = performance.now() + 60000;
  while (unprimed() > 0 && !gl.isContextLost() && performance.now() < until) {
    frame();
    idleFrames += 1;
    if (idleFrames % 16 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  const out: Library = { renderer, effects: effects.length, asked: said.asked, built: said.built, failed: said.failed, warmMs, blockMs: block, idleFrames, lost: gl.isContextLost() };
  dispose();
  return out;
}
