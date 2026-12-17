# OpenVFX in OpenGames

[Overview](../README.md) · [Integrations](INTEGRATIONS.md) · [Architecture](ARCHITECTURE.md)

How OpenVFX effects run inside an [OpenGames](https://github.com/open-era/OpenGames) game, what is proven and
by which command, what does not work, and what had to change in the engine.

Three hosts, one per OpenGames stage. They share one bridge in `hosts/opengames2d.ts`, which ties effects to the
engine's clock (effects freeze in pause and hit-stop), sends their shake and hit-stop to the engine's juice, plays
their sounds through the engine's audio director, and takes the engine's VFX density and reduced-motion setting. No
host imports the engine: the few engine members they use are typed structurally, so the files type-check when copied
into a game.

| Stage | Host | Positions | Draws | Warps | Lights |
| --- | --- | --- | --- | --- | --- |
| Stage2D (WebGL2) | `mountOpenGames2D` | World units, y down, 48 per effect unit unless `unit` | Inside the stage's frame, at the point of the draw order where `fx.draw()` is called, before bloom and tone mapping | Yes | No |
| StageCanvas2D | `mountOpenGamesCanvas` | World units, y down; camera, zoom and shake read from the stage each draw | Hidden WebGL2 canvas, copied into the stage's context at `fx.draw()` | Yes | No |
| Stage3D (three.js) | `mountOpenGames3D` | World units, y up, 1 per effect unit | Meshes in the stage's scene: depth-tested, in its post chain | No (fallback drawn) | On by default |

## Setting up

Copy the host, the effects, the themes and the bindings into the game as `games/<slug>/vfx/`, keeping the repository
layout. `copyIntoGame` in `tools/lib/opengames-copy.mjs` copies exactly the files those entries import (38 to 41
files); the fetch tool does not know these hosts yet. The engine's audit scans only `src/`, so `vfx/` is not checked
by it unless you scan it yourself (the checker below does).

**Stage2D** (needs the engine's `stage.drawCustom`, see [the engine change](#what-changed-in-the-engine)):

```ts
import { getRuntimeVfxDensity } from '@engine';
import { mountOpenGames2D } from '../../vfx/hosts/opengames2d.ts';
const fx = mountOpenGames2D(stage, { theme: neon, effects: EFFECTS, events: BINDINGS, unit: 24,
                                     density: getRuntimeVfxDensity(meta.vfxDensity) });
// render(world, frame, r, events):
fx.update(frame);                                       // before cueing: the game's clock, reduced motion
camera.zoom *= fx.zoom;                                 // the engine has no zoom punch of its own
stage.beginFrame(frame);
for (const ev of events) if (ev.kind === 'hit') fx.cue('hit.heavy', { x: ev.x, y: ev.y });
// ...world layers...  fx.draw();  ...foreground...    // effects sit here in the draw order
stage.endFrame(frame);
// onAudio(events, audio): fx.useAudio(audio);          // the engine hands out its audio director only there
```

**StageCanvas2D**: the same calls with `mountOpenGamesCanvas(stage, { ... })`. `fx.draw()` copies the effects into
the stage's context with the transform, alpha, composite, filter and shadow reset, so whatever state the game left
does not leak in.

For levels that mix dark and bright areas, pass `backdrop: 'auto'` to either 2D host or to a single play.
Stage2D measures the scene texture before bloom and tone mapping; StageCanvas2D measures the canvas. Both use
the stage camera. Set `backdropIntervalMs` on either host to limit snapshots (default 200 ms of game time,
range 100–250 ms). Each read transfers 10 KiB, plus a full-size scene copy on Stage2D. The first can stall;
WebGL2 refreshes normally use a fence and keep the previous picture until the new one is ready.
For comparison, [1280 × 720 browser hosts](INTEGRATIONS.md#automatic-backdrops) took 4.0 ms per frame starting a
read on `mountCanvas` and 10.1 ms on the WebGL2 Canvas 2D bridge. Those timings exclude the Stage2D copy;
measure it in your game. Stage3D has no scene picture to sample and uses the player's fallback.

**Stage3D**:

```ts
import { THREE } from '@engine/3d';
import { mountOpenGames3D } from '../../vfx/hosts/opengames3d.ts';
const fx = mountOpenGames3D(THREE, stage, { theme: neon, effects: EFFECTS, events: BINDINGS,
                                            density: getRuntimeVfxDensity(meta.vfxDensity) });
// render(world, frame, r, events):
//   stage.beginFrame(frame); fx.update(frame); ...cue events...; fx.draw(); stage.endFrame(frame);
// onAudio(events, audio): fx.useAudio(audio);
```

`fx.vfx` is replaced when reduced motion changes, so read it each time instead of keeping it. Working examples are
the three proof games `games/openvfx-proof-2d`, `games/openvfx-proof-canvas` and `games/openvfx-proof-3d` in the
OpenGames worktree (made with the engine's `tools/new-game.mjs`, files under `src/render/fx.ts` and `view.ts`).

## Sound mapping

A sound goes to an engine sfx preset when one matches; otherwise, and for every looping sound, the built-in
synthesiser (`hosts/sound.ts`) plays it on the engine's own `AudioContext`, following its master, sfx and mute
settings. Pan comes from the effect's place on screen.

| OpenVFX sound | Engine preset |
| --- | --- |
| `hit` | `hit` |
| `heavy` | `hit`, pitch x0.7 |
| `explosion` | `explosion` |
| `zap` | `laser` |
| `whoosh` | `dash` |
| `shoot` | `shoot` |
| `coin` | `coin` |
| `sparkle` | `chime` |
| `heal` | `powerup` |
| `thunder`, `slash`, `shield`, `portal`, `rain`, `rise`, `pop`, `charge`, `sweep`, any loop | synthesiser |

## What is proven

`node tools/opengames-check.mjs` (`--software` for SwiftShader, `--opengames <dir>` or `OPENGAMES_DIR` for the engine
checkout, default `.local/opengames-wt`). It copies OpenVFX into the three proof games (checking every file is
byte-identical to the source), builds them with the engine's `tools/build.mjs`, drives them in headless Chrome with
the engine's own browser harness, runs the engine's checks, prints a table, writes `.preview/opengames/report.json`
and contact sheets, and exits 1 on any failure. Results of 2026-12-14 on a hardware GPU (ANGLE D3D11), exit 0;
`--software` passes the same checks with the same misses:

- **Same pixels as OpenVFX on its own canvas** (`--only match`). 12 effects x neon, toon, pixel x 3 stages, 6 moments
  each, with the engine's post off. The game frame before the effect is read too, so the expected picture is the
  own-canvas reference laid over it. Bar, over the pixels the effect touches: mean absolute difference (MAD, 0..255)
  at most 2.0 and at most 1% of pixels off by more than 16. Stage2D 36/36 (worst MAD 0.41), StageCanvas2D 36/36
  (0.29), Stage3D 30/36 (1.29). The 6 Stage3D misses are all pixel theme (`impact.hit-spark`,
  `signature.gravity-of-sparks`, `heal.aura`, `projectile.bolt`, `slash.arc`, `weather.rain`) and are not the
  integration: against OpenVFX's three.js renderer on its own canvas the same frames are at most MAD 0.24. The gl2 and
  three.js renderers disagree there under a perspective camera (see Limits). The largest numbers (MAD 34 to 50) come
  from an effect's first or last moment, where it covers 9 to 55 pixels; the real gap is `weather.rain` (MAD 13 to 22
  over about 6,000 pixels). The OpenVFX core was being changed while these runs went: an earlier run the same day had
  3 such misses. Sheets: `match-<stage>-<theme>.png` (engine | expected | difference x8).
- **Warps** (`--only warp`). `explosion.blast`'s ripple bends the game's own picture on Stage2D and StageCanvas2D: at
  3 moments x 3 themes, against the reference given the same scene picture MAD is at most 0.34 and at most 0.11% of
  pixels are off by more than 16; against the same effect with no bend it is up to 4.3 (Stage2D) and 6.7
  (StageCanvas2D), with up to 6% and 14% of pixels off by more than 16. `warp-2d.png` and `warp-canvas.png` show the
  pedestal ring and panel edges rippling.
- **Post on** (`--only post`). Stage2D: effects reach the HDR scene target with values up to 2.57 and none clipped;
  the final frame matches the scene target tone-mapped once (MAD 0.25) and not twice (24 to 34); with an effect the
  frame gains about twice the bloom (0.107 per pixel against 0.053 without). Stage3D: effect materials are not
  tone-mapped themselves (`toneMapped: false`), so the composer's output pass tone-maps them once: straight to
  screen 886 to 8,157 effect pixels sit at full scale, through the composer 0 (SwiftShader: 0 or 1), and bloom grows
  with the effect. Sheets: `post-2d.png`, `post-3d.png`.
- **The engine's frame is untouched** (`--only state`). On all three stages the final frame is byte-identical (921,600
  bytes) with no OpenVFX, with an idle host mounted, and after six effects have played and ended; no WebGL errors and
  no console warnings. On Stage2D also after a custom command that scrambles GL state, and the effects still match
  when one runs earlier in the frame; on StageCanvas2D the effects match with messy context state left by the game.
- **Feel and the clock** (`--only feel`). `explosion.blast` shakes the engine camera (4.49 px in 2D, 0.185 world units
  in 3D) and asks for 60 ms of hit-stop; the engine freezes the game for 8 ticks and the effects freeze with it (0
  effect movement while frozen). With `feel: false`, no shake and no freeze. Paused (in the engine's real-time loop),
  effects hold still and carry on after.
- **Sound** (`--only sound`). A pickup's `coin` goes to the engine preset `coin`; `lightning.strike`'s `thunder` goes
  to the synthesiser; one audio context in all, with signal on the engine's audio tap.
- **Density and reduced motion** (`--only motion`). Marks at one moment of `explosion.blast` follow the engine's
  recipes: 41 for `juicy-arcade`, 19 for `minimal-clean`, 11 for `reduced-accessibility` (canvas 45, 20, 12). With
  `prefers-reduced-motion: reduce` the player is rebuilt with reduced motion: about half the marks and no shake.
- **Lights** (`--only lights`, Stage3D). With lights on, one effect light brightens about 13,000 pixels of the lit
  scene; with lights off, none.
- **The engine's own checks** (`--only engine`): root type-check, `npm test` (38 core and 3 game suites), `audit
  --all`, the audit per game, and `tools/check.mjs <slug>` (16-stage prototype gate) per game all pass. The audit's
  source rules run over the 118 copied `vfx/` files: 0 errors, 3 warnings (`hosts/sound.ts` is 830 lines, over the
  engine's 750-line warning mark and under its 900-line cap).

## Limits

- **Stage3D has no warps.** The three.js renderer cannot sample the scene, so `explosion.blast` draws its fallback,
  which is nothing.
- **Pixel theme under a perspective camera**: OpenVFX's gl2 and three.js renderers draw six effects differently
  (above); in the engine, Stage3D shows what the three.js renderer draws. Repro: `node tools/opengames-check.mjs
  --stages 3d --only match --themes pixel`.
- **Stage3D direct path**: when bloom is off (or quality is low) the stage renders without its composer, and the
  effects (`toneMapped: false`) are not tone-mapped while lit scene materials are.
- **Reduced motion and density are fixed when a player is made**: a change rebuilds it and running effects end.
- **Sounds and feel at an effect's very start fire on the next `fx.update`**, one frame late.
- **Stage2D's composite always applies its tone curve**, so "post off" means bloom off; the comparison reads the
  scene target, before the composite.
- **Hit-stop**: the engine still steps its own 2D particles during hit-stop; OpenVFX effects do freeze.
- **Untested**: real touch and pointer input in the proofs (input is synthetic, inside the page), mobile GPUs, a
  game resizing while an effect plays, Stage2D without `EXT_color_buffer_float` (RGBA8 target).

## What changed in the engine

One file, `engine/render2d/renderer2d.ts` (87 lines added, 2 removed), plus one new test,
`engine/render2d/custom-draw2d.test.ts` (156 lines). StageCanvas2D and Stage3D needed no change.

- `Stage2D.drawCustom(fn, { scene? })` queues a command in the stage's draw list, in order with its SDF and
  sprite batches. In `endFrame` it runs before bloom and tone mapping, with the scene target bound, and receives the GL
  context, the world-to-clip matrix (built exactly as the stage's own shaders map world to clip: camera, zoom, shake,
  y down), the target size, the device pixel ratio, whether the target is HDR, and, if asked, `scene`.
- `scene` is a copy of the scene target made by one blit just before the command: everything the game drew earlier
  in the frame and nothing drawn after, at the target's size and format, bottom row first like any GL render target.
  It is made only for a warp or a fresh automatic snapshot. Both share one copy. A play sampling the cached
  picture does not request a copy.
- **GL state: reset, not saved.** After the command the stage re-binds its target, resets the viewport, turns depth,
  stencil, scissor and culling off, restores the colour mask, premultiplied blending and texture unit 0, and unbinds
  the vertex array. That is all the state its later draws rely on (each batch binds its own program, buffers and
  textures). Resetting a known list costs nothing and needs no `getParameter` round trips, which can stall the GPU.
  The contract is written on `CustomDraw2D`. Proven by the new test (a command that changes the target, viewport,
  blending, capabilities and colour mask; removing the reset makes it fail) and in the browser, where a command that
  also unbinds the program, vertex array and buffer and switches the texture unit leaves the frame byte-identical
  (state check above).
- `dispose()` deletes the copy target.

The worktree also corrects OpenGames' `docs/OPENVFX.md`, `README.md` and `llms.txt`, so that they describe OpenVFX
as a TypeScript library. Making the proof games with `tools/new-game.mjs` also regenerated `catalog.js`.
