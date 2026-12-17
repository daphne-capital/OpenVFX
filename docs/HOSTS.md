# Hosts: OpenVFX in engines it did not write

[Overview](../README.md) · [Integrations](INTEGRATIONS.md) · [Architecture](ARCHITECTURE.md)

The effect files are the same in every game. What changes is the host file that connects the player to the engine.
This page covers the engines the host check runs: for each one, a short setup, what is proven and by which command,
and what does not work. [INTEGRATIONS.md](INTEGRATIONS.md) has the full set-up notes for every host.

## The check

```bash
node tools/hosts-check.mjs                      # every host, 3 to 4 minutes
node tools/hosts-check.mjs --only phaser,pixi   # canvas2d, three, phaser, pixi, page (or one id: phaser3)
node tools/hosts-check.mjs --software           # SwiftShader instead of the GPU, as on CI machines
node tools/hosts-check.mjs --quick              # one theme and one moment per effect, for iterating
node tools/hosts-check.mjs --build-only         # build the examples into .preview/hosts/<name>/ and stop
```

It builds each example game with esbuild (everything bundled from `node_modules`, nothing fetched) and opens it in
headless Chrome with `?proof=1`. In proof mode the game keeps drawing every frame but its simulation and the effects
clock stand still; the checker moves them through `window.__proof`. Exit code 1 on any failure. It writes
`.preview/hosts/report.json` and, per host, contact sheets `<host>-sheet.png`, `<host>-dpr2.png` and
`<host>-reduced.png`: reference, in-engine and the difference times 8, side by side.

What each line of the result means:

| Check | What is compared |
| --- | --- |
| pixels | 10 effects x 3 themes (neon, toon, pixel) x 3 moments, played through the game's own camera, against the reference host (`hosts/canvas.ts`) drawing the same moment. Mean absolute difference and the share of pixels more than 16 levels off, worst moment per effect. |
| pixel test can fail | A control: the same game picture must fail against a reference one frame later and one 2 px to the side. |
| camera via frame = in projection | Canvas 2D only: `transformFrame` against the camera in the projection, same renderer. |
| placement | A marker drawn by the engine and a hit-spark played on it, through camera scroll, zoom, rotation (where the game has it), resize and a CSS stretch. The spark's centre must stay on the marker and grow with the camera. Overlays: the overlay box must equal the game canvas box. |
| placement ratio 2, pixels ratio 2 | The same at device pixel ratio 2 (the headless context's `deviceScaleFactor`). |
| draw order | 2D: an explosion over an opaque crate must cover it. 3D: a box in front hides a spark, a box behind does not. |
| callbacks | `sound`, `soundStop`, `feel`, `signal` as the game recorded them, against the same core run in Node with the same steps: names, times, pitch, volume. The game's camera must shake, and hit-stop must be applied, when asked. |
| loop sound stops | Rain's looping voice is playing in the synthesiser, and stopped after `stop()`. |
| input reaches game | A synthetic click inside the headless page lands in the game (through the overlay) at the world point the engine's own inverse camera gives. |
| reduced motion | With `prefers-reduced-motion: reduce` the game passes it on, and the pictures match the reduced reference. A guard checks the reduced and full pictures really differ. |
| state leak | The game's own drawing is pixel-identical with an idle host, without one, and after effects have come and gone. |
| console clean, no WebGL errors | No warning or error on the console; `gl.getError()` is 0 on every WebGL context the page made. Chrome's GL driver performance notes (SwiftShader prints "GPU stall due to ReadPixels" on a run's first screenshot, with OpenVFX absent too) are listed but not counted. |

Tolerances: hosts that draw with the same WebGL2 renderer as the reference (the overlays and the Canvas 2D bridge)
must match within a mean of 0.25 and 0.05% of pixels over 16; on the machine this was written on they match exactly.
The three.js renderer has its own shaders, so its bar is a mean of 1.5 and 0.3% over 16: its worst measured frame is
a full-screen flash tint 1 to 3 levels off (mean 0.94), and a picture one frame late has 0.9% over 16, which fails.
The 3D scene has a perspective camera and no pixel comparison; it is proven by placement, occlusion and callbacks.

## At a glance

| Host file | Engine checked | Effects are drawn | Why | Example |
| --- | --- | --- | --- | --- |
| `hosts/canvas2d.ts` | Canvas 2D | into the game's own context, at the point the game chooses | the game's draw order decides, so the HUD stays above | [canvas2d-page](../examples/canvas2d-page/) |
| `hosts/three.ts` | three 0.174 (r174) | as meshes in the game's scene | depth test and lights come for free | [three-app](../examples/three-app/) |
| `hosts/phaser.ts` | Phaser 4.2.1 and 3.90.0 | on an overlay canvas above the game | Phaser's context is WebGL1; Phaser 4 forbids raw GL | [phaser-page](../examples/phaser-page/) |
| `hosts/pixi.ts` | PixiJS 8.23.0 (WebGL renderer) | on an overlay canvas above the game | works the same on WebGL, WebGPU and Canvas renderers | [pixi-page](../examples/pixi-page/) |
| `hosts/overlay.ts` | a plain web page | on an overlay over an element or the window | no game loop to hook into | `tools/stage/hosts-page.ts` |

## Canvas 2D

```ts
const fx = createVfx({ theme: neon, effects: EFFECTS, events: BINDINGS, unit: 48, yDown: true,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, on: synth.callbacks });
const bridge = createCanvas2dBridge();
function frame(dt: number): void {
  fx.update(dt);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  applyCamera(ctx);                 // translate, rotate, scale: the game's own camera
  drawWorld(ctx);
  bridge.draw(ctx, fx);             // reads the context's transform: effects sit in world coordinates
  drawHud(ctx);
}
```

With [`backdrop: 'auto'`](INTEGRATIONS.md#automatic-backdrops), both bridge paths sample the canvas before
drawing the effects, through the same camera. No extra scene provider is needed. Set `backdropIntervalMs` on
`createVfx` (default 200 ms, range 100–250 ms of game time). Plays share a 10 KiB snapshot. The first read
and Canvas 2D fallback reads are synchronous; the WebGL2 bridge normally collects refreshes on a later draw.
At 1280 × 720, bridge frames starting a read averaged 10.1 ms versus 6.2 ms without a new read in the
[WebGL2 timing test](INTEGRATIONS.md#automatic-backdrops).

Proven by `node tools/hosts-check.mjs --only canvas2d`: every line of the table above, plus the camera two ways.

`node tools/bridge-check.mjs` also exercises the [Canvas 2D fallback](INTEGRATIONS.md#a-canvas-2d-game).
It blocks WebGL2 with both a null context and an exception and checks visible output, camera coordinates,
clipping, pictures, canvas state, empty frames and warm-up. It also uses `WEBGL_lose_context` after a real
WebGL2 draw to check both a play in progress and the next play.
Limits: in the pixel theme, the bridge's own camera path makes the art pixels grow with the camera zoom (it reads
the pixel ratio from the whole transform), while the overlays keep them one screen pixel; the camera-two-ways rows
show it (`bridgeOk` false, pixel theme only). Copying the WebGL picture into the 2D canvas every frame costs a
readback.

To show [effect lights](INTEGRATIONS.md#lighting-a-canvas-2d-game), pass `lights: true` to both `createVfx` and
`createCanvas2dBridge`. Add `sceneImage: true` to the player to brighten the game under those lights. Without a
scene, only the halo around bright effects is drawn. Both paths accept `createCanvas2dBridge({ lights: { bloom: 0.65,
relight: 1 } })`. Set either amount to zero to turn that part off.

## three.js, 3D and 2D

```ts
const fx = mountThree(THREE, { scene, camera, theme: neon, effects: EFFECTS, events: BINDINGS, lights: true,
  reducedMotion, on: synth.callbacks });
// 2D game with an orthographic camera, one unit per pixel:
// mountThree(THREE, { scene, camera, unit: 48, ground: 'screen', depthTest: false, renderOrder: 1000, ... })
function frame(dt: number): void {
  fx.update(dt);                    // before renderer.render
  renderer.render(scene, camera);
}
```

Proven by `node tools/hosts-check.mjs --only three`: `three` (perspective) by placement through pan, zoom, orbit
and resize, occlusion by a box in front and not behind, callbacks, sound, input, reduced motion and the state leak;
`three-flat` (orthographic) by every line including pixels. Limits: three's `WebGPURenderer` is not supported; warps
draw their fallback; the camera is not rolled in the check.

## Phaser 3 and 4

```ts
create() {
  this.fx = mountPhaser(this.game, { camera: () => this.cameras.main, theme: neon, effects: EFFECTS,
    events: BINDINGS, unit: 48, reducedMotion, on: { ...synth.callbacks, feel: (e) => {
      if (!reducedMotion) this.cameras.main.shake(100 + 300 * e.shake, 0.012 * e.shake);
    } } });
  this.fx.vfx.cue('hit.heavy', { x: enemy.x, y: enemy.y });   // world coordinates, like the sprites
}
```

Phaser's loop drives it: the effects advance on `poststep` and draw on `postrender`, with the camera matrix of the
frame just drawn (`matrixCombined` in Phaser 4, `matrix` plus scroll in Phaser 3), so they never trail the sprites.
Proven by `node tools/hosts-check.mjs --only phaser` (both majors, reported as `phaser4` and `phaser3`), including
scroll, zoom, rotation, `Scale.FIT` resize and a CSS stretch. Limits: effects are above the whole game canvas, HUD
included; Phaser filters and `renderer.snapshot` do not see them; warps draw their fallback. When resizing a
`Scale.FIT` game, use `scale.setGameSize`, and call `scale.getParentBounds()` first if the parent just changed:
`scale.resize` keeps the old aspect ratio and stretches the canvas (the overlay follows that stretch too). Following
camera shake is in the code path but not checked by pixels, because Phaser's shake is random per frame.

## PixiJS 8

```ts
const app = new Application();
await app.init({ width, height, resolution: Math.min(2, devicePixelRatio), autoDensity: true });
const world = app.stage.addChild(new Container());   // the camera: position, scale, rotation, pivot
const fx = mountPixi(app, { world: () => world, theme: neon, effects: EFFECTS, events: BINDINGS, unit: 48,
  reducedMotion, on: synth.callbacks });
fx.vfx.cue('pickup.coin', { x: coin.x, y: coin.y, text: '+10' });   // the world container's coordinates
```

`app.ticker` drives the clock; the effects draw after each PixiJS render of the screen, through the container's
`worldTransform`. Proven by `node tools/hosts-check.mjs --only pixi`, including rotation, resize and a CSS stretch.
Limits: as Phaser's. Only the WebGL renderer was checked; WebGPU and Canvas renderers are untested. A shared
context (a `RenderContainer` plus `renderer.resetState()`) would let effects sit between containers on WebGL only;
it is not built.

## A web page with no game

```ts
const page = mountPageOverlay({ theme: neon, effects: EFFECTS });   // fixed, covers the window, clicks fall through
page.start();
const r = button.getBoundingClientRect();
page.vfx.play('pickup.coin', { x: r.left + r.width / 2 + scrollX, y: r.top + scrollY });   // page coordinates
// or over one element (a canvas, an image, a div), in its own CSS pixels:
const fx = mountGameOverlay(element, { theme: neon, effects: EFFECTS });
fx.start();
```

Proven by `node tools/hosts-check.mjs --only page`, at device pixel ratio 1 and 2: an effect on an element in the
page flow stays on it while the page scrolls; on a canvas inside a scrolling box while the box scrolls; on a
`position: fixed` canvas while the page scrolls (the overlay becomes fixed too); and an effect played in page
coordinates with `mountPageOverlay` moves with the page when it scrolls during play. Clicks reach the covered
canvas and a button under the page overlay; the overlay follows an element's resize on the next frame. Limits: the
overlay is the element's next sibling, so inside a scrolling box that is not positioned it is not clipped by the box
(the check measures the spill) and it is re-aligned by script once per frame; a page overlay follows scrolling on
the next animation frame, not on the compositor's.

## Overlay or shared context

An overlay is a second canvas over the game's. It needs nothing from the engine but the canvas and a camera, works
whatever the engine draws with, cannot disturb the engine's GL state (the state-leak check shows the game's picture
unchanged), and skips drawing while no effect plays (it still reads the game canvas's box every frame). What it cannot do is put effects between
the game's layers, so the HUD is under them, or run them through the engine's filters. Drawing inside the engine
(three.js meshes, the Canvas 2D bridge) gives correct draw order and depth, but needs a context OpenVFX can draw in.
Phaser 3.90 and 4.2 both create WebGL1 contexts and OpenVFX needs WebGL2, so Phaser gets the overlay. PixiJS could
share a WebGL2 context, but not a WebGPU or Canvas one, so it gets the overlay too.

## Known flaky results

Under `--software` only, Chrome sometimes reports `GL_INVALID_OPERATION: glBlitFramebuffer: Blit feedback loop` and
`gl.getError()` returns 1282, failing "console clean" and "no WebGL errors" for one page of a run. It has hit the
three.js pages and the PixiJS page; the one occurrence traced to a context was on the game's own antialiased context
(three.js), not an overlay. It has not appeared on the GPU, nor in 600 screenshots of the three.js page alone, with or
without OpenVFX. Cause unknown.

## Not proven

- Pixi's WebGPU and Canvas renderers, Phaser's Canvas renderer.
- A real GPU other than the one this was written on, mobile browsers, Firefox and Safari: everything ran in headless
  Chrome 158.
- `portal.swirl` and `shield.bubble`, the two effect files outside the ten checked effects.
- Effects following a Phaser camera's shake, pixel by pixel.
- Rolling the three.js camera.
