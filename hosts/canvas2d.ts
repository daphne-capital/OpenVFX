// Host for Canvas 2D games and pages: effects are drawn with WebGL2 on a hidden canvas, then copied into the
// game's own 2D context, at whatever point in its draw order the game chooses.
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
// The effects' shaders are built at the first `bridge.draw`, so a first play does not stutter. `await bridge.warm(fx)`
// builds them earlier, on a loading screen (docs/WARM-UP.md).
import { warmList } from '../core/describe.ts';
import type { WarmOptions } from '../core/describe.ts';
import type { Vfx } from '../core/player.ts';
import { createGl2Renderer, createSceneTexture, hasWarp, ortho2d } from '../render/gl2/renderer.ts';
import type { WarmReport } from '../render/gl2/renderer.ts';

export interface Canvas2dBridgeOptions {
  /**
   * Build the effects' shaders ahead of their first play (docs/WARM-UP.md). Default true: every shader the player's
   * installed effects need as its game is seen to play them. `{ blends: ['multiply', 'screen'] }` also builds them
   * for those blends, for a game that asks for a blend only as it plays an effect. false builds each at its first draw.
   */
  warm?: boolean | WarmOptions;
}

export interface Canvas2dBridge {
  /**
   * Draw the player's current frame into a 2D context, in the coordinates the context is drawing in now (its current
   * transform), over the whole canvas. Nothing about the context is left changed.
   * On frames that hold a warp, what the canvas shows at this moment is the picture that gets bent, so call this
   * after the world is drawn and before the HUD. Those frames copy the canvas once; other frames do not.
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
   */
  warm(vfx: Vfx): Promise<WarmReport>;
  dispose(): void;
}

export function createCanvas2dBridge(options: Canvas2dBridgeOptions = {}): Canvas2dBridge {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('OpenVFX needs WebGL2, which this browser or device does not provide.');
  const renderer = createGl2Renderer(gl);
  const scene = createSceneTexture(gl);
  const own = new Float32Array(16);
  own[10] = -1;
  own[15] = 1;
  /** The warm-up of each player met so far. */
  const warmed = new WeakMap<Vfx, Promise<WarmReport>>();
  const warm = (vfx: Vfx): Promise<WarmReport> => {
    let done = warmed.get(vfx);
    if (!done) {
      done = renderer.warm(warmList(vfx.options, options.warm));
      warmed.set(vfx, done);
    }
    return done;
  };
  return {
    warm,
    draw(ctx, vfx, width, height, pixelRatio) {
      if (!warmed.has(vfx)) void warm(vfx);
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
      const picture = hasWarp(frame) && ctx.canvas.width === w && ctx.canvas.height === h ? scene.upload(ctx.canvas) : null;
      gl.viewport(0, 0, w, h);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);
      renderer.draw(frame, { viewProj, width: w, height: h, pixelRatio: ratio, scene: picture });
      if (renderer.calls === 0) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
      ctx.restore();
    },
    get calls() { return renderer.calls; },
    dispose() {
      scene.dispose();
      renderer.dispose();
    },
  };
}
