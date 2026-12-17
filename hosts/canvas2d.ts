// Host for Canvas 2D games and pages. The bridge draws on a hidden canvas and copies the result into the game's
// own context at the point the game chooses. It uses WebGL2 when available and automatically falls back to
// Canvas 2D when WebGL2 is unavailable or its context is lost. The fallback simplifies shader shapes and skips scene warps.
//
// Effects use the coordinates the game is drawing in at that moment: `bridge.draw(ctx, fx)` reads the context's
// current transform. Call it inside the same save/translate/scale the world is drawn with and effects sit in world
// coordinates and follow the camera; call it with no transform and they sit in canvas pixels. x right, y down.
//
//   import { createVfx } from './vfx/core/player.ts';
//   import { createCanvas2dBridge } from './vfx/hosts/canvas2d.ts';
//   import { neon } from './vfx/themes/neon.ts';
//   import { BINDINGS } from './vfx/events/bindings.ts';
//   import { EFFECTS } from './vfx/effects/index.ts';
//
//   // unit: how many of the game's own length units make one effect unit (about one character's width).
//   // yDown: Canvas 2D's y axis points down. sceneImage: the bridge hands over what the game has drawn so far,
//   // so effects that bend the picture (a shockwave, heat haze) can.
//   const fx = createVfx({ theme: neon, effects: EFFECTS, events: BINDINGS, unit: 48, yDown: true, sceneImage: true });
//   const bridge = createCanvas2dBridge();
//   fx.cue('pickup.coin', { x: 200, y: 120, text: '+25' });
//
//   function frame(dt: number): void {              // dt in seconds, from the game's own loop
//     fx.update(dt);
//     drawWorld(ctx);                               // the game's own drawing
//     bridge.draw(ctx, fx);                         // effects on top of the world, in the world's coordinates
//     drawHud(ctx);
//   }
//
// `target`, what `follow()` returns, a `clip` box or circle and a `floor` are in those same coordinates, so a clip
// moves with the world under the camera transform. The player from createVfx has `fx.sequence(steps, shared)` and
// `fx.compose(steps, shared)` for chains and groups of effects.
//
// On WebGL2 the shaders are built at the first `bridge.draw`, so a first play does not stutter. `await bridge.warm(fx)`
// builds them earlier, on a loading screen (docs/WARM-UP.md).
import { warmList } from '../core/describe.ts';
import type { WarmOptions } from '../core/describe.ts';
import type { Vfx } from '../core/player.ts';
import type { EffectDef } from '../core/types.ts';
import { createCanvas2dRenderer } from '../render/canvas2d/renderer.ts';
import { createGl2Renderer, createSceneTexture, hasWarp, ortho2d } from '../render/gl2/renderer.ts';
import type { WarmReport } from '../render/gl2/renderer.ts';
import { createLightMap } from '../render/canvas2d/light-map.ts';
import type { LightAmounts } from '../render/canvas2d/light-map.ts';
import { createCanvasLightPass, localLayers } from '../render/canvas2d/light-pass.ts';
import { createGlLightPass } from '../render/gl2/light-pass.ts';

export interface Canvas2dBridgeOptions {
  /**
   * Build the effects' shaders ahead of their first play (docs/WARM-UP.md). Default true: every shader the player's
   * installed effects need as its game is seen to play them. `{ blends: ['multiply', 'screen'] }` also builds them
   * for those blends, for a game that asks for a blend only as it plays an effect. false builds each at its first draw.
   */
  warm?: boolean | WarmOptions;
  /** Show the player's lights. Off unless set here and lights: true on the player. true uses the default amounts.
   * With sceneImage: true the lights brighten the game too. Without it only the bright parts of effects bloom. */
  lights?: boolean | LightAmounts;
}

export interface Canvas2dBridge {
  /**
   * Draw the player's current frame into a 2D context, in the coordinates the context is drawing in now (its current
   * transform), over the whole canvas. Nothing about the context is left changed.
   * On WebGL2 frames that hold a warp, what the canvas shows at this moment is the picture that gets bent, so call this
   * after the world is drawn and before the HUD. Warps and relighting share a single upload of the picture.
   *
   * `pixelRatio` is the canvas's drawing-buffer pixels per CSS pixel, which sizes the pixel theme's blocks. Without
   * it the bridge reads it from the canvas (its width over its CSS width; 1 for a canvas that is not on the page).
   *
   * `width` and `height` are the older fixed form and ignore the context's transform: host space is then `width` x
   * `height` with the origin at the top left, drawn into the top-left `width * pixelRatio` drawing-buffer pixels.
   */
  draw(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, vfx: Vfx, width?: number, height?: number, pixelRatio?: number): void;
  /** Draw calls used by the last draw. */
  readonly calls: number;
  /**
   * Build the shaders of this player's effects now. draw() does this by itself the first time it meets a player;
   * call it to start before the first frame. Resolves when they are built: draw() then gives each its first, empty
   * draw, one a call, on the bridge's hidden canvas. The same player gets the same promise. Never rejects.
   * A first warm-up on the Canvas 2D fallback resolves immediately with zero shaders.
   */
  warm(vfx: Vfx): Promise<WarmReport>;
  dispose(): void;
}

export function createCanvas2dBridge(options: Canvas2dBridgeOptions = {}): Canvas2dBridge {
  const canvas = document.createElement('canvas');
  let gl: WebGL2RenderingContext | null;
  try {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  } catch {
    // Some browsers block context creation by throwing instead of returning null.
    gl = null;
  }
  const field = createLightMap(options.lights);
  if (!gl) return fallbackBridge(canvas, field);
  if (gl.isContextLost()) return fallbackBridge(document.createElement('canvas'), field);
  const renderer = createGl2Renderer(gl);
  let disposed = false;
  const scene = createSceneTexture(gl);
  let pass: ReturnType<typeof createGlLightPass> | undefined;
  let extra = 0;
  // A WebGL canvas cannot switch context types. After loss, keep drawing the same player's frames on a fresh canvas.
  let fallback: Canvas2dBridge | undefined;
  const backup = () => {
    if (!fallback && gl.isContextLost()) fallback = fallbackBridge(document.createElement('canvas'), field);
    return fallback;
  };
  const own = new Float32Array(16);
  own[10] = -1;
  own[15] = 1;
  /** The warm-up of each player met so far. */
  const warmed = new WeakMap<Vfx, Promise<WarmReport>>();
  /** The effect list each player was last warmed for: a player that added effects since (vfx.add) gets them warmed. */
  const warmedFor = new WeakMap<Vfx, readonly EffectDef[]>();
  const warm = (vfx: Vfx): Promise<WarmReport> => {
    let done = warmed.get(vfx);
    if (!done) {
      done = disposed ? renderer.warm([]) : backup()?.warm(vfx) ?? renderer.warm(warmList(vfx.options, options.warm));
      warmed.set(vfx, done);
      warmedFor.set(vfx, vfx.options.effects);
    }
    return done;
  };
  const warmAdded = (vfx: Vfx): void => {
    const before = warmedFor.get(vfx);
    const now = vfx.options.effects;
    if (!before || before === now) return;
    warmedFor.set(vfx, now);
    const had = new Set(before);
    const added = now.filter((d) => !had.has(d));
    if (added.length > 0 && !disposed) void renderer.warm(warmList({ ...vfx.options, effects: added }, options.warm)).catch(() => undefined);
  };
  return {
    warm,
    draw(ctx, vfx, width, height, pixelRatio) {
      if (disposed) return;
      const cpu = backup();
      if (cpu) return cpu.draw(ctx, vfx, width, height, pixelRatio);
      if (!warmed.has(vfx)) void warm(vfx);
      else warmAdded(vfx);
      let w: number;
      let h: number;
      let ratio: number;
      let viewProj: Float32Array;
      if (width === undefined || height === undefined) {
        // The game's own coordinates: device pixel = transform * (x, y), over the whole drawing buffer.
        w = Math.max(1, ctx.canvas.width);
        h = Math.max(1, ctx.canvas.height);
        const t = ctx.getTransform();
        // Art pixels follow the screen, not the camera: the pixel theme's blocks keep their size when the game zooms.
        const shown = (ctx.canvas as { clientWidth?: number }).clientWidth ?? 0;
        ratio = pixelRatio ?? (shown > 0 ? w / shown : 1);
        viewProj = own;
        own[0] = (2 * t.a) / w; own[1] = (-2 * t.b) / h;
        own[4] = (2 * t.c) / w; own[5] = (-2 * t.d) / h;
        own[12] = (2 * t.e) / w - 1; own[13] = 1 - (2 * t.f) / h;
      } else {
        ratio = pixelRatio ?? 1;
        w = Math.max(1, Math.round(width * ratio));
        h = Math.max(1, Math.round(height * ratio));
        viewProj = ortho2d(width, height);
      }
      if (canvas.width < w) canvas.width = w;
      if (canvas.height < h) canvas.height = h;
      const frame = vfx.frame();
      // The game's own canvas is the scene. It is the size of the target, so screen positions line up one to one.
      const same = ctx.canvas.width === w && ctx.canvas.height === h;
      const view = width === undefined || height === undefined ? undefined : { a: w / width, b: 0, c: 0, d: h / height, e: 0, f: 0 };
      const map = field?.(frame.lights, vfx.options, view ?? ctx.getTransform(), w, h, same);
      if (map && pass === undefined) pass = createGlLightPass(gl);
      const warp = hasWarp(frame);
      const picture = (warp || (pass && map?.relight)) && same ? scene.upload(ctx.canvas) : null;
      gl.viewport(0, 0, w, h);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);
      const draw = { viewProj, width: w, height: h, pixelRatio: ratio, scene: picture };
      extra = map && pass ? pass.draw(renderer, frame, draw, map, warp) : 0;
      renderer.draw(frame, draw);
      if (!renderer.calls && !extra) return;
      copy(ctx, canvas, w, h);
    },
    get calls() { return fallback?.calls ?? (renderer.calls + extra); },
    dispose() {
      if (disposed) return;
      disposed = true;
      fallback?.dispose();
      pass?.dispose();
      scene.dispose();
      renderer.dispose();
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Copy the effects, preserving the game's current path, clip, transform and opacity. */
function copy(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, canvas: HTMLCanvasElement, w: number, h: number): void {
  ctx.save();
  try {
    ctx.resetTransform();
    ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  } finally {
    ctx.restore();
  }
}

function fallbackBridge(canvas: HTMLCanvasElement, field: ReturnType<typeof createLightMap>): Canvas2dBridge {
  const renderer = createCanvas2dRenderer(canvas);
  let pass: ReturnType<typeof createCanvasLightPass> | undefined;
  let disposed = false;
  const ready = Promise.resolve<WarmReport>({ asked: 0, built: 0, failed: [], parallel: false, ms: 0 });
  let calls = 0;
  return {
    warm: () => ready,
    draw(ctx, vfx, width, height, pixelRatio = 1) {
      if (disposed) return;
      const frame = vfx.frame();
      calls = 0;
      if (!frame.items.length && !(field && frame.lights.length)) return;
      const fixed = width !== undefined && height !== undefined;
      const w = Math.max(1, fixed ? Math.round(width * pixelRatio) : ctx.canvas.width);
      const h = Math.max(1, fixed ? Math.round(height * pixelRatio) : ctx.canvas.height);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const view = fixed ? new DOMMatrix().scale(w / width, h / height) : ctx.getTransform();
      const map = field?.(frame.lights, vfx.options, view, w, h, ctx.canvas.width === w && ctx.canvas.height === h);
      if (map) pass ??= createCanvasLightPass();
      if (map?.relight && pass) {
        pass.relight(ctx, map);
        calls++;
      }
      const drawn = renderer.draw(frame, view);
      calls += drawn;
      if (drawn) copy(ctx, canvas, w, h);
      if (drawn && map?.bloom && pass) {
        const local = localLayers(frame);
        if (!local.items.length) return;
        if (local !== frame) {
          canvas.width = map.width;
          canvas.height = map.height;
          calls += renderer.draw(local, new DOMMatrix().scale(map.width / w, map.height / h).multiply(view));
        }
        pass.bloom(ctx, map, canvas, w, h, canvas.width, canvas.height);
        calls++;
      }
    },
    get calls() { return calls; },
    dispose() {
      if (disposed) return;
      disposed = true;
      pass?.dispose();
      renderer.dispose();
      calls = 0;
    },
  };
}
