# Baked sheets in Phaser

A minimal Phaser 4 page that plays sprite sheets baked by `tools/bake.mjs`, with no OpenVFX player at run time. It
uses everything the sheet JSON gives a game:

- **Pivot**: the sprite's origin is `pivot.u, pivot.v`, so the effect's origin lands where you click.
- **Scale**: `scale = UNIT / pixelsPerUnit`, where `UNIT` is how many screen pixels one effect unit is in your game.
- **Timing**: every frame keeps its own `duration` (merged, held frames last longer). Phaser uses a frame's duration in
  place of the animation's frame rate.
- **Sections**: `once`, or `intro` / `loop` / `outro`. A looping sheet plays the intro, repeats the loop while the
  pointer is held, and plays the outro after the current loop pass ends, because the outro was baked from there.
- **Events**: sounds go to the library's synth (`hosts/sound.ts`; use your own sound files with the same names if you
  prefer), `feel` shakes the camera and freezes animations for the hitstop, and signals are logged. Each event fires
  once per play, the first time its frame shows.
- **Restyling**: the third sheet is `lightning.strike` baked with `--style '{"colors":"#00e070","scale":1.25,"speed":0.75}'`,
  as a game can restyle it. The page plays it like any other sheet: the cell is larger and `pixelsPerUnit` is
  unchanged, so the same `scale` shows it a quarter larger, and its frame and event times are already the slower ones.
- **Transparency**: the premultiplied sheet is uploaded again with Phaser's premultiplication off, then drawn with
  Phaser's NORMAL blend, which is the sheet's own blend `(ONE, ONE_MINUS_SRC_ALPHA)`. This needs the WebGL renderer.

## Build and run

```
node examples/sprite-sheet/build.mjs            # bake the sheets, bundle main.ts, copy index.html
node examples/sprite-sheet/build.mjs --smoke    # the same, then play it headless and check the events
```

The output goes to `.preview/example-sprite-sheet/`, which git ignores. Phaser loads the sheets with requests, so
serve that folder with any static file server to open it in a browser. A page opened straight from disk cannot load
them.

Controls: click to play the chosen sheet at the pointer. Hold the pointer to keep a looping sheet going. The 1, 2
and 3 keys choose a sheet.

`docs/SPRITE-SHEETS.md` describes the format, the bake options, and the measured cost of each transparency export.
