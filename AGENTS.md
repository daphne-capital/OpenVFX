# OpenVFX: rules for agents

OpenVFX is a library of ready-made game visual effects. One effect is one small TypeScript file over a shared
core; the same file draws in every art style and every host. Read this page before changing anything, then
[HANDOFF.md](HANDOFF.md): what exists today, what is verified and what is open. This page is the one rulebook for
every agent here; `CLAUDE.md` only loads it. The project owner's latest instructions govern: where they differ from
this page, follow the owner.

## What are you here to do?

| Task | Read | You may change |
| --- | --- | --- |
| Use effects in a game | `registry/llms.txt` (run `npm install` first; also at https://openvfx.ai/llms.txt) | Your game. Nothing here. |
| Test a game's effects | `docs/TESTING.md` | Your game. Nothing here. |
| Make a new effect | `.agents/skills/openvfx-author/SKILL.md`, then `docs/AUTHORING.md` | One effect file, its own new shape file, its two records, its queue item |
| Judge someone's effect | `.agents/skills/openvfx-critic/SKILL.md` | `registry/review/<id>.json`, through `tools/review.mjs` only |
| Work on openvfx.ai | Site build instructions in the private website repository | Site UI, templates, metadata, build and site tests. These need no contract proposal or owner approval. Keep website source out of the public library repository. |
| Maintain the library | `docs/ARCHITECTURE.md` | Proceed independently unless the change breaks the shared core contract or weakens a required core check. See [Changing the contract](#changing-the-contract). |

## Hard rules

1. **One effect, one file, one branch.** Take an item with `node tools/queue.mjs claim <id>` and work in your own
   worktree on the branch `effect/<id>`. Never touch another effect or an item someone else holds.
2. **Look at what you made.** Render the contact sheet and open its small `.look.jpg` copy, at least three rounds,
   before the gate (rule 12).
3. **The gate decides, not you.** `node tools/check.mjs <id>` must pass. Do not weaken a check, edit a record by
   hand, or tune an effect to slip under a number. A check you believe is wrong is reported, not worked around.
4. **You never approve your own work.** A different, fresh agent or a person judges it with the critic skill.
5. **The contract is frozen for authors.** `core/`, `render/`, `hosts/`, `themes/`, `elements/`, `events/`,
   `shapes/basic.ts`, `shapes/screen.ts`, `shapes/warp.ts` and `tools/` are not yours to edit. If an effect cannot be
   expressed, say so in your report.
6. **Generated files are never edited or committed:** `effects/index.ts`, `registry/index.json`,
   `registry/runtime.json`, `registry/coverage.json`, `registry/llms.txt`, `registry/effects/`. `npm install`
   and `node tools/registry.mjs` write them. The plain JavaScript is generated too: `registry/js/`
   (`node tools/plain.mjs`) and everything under `dist/`. TypeScript is the only source.
7. **Original work only.** Do not copy code, shaders, art or descriptions from other effect libraries, shader
   sites or games. No brand, game or character names.
8. **Nothing private, nothing local.** No credentials, no machine paths or user names, nothing from a private
   repository, in any file or commit.
9. **Tools stay invisible.** Browsers run headless. Nothing you run may open a window or take the keyboard or
   mouse.
10. **Say what happened.** Report the commands you ran and what they printed. A failed or skipped step is
    reported as failed or skipped.
11. **Commit work when it lands.** The owner's standing rule, set on 14 December 2026 ("yes commit when land",
    then "put that a rule"). When your effect passes the gate and you have requested its review, commit it on its
    `effect/<id>` branch straight away, and commit again after each later change that passes: finished work is
    never left only in a working tree, because other agents can only build on what is committed. Commit only your
    own paths (your effect file, your new shape file, its gate and review records, its queue item), never another
    agent's files and never a generated file (rule 6). In a working tree shared with other windows, their
    unfinished files stay out of your commit, and a checkpoint others must branch from says plainly what in it is
    still unfinished. Do not push until the owner says so.
12. **Work light, so many agents can run at once.** Open the small `.look.jpg` copy of a sheet, never the PNG; open
    at most 8 pictures per effect; build one effect per agent session; keep what you print short. See
    [Standing rule: work light](#standing-rule-work-light-so-many-agents-can-run-at-once).

## Standing rule: every effect is fully customisable

Set by the owner on 14 December 2026, for every effect we have and every future one: effects must be "fully
customisable in terms of color, size, combination of colors, intensity etc, everything and anything".

1. **Options every effect takes.** A game changes any effect's colour, art style, size and place, strength and
   time, forces, sound, camera feel and light without editing it, and gets a callback when it ends: `Styling` in
   `core/types.ts`, for one play, one game event or the whole game, with the richer values in `core/options.ts`
   (its own pictures, colour stops, `blend`, a `floor`, a `clip` area, its own audio). It can ask for a different
   take by number (`vary`: every declared parameter moved inside its range, the same for the same number), restyle a
   play while it runs (`handle.style`), chain plays (`fx.sequence`, `fx.compose`), give several effects one name
   (`combos` in the player's options), and play it in any style or element: mixed from two (`mixThemes`,
   `mixElements`), made from another or from a colour (`makeTheme`, `makeElement`), generated by number
   (`themeFrom`, `elementFrom`), or look number `n` of everything installed (`permute`), all in `core/mix.ts`. An
   effect file must never defeat them: no fixed colours, sizes, forces or timings that ignore them, no `p.rgb` set
   to a colour of the effect's own (darkening or greying the colour the core put there is fine: the game's colours
   still reach it) and no `p.x` or `p.y` written in an `each` callback (after it the core puts back only the game's
   blend and its floor), no look that depends on module-level state, no branch on a theme's or element's id (read the look's own
   numbers: `solid`, `edge`, `theme.pixel`, `theme.fps`). A colour or a list of colours reaches only the roles
   `primary`, `secondary`, `accent` and `core` (laid on the ones the effect paints), so anything a game would expect
   to recolour is painted with those, with at least three of them on a real share of the effect; `light`, `dark` and
   `ink` are for small highlights, shadow and outlines. An effect asks `fx.recoloured()` rather than guessing whether
   it was recoloured. The core adds the game's wind and lift to every particle layer, so what must stay on a path
   or at a point is a shape, a ribbon or a trail. A sim that makes things fall multiplies its gravity by
   `io.gravity` and adds `io.wind` to its x acceleration; never fake a fall with a sprite's `dir` and `speed`.
2. **Named parts.** Every drawn layer has a `name`, so a game can recolour, retone, resize, fade, dim, thin out,
   delay, speed up, move, turn, stretch, re-blend, redraw with another mark or its own picture, or switch off any
   part.
3. **Its own parameters.** Every number a game might want different is a declared parameter with a range that
   keeps the effect looking right at every point, in any mix with the others: a take by number picks all of them at
   once. At least six (four for a whole-screen effect), at most 24, each visibly changing the effect. At both ends of
   a range every named part still draws; a range starting at 0 may switch a part off only there, and its
   description then says what 0 does ("0 for none").
4. **Named variants.** At least three ready-made restyles under `variants` (such as `toxic`, `mini`, `slow`), each
   built only from the options, the effect's own parameters and its named parts, with an `about` sentence. A game
   can stack them (`variant: ['toxic', 'mini']`).
5. **Enforced.** The gate checks it for every effect and a reviewer scores it. An effect that fails is not
   accepted, and neither is a change that makes any effect less customisable.
6. **A gap is a defect.** When a game cannot change something about an effect, fix it: an option in the core if
   it makes sense for every effect (see [Changing the contract](#changing-the-contract)), otherwise a parameter or a named part in that effect.

`shake`, `zoom` and `hitstop` are three separate options: `shake` scales the camera shake only.

The gate's checks for it: `parts-named` (every drawn layer has a name), `params-enough` (at least six parameters,
four for whole-screen effects), `param-works` (each parameter visibly changes the effect), `param-reach` (the effect
stays inside `extentMax` with its parameters at their largest), `style-kept` (a recolour changes most of what is
drawn, each part can be switched off, and opacity, scale and speed hold), `tone-kept` (`hue` and `saturation` move
its colours), `forces-kept` (`gravity: 0` changes an effect whose particles fall), `play-equals-game` (a theme or
reduced motion asked for one play draws what a whole game in it draws), `variants-enough` (at least three),
`variant-valid` (a variant uses only the effect's own parameters in range, its named parts and the sounds it makes),
`variant-works` (each variant draws differently from the plain effect and from the others, ends empty and stays
within its reach), `variants-stack` (every two variants stacked build and draw), `restyle-live` (restyled while it
plays, it draws what a play started with that style draws), `blend-kept`, `parts-placed`, `pictures-kept`,
`clip-kept` and `floor-kept` (a blend, a part's options, the game's pictures, a clip area and a floor reach what
they should), `vary-holds` (takes by number build, stay in bounds, end, repeat exactly and mostly differ from the
plain play), `parts-at-ends` (at both ends of each range every named part still draws; only a range starting at 0
may switch one off there, and its description says what 0 does), `colours-all-seen` (each colour of a list is seen,
over dark and over light), `recolour-everywhere` (a recolour leaves none of the theme's own colour behind, over
light too) and `combo-holds` (in a combo with another effect, together and as a chain, the shared style
reaches it, the combo ends by itself, and stop and kill end it). `defineEffect` itself refuses more than 24
parameters, more than 12 variants, a variant name that is not lowerCamelCase, an `about` under 8 characters and a
variant that names another variant. The critic judges it too: `customisable` is the sixth score `tools/review.mjs`
records, and an effect under 3 on it is rejected (`.agents/skills/openvfx-critic/SKILL.md`).
[docs/AUTHORING.md](docs/AUTHORING.md) says how to build an effect that passes.

One more check is a note, not a failure: `shape-portable` (every shape the effect draws with converts to valid WGSL,
so a WebGPU renderer can draw it). It fails nothing until the owner decides; [docs/PORTABILITY.md](docs/PORTABILITY.md)
names the line that makes it fail.

## Standing rule: work light, so many agents can run at once

Set by the owner on 16 December 2026, when 50 agents building effects at once used more upload than the network
could carry. The owner's words: "make it more efficient", and "i want more parallism not cutting down agents". So
the answer is lighter agents, never fewer of them.

Why it matters: everything an agent has opened stays in its conversation and is sent again with every later step
it takes. One full-size sheet opened early is uploaded again on each of the next hundred steps, so what an agent
costs grows with what it has opened times how long it runs. Pictures are most of it.

1. **Open the copy, not the PNG.** Every sheet `tools/render.mjs`, `tools/look.mjs` and `tools/review.mjs` write
   gets a small copy beside it, `<same name>.look.jpg`, at most 1568 pixels on its longest side (a viewer scales
   anything larger down before looking, so the copy loses nothing you would see). `render` prints its path on the
   last line. Open that file. The PNG stays for tools and for people.
2. **At most 8 pictures per effect,** counting every sheet you open, including the critic's. Round one is the
   matrix. Later rounds look at what the last round showed was wrong: one theme over one time window (`--theme`,
   `--bg`, `--from`, `--to`), a few frames, small cells. Open a picture once; you can still see it afterwards.
3. **One effect per agent session.** When your effect is committed and recorded, report and stop; a fresh agent
   takes the next one. An agent that goes on to a second effect carries every picture of the first into it.
4. **Print little.** Read the part of a file you need (`head`, `tail`, `grep`, a line range), not the whole file
   again. Do not print long logs: the gate already prints only its summary, failures and warnings, and its full
   report is in `.preview/check/<id>.json` when you need one check's detail. Do not re-read a document that is
   already in your conversation.
5. **More agents are welcome.** Running many agents side by side is how the owner wants the catalogue built. The
   limit is the work each one does, so keep each one light rather than running fewer.

## Repositories and the live site

Set by the owner on 14 December 2026.

- **One live site only** at `https://openvfx.ai/`. Use the private website build for deployments. Keep GitHub
  Pages disabled and do not create a `gh-pages` branch or a `github.io` mirror.
- **Legacy redirect:** `https://openvfx.antgames.ai/` permanently redirects (`301`, keeping path and query) to
  `https://openvfx.ai/`.
- **Code repository:** `https://github.com/open-era/OpenVFX`, its homepage set to `https://openvfx.ai`.
- **Website source** goes only to the separate private website repository; this public repository holds the
  open-source library. A website release does not need a public push. Private server deploy instructions and
  scripts stay in `.local/site-handoff/`, which is never committed.

## Commands

```
npm install                               # dependencies, then generates effects/index.ts and the registry
node tools/queue.mjs next                 # what to make next
node tools/new.mjs <id>                   # start an effect file that already renders
node tools/render.mjs <id> --matrix       # contact sheet: every named style over time (prints the PNG, then its .look.jpg copy to open)
node tools/render.mjs <id> --theme-seed 7 # in a generated style; also --mix neon~toon@0.5, --element-seed 7, --text
node tools/permute.mjs                    # contact sheets of mixed and generated styles, elements and looks
node tools/check.mjs <id>                 # the gate, one effect; --all for every effect
node tools/review.mjs request|verdict|status|log|verify
node tools/bake.mjs <id>                  # sprite sheet and timing for engines that cannot run the code
node tools/video.mjs <timeline.json> --out clip.webm   # a timeline of effects as a video file (docs/VIDEO.md)
node tools/portable.mjs [<id> | --branches]            # do the shapes convert to WGSL, for a WebGPU renderer (docs/PORTABILITY.md)
node tools/warm-check.mjs [--accept]                   # the shader warm-up: the first-play stall, before and after (docs/WARM-UP.md)
node tools/plain.mjs [--verify]                        # the plain JavaScript mirror that `vfx.mjs add --js` installs (docs/PLAIN-JS.md)
node tools/prebuilt.mjs [--verify]                     # the files a page loads with a script tag, and their sizes (docs/PLAIN-JS.md)
node tools/site.mjs                       # the gallery and the published registry, into dist/site
npm test                                  # unit tests and the tests that prove the gate rejects bad effects
npx tsc --noEmit -p tsconfig.json         # types
```

Needs Node 22.18 or newer and Chrome or Edge installed (set `OPENVFX_BROWSER` to point at another Chromium
browser; set `OPENVFX_SOFTWARE=1` on a machine with no GPU).

## Layout

| Path | What it holds |
| --- | --- |
| `core/` | The contract (`types.ts`), the layer compiler, the player. No DOM, no WebGL. |
| `render/gl2/`, `render/three/` | The two renderers. They only draw the frame data the core produces. |
| `hosts/` | One file per kind of game: own canvas, Canvas 2D, three.js, overlays for other engines, OpenGames, sound, and `probe` for a game's own tests. |
| `effects/<category>/<name>.ts` | The effects. |
| `shapes/` | Small fragment-shader shapes effects draw with. |
| `themes/`, `elements/`, `events/` | Art styles, elemental recolours, and the game-event vocabulary with its bindings. |
| `tools/` | Render, gate, review, queue, registry, sprite sheets, site. |
| `registry/gate/`, `registry/review/` | One record per effect: that it passed the gate, and who approved it. |
| `queue/` | Effects waiting to be made, one file each. |
| `catalog/` | The idea bank: 53,568 effect briefs in 837 domains. Not the library; a source of ideas. `node tools/catalog.mjs verify` checks it. |

## Changing the contract

Agents can maintain the library without an owner request, proposal or approval. This includes compatible
changes inside `core/`, renderers, hosts, themes, elements, events, shared shapes, tools, tests, docs and packaging.

Only the following changes require a proposal and explicit owner approval.

- Breaking the shared core API or behaviour that existing effects, games or hosts rely on.
- Weakening or bypassing a required check that protects that contract or the effect gate.

For either change, open a `Contract: <what>` issue describing the need, the smallest change, its impact and a
test. Wait for the owner's approval before making that change. Continue independent work in the meantime.
Effect authors still follow rules 1 to 5. Rules 6 to 12 still apply to everyone, including the separate permission to push.
