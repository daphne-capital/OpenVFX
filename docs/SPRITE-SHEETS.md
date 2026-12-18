# Sprite sheets

`tools/bake.mjs` turns an effect into a sprite sheet, for engines that cannot run the OpenVFX player: a PNG atlas,
a TexturePacker "JSON Hash" atlas file, and a sheet JSON with the pivot, the scale, the frame timing, the loop
sections, the blend and the events. `tools/bake-check.mjs` checks every sheet against the live render and plays it
in Phaser 4.2.1 and Phaser 3.90.0 to prove that it looks the same there. `examples/sprite-sheet/` is a minimal
Phaser page that plays baked sheets. There are also example players for [Godot 4](../examples/sprite-sheet-godot/)
and [Unity](../examples/sprite-sheet-unity/), both untested in their engines.

A sheet is a recording. It plays one seed, one intensity, one set of params and one theme. The live player varies
each play, follows a moving target and draws whole-screen layers. A sheet does none of that.

## Baking

To keep particles, ribbons, text, lights and events as editable data, use [portable effects](PORTABLE.md):
`node tools/bake.mjs impact.hit-spark --portable`. To bake only one layer, use `--layer 0` (zero-based draw
index, including disabled layers and lights but not motion or cues). The output name ends in `.layer-0` before
the file suffix. Layer sheets use the portable clock and include light samples. A screen pass fills the entire
cell; map it over the viewport, not around the pivot. Whole-effect sheets keep the rules below.

```
node tools/bake.mjs lightning.strike portal.swirl
node tools/bake.mjs --all --theme toon
node tools/bake.mjs slash.arc --element fire --cell 256 --seed 3 --intensity 1.5 --params width=2
node tools/bake.mjs explosion.blast --theme toon --variant plasma
node tools/bake.mjs explosion.blast --style '{"vary":7}'
node tools/bake.mjs impact.hit-spark --picture spark=star.png
node tools/bake.mjs --combo-file strike-blast.json
```

| option | default | meaning |
|---|---|---|
| `--theme` | `neon` | the look: any theme id in `themes/index.ts`. Stepped themes (toon at 15 fps, pixel at 12 fps) always bake at their own fps. |
| `--element` | none | the colours of any element id in `elements/index.ts` |
| `--fps` | 30 | frames per second for smooth themes. A stepped theme ignores it, says so in `notes`, and keeps its own fps, so no frame is a repeat of the one before. |
| `--cell` | 128 | cell size in pixels. Every cell has the same size. |
| `--padding` | 2 | transparent pixels between cells and around the page edge |
| `--margin` | 0.08 | room around the effect's declared square (`extent`, `center`), as a share of it |
| `--seed`, `--intensity`, `--params a=1,b=2`, `--text` | 1, 1, none, `+25` | what is played |
| `--backdrop` | `dark` | `light` bakes the light-backdrop variant of the theme |
| `--style '<json>'` | none | restyle the effect as a game can when it plays it (`Styling` in `core/types.ts`). See Restyled sheets. |
| `--style-file` | none | the same style, read from a JSON file. This is easier than quoting JSON on Windows. |
| `--variant` | none | one of the effect's own restyles, or several laid in order. `--variant plasma` is `--style '{"variant":"plasma"}'`, and `--variant plasma,small` is `--style '{"variant":["plasma","small"]}'`. |
| `--unit` | none | your game's units per effect unit (`VfxOptions.unit`). Needed only for a style with a `floor`, which is given in the game's units. |
| `--picture kind=file.png` | none | the game's own picture in place of a particle kind's mark, or `parts.name=file.png` of a part's. See Pictures. |
| `--combo '<json>'`, `--combo-file`, `--name` | none | bake a combo (several effects under one name) as one sheet, in place of effect ids. See Combos. |
| `--out` | `.preview/sheets/` | output folder (git-ignored) |
| `--lights` | off | record the core's active point lights in `frames[].lights` for the game to draw. See [Light curve](#light-curve). |
| `--software` | off | software WebGL, for machines with no GPU |
| `--standard-events` | off | add the player's standard timing cues to `events` alongside the effect's own signals |

The cell always holds the effect's declared square plus the margin, so nothing is trimmed and the pivot never
moves. For each effect, the bake writes these files:

- `<id>.<theme>[.<element>][.light].json`: the sheet.
- `….premultiplied.png` plus `….premultiplied.atlas.json`: the recommended image.
- `….straight.png` plus its atlas: straight alpha, approximate (see Transparency below).
- `….normal.png` and `….add.png`, each with its atlas: the exact two-sprite split.
- `….multiply.png` or `….screen.png`, each with its atlas: only when the style lays the whole effect over the game
  with `multiply` or `screen` (see Blend).

A restyled sheet's base name ends in `.style-<tag>`, where the tag is 8 hex digits hashed from the style, so two
styles of one effect never overwrite each other. A sheet whose only styling is variants ends in `.variant-<name>`, or
`.variant-plasma+small` for several. A take by number adds `.take-<number>` (see Takes by number). A combo's files
are `<name>.<theme>.*`.

A sheet larger than 4096 × 4096 is split into pages (`….premultiplied.0.png`, `.1.png`, …), one atlas per page, and
the bake prints `105 cells of 512 px do not fit one 4096 px page; split into 3 pages (lower --fps or --cell for one
page)`. Each frame records its `page`.

A full neon bake of the 12 effects (`node tools/bake.mjs --all`) took 15.4 s here and wrote 14 MB of files.
`transition.iris` is not baked (see below).

## The sheet JSON (`"format": "openvfx-sheet", "version": 1`)

`schema/sheet.schema.json` is the full schema. These are the fields a game uses:

| field | meaning |
|---|---|
| `effect` | `id`, `title`, `category`, `timing` (`once`, `loop`, `sustain`), `duration`, `extent`, `center`. For a combo, `id` is the combo's name and `category` is `combo`. |
| `combo` | combos only: the combo as given (`name`, `steps`, `chain`, `style`) and its `members`: each effect's `start`, `duration`, `intensity` and `params` in the sheet |
| `look`, `play` | theme, element, backdrop; seed, intensity, params, text: what was recorded. With a style, `play` holds the final intensity and params (see Restyled sheets), and with a floor, `unit`: the `--unit` it was baked for. |
| `style` | restyled sheets only: the style as it was given, with `theme` as a theme id and `variant` as a name or a list of names. Giving it to `play()` in the library plays the same effect. |
| `blend` | when the style sets one for the whole effect: `normal`, `add`, `multiply` or `screen` (see Blend below). |
| `bakeable`, `reason` | `false` with a reason when the effect cannot live in a cell. Such a sheet has no frames. |
| `fps`, `stepped` | the bake rate; `stepped` is true for themes that hold each drawing (toon, pixel) |
| `frameCount`, `columns`, `rows`, `cell`, `padding` | the grid. Cells are uniform and padded, and nothing is trimmed. |
| `frames[]` | `name` (`<id>/0000`, or `<combo name>/0000`), `page`, `x`, `y`, `section`, `t` (the effect age drawn), `start`, `duration` (seconds), `grid`, `held` (how many identical frames were merged into this one) |
| `frames[].lights` | only with `--lights`: an array of active point lights, empty when no lights are on |
| `sections` | `once`, or `intro`, `loop`, `outro`: `from`, `count`, `start`, `duration`, `repeat` |
| `length`, `stopAt`, `loop` | sheet length; for looping effects, when stop is called, and `loop.period`, `loop.resampled`, `loop.periodic`, `loop.plan` (why the loop starts where it does), and `loop.repeats` when the loop repeats inside itself (see Loops that repeat inside themselves) |
| `pivot` | the effect's origin in the cell: `x`, `y` in pixels from the cell's top-left, and `u`, `v` from 0 to 1 |
| `pixelsPerUnit`, `unitsPerCell` | sheet pixels per effect unit. Draw at `scale = yourPixelsPerUnit / pixelsPerUnit`. |
| `framing` | the extent, centre and margin the cell was sized from. Restyled sheets add `styled`: what the cell holds in units around the pivot (`center`, `half`), which is the declared square as the style draws it, together with that square moved, turned and stretched with each moved part. |
| `recommended`, `images` | `premultiplied`, `straight`, `split` (`normal` plus `add`), and `multiply` or `screen` when the sheet's blend is one of those: pages, blend, import advice, and the measured `error` of the straight image. `recommended` is `premultiplied`, `split` for a sheet of only added light (`blend: "add"`), or `multiply` or `screen` for those blends. |
| `events[]` | `type` (`sound`, `sound-stop`, `feel`, `signal`), `time`, `frame`, `section`, and the event's values (`name`, `pitch`, `volume`, `loop`, `shake`, `hitstop` in ms, `zoom`). A sound the style swapped for the game's own audio carries `asset.url`. |
| `omitted[]` | what the cell cannot hold: whole-screen layers (tints, flashes, wipes), screen warps, lights, each with its time and the reason. In restyled sheets a light has `gain` and a screen layer has `opacity`: what the style multiplies it by. In a combo each carries the `effect` it belongs to. |
| `notes[]` | anything the bake changed or could not do: an ignored `--fps`, merged frames, a moving effect, a loop that cannot repeat exactly, and for a style its variant, its speed, its art's frame rate, its grown cells, held values and unknown part names |

The atlas files are TexturePacker "JSON Hash": `frames` keyed by `<id>/0000`, each with `frame`, `rotated: false`,
`trimmed: false`, `spriteSourceSize`, `sourceSize` and the `pivot`, and `meta` holding the image, size and format.
Phaser's `this.load.atlas(key, png, atlasJson)` reads them directly.

### Timing

`node tools/bake.mjs projectile.bolt --standard-events` adds the [standard timing events](INTEGRATIONS.md#standard-timing-events)
as `type: "signal"` with `standard: true`. The original signals remain untagged. For example, `hit` and the standard
`impact` both occur at 0.42 s on the default bolt. Listen to one stream to avoid reacting twice. Times include the
play speed. `end` is at the end of the last frame, after the outro for a held effect. Repeat cues in the loop section
with that section. A combo carries each member's cues. Sheets without frames list times only. Leave the flag out
for the original event list.

- **Sampling.** Each frame shows the middle of its interval. In stepped themes the player itself draws each frame,
  at the middle of the theme's step. It holds the effect's age there, but moves the origin with real time
  (`core/player.ts`, `originAt`). The last step of a one-shot can end early, at the duration. That frame is sampled
  just inside the step, because the game shows it there too.
- **Durations.** Every frame has its own `duration`. A run of identical frames is merged into one longer frame
  (`held`), and a section ends exactly on its time.
- **Loops.** The intro runs until the loop can start. That is the latest of the attack, the end of one-off start
  layers, and the time particle streams take to fill. This start is rounded up to the frame grid. Then comes exactly
  one period, and then the outro, from `stopAt` for the release time. Played intro, loop, loop, …, outro, the sheet
  matches the live effect held for that long and then stopped. If the period is not a whole number of frames at that
  fps, the loop frames are spread evenly over it (`loop.resampled: true`, `grid: false`) so the loop still closes.
- **Loops with a seam.** A simulation never repeats exactly, nor does an effect that travels, nor a layer whose own
  period does not divide the loop. The bake marks such a loop `loop.periodic: false` with the reason in `loop.plan`,
  and the loop-seam check reports a warning, not a pass. `signature.gravity-of-sparks` is one: its last-to-first loop
  step is 2.9 levels against 1.3 between neighbours in neon.
- **Loops that repeat inside themselves.** A sheet of a loop is drawn in the player's seamless mode. There each
  generation of a particle stream (and each run of a layer with its own shorter loop) takes its turn over the
  effect's period, so the loop repeats only with the effect. That needs the stream's longest life, or the layer's
  loop, to divide the period a whole number of times; one that does not is drawn alike every generation, and when
  every layer drawn repeats sooner than the period, the loop is several identical runs. The bake measures this on
  the drawn frames, records the length of a run as `loop.repeats`, and says so in `notes`; the loop-variety check
  reports a warning.

### Light curve

```
node tools/bake.mjs lightning.strike explosion.blast portal.swirl --lights
```

With `--lights`, each frame includes the lights the core computed at the same instant as the pixels. For example,
a frame might contain this field:

```json
{"lights":[{"x":0,"y":-12,"z":0,"r":0.25,"g":0.85,"b":1,"radius":84,"intensity":2.4}]}
```

- `x`, `y`, `z` are offsets from the **pivot**, not the corner of the atlas. Positions and `radius` are in cell
  pixels, right and down positive. The 2D bake has `z` zero. In a y-up world use `(x, -y, z) / pixelsPerUnit`
  and `radius / pixelsPerUnit`, then apply the sprite's transform. A light can reach past the edge of the cell.
- `r`, `g`, `b` are the core's screen colour channels from 0 to 1. `intensity` is brightness, not alpha: 1 is
  torch-like, 3 is a blast, and larger values are possible. Adjust the gain for your engine's lighting model.
  Colour, scale, fades, part settings and the style's `light` multiplier are already applied.
- Replace the active lights when the frame changes. `[]` means turn them all off. The list may change length;
  indices are not persistent light IDs. Without the flag there is no `lights` field. The PNGs do not light the
  scene, so `omitted` still lists the light declarations. Do not apply their gain a second time.
- A hold merges frames only when their lights also match. A one-off light can extend the intro. Use the full
  `sections.loop` for playback: `loop.repeats` describes repeated **pixels**, not necessarily repeated lights.
  Changing lights can split an outro hold and change frame counts, atlas layout and PNG bytes. The filenames
  are unchanged. Use a different `--out` to keep both bakes.

### What is not bakeable

- **Transitions** (`timing: "transition"`, for example `transition.iris`) cover the whole screen in screen space. A
  square cell cannot hold one, so the sheet says `bakeable: false` with the reason and lists the events (the
  `covered` signal included). Use the library, or fade your own screen on the signal.
- **Effects that are only screen layers** get the same treatment.
- **Layers inside a bakeable effect** that are whole-screen (a flash, a tint), screen warps, or lights are left out
  of the cell and listed in `omitted` with their times. They stay invisible in the bake, but still advance the
  effect's random numbers, so everything else draws exactly as it does live.

## Restyled sheets

A game can restyle any effect when it plays it (`Styling` in `core/types.ts`). `--style` bakes the sheet of that
restyled play. A game that only plays sheets then shows what a game playing the effect with that style shows. These
two commands were run:

```
node tools/bake.mjs lightning.strike --style '{"colors":"#00e070","scale":1.5,"stretch":[1.4,0.7],"mirror":true,"speed":2}'
node tools/bake.mjs explosion.blast --theme toon --variant plasma
```

The first wrote `lightning.strike.neon.style-104057d1.*`: 11 frames in 268 px cells at 15.15 pixels per unit. The
plain sheet has 21 frames in 128 px cells at 15.19. The bolt is green and hangs below the impact ring, and the ring is
wider than it is tall. The second wrote `explosion.blast.toon.variant-plasma.*`: 14 frames at 15 fps, violet, with
no smoke. The plain toon sheet has 16 frames, orange, ending in smoke.

### What each style option does to a sheet

| option | in the sheet |
|---|---|
| `colors`, `hue`, `saturation`, `brightness`, `opacity`, `glow`, `density`, `particleSize`, `shapes`, `parts`, `params`, `intensity`, `variant` | drawn into the pixels, as the live play draws them. `colors` may be colour stops, `[{"at":0,"color":"#fff"}, ...]`, for the whole effect or for one part. |
| a part's `hue`, `saturation`, `brightness`, `sprite` (a built-in mark, or a picture by file) | drawn into the pixels |
| `shapes` and a part's `sprite` as the game's own picture | drawn into the pixels, given as a PNG file (see Pictures below) |
| `vary` | drawn into the pixels: the take's parameters, recorded in `play.params`, and `.take-<number>` in the file name (see Takes by number below) |
| a part's `delay` and `speed` | drawn into the pixels: that part runs on its own clock, as it does live. Its lights and screen layers in `omitted` move with it. The sheet still ends where the effect ends. |
| a part's `offset`, `rotation`, `stretch` | drawn into the pixels. The cell grows to hold the moved part (see Size below). |
| `gravity`, `wind`, `lift`, `jitter` | drawn into the pixels: the particles move as they do live |
| `theme`, `edge`, `outline`, `pixel`, `chunk`, `solid`, `font`, `backdrop` | drawn into the pixels. `theme` is a theme id here, for example `"theme":"pixel"`. |
| `scale`, `stretch`, `mirror` | drawn into the pixels. The cell grows (see Size below). `mirror: true` turns the effect over across its forward axis and `mirror: "x"` turns it left to right, so the pivot moves. |
| `blend` | `normal` and `add` are drawn into the pixels exactly, and recorded as the sheet's `blend`. `multiply` and `screen` for the whole effect get an image of their own, exact over any picture; on one part they are refused (see Blend below). |
| `floor` | drawn into the pixels: what falls bounces and slides on it. Needs `--unit` (see Floor below). |
| `spin` | drawn into the pixels. The cell holds the disc the turning effect sweeps, with the pivot in the middle. A loop repeats exactly only when it is a whole number of turns; `notes` says how many it is. |
| `speed` | the timing (see Speed below) |
| `fps` | the art's held drawings, which set the sheet's frame rate (see Frame rate below) |
| `reduced` | drawn as the effect's reduced-motion build. Its flashes and warps are not listed in `omitted`, because the player does not draw them. |
| `sounds`, `volume`, `pitch` | only the sound events: another name, no event, and their `volume` and `pitch`. Nothing in the pixels. A sound swapped for `{"url": "...", "volume": 0.5}` keeps its name, carries `asset.url`, and its volume includes the asset's. |
| `shake`, `zoom`, `hitstop` | only the values of the feel events. With all three at 0 there are no feel events. |
| `flash` | screen flashes are never in the cell. It sets each flash's `opacity` in `omitted`, and 0 removes them. |
| `light` | lights are never in the cell. It sets each light's `gain` in `omitted`, and 0 removes them. |
| `order` | not in the sheet. A sheet holds one effect, so draw its sprite in that order yourself. The bake accepts it and says so in `notes`. |
| `delay` | refused: `"delay" cannot be baked. A sheet is a recording that starts on its first frame; wait before playing the sprite in your game instead.` A `delay` of 0 is dropped. |
| `clip`, pictures not given as a file, sound callbacks, `follow` and the other play options | refused, each with its reason (see What a sheet cannot hold below). A `clip` of null is dropped. |

The style is checked before anything is drawn. An option the core does not have is refused, and the message lists
every option. Theme ids, colours (read by the player's own parser), sound names, particle kinds and mark names are
checked too. An unknown variant is refused with the effect's own list: `impact.hit-spark has no variant "nope"; its
variants: heavy, chip, electric, critical`. A part name the effect does not have is only noted, because authors are
still naming parts. A number outside the player's range is held to it, as the player holds it, and noted.

### Variants

`--variant plasma` is the same as `--style '{"variant":"plasma"}'`, and it can be given with a `--style`. The
variant goes under the rest of the style, where the player puts it. Its intensity multiplies `--intensity` and the
style's. Its params sit under the style's, which sit under `--params`. `play` records the results, so
`play.params` of `pickup.coin.neon.variant-floaty` holds the variant's `rise` of 2.4.

Several variants are laid in order, each over the one before, all under the rest of the style:
`--variant plasma,small`, or `"variant": ["plasma", "small"]` in a style or a style file. The baker gives the names
to `play()` as they are, so the player lays them exactly as it does in a game. An unknown name anywhere in the list
is refused with the effect's list. `--variant` and a style's own `variant` must agree when both are given.
`node tools/bake.mjs explosion.blast --variant plasma,small` wrote `explosion.blast.neon.variant-plasma+small.*`:
26 frames in 76 px cells, violet, with no smoke, at 0.6 times the plain size.

### Blend

`Styling.blend` says how an effect is laid over the game's picture. A sheet is a picture with alpha, so this is what
each blend does to a sheet:

- **`normal` and `add`, for the whole effect: baked exactly.** The renderer draws both into the same premultiplied
  image. With `add`, every pixel's alpha is 0, so the image's own blend, (ONE, ONE_MINUS_SRC_ALPHA), adds it to the
  game exactly as the live play does, and the split image's `add` page holds all of it. With `normal`, no colour is
  above its alpha. The sheet records the style's blend as its top-level `blend`. An `add` sheet has `recommended:
  "split"`: the split's `add` page holds all of it, drawn with (ONE, ONE), and its `normal` page is empty. The
  reason is measured: Phaser 4.2.1's sprite shader divides each texel's colour by its alpha and multiplies it back
  (`applyTint`: `texture.rgb / texture.a`), so it draws nothing from colour under zero alpha. Played through the
  premultiplied image, the `add` sheet of `impact.hit-spark` was blank in Phaser 4.2.1 (mean 8.95 levels off, largest
  238), while the split matched (largest 1). Phaser 3.90.0 played both exactly.
- **`multiply` and `screen`, for the whole effect: baked exactly, as an image of their own.** Laid over a game,
  they darken or lighten the game's picture by what the effect draws, which an image with alpha cannot say. So the
  sheet also gets `images.multiply` or `images.screen`: opaque pages, laid out like the others, with their own
  atlases. For `multiply` it is the play drawn over white: the factor the effect multiplies the picture under it by,
  white where nothing changes. Draw it with (DST_COLOR, ZERO); because it is opaque, Phaser's MULTIPLY
  (DST_COLOR, ONE_MINUS_SRC_ALPHA) is the same. For `screen` it is the play drawn over black: the colour it screens
  onto the picture, black where nothing changes. Draw it with (ONE, ONE_MINUS_SRC_COLOR), which is Phaser's SCREEN.
  Both hold for any picture under them: a product drawn over white and multiplied later is the same product, and
  colour screened onto black and screened again is the same screen. The image records its factors, and
  `recommended` names it. The premultiplied, straight and split images are still written. They are what the
  renderer draws on a transparent canvas, which is near the blend only for grey colours: multiply leaves black at
  alpha a·(1 − luma), and screen leaves the colour at alpha a·luma. `bake-check` lays each image over an opaque
  picture with its recorded factors and compares it with the live play drawn over that picture (see the proof
  below).
- **`multiply` or `screen` on one part: refused.** That part would have to be laid over the game one way and the
  rest another way, and one image is laid over a game one way only. The message says what to do instead: bake that
  part as a sheet of its own (the other parts off) and this sheet with that part off, then lay the two sprites at one
  place. Not built: a pair of images, a factor image drawn with multiply under a light image drawn with add, could
  hold a multiply part from renders over white and over black. But over white, bright light saturates and hides the
  factor under it, so the pair would not be exact.
- **`normal` or `add` on one part: baked exactly**, because both are drawn into the same premultiplied image.

### Floor

`Styling.floor` is given in the game's own units, which a sheet does not know. Bake it with `--unit`, your game's
units per effect unit (`VfxOptions.unit`: about 48 in a pixel-space 2D game, 1 in 3D). Without `--unit` it is
refused. The sheet records the unit as `play.unit`, and `notes` says how far below the effect the floor lies.
`--style '{"floor":{"y":-24}}' --unit 48` puts it half a unit below `explosion.blast`, and the debris comes to rest
along that line.

### Takes by number

`Styling.vary` is a take on an effect by number. `{"vary": 7}` moves every declared parameter inside its range, the
same way every time for the same number; `{"vary": {"seed": 7, "amount": 1}}` moves them all the way (`amount` is
0.5 when not given). The bake resolves it as the player does (`core/resolve.ts`): the take starts from what the
variants under it give, and parameters the style names itself still win. `play.params` records the result, and the
file name says which take: `explosion.blast.neon.take-7`, `explosion.blast.neon.variant-plasma+small.take-7-0.25`
(the amount is added when it is not 0.5), or `….style-<tag>.take-7` with other options. Giving `play()` the same
style, or those `play.params` by name, plays the same sheet. `node tools/bake.mjs explosion.blast --style
'{"vary":7}'` wrote 30 frames with `radius` 0.783 (plain 1), `debris` 9.29 (18) and `throw` 10.70 (15); the other
four parameters moved too.

### Pictures

A style can draw a particle kind, or a part, with the game's own picture (`Picture` in `core/types.ts`). A JSON
style cannot hold an image, so a bake takes the picture as a PNG file: `--picture spark=star.png` for a particle
kind, `--picture parts.ring=rune.png` for a part's sprite, several separated by commas. In a style or style file it
is `{"shapes": {"spark": {"file": "star.png"}}}` or `{"parts": {"ring": {"sprite": {"file": "rune.png"}}}}`, with
the picture's own `region`, `aspect`, `tint` and `upright` beside `file` if wanted. Paths are read from the folder
the bake runs in, and the sheet's `style` records them as given. The bake decodes the PNG and hands its pixels to the
renderer, which draws it as it does live, keeping the picture's proportions. The file must be an 8-bit RGB or RGBA
PNG, not interlaced, at most 1024 × 1024 px: the baker's own PNG reader (`decodePng` in `tools/lib/sheet.mjs`) reads
only those, and anything else is refused with that reason. `node tools/bake.mjs impact.hit-spark --picture
spark=star.png`, with a 48 px orange star, drew the sparks as small orange stars and left the rest of the effect as
it was.

### What a sheet cannot hold

Each of these is refused before anything is drawn. The message says why and what to do instead:

- **`clip`**: it is an area in the game's coordinates, and a sheet does not know where your game puts it. Clip the
  sprite in your engine (a mask or a scissor rectangle).
- **Pictures of the game's own not given as a file**, in `shapes` or as a part's `sprite`: a JSON style cannot hold
  an image. Give it as a PNG file (see Pictures), or use one of the built-in marks.
- **A sound callback, or audio data** (`{ buffer }`): a function or an audio buffer cannot be written into a file.
  Play your own sound on the sheet's sound events, or give `{"url": "..."}`: the events then carry it.
- **`follow`, `onEnd`, `onSignal`**: they are functions given to `play()`. Move the sprite yourself; a sheet ends
  when its last animation ends; its signals are in `events`, each on its frame.
- **`x`, `y`, `z`, `rotation`, `direction`, `target`**: where and how the effect is placed in the game. Place, turn
  and scale the sprite yourself. Its pivot is the effect's origin, and the sheet points along +x.
- **`seed`, `text`, `element`, `offset`, `hold`, `shared`**: give `--seed`, `--text`, `--element`; start the
  animation that far in; hold a looping sheet by repeating its loop section; lay a shared style into the style
  itself.
- **`delay`**: a sheet starts on its first frame; wait before playing the sprite. A `delay` of 0 is dropped.

`handle.style()`, which restyles a play while it runs, has no counterpart in a sheet, and the baker has no option
for it. Bake one sheet for each style, and switch sprites at the moment the game would restyle.

### Size: bigger cells

`scale` and `stretch` make the effect larger, and a part's `offset`, `rotation` and `stretch` can draw it outside the
declared square. The cell holds the declared square as the style draws it, together with that square moved, turned
and stretched with each moved part. The bake makes the cell larger by that much, rounded to an even number of pixels, and keeps `pixelsPerUnit` that of the plain sheet (within that rounding). A game draws a
restyled sheet at the same scale as a plain one, `yourPixelsPerUnit / pixelsPerUnit`, and sees it at the restyled
size. The other choice, a plain-size cell with a recorded draw scale, would shrink the drawing inside the cell and
lose detail, so it was not taken. `framing.styled` records what the cell holds. Colour stops with the ring moved
1.5 units along (`impact.hit-spark`, `parts.ring.offset [1.5, 0]`) baked into 184 px cells for the plain 128, with the
pivot moved left to 0.36 of the cell, and the moved ring stays inside it. Cells are kept even because Phaser
3.90 drew odd-sized cells one pixel off (see Known problems). A cell over 4096 px is refused with the `--cell` that
fits.

### Speed: game time

Every time in a sheet is game time. At `speed` 2 the effect plays its own seconds twice as fast, so `length`,
`stopAt`, `loop.period`, each frame's `start` and `duration`, and each event's `time` are halved. Each frame's
`t` is still the effect's own age that the frame draws. A smooth theme keeps `--fps`, so the sheet has about half
the frames: `lightning.strike` at speed 2 has 11 frames for the plain sheet's 21.

### Frame rate

A stepped art style holds each drawing for 1/fps of the effect's own time. That is the toon and pixel themes, and
any style that sets `fps` or a stepped `theme`. The sheet has one frame per drawing, at that fps times the speed:
the pixel theme at speed 2 bakes at 24 fps, the same drawings each shown half as long. So a style's `fps` is not the
sheet's frame rate, but it sets it, and `--fps` is then ignored with a note. A style with `fps` 0, or a smooth
theme over a stepped game theme, draws smoothly, and the sheet samples it at `--fps`, 30 by default.

A style's `theme` draws as that theme does. `--style '{"theme":"pixel"}'` on the neon theme gave the same pixels
as `--theme pixel` in all 11 bakeable effects (worst frame 0.000 levels apart), and so did `toon`. Its frame rate,
frame ages and sound pitches are those of the pixel theme. `look.theme` still says `neon`: it is the game's theme.

### Clipping

A style can carry an effect past the square it declares: a larger part, a parameter, wind, gravity, a variant. A
moved, turned or stretched part is framed (see Size); the rest can still overflow. Any
bake whose drawing reaches the cell's 2-pixel border is refused, and nothing is written. Every frame is then drawn
again in a canvas three cells wide, and the message gives the margin that fits and what can cause the overflow:

```
node tools/bake.mjs pickup.coin --variant floaty
pickup.coin: FAILED: the drawing reaches the edge of the 128 px cell in 5 of 45 frames (first at 0.433 s), so the
sheet would be clipped; nothing was written. Bake again with --margin 0.65: at --margin 0.08 it reaches 1.41 times
the cell's half-width from the cell's centre. style.gravity (variant floaty), parameter rise=2.4, parameter
burst=0.6, parameter motes=10 can carry it past the square it declares (extent 1.9, 3.6 at its largest parameters).
```

With `--margin 0.65` that sheet bakes. The bake frames the declared `extent`, not `extentMax`, so a large
parameter needs a larger margin. The same refusal applies to plain sheets.

## Combos

A combo is several effects under one name, played together or one after another under one shared style
(`VfxOptions.combos`; `Combo` in `core/options.ts`). `--combo '<json>'` or `--combo-file combo.json` bakes one as
one sheet, in place of effect ids, and `--name` names it (otherwise the file's name, or `combo-<tag>`). The JSON is
the combo as a game declares it:

```json
{"steps": [{"effect": "lightning.strike"}, {"effect": "explosion.blast", "after": 0.1, "scale": 0.8}],
 "chain": true, "style": {"hue": 40}}
```

Each step is an effect id with its own style, and its own `delay`, `seed` and `text`. In a chain (`"chain": true`),
a step's `after` is `"end"` (the default), seconds after the step before it started, or the name of a signal the step
before it sends. The combo's `style` lies under every step's own. `--theme`, `--element`, `--seed`, `--intensity`
and `--text` are the play's, as `vfx.play(name, options)` gives them; `--variant` and `--params` are refused, because
each step takes its own.

The bake plays the combo as the player plays it: the steps through `core/compose.ts`, each step's style over the
combo's, and the player stepped 240 times a second. A chain moves on in the update after the step before it ends or
sends its signal, so a step that waits for a signal starts at the first 240 Hz step after it: `projectile.bolt` then
`impact.hit-spark` on `"hit"` starts the spark at 0.4208 s, for the bolt's signal at 0.42 s. A game moves on at its
own next frame, up to one of its frames later, and `notes` says so. Every step plays at the place the combo is played,
as it does live, so that spark bursts at the effect's origin, not where the bolt lands. The cell holds every effect's
declared square as its style draws it. The sheet's `effect` is the combo
(`category: "combo"`, `timing: "once"`, its length as `duration`), `combo.members` gives each effect's `start`,
`duration`, `intensity` and `params`, the events are each effect's own at its start, each `omitted` item names its
`effect`, and `notes` says when each effect starts. Its frames are `<name>/0000` and its files `<name>.<theme>.*`.

What one sheet cannot hold is refused with the reason. A step that loops or sustains plays until the game stops
it, so bake it as a sheet of its own. Effects laid over the game in different ways (`multiply` beside plain paint)
are refused, because one image is laid over a game one way only. So are effects that change drawing at different
rates (a stepped art style beside a smooth one, or two speeds of one stepped style); a stepped effect that starts
off its own steps is baked with a note. A step's `event` is refused, because what the game bound to an event is not
known, and so is a combo still playing after 60 s. Each step's style is checked like `--style`.
`--combo '{"steps":[{"effect":"lightning.strike"},{"effect":"explosion.blast","after":0.1,"scale":0.8}],"chain":true,"style":{"hue":40}}' --name strike-blast`
wrote 33 frames in 134 px cells, length 1.25 s: the strike, then the blast from 0.1 s at 0.8 times its size, both
turned 40 degrees in hue.

## Transparency

The library draws with one premultiplied blend, `(ONE, ONE_MINUS_SRC_ALPHA)`. Glow marks carry an "additive share",
so a glowing pixel's colour is brighter than its alpha, and in pure light the alpha is 0 while the colour is not. A
straight-alpha PNG cannot store that pixel. These are the three exports, and the measured cost of each:

- **Premultiplied (recommended).** The rendered bytes, unchanged. Draw them with `(ONE, ONE_MINUS_SRC_ALPHA)` and do
  not premultiply them again on import. This is exact.
- **Split.** `normal` is straight alpha and holds the colour that fits under the alpha (`min(c, a)`). `add` is opaque
  and holds the light beyond that (`c − min(c, a)`), drawn on top with an additive blend. This is exact in any
  engine that has normal and additive blends, at the cost of two sprites per effect.
- **Straight.** `a' = max(a, r, g, b)` and `rgb' = c · 255 / a'`. Over black this is exact. Over anything brighter,
  glow pixels now hide `(a' − a)` of the background, so glows read as darker halos on light backgrounds.

Measured in Phaser by `node tools/bake-check.mjs` (all 11 bakeable effects × 3 themes). Each figure is the worst
frame's mean absolute difference in 0..255 levels, then the largest single difference, against the live render over
the same background. Backgrounds: dark `#11131b`, mid `#6d7580`, light `#e9ecef`. `lightning.strike` is left out of
these figures (its frames are clipped, see Known problems).

| export | Phaser 4.2.1 | Phaser 3.90.0 |
|---|---|---|
| premultiplied | ≤ 0.120 mean, ≤ 6 largest | 0.000 mean, ≤ 3 largest |
| split (normal + add) | ≤ 0.007 mean, ≤ 3 largest | ≤ 0.007 mean, ≤ 3 largest |
| straight, neon, dark | ≤ 1.11 mean, ≤ 22 largest | same |
| straight, neon, mid | ≤ 5.81 mean, ≤ 102 largest | same |
| straight, neon, light | ≤ 5.48 mean, ≤ 186 largest | same |
| straight, toon and pixel, light | ≤ 1.25 mean, ≤ 36 largest | same |

The straight image is fine for toon and pixel, which have little glow. For neon on mid or light backgrounds, use the
premultiplied image or the split pair. Each sheet records its own straight error in `images.straight.error`. Phaser
4's small premultiplied residual (it was 0.000 in Phaser 3) is within tolerance. Its cause was not investigated.

## Playing a sheet in Phaser

Tested in Phaser 4.2.1 and 3.90.0 by `tools/bake-check.mjs`, and in `examples/sprite-sheet/`:

```ts
// preload
this.load.atlas('strike', 'lightning.strike.neon.premultiplied.png', 'lightning.strike.neon.premultiplied.atlas.json');
this.load.json('strike-sheet', 'lightning.strike.neon.json');

// create: Phaser premultiplies images as it uploads them; this one already is, so upload it again as it is.
for (const src of this.textures.get('strike').source) {
  const w = src.glTexture!;
  w.pma = false;
  w.update(src.image ?? undefined, src.width, src.height, w.flipY, w.wrapS, w.wrapT, w.minFilter, w.magFilter, w.format);
}
const sheet = this.cache.json.get('strike-sheet');
const range = sheet.sections.once;
this.anims.create({
  key: 'strike',
  frames: sheet.frames.slice(range.from, range.from + range.count)
    .map((f) => ({ key: 'strike', frame: f.name, duration: f.duration * 1000 })),
});
this.add.sprite(x, y, 'strike')
  .setOrigin(sheet.pivot.u, sheet.pivot.v)        // the effect's origin lands on (x, y)
  .setScale(UNIT / sheet.pixelsPerUnit)           // UNIT: your screen pixels per effect unit
  .setBlendMode(Phaser.BlendModes.NORMAL)         // NORMAL is (ONE, ONE_MINUS_SRC_ALPHA)
  .play('strike');
```

- **Frame durations.** In both versions, a frame's `duration` replaces the animation's frame time. It is not added
  to it (`Animation.js`: `currentFrame.duration || msPerFrame`). Do not pass `play()` a `frameRate` that differs
  from the animation's own, because Phaser then ignores the per-frame durations.
- **The premultiplied re-upload needs the WebGL renderer.** With Phaser's Canvas renderer, use the straight image.
- **Split pair.** Draw `normal` with NORMAL, then `add` on top with `Phaser.BlendModes.ADD`. In both versions ADD is
  `(ONE, DST_ALPHA)`, which is purely additive only over an opaque canvas (the usual case, and what was tested).
- **Multiply and screen sheets (untested in Phaser).** Load `images.multiply` or `images.screen` and draw it with
  `Phaser.BlendModes.MULTIPLY` or `Phaser.BlendModes.SCREEN`. In the WebGL renderer these are
  (DST_COLOR, ONE_MINUS_SRC_ALPHA) and (ONE, ONE_MINUS_SRC_COLOR), which are the recorded factors for an opaque
  image. The images are opaque, so premultiplying them on upload changes nothing.
- **Loops.** Create one animation per section. Play `intro`, `chain('loop')` with `repeat: -1`, and to stop,
  `chain('outro')` then `stopAfterRepeat(0)`. The outro was baked from the end of a loop pass, so finish the pass.
  `examples/sprite-sheet/main.ts` does this, and its headless smoke test passes.
- **Events.** Fire each event when its `frame` first shows (`ANIMATION_START` and `ANIMATION_UPDATE`, comparing
  `frame.textureFrame` with `frames[e.frame].name`). `feel.shake` maps to `cameras.main.shake(100 + 300 * shake,
  0.012 * shake)` as in the library's Phaser host. `feel.hitstop` is in milliseconds. `sound-stop` ends the looping
  sounds the play started.

## Unity and Godot: UNTESTED

Two dependency-free examples read the sheet JSON and PNG atlas pages. Neither has been run in its engine.
The sheet already has each atlas rectangle (`page`, `x`, `y`, `cell`), so the players do not need the duplicate
TexturePacker JSON. Both keep each frame's duration, send events once per play at their sheet times, and drive
one light from the brightest active sample. Listen before starting playback to catch events at time zero.

- [Godot 4 scene script and setup](../examples/sprite-sheet-godot/README.md): a `Node2D` creates an
  `AnimatedSprite2D` from the premultiplied pages and a `PointLight2D`. Connect `sheet_event` and `finished`.
- [Unity component and setup](../examples/sprite-sheet-unity/README.md): `OpenVfxSheet` uses `SpriteRenderer`
  with the straight-alpha pages and an optional child point `Light`. Subscribe to `SheetEventFired` and `Finished`.

For whole-effect `add`, both examples use the split add pages instead; follow the setup in each README.
Both reject `multiply` and `screen` sheets rather than playing them with a normal blend.

For `loop`, `sustained` and `reactive` sheets, the examples play the intro once if present and repeat the loop.
Call `release()` (Godot) or `Release()` (Unity) to finish the current pass and play the outro. Releasing in the
intro finishes that section and goes directly to the outro. A one-shot needs no release.

For manual import or an exact blend instead of Unity's straight-alpha example:

- **Unity (untested).**
  - Import the premultiplied PNG as a Sprite (Multiple).
  - Turn "Alpha Is Transparency" off: it rewrites colour under transparent pixels, which is where pure glow lives.
  - Slice with the Sprite Editor's "Grid By Cell Size": cell = `cell`, offset = `padding`, padding = `padding`.
  - Set a custom pivot of (`pivot.u`, `1 − pivot.v`), because Unity's pivot origin is bottom-left.
  - Set Pixels Per Unit to `pixelsPerUnit`, so one Unity unit is one effect unit.
  - Draw with a material whose shader blends `Blend One OneMinusSrcAlpha`. The default sprite shader assumes
    straight alpha.
  - In a Linear colour-space project, blending happens in linear light, so results will differ from these
    gamma-space measurements by an unmeasured amount.
- **Godot 4 (untested).**
  - In the texture import options, turn "Fix Alpha Border" off and "Premult Alpha" off.
  - Use `AtlasTexture` regions or `SpriteFrames` built from the atlas rectangles. `hframes`/`vframes` do not
    account for padding.
  - Give the sprite a `CanvasItemMaterial` with blend mode "Premult Alpha".
  - Set `centered = false` and `offset = -pivot`, and scale by your pixels per unit / `pixelsPerUnit`.
- **Either engine (untested).** The split pair needs one normal-blend sprite and one additive sprite (`Blend One One`,
  or Godot's "Add") drawn above it.

## The proof (`tools/bake-check.mjs`)

```
node tools/bake-check.mjs                          # all effects in every theme, Phaser 4 and 3
node tools/bake-check.mjs slash.arc --themes toon --phaser 4
node tools/bake-check.mjs --no-phaser              # sheet checks only
node tools/bake-check.mjs --styled-only --no-phaser # only the restyled cases below
```

For every sheet, `sheetChecks()` in `tools/lib/sheet.mjs` runs these checks:

- **schema**: the JSON validates against `schema/sheet.schema.json`.
- **page-size**: every page is at most 4096 px.
- **timing**: frames tile the sections, and stepped frames are whole steps.
- **frames-match-live**: every premultiplied frame matches an independent live render: a larger canvas, the effect
  placed elsewhere, the theme as it plays. The tolerance is a mean of 0.5 levels and at most 0.2% of pixels over 16.
  Both renders come from one renderer, but triangle edges fall on different pixel centres, and in hard-edged themes
  one such flip is a full-level difference on one pixel.
- **pivot**: on the busiest frame, the baked cell lines up with the live render at zero shift, searching ±3 px.
- **not-clipped**: at most 0.1% of what the live render draws falls outside the cell, and nothing bright sits on the
  cell's 2-pixel border.
- **transparency-exact**: premultiplied and split, composited over dark, mid and light backgrounds, match the live
  render. **transparency-straight** reports the straight image's error for information.
- **loop-seam** and **intro-to-loop**: the loop closes and the intro joins it no harder than the loop's own steps.
- **ends-empty**: the last frame holds at most 10% of the busiest frame's light.
- **alpha-sane**: the straight image has no colour under zero alpha, gutters are clear, and the straight image
  times its alpha gives back the premultiplied image within one level.
- **events-agree**: the events `describeEffect()` declares are the ones a played Vfx fires, at the same times.
- **loop-variety** (in `tools/bake-check.mjs`, looping sheets): whether the loop's frames repeat inside the loop,
  measured on the decoded frames, and whether `loop.repeats` says so. A repeat is a warning.

Then come the restyled cases. Each bakes one effect with a style, runs every check above on it, and compares it with
the plain sheet of the same effect to prove the style did what a game would see. Its live render plays the style as
a game gives it to `play()`, so the player itself finds the variants and merges the options.

- **recolour**: `explosion.blast` with `colors: "#00e070"`: the hue of all the light is within 30 degrees of the
  colour (measured 5.4), and the plain sheet's is not.
- **part-off**: `impact.hit-spark` with its first named part that draws and its named light off: less light drawn,
  and one fewer light in `omitted`.
- **scale-stretch**: `slash.arc` toon with `scale: 1.5, stretch: [1.4, 0.6]`: what it draws is 2.1 times as wide
  and 0.9 times as tall in units (within 10%), the cell grew by the rule above, and `pixelsPerUnit` is within 1%.
- **speed** and **speed-stepped**: `lightning.strike` neon and `shield.bubble` pixel at `speed: 2`: every event
  time, the length, `stopAt` and the loop period halved; in pixel, the same drawings at 24 fps.
- **mirror**: `lightning.strike` toon: the plain sheet turned over about the origin (worst frame 0.5 levels).
- **sound**: `lightning.strike` with sounds swapped and muted, volume, pitch, shake, zoom, hitstop, light and
  flash: each sound and feel value is the plain one changed as `core/player.ts` changes it, the lights' `gain` is
  0.5, and the screen flash is gone.
- **variant**: `pickup.coin` `--variant floaty` (at `--margin 0.65`): named `.variant-floaty`, the same pixels,
  timing and events as its preset given as a style, and not the plain sheet.
- **theme-id**: `impact.hit-spark` neon with `theme: "pixel"`: the pixel theme's frame rate, frame ages and events.
  **theme-art** compares its pixels with `--theme pixel`, frame by frame at the same effect age.
- **gravity-0**: `explosion.blast` with `gravity: 0`: the light only the plain sheet draws sits lower than the light
  only the gravity-0 sheet draws.
- **variant-stack**: `explosion.blast` `--variant plasma,small`: named `.variant-plasma+small`, the same pixels,
  timing and events as `plasma` by name under `small` spelled out as the style, and not the plain sheet.
- **stops-offset**: `impact.hit-spark` with three colour stops (white, `#ffd000`, `#ff2000`) and
  `parts.ring.offset [1.5, 0]`: the cell grew at the same pixels per unit, the light sits about a unit further along
  +x, and the light of the first and last frames lies within the stops' hues, the last frames nearer the last stop.
- **part-clock**: `impact.hit-spark` with every part 0.1 s later: nothing is drawn before 0.1 s, each later frame is
  the plain frame 0.1 s earlier, and the omitted light moved to 0.1 s.
- **floor**: `explosion.blast` with `floor: {y: -24}` at `--unit 48`: of the light only the plain sheet draws, at
  least 80% is below the floor, and of the light only the floored sheet draws, at most 30%.
- **laid-over-add** and **laid-over-normal**: `impact.hit-spark` with `blend` `add` (neon) and `normal` (toon). Each
  sheet is laid over an opaque picture with the blend it records and compared with the live play drawn over that
  picture. The `add` sheet has no alpha, and the `normal` sheet no colour above its alpha.
- **laid-over-multiply** and **laid-over-screen**: the same check for `multiply` (toon, over rgb(200, 180, 120))
  and `screen` (neon), through the sheet's own opaque image laid over the picture with its recorded factors
  (worst frames 0.048 and 0.047 levels). The image must be recorded with those factors and recommended, and every
  pixel of it must be opaque.
- **take** and **take-stack**: `explosion.blast` with `vary: 7`, and with `variant: ["plasma", "small"]` and
  `vary: {seed: 7, amount: 0.25}`: named `.take-7` and `.variant-plasma+small.take-7-0.25`; `play.params` exactly
  what `varied()` in `core/resolve.ts` picks (from the variants' parameters in the stack); the same pixels, timing
  and events as those parameters given by name; and not the plain sheet.
- **picture**: `impact.hit-spark` with its sparks drawn by a 48 px orange star that the check writes as a PNG: of the
  light it draws more than the plain sheet, at least 75% must be in the star's orange to yellow (measured 94.1%; the
  plain sheet's light is cyan).
- **combo-chain**, **combo-together** and **combo-signal**: `impact.hit-spark` twice in turn (the second green),
  twice together (the second 0.2 s later and red, both under `hue: 40`), and `projectile.bolt` then
  `impact.hit-spark` on the bolt's `"hit"`. Each step is also baked as a sheet of its own, with its style over the
  combo's. Each effect must start where the player starts it (0.5 s, when the first ends; 0.2 s; 0.4208 s, the first
  240 Hz step after the 0.42 s signal); the length must end with the last effect; the events must be each effect's
  own at its start; and each frame must be the steps' own frames at their ages, laid over one another in play order
  where they overlap (9 frames of the together case). In the signal case only the 13 frames before the spark are
  compared, because the spark's own sheet has another scale (extent 1.7 units against the bolt's 3.9).

Then each sheet is loaded with Phaser's own `this.load.atlas` and played with `this.anims`. The game is stepped to
the middle of every frame, the shown frame name is checked, and the canvas is compared with the live render over
the same background. Phaser 4.2.1 and 3.90.0 are reported separately. The run writes
`.preview/sheets/report.json` and a contact sheet per sheet and version (`proof/<sheet>.phaser<version>.png`). Each
contact sheet shows, per background, the live render, Phaser's premultiplied render and their difference × 8, then
the straight image and its difference × 8. The exit code is 1 if any check fails.

Last full run (`node tools/bake-check.mjs`, 223.7 s, 14 December 2026): 33 bakeable sheets, 3 not-bakeable
transitions and 25 restyled cases, all 25 baked. 60 of the 61 passed: 653 checks passed, 2 warned (the loop seam of
`signature.gravity-of-sparks` in neon and pixel), and 1 failed: `ends-empty` for `signature.gravity-of-sparks` in
pixel (its last frame draws 43.7% of its busiest). That sheet's frames still match the live render: the effect file
had uncommitted edits from another author at the time, and the run before them passed. Every frame matches the live
render (worst mean 0.000). Phaser 4.2.1 and 3.90.0 each played the 57 distinct bakeable sheets, combos included,
with the right frame every time. One `NOTE`: the `add` sheet through its premultiplied image in Phaser 4.2.1 (see
Blend). The run exits 1 for that one failure.

## Known problems

- **Odd cell sizes in Phaser 3.90.0.** `slash.arc` toon baked with `--cell 269` failed the Phaser 3 comparison
  (mean 0.77 levels, largest 178), and with `--cell 270` it passed; Phaser 4.2.1 is not affected. The cause was not
  investigated. Use an even `--cell`. Restyled sheets always get even cells.
- **Large parameters and variants can clip.** The cell is sized from the declared `extent`. A parameter or a variant
  that draws further, like `pickup.coin` `--variant floaty`, is refused until `--margin` is raised (see
  Clipping). The bake does not quietly enlarge the frame, because that would change the scale.
- **Stop sounds when the game calls `stop()` itself.** The sheet's events come from a play held until `stopAt`, as
  in `play({ hold })`. In the live library, calling `handle.stop()` between updates skips stop events at `at: 0`:
  `portal.swirl` loses `whoosh`, and `shield.bubble` loses `pop` and its feel event. The sheet still lists them,
  because a sheet's outro always plays them. `bake-check` reports this as a warning.
- **Simulated loops have a seam.** See Loops with a seam above.
- **A particle stream whose life does not divide the effect's period repeats alike in a sheet.** In seamless mode
  the generations of a stream take turns over the period only when a whole number of them fit (`turnsOf` in
  `core/layers.ts`); otherwise every generation is drawn alike, and such a stream does not close the loop either.
  Give a looping effect's streams a longest life that divides its `duration` (rain: 0.5 s and 0.25 s in a 1 s loop).
- **Phaser 4 drops colour under zero alpha.** Its sprite shader divides colour by alpha before tinting, so a
  premultiplied pixel with alpha 0 draws as nothing. Ordinary sheets have few such pixels: their premultiplied
  images match in Phaser 4.2.1 within the tolerance. A sheet of only added light is all such pixels, so it
  recommends its split, and the Phaser proof requires only the split to match for it. The run prints a `NOTE`
  with the premultiplied numbers.
- **The multiply and screen images are not played in Phaser yet.** `bake-check` proves them laid over a picture with
  their recorded factors, against the live play drawn over it. But its Phaser page plays only the premultiplied,
  straight and split images, so Phaser's own MULTIPLY and SCREEN with these images are untested.
- **No clip, and no multiply or screen on one part.** A `clip` is in the game's coordinates, and a part laid over the
  game in another way than the rest needs a sheet of its own (see Blend and What a sheet cannot hold).
- **Pictures must be plain PNGs.** The baker reads only 8-bit RGB or RGBA PNGs, not interlaced, up to 1024 px. Save
  other pictures that way first.
- **A combo's steps all play at the combo's place.** A sheet has one pivot, so a step cannot be placed elsewhere
  (`x`, `y` and `target` are refused in a step as in a style). Where the effects should meet somewhere else, such as
  a hit where a bolt lands, bake them as sheets of their own and place each sprite yourself.
