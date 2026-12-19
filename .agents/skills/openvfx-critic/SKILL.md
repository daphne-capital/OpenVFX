---
name: openvfx-critic
description: Judge one OpenVFX game visual effect that someone else wrote, against a fixed rubric, and record an approve or reject verdict. Use when asked to review, critique or approve an OpenVFX effect. The critic must not be the effect's author.
license: Zlib
---

# Judge one OpenVFX effect

You are the second pair of eyes. The author is blind to their own work; assume the effect has a problem until
the pictures prove otherwise. You did not write this effect. If you did, stop: you cannot judge it.

You do not edit the effect. You look, score and record a verdict. The verdict in step 4 is the only record you
write, so every other command here is one that writes no record.

## 1. Make your own pictures

Do not rely on a sheet the author gives you. Render them yourself and open the small `.look.jpg` copy of every
one, never the PNG (at most 8 pictures per effect):

```
node tools/check.mjs <id> --verify                     # the gate, writing nothing: must PASS; note every warn
node tools/render.mjs <id> --matrix                    # all looks over time
node tools/render.mjs <id> --theme toon --bg mid
node tools/render.mjs <id> --theme pixel
node tools/render.mjs <id> --intensity 2 --seed 5
```

`--verify` runs every check and also fails when the effect has no gate record or changed after the record was
written. Never run the gate without `--verify`: that writes the gate record, which is the author's.

Each `render` prints the effect's timing on its first line (for a looping or sustained effect, when the sheet
calls `stop()` and where it ends) then the PNG's path, and on its last line the path of its `.look.jpg` copy: open the copy. A single row is 8 frames of 320 px. Each
set of options gets its own file name, so no sheet overwrites another.

Then look at what the matrix shows badly or not at all:

```
node tools/render.mjs <id> --theme toon --bg mid --reduced    # reduced motion in a flat theme (the matrix has neon only)
node tools/render.mjs <id> --theme pixel --bg light           # pixel art on a light background (not in the matrix)
node tools/render.mjs <id> --matrix --cell 96                 # at a small size, in every theme: does it still read?
node tools/render.mjs <id> --theme toon --from 0.05 --to 0.25 # one stretch of time, each frame labelled with its time
```

`--from` and `--to` are seconds. The frames are spread evenly between them. For a looping or sustained effect,
times past its `duration` are valid; the first line printed says when the sheet stops it.

If the header's `needs` lists `'scene-image'`, the effect warps the picture behind it, and every matrix row but
the last two shows only its fallback. Look at the warp itself (this cannot be combined with `--from`/`--to`):

```
node tools/render.mjs <id> --scene
node tools/render.mjs <id> --scene --theme pixel
```

Then read the effect's header (`title`, `use`, `events`, `params`) and its queue brief if one exists. Judge the
pictures against what the effect claims to be, not against the code.

Find its neighbours:

```
node tools/check.mjs --closest <id>        # the three nearest effects with their similarity; writes nothing
```

Add the brief's `differsFrom` and any effect in the same category. Render the two nearest with `--matrix` and
compare them side by side with this one.

## 2. Score six things, 1 to 5

5 is as good as the best in the library; 3 is acceptable; 2 and below is a rejection. The sixth, `customisable`,
has its own section below. `tools/review.mjs` takes all six and refuses a verdict that leaves one out.

| Criterion | The question | Signs of a 2 or lower |
| --- | --- | --- |
| `reads` | At game size, in a glance, is it obvious what happened? In every theme and on light backgrounds? | A vague blob; particles too small; lost on the light rows; the toon or pixel row unreadable |
| `timing` | Is it layered in time, quick to burst and slow to settle, with a clean ending? | One layer; linear motion; everything starts at once; it pops out; a loop with a visible seam; a layer still faintly there after the effect ended or after `stop()` |
| `style` | Does each theme look deliberate: soft light in neon, flat inked shapes in toon, crisp blocks in pixel? | A theme row that looks like a broken version of another; stray dots; smeared edges; a fade by transparency that shows as a grey or beige patch in toon or a checkerboard in pixel |
| `distinct` | Is it a different idea from every existing effect, not a recolour or a resize? | You could get it from a neighbour by changing parameters or colours |
| `complete` | Sound timed to the picture, fitting camera feel, a sensible reduced-motion row, parameters that each visibly matter, and a header that is true | Silent or mistimed; shake on a gentle effect; reduced row empty or still frantic; a parameter that does nothing; at a parameter's min or max it overflows its frame or falls apart; a title a player would not use |

### The sixth score: `customisable`

Every effect must be fully customisable: a game can change anything about any effect. The question: can a game
recolour it, restyle it, resize it, switch off any part or retime, move and re-blend it, set each parameter, pick
each variant and stack two, and lay it over the scene with another blend, and does the effect still look right?

| Score | What you saw |
| --- | --- |
| 5 | A recolour in one colour and in a combination changes the whole effect and looks designed, and `hue` and `saturation` move it too. Every part has a plain name, and with any one switched off the rest still reads. Each parameter changes something you can see and looks right at both ends. Scale and speed carry every part along. Played in another theme it looks drawn in that style. `gravity: 0` stops whatever falls. Three or more variants, each a look a game would ask for by name, clearly different from the plain effect and from each other, and each matching its `about`; two stacked still look designed. With `blend: 'multiply'` over a light scene and `'add'` over a dark one, all of it follows. |
| 3 | Acceptable. All of the above holds, with small gaps: a part whose recolour is faint, a parameter whose change is small but visible. |
| 1 or 2 | A recolour leaves much of the effect in the theme's colours (its body painted `dark`, `light` or `ink`, or a colour fixed in a shader). A part that keeps its colours when recoloured on its own (a colour function built from fixed colours or `fx.look.rgb`). A drawn layer has no name. Switching one part off breaks the rest, or a part cannot be switched off. Fewer parameters than the rule asks (six, four for a whole-screen effect), or one that does nothing or falls apart at an end. A part left behind by `scale` or `speed`. A fall faked with a downward `dir` and `speed`, or a sim that ignores `io.gravity` and `io.wind`, so `gravity: 0` leaves things falling. Fewer than three variants, two that look alike, or a variant that is only a colour where the effect has parameters to make it a different look. A blend that leaves part of it behind (a glow or colour set in an `each` callback). |

Make the pictures yourself. Start from the effect's parts, parameters and variants (run `node tools/registry.mjs`
first, so `info` reads the source as it is):

```
node tools/vfx.mjs info <id>
node tools/render.mjs <id> --style '{"colors":"#3cf0ff"}'                         # one colour
node tools/render.mjs <id> --style '{"colors":["#ff2d95","#7a00ff","#fff36b"]}'   # a combination
node tools/render.mjs <id> --style '{"colors":"#ffffff"}' --bg light              # white over a light background
node tools/render.mjs <id> --style '{"parts":{"<part>":{"off":true}}}'            # once for each part
node tools/render.mjs <id> --style '{"parts":{"<part>":{"colors":"#00ff66"}}}'    # once for each part
node tools/render.mjs <id> --style '{"scale":2}' --extent <2 x extent>
node tools/render.mjs <id> --style '{"speed":0.5}'
node tools/render.mjs <id> --style '{"speed":2}'
node tools/render.mjs <id> --style '{"variant":"<name>"}'                         # once for each variant
node tools/render.mjs <id> --style '{"theme":"pixel","hue":120}'                   # another art style, turned hue
node tools/render.mjs <id> --style '{"saturation":0}'                             # grey: every coloured part follows
node tools/render.mjs <id> --style '{"gravity":0,"wind":40}'                      # a top-down game, with a breeze
node tools/render.mjs <id> --param <name>=min                                     # once for each parameter
node tools/render.mjs <id> --param <name>=max --extent <extentMax>
```

`info` also says how many layers have no name: more than none is a 2 or lower. It lists each variant with its
`about`, and `info --json` gives what each variant sets: compare the picture with the sentence. The gate's
`parts-named`, `params-enough`, `param-works`, `style-kept`, `tone-kept`, `forces-kept`, `play-equals-game`,
`variants-enough`, `variant-valid`, `variant-works`, `variants-stack`, `restyle-live`, `blend-kept`,
`parts-placed`, `pictures-kept`, `clip-kept`, `floor-kept`, `vary-holds`, `combo-holds`, `parts-at-ends`,
`colours-all-seen` and `recolour-everywhere` checks catch the plain failures; you judge whether the result looks right.
`forces-kept` cannot see a fall faked with `dir` and `speed`: read the sprites' `dir` and `gravity` in the source.

#### Recording `customisable`

It is a score of its own: `--scores ...,customisable=N`. Say in `--notes` what you tried and what you saw. An
effect that is not customisable enough is rejected on this score alone, however good it looks.

### What the standard sheets do not show

**Parameters at the ends of their ranges.** Every sheet above uses the default values. List the parameters with
their ranges, then render each one at both ends, and all of them at their largest together:

```
node tools/vfx.mjs info <id>                                  # each parameter: default, min..max
node tools/render.mjs <id> --param <name>=min
node tools/render.mjs <id> --param <name>=max --extent <extentMax>
node tools/render.mjs <id> --param <name>=max --param <other>=max --extent <extentMax>
node tools/render.mjs <id> --takes 12                         # 12 takes by number: every parameter moved at once
```

`min` and `max` are read from the effect's header; a number outside the range is refused, because the player would
clamp it. `extentMax` is the effect's declared largest reach (`info` prints it as the largest reach when it differs
from the extent): a sheet without `--extent` is framed on the smaller default extent, so an effect that is allowed to
grow looks cut off there. Judge the ends on the `--extent <extentMax>` sheet. Score `complete` 2 or lower when, at
either end, the effect runs off the edges of its cells on that sheet (it outgrows its declared largest reach), breaks
into pieces that no longer read as the effect, or looks the same as at the default, and when a take on the `--takes`
sheet does any of those first two: a game gets those takes from `vary`.

**Ghost layers.** Render the end of the effect, and a little past it, in the flat themes on a light background.
For a `once` or `transition` effect of `duration` D, use `--from` 0.6 × D and `--to` D + 0.2. For a looping or
sustained effect, take the two times from the first line `render` prints ("calls stop() at S s and runs to E s")
and use `--from` S - 0.1 and `--to` E + 0.3.

```
node tools/render.mjs <id> --theme toon --bg light --from <A> --to <B>
node tools/render.mjs <id> --theme pixel --bg light --from <A> --to <B>
```

Look for anything still drawn after the effect should be gone, and for a layer that fades by transparency and so
shows as a flat grey or beige patch in toon, or a checkerboard in pixel, instead of shrinking or wiping away. The
core already turns most of a particle's or ribbon's fade into shrinking in these themes; shapes and a layer's
constant `alpha` are not converted, so a ghost is usually a ring, disc or dome. A ghost you can plainly see is a
2 or lower for `style`, and for `timing` too when it lingers past the end.

**Other styles and elements.** Games play effects in styles nobody named: a mix of two, one made from a colour, or
generated style number `n` (`core/mix.ts`). Render a mix and a few generated styles, a soft and a flat one at
least, and for an elemental effect a generated element:

```
node tools/render.mjs <id> --mix neon~toon@0.5
node tools/render.mjs <id> --theme-seed 3 --bg light
node tools/render.mjs <id> --element-seed 5
```

An effect that reads in the named themes but breaks in a generated one (a blob, an invisible body, a ghost)
assumes a named one: report it as a defect, and look in the source for a branch on a theme's id or on a
setting only the named themes have.

**Text.** For an effect that draws text (`needs` includes `text`), render a long number and a wide script, and
check that the text stays inside its cells and reads:

```
node tools/render.mjs <id> --text 1234567
node tools/render.mjs <id> --text 暴击
```

**On its path.** For an effect with a body that travels or stays at a point, play it with `--style '{"wind":40}'`,
`--style '{"lift":30}'` and `--element fire`: the body, its trail and its landing must stay together. Long-lived
particles that carry the body drift off with the wind: report it as a defect (the body belongs in a shape, ribbon or
trail that rides the path, `docs/AUTHORING.md`).

## 3. Automatic rejection

Reject, whatever the scores, when any of these is true:

- The gate does not pass (`node tools/check.mjs <id> --verify`), or the file changed after the gate record was
  written.
- The effect does not match its own `title` and `use`.
- It is a variation of an existing effect.
- Any row of the matrix is empty, or unreadable, for most of the effect's life.
- A whole-screen flash that is not brief, or strobing, or a saturated red full-screen flash.
- Scaffold or filler in the header (search phrases that nobody would type, a `use` that says nothing).
- `customisable` is 2 or lower: a drawn layer with no name, a recolour that leaves most of the effect unchanged, or
  fewer parameters than the rule asks.

## 4. Record the verdict

```
node tools/review.mjs verdict <id> --by <your name> --approve \
  --scores reads=4,timing=4,style=3,distinct=5,complete=4,customisable=4 \
  --notes "Recolours cleanly, every part can go. What works, and what is weakest, in a sentence or two."

node tools/review.mjs verdict <id> --by <your name> --reject \
  --scores reads=4,timing=4,style=3,distinct=4,complete=4,customisable=2 \
  --notes "The dome's body is painted 'light' and stays white in every recolour. Exactly what to fix: which part, which row, which moment, what it should look like instead."
```

The tool refuses an approval with any score under 3, refuses the author as reviewer, and refuses any verdict when
the source changed since the review was requested. A rejection must tell the author what to change, concretely
enough to act on without asking you.

Your verdict becomes the top of `registry/review/<id>.json`. A verdict already there, from you or another
reviewer, is not lost: it moves into the record's `history`. This prints every verdict, oldest first:

```
node tools/review.mjs log <id>
```

## 5. Report

Give the verdict, the six scores, the neighbours you
compared it with, and one sentence per score saying what you saw. If you think a gate check is wrong, or the rubric missed something that mattered, say so.
