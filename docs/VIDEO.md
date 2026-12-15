# Video

[Overview](../README.md) · [Integrations](INTEGRATIONS.md) · [Sprite sheets](SPRITE-SHEETS.md) · [Architecture](ARCHITECTURE.md)

`tools/video.mjs` renders a timeline of effects to a video file: a trailer shot, a transparent overlay for an
editor, a preview of a fight for a store page. It draws every frame in headless Chrome with the same player and
renderer a game uses, and ffmpeg writes the file. No window opens.

```
node tools/video.mjs examples/video/showcase.json --out clip.webm     # VP9, transparent where nothing is drawn
node tools/video.mjs examples/video/minimal.json --out clip.mp4       # H.264, over the timeline's background colour
node tools/video.mjs examples/video/showcase.json --out clip.mov      # ProRes 4444, transparent, for an editor
node tools/video.mjs examples/video/showcase.json --out frames        # a folder of PNG frames; needs no ffmpeg
node tools/video.mjs examples/video/showcase.json --check             # only check the timeline
```

A video file needs `ffmpeg` on PATH. Without it the tool says so and stops with exit code 1; a folder of PNG frames
needs none. `ffprobe`, which comes with ffmpeg, reads the finished file back for the report. The exit code is 0 when
the file was written, 1 when drawing or encoding failed, and 2 for a wrong option or a timeline that cannot be
played. The last line printed is the path written.

## The timeline

A timeline is a JSON file. `schema/timeline.schema.json` is the full schema, and `examples/video/` holds three to
start from.

```json
{
  "width": 1280, "height": 720, "fps": 60, "duration": 3,
  "background": "#11131b",
  "theme": "neon",
  "cues": [
    { "at": 0.2, "play": "portal.swirl", "x": 300, "y": 380, "stopAt": 2.4 },
    { "at": 0.8, "play": "projectile.bolt", "x": 340, "y": 380, "target": [900, 340] },
    { "at": 1.22, "cue": "hit.heavy", "x": 900, "y": 340 },
    { "at": 1.3, "play": "explosion.blast", "x": 900, "y": 340, "variant": "plasma", "scale": 1.4 }
  ]
}
```

| field | default | meaning |
|---|---|---|
| `width`, `height` | required | the picture, in pixels. A video file needs both even; PNG frames do not. |
| `fps` | required | frames a second. Frame k shows the clip at k / fps seconds. |
| `duration` | required | seconds. The clip has `duration × fps` frames, rounded. |
| `cues` | required | what plays, and when. See below. |
| `background` | `transparent` | `transparent`, or a colour written `#rrggbb` that the effects are drawn over. |
| `theme` | `neon` | the art style, by id: `neon`, `toon` or `pixel`. |
| `element` | none | the element whose colours every effect takes, by id (`fire`, `ice`, …), or `null`. |
| `backdrop` | `dark` | `light` plays the themes' light-backdrop colours, for a clip that goes over a bright picture. |
| `seed` | 1 | the player's seed. See Seeds below. |
| `unit` | 48 | pixels per effect unit: how large the effects are in the picture. |
| `density` | 1 | the share of particles drawn, 0 to 1 (`VfxOptions.density`). |
| `reducedMotion` | `false` | `true` plays the calm reduced-motion version of every effect. |
| `flashSafe` | `true` | the flash limit: at most three full-screen flashes in any second. Leave it on for anything people will watch. |
| `styles` | none | a style for every play of an effect, by effect id, or `"*"` for all of them: `{"*": {"scale": 1.2}}`. |
| `title`, `format`, `version` | none | a note for people; `"openvfx-timeline"`; `1`. |

### Cues

Each cue starts one effect. It names the effect by id (`play`) or names a game event (`cue`), exactly one of the two.
An event is answered as the player answers it in a game: the theme's own bindings first, then the standard bindings
(`events/bindings.ts`), then the first effect that lists the event. The binding's own settings apply, as they do in a
game.

| field | meaning |
|---|---|
| `at` | the second of the clip it starts at. Required. |
| `play` or `cue` | an effect id such as `explosion.blast`, or a game event such as `hit.heavy`. |
| `x`, `y` | where, in pixels from the top left corner, y downwards. Default: the middle of the picture. |
| `target` | `[x, y]` in pixels: where a projectile, a beam or a strike goes. |
| `rotation` | radians. |
| `text` | the text of an effect that shows one, such as `pickup.coin`. |
| `seed` | this play's own seed. See Seeds below. |
| `stopAt` | the second of the clip at which an effect that runs until stopped is stopped. It then fades out over its own release. |
| `hold` | the same, counted in seconds from its start. Give one of the two, not both. |
| `offset` | start this many seconds into the effect. |
| `theme`, `element` | another theme or element for this play, by id. |
| `label` | a note for people. The tool ignores it. |
| any other field | an option of the play, as a game gives it: everything in `Styling` (`core/types.ts`) that JSON can hold. |

The other fields are the same JSON that `tools/render.mjs --style` takes: `colors`, `hue`, `scale`, `stretch`,
`mirror`, `spin`, `intensity`, `speed`, `opacity`, `glow`, `density`, `particleSize`, `gravity`, `wind`, `volume`,
`pitch`, `flash`, `blend`, `clip`, `floor`, `order`, `variant`, `vary`, `params`, `parts` and the rest. `delay` works,
but `at` is the better way to say when: `delay` stops at 60 seconds.

Effects that end by themselves (`once`, `transition`) need no stop. Effects that run until stopped (`loop`,
`sustained`, `reactive`) need a `stopAt` or a `hold`, or they run to the end of the clip and are cut there; the tool
says so in a note. Two cases stop by themselves, as they do in a game: an event whose binding sets a hold, and an event
with no binding at all, which plays a looping effect for one period.

### What the check says

The timeline is checked against the schema and against the effects in this checkout before a browser starts. Errors
stop the render and say what to fix:

```
cues[0].play: no effect "explosion.blst". Did you mean explosion.blast?
cues[2].cue: no installed effect answers the event "hit.hevy". Did you mean hit.heavy?
cues[1].params.radius: 9 is outside 0.4 to 3. The player would clamp it, so the clip would not show 9.
cues[3].variant: explosion.blast has no variant "giant". Its variants: small, huge, plasma, toxic.
cues[4].onEnd: a callback, which a timeline file cannot hold. Leave it out.
An .mp4 cannot hold transparency. Give the timeline a "background" colour such as "#11131b" (or pass --background "#11131b"), or write a .webm or .mov.
```

Notes do not stop the render. They name things an author may not expect: a looping effect with no stop, an effect that
starts after the end of the clip or is cut off by it, a `stopAt` on an effect that ends by itself, and a stepped theme
that redraws more often than the clip has frames.

### Seeds

A play with no `seed` of its own gets one from the timeline's `seed` and from its place in the order of play. The same
timeline therefore always draws the same clip, but a cue added earlier in the clip gives every later play another
seed, and so another scatter of sparks. Give a cue its own `seed` to keep its look whatever else the timeline plays.

## Options

| option | default | meaning |
|---|---|---|
| `--out` | `.preview/video/<name>.webm`, or `.mp4` when the timeline has a background colour | the file to write. What the path ends in chooses the kind: `.webm`, `.mp4`, `.mov`, or no extension for a folder of PNG frames. |
| `--background` | the timeline's own | a colour in quotes (`"#11131b"`) or `transparent`, in place of the timeline's background. |
| `--samples n` | 1 | motion blur: each frame is the average of n drawings. 1 to 64. |
| `--shutter s` | 0.5 | the share of each frame the shutter is open, above 0 and at most 1. Goes with `--samples`. |
| `--scale n` | 1 | draw n times larger and average down, for smoother edges. 1 to 4. |
| `--frames a-b` | all | only these frames, by number, both included. |
| `--alpha` | `straight` | how transparency is written. See Transparency. |
| `--quality n` | 16 for `.mp4`, 20 for `.webm` | the encoder's CRF: lower is better and larger. ProRes has none. |
| `--no-sound` | off | leave the sound out. |
| `--check` | off | check the timeline, say what would be written, and write nothing. |
| `--json` | off | print one JSON report in place of the lines. |
| `--software` | off | software rendering, for a machine with no GPU. |

## The kinds of file

| path ends in | codec | transparency | sound |
|---|---|---|---|
| `.webm` | VP9 (`libvpx-vp9`), 4:2:0, 8 bits | yes, when the background is transparent (`yuva420p`) | Opus, or Vorbis where this ffmpeg has no Opus |
| `.mp4` | H.264 (`libx264`), `yuv420p`, with `+faststart` | no: the timeline needs a background colour | AAC |
| `.mov` | ProRes 4444 (`prores_ks`), 4:4:4, 10 bits or more | yes, when the background is transparent | 16-bit PCM |
| no extension | a folder of `frame-00000.png`, numbered by frame | yes, when the background is transparent | `sound.wav` beside the frames |

Colours in the effects are display sRGB. A video file holds Y′CbCr, so the tool converts with the BT.709 matrix in
limited range, with exact rounding, and writes that into the file (`color_space`, `color_range`, `color_primaries`
and `color_trc` are all set). A player that reads the file's own description shows the colours that were drawn. In the
8-bit kinds a flat colour comes back within one level of 255; the 4:2:0 kinds also share one colour sample between four
pixels, which softens the colour of thin bright lines on dark. ProRes 4444 does neither.

## Every frame is a pure function of the timeline and its number

Frame k drawn by itself is exactly the frame k of the whole clip, byte for byte. Any part of a clip can be drawn again
alone (`--frames 120-179`) and joined to the rest.

How: the page keeps one player and a list of every play and stop in the order they happen. To draw a moment it moves
the clock forwards to each play and stop on the way, makes it there, and then moves the clock to the moment itself. It
never moves the clock backwards: asked for an earlier moment, it throws the player away and walks a new one from the
start of the clip. Nothing in a frame depends on which frames were drawn before it, because effects are functions of
their age and their seed, effects that simulate replay their steps from their own start, and the flash limiter decides
each flash from the plays before it and not from the frames shown.

`tools/video.test.mjs` proves it on a clip with a looping effect, an effect that simulates, five lightning strikes
inside one second and a projectile: every frame is hashed in order, then single frames are drawn by a new player, then
frames are asked for out of order, then the whole clip is drawn again. All hashes must match.

The guarantee is per machine and renderer. A GPU and `--software` round a few pixels differently, so their frames
look the same and are not the same bytes.

## Transparency

The renderer's picture is premultiplied colour plus added light: a glow adds light without covering what is behind
it, so a pixel's colour can be brighter than its alpha. Video files and PNGs hold straight alpha, which cannot say
that. The tool therefore writes `alpha = max(alpha, red, green, blue)` and divides the colour by it. This is the least
alpha that keeps every pixel exactly right over black and over any dark picture. What it costs: over a bright
picture a glow covers a little of what is behind it, where the game would only have added light.

`--alpha premultiplied` writes the renderer's own numbers instead. Use it only with a compositor that is told the clip
is premultiplied and adds it (`colour + (1 − alpha) × behind`); anything else shows glows too dark. A premultiplied
WebM of the show-piece is a third of the size of the straight one, because straight alpha turns faint glow into
saturated colour that is costly to encode.

With a background colour there is no transparency to write: the page draws the effects over the colour itself, as a
game with that backdrop does, so every blend is exact, `multiply` and `screen` included.

A transparent WebM is read back with the libvpx decoder (`ffmpeg -c:v libvpx-vp9 -i clip.webm …`). ffmpeg's own VP9
decoder ignores the alpha plane, and so does `ffprobe` without `-c:v libvpx-vp9`. Browsers show it.

## Motion blur and smoother edges

`--samples 8 --shutter 0.5` draws each frame eight times, at moments spread evenly over the first half of the frame's
time, and averages them: frame k is the mean of the pictures at `k / fps + (j / 8) × (0.5 / fps)` for j from 0 to 7.
The shutter opens on the frame, so frame k never shows anything that happens before k / fps.

The average is taken over the renderer's own numbers: display-referred (sRGB-encoded) premultiplied RGBA. That is the
space the renderer blends in, so a blurred frame laid over a background equals the average of its drawings laid over
that background. It is not an average in linear light: a fast bright streak blurs a little darker than a camera
would record it.

A stepped theme (`toon` at 15 drawings a second, `pixel` at 12) holds each drawing, so blur only mixes two drawings on
the frames where one changes inside the shutter. Give a stepped theme a clip `fps` that is a multiple of its own
(30 or 60 for `toon`, 24 or 60 for `pixel`) and every drawing is held for the same number of frames.

`--scale 2` draws the clip at twice the size and averages each block of 2 × 2 pixels into one. Edges and thin lines
come out smoother. Text and the `pixel` theme's art pixels are drawn at the larger size too and averaged with the
rest. Both options multiply the drawing time: `--samples 8 --scale 2` draws eight pictures of four times the area for
every frame.

## Sound

The clip's sound is made in the page by the built-in synthesiser (`hosts/sound.ts`) playing into an
`OfflineAudioContext`: stereo, 48 kHz. The timeline is played once through in steps of 1/480 of a second, as a game
plays it, and every sound the effects ask for is written down with its time and then played at that time. A sound is
heard 5 to 10 ms after its moment in the picture, less than one frame at 60 frames a second: 5 ms is the
synthesiser's limiter looking ahead, as it does in a game, and the rest is the step and the audio block it starts on.
The same timeline gives the same samples every time.

A style may swap one built-in sound for another or switch one off (`"sounds": {"explosion": "thunder", "hit": false}`).
The game's own audio files and sound callbacks cannot be in a timeline file; where a style names a file, the built-in
sound plays and the tool warns. With `--frames`, the sound is the part that belongs to those frames. A WebM with
sound reports a duration a few milliseconds longer than its frames, because Opus pads its last packet.

## What a clip does not show

A clip shows what the effects draw. It leaves out what an effect asks the game to do:

- Camera feel: shake, zoom punch and hit-stop go to the game's camera, and a clip has none.
- Scene warps: an effect that bends the picture behind it has no picture to bend, and draws its fallback, as it
  does in a host that does not hand over its picture.
- Lights that an effect gives a 3D scene.
- The game's own audio and pictures in place of sounds and particle shapes, and a clip area given as a mask
  picture: a JSON file cannot hold them.
- Callbacks: `follow`, `onEnd`, `onSignal`. The check refuses them by name.
- Changes while an effect plays (`handle.style`, `handle.set` for reactive effects, `handle.moveTo`). A reactive
  effect plays with its starting values.
- Combos (`VfxOptions.combos`). Write the effects of a combo as cues.

Out of scope for this tool, and not planned inside it:

- Laying a clip over a source video. Write a transparent `.webm` or `.mov` and lay it over in an editor or with
  ffmpeg's `overlay` filter.
- HDR and bloom. The picture is 8-bit display sRGB, as in a game.
- Rendering parts of a clip in parallel. Because every frame is pure, `--frames` ranges drawn by several processes
  join into the same clip, but the tool does not start or join them itself.

## Speed and size

Measured on the development machine, which was busy with other work at the time, with
`examples/video/showcase.json`: 1280 × 720, 60 frames a second, 6 seconds, 360 frames, eleven effects.

| output | drawn by | time | size |
|---|---|---|---|
| `.webm`, transparent | GPU | 26.6 s | 27.3 MB |
| `.mp4` over `#0b0d14` | GPU | 27.2 s | 4.2 MB |
| `.webm`, transparent | `--software` | 29.1 s | 27.3 MB |
| `.mp4` over `#0b0d14` | `--software` | 29.7 s | 4.2 MB |

A frame of that size takes about 20 ms to draw and read back and about 40 ms to hand from the browser to Node, so
the time grows with the number of pixels more than with the number of effects. A transparent WebM is large because
it holds two pictures, colour and alpha, and straight alpha is costly to encode (see Transparency);
`--quality 32` wrote the same clip in 16.2 MB.

## Checking a file

```
node --test tools/video.test.mjs                       # the tests; OPENVFX_NO_BROWSER=1 skips the ones that draw
ffprobe -v error -c:v libvpx-vp9 -count_frames -show_entries stream=codec_name,pix_fmt,nb_read_frames -of default=nw=1 clip.webm
ffmpeg -v error -c:v libvpx-vp9 -i clip.webm -vf "select=eq(n\,90)" -frames:v 1 frame-90.png
```

The tests draw a clip, write each kind of file, decode frames back with ffmpeg and compare them with the frames
that were drawn: the picture, the transparency, the frame count, the colour marks and the sound stream.
