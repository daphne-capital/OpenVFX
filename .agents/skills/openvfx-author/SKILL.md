---
name: openvfx-author
description: Build one new OpenVFX game visual effect from a queue item, from claim to review request. Use when asked to add, write or author an effect in the OpenVFX repository. Covers the render-look-fix loop, the gate, and handing the effect to a separate critic.
license: Zlib
---

# Author one OpenVFX effect

You make ONE effect: one file, `effects/<category>/<name>.ts`, plus a shape file under `shapes/` only if you
need a new shader shape. You change nothing else. The contract, the layer kinds and the craft rules are in
`docs/AUTHORING.md`; read it fully before writing. This page is the procedure.

## 1. Take an item

If `tools/work.mjs next` already gave you a job, keep the slot and branch it printed. Skip the standalone
claim below. Use the brief's instructions for the paths you may change. For a fix, start with the existing file.

For a standalone queue item, use your assigned slot.

```
node tools/queue.mjs next                 # the first open items
node tools/queue.mjs show <id>            # the brief
node tools/queue.mjs claim <id>           # creates the branch effect/<id>; fails if someone has it
node tools/slot.mjs open <slot> <id>
```

Work only in your isolated worktree. If the claim fails, pick another item; never work on an item someone else holds.
Put every scratch file (notes, test scripts, temporary JSON) in `.work/<id>/` inside it, nowhere else.

## 2. Start from a file that already renders

```
node tools/new.mjs <id>                   # writes effects/<category>/<name>.ts with the queue item's header
node tools/render.mjs <id> --matrix       # prints the PNG contact sheet, then its small .look.jpg copy
```

Open the `.look.jpg` copy, never the PNG, and at most 8 pictures for the whole effect. Read two finished effects close to yours before changing the body.

Before writing a layer, check [Compose shared blocks](../../../docs/AUTHORING.md#compose-shared-blocks).
Use a block for a familiar motion, with a prefix and your parameters. Keep the signature silhouette custom.
Import from `blocks/` without editing it.

## 3. The loop: render, look, fix the worst thing

Do this at least three times, and keep going while anything still looks wrong:

1. `node tools/render.mjs <id> --matrix` and **open its `.look.jpg` copy**. After the first round, render only what
   the last round showed was wrong (one theme, one time window, a few frames) rather than the whole matrix again.
2. Name the single worst thing in it. Typical ones: it is one layer and looks cheap; it pops at the end; it is
   invisible on the light rows; the toon or pixel row is a blob; the particles are too small to read; it looks
   like the effect listed in the brief's `differsFrom`; the reduced-motion row is empty or still busy; it leaves a
   grey or beige patch in toon, or a checkerboard in pixel, as it ends; it overflows its frame at a parameter's
   largest value.
3. Fix that one thing. Render again.

A close look at one row (8 frames of 320 px):

```
node tools/render.mjs <id> --theme toon --bg mid
```

Other looks: `--seed 5`, `--intensity 2`, `--param <name>=max` (repeatable; a number in the range, `min` or `max`),
`--from 0.1 --to 0.3` (frames spread over that window), `--squash 0.45`, `--reduced`, `--scene`, `--cell 96`, and
for an effect that draws text `--text 1234567` and `--text 暴击` (a long number and a wide script must fit and read).
Each set of options is saved under its own name. `docs/AUTHORING.md` lists them, and under "What makes an effect
good" gives the commands that show a ghost and a parameter at its ends: run both before the gate. If the idea is
motion itself, write `reduced(fx)`.

The named themes are not the only ones a game plays it in: games mix two styles, make one from a colour, and
play generated styles and elements by number (`core/mix.ts`). Never assume a named one, and never branch on a
theme's or element's id: branch on the look's own numbers (`fx.look.solid > 0` for a flat style, `fx.look.edge >
0.2` for a soft one, `fx.look.theme.pixel > 0` for art pixels, `fx.look.theme.fps > 0` for stepped time). Mixed and
generated styles are always clearly soft (edge over 0.2, solid 0) or clearly flat (edge 0.2 or less, solid over 0),
but a flat one may be smooth and a soft one may have an outline. Look at it in some of them before the gate:

```
node tools/render.mjs <id> --mix neon~toon@0.5
node tools/render.mjs <id> --theme-seed 3 --bg light     # and a few other numbers: a soft and a flat style at least
node tools/render.mjs <id> --element-seed 5              # an elemental effect, in a generated element
node tools/render.mjs <id> --matrix --elements all       # every named element
```

You must look at the picture. An effect whose author never opened a sheet is rejected at review, and it shows.

## 4. Make it fully customisable

Required for every effect: a game can change anything about it. Read
"Every effect is fully customisable" in `docs/AUTHORING.md`, then check each point:

- Every drawn layer has a `name`: lowerCamelCase, a word for what the player sees, shared by layers that make one
  thing, three to eight parts in all.
- The body is painted with `core`, `primary`, `secondary` and `accent` (`good`, `bad` or `gold` where that is
  the meaning). `dark` only for real smoke, `light` only for paper-white highlights, `ink` only for outlines, and
  no colour written into a shader. Every layer's `color` is a role or a gradient of roles, never a colour function
  built from fixed colours or `fx.look.rgb`: a game's per-part colours cannot reach those.
- A real share of the effect is painted with at least three of `primary`, `secondary`, `accent` and `core`: a
  game's list of colours is laid in turn on the roles you paint, so a list of three shows three only then
  (`colours-all-seen`). Something drawn in a fixed tone unless recoloured asks `fx.recoloured()`; never guess it.
  `fx.recoloured('<part>', true)` is true only for colours given to that part itself: check a part recoloured alone and
  on top of a recolour of the whole effect.
- Anything a game would expect to change colour is painted with `primary`, `secondary`, `accent` or `core` on every
  backdrop: a game's colour or list never reaches `light` or `dark` (only an exact role object does), so those are
  for small highlights, ink and shadow. Check a one-colour recolour (`--style '{"colors":"#ff2020"}'`) on dark and
  on light (`--bg light`) in every theme.
- At least six parameters (four for a whole-screen effect): how many, how big, how fast or how long, and the
  shape of each main part. Defaults keep your look; both ends of every range look right, and so does any mix: a
  game's take by number (`vary: 7`) moves every parameter at once inside its range. `extentMax` is set when a
  parameter grows the effect, and holds with every such parameter at its largest together. At both ends every
  named part still draws; only a range starting at 0 may switch a part off there, and its `about` then says what 0
  does ("0 for none").
- At least three `variants` (at most 12), lowerCamelCase names a game would ask for (`toxic`, `mini`, `slow`), each
  with a one-sentence `about`. Build each only from the options every effect takes, your own parameters inside
  their ranges, your named parts and the sounds the effect makes. Each must look clearly different from the plain
  effect and from the others, and stay within its reach (`extentMax` times its own `scale`, `stretch` and
  `intensity`).
- Nothing falls by itself: sprites fall through `gravity` (the core applies the game's `gravity` and `wind`), and
  a `fx.sim` multiplies its gravity by `io.gravity` and adds `io.wind` to its x acceleration. Never fake a fall or
  a rise with `dir` and `speed`: give sprites real `gravity`, negative for something buoyant.
- What must stay on a path or at a point (a projectile's head, a core, a marker, anything a signal or a sound is
  timed to) is a shape, a ribbon or a trail that rides the path, never long-lived particles: the core adds the game's
  `wind` and `lift` and an element's lift to every particle layer. Particles are for what may be blown about.
- Nothing fixed that an option should change: no fixed colour, size, count, time or force. `shake`, `zoom` and
  `hitstop` are separate options the core applies to `fx.feel`; nothing to write for them.
- Nothing that defeats the newer options: an `each` callback never sets `p.rgb` to a colour of its own (the core has
  set it from the game's colours and does not put it back; darkening or greying what is there is fine, as the
  blast's soot does) and never moves particles by writing `p.x` or `p.y` (what it writes replaces the game's
  gravity, wind and floor bounce). After `each`, the core puts back only the game's `blend` in `p.glow` and holds
  at a `floor` a particle that started above it; anything else `each` writes stands. A layer's look comes only
  from `fx`, the parameters, the age and the seed, never from module-level state: a restyle while the play runs
  builds the layers again from the same age.
- A variant may use the newer options too: colour stops, `blend`, and a part's tone, timing, place, turn, stretch
  and blend. Leave `floor`, `clip`, pictures and audio files to the game.

Then look at it restyled, and open every sheet:

```
node tools/registry.mjs                                                           # so info reads your file
node tools/vfx.mjs info <id>                                                      # parts, parameters, variants
node tools/render.mjs <id> --style '{"colors":"#3cf0ff"}'
node tools/render.mjs <id> --style '{"colors":["#ff2d95","#7a00ff","#fff36b"]}'
node tools/render.mjs <id> --style '{"parts":{"<part>":{"off":true}}}'            # once for each part
node tools/render.mjs <id> --style '{"scale":2,"speed":0.5}' --extent <2 x extent>
node tools/render.mjs <id> --style '{"variant":"<name>"}'                         # once for each variant
node tools/render.mjs <id> --style '{"variant":["<name>","<other>"]}'             # two variants stacked
node tools/render.mjs <id> --style '{"parts":{"<part>":{"delay":0.2,"offset":[0.5,0],"hue":90}}}'   # a part retimed, moved, toned
node tools/render.mjs <id> --style '{"colors":"#3a0066","blend":"multiply"}' --bg light   # darkening a bright scene
node tools/render.mjs <id> --style '{"theme":"pixel","hue":120}'                   # another art style, turned hue
node tools/render.mjs <id> --style '{"gravity":0}'                                # nothing should fall
node tools/render.mjs <id> --param <name>=min                                     # once for each parameter
node tools/render.mjs <id> --param <name>=max --extent <extentMax>
node tools/render.mjs <id> --style '{"vary":7}'                                   # a take by number
node tools/render.mjs <id> --takes 12                                             # 12 takes side by side
node tools/render.mjs <id> --style '{"wind":40}'                                  # the body, its trail and its
node tools/render.mjs <id> --style '{"lift":30}'                                  #   landing stay together in all
node tools/render.mjs <id> --element fire                                         #   three
```

A recolour that leaves part of the effect in the theme's colours, a part whose removal breaks the rest, or a
parameter you cannot see working is a defect: fix it here. So is a take on the `--takes` sheet that no longer reads
as the effect: narrow the ranges that put it there. The gate's `parts-named`, `params-enough`, `param-works`,
`style-kept`, `tone-kept`, `forces-kept`, `play-equals-game`, `variants-enough`, `variant-valid`, `variant-works`,
`variants-stack`, `restyle-live`, `blend-kept`, `parts-placed`, `pictures-kept`, `clip-kept`, `floor-kept`,
`vary-holds`, `combo-holds`, `parts-at-ends`, `colours-all-seen` and `recolour-everywhere` checks fail an effect
that is not customisable, and the critic scores it. `defineEffect` itself refuses more than 24 parameters, more
than 12 variants, a variant name that is not lowerCamelCase, an `about` under 8 characters and a variant that names
another variant.

## 5. The gate

```
node tools/check.mjs <id>
```

Fix every FAIL. Read every `warn` and either fix it or be ready to say why it does not apply. Do not tune the
effect to squeak past a number; if a check fails on an effect that honestly looks right, stop and report it.
The word `REPLACE` anywhere in your file fails the gate: replace all scaffold text with real content.

Never edit `core/`, `render/`, `hosts/`, `tools/`, `themes/`, `elements/`, `events/`, another effect, or a
shape file you did not create. If the contract cannot express your effect, report that instead of working
around it.

## 6. Hand it to a critic. You may not judge your own effect.

```
node tools/review.mjs request <id> --author <your agent name>
```

Once the gate passes and review is requested, commit your own paths by name on the assigned branch.
For a standalone queue claim, also run `git rm --quiet queue/<category>/<name>.json` if that item exists.

```
git add effects/<category>/<name>.ts registry/gate/<id>.json registry/review/<id>.json   # and shapes/<name>.ts if new
git commit -m "Add <id>: <title>"
```

Never commit another agent's files or a generated file (`effects/index.ts`, `registry/index.json`,
`registry/runtime.json`, `registry/coverage.json`, `registry/llms.txt`, `registry/llms-full.txt`, `registry/effects/`, `registry/k/`). Do not push: pushing
waits for the owner's word.

For a job from `tools/work.mjs`, finish the checks below and run the printed `done` command from the target
checkout. Another worker takes the review job. Leave the queue files alone.

For a standalone claim, have a fresh agent that has seen none of your work review the effect. Give it only this:

```
You are the critic for one OpenVFX effect. Read .agents/skills/openvfx-critic/SKILL.md and follow it exactly.
Effect: <id>. Your name for the record: <a name that is not the author's>.
```

If your harness cannot start another agent, stop here and report that the effect is waiting for review.

- **Approved:** go to step 7.
- **Rejected:** read the notes, fix what they name, and go back to step 3. Any edit voids the gate record and
  the review, so run the gate and request review again, from a fresh critic, and commit again once it passes.

## 7. Deliver

Your change contains exactly:

- `effects/<category>/<name>.ts` (and your new `shapes/<name>.ts`, if any)
- `registry/gate/<id>.json` and `registry/review/<id>.json`
- for a standalone queue claim, the deletion of the claimed item
- for an assigned job, any other records explicitly required in the brief

Keep these changes on the assigned branch. A standalone queue claim uses `effect/<id>`.
Not pushed. Before you report: `npx tsc --noEmit -p tsconfig.json`, `node tools/check.mjs <id>`, and
`node tools/review.mjs status <id>` must all be clean. Report the three command results, the rounds of the loop
you did and what you fixed in each, the scores and notes from the critic, and anything about the contract or
the gate that got in your way.
