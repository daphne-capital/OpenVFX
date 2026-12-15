# OpenVFX: rules for agents

OpenVFX is a library of ready-made game visual effects. One effect is one small TypeScript file over a shared
core; the same file draws in every art style and every host. This page is the one rulebook for every agent here
(`CLAUDE.md` only loads it). Read it, then [HANDOFF.md](HANDOFF.md) for what exists and what is open. The owner's
latest instructions govern where they differ from this page.

## What are you here to do?

| Task | Read | You may change |
| --- | --- | --- |
| Use effects in a game | `registry/llms.txt` (after `npm install`; also https://openvfx.ai/llms.txt) | Your game. Nothing here. |
| Test a game's effects | `docs/TESTING.md` | Your game. Nothing here. |
| Make a new effect | `.agents/skills/openvfx-author/SKILL.md`, then `docs/AUTHORING.md` | One effect file, its own new shape file, its two records, its queue item |
| Judge someone's effect | `.agents/skills/openvfx-critic/SKILL.md` | `registry/review/<id>.json`, through `tools/review.mjs` only |
| Work on openvfx.ai | The private website repository (see below) | Site code there, never here |
| Maintain the library | `docs/ARCHITECTURE.md` | Anything, within [Changing the contract](#changing-the-contract) |

## Hard rules

1. **One effect, one file, one branch.** Claim with `node tools/queue.mjs claim <id>`, work in your own worktree on
   `effect/<id>`. Never touch another effect or an item someone else holds.
2. **Look at what you made.** At least three render, look, fix rounds before the gate, opening the `.look.jpg`
   copy (rule 12).
3. **The gate decides, not you.** `node tools/check.mjs <id>` must pass. Never weaken a check, edit a record by
   hand or tune an effect to slip under a number. Report a check you believe is wrong.
4. **You never approve your own work.** A fresh agent or a person judges it with the critic skill.
5. **The contract is frozen for authors.** `core/`, `render/`, `hosts/`, `themes/`, `elements/`, `events/`,
   `shapes/basic.ts`, `shapes/screen.ts`, `shapes/warp.ts` and `tools/` are not yours. Report what cannot be
   expressed.
6. **Never edit or commit generated files:** `effects/index.ts`, `registry/index.json`, `registry/runtime.json`,
   `registry/coverage.json`, `registry/llms.txt`, `registry/effects/`, `registry/js/`, `dist/`. TypeScript is the
   only source.
7. **Original work only.** No code, shaders, art or text copied from other libraries, shader sites or games. No
   brand, game or character names.
8. **Nothing private, nothing local.** No credentials, machine paths, user names or private-repository content in
   any file or commit.
9. **Tools stay invisible.** Browsers run headless; nothing may open a window or take the keyboard or mouse.
10. **Say what happened.** Report the commands you ran and what they printed; a failed or skipped step is reported
    as such.
11. **Commit work when it lands** (owner, 14 Dec 2026). Once the gate passes and review is requested, commit on
    `effect/<id>`, and again after each later passing change. Commit only your own paths, never another agent's
    files or a generated file. Do not push until the owner says so.
12. **Work light, so many agents can run at once** (owner, 16 Dec 2026: "i want more parallism not cutting down
    agents"). Everything an agent opens is re-sent with every later step, so:
    - open the small `<sheet>.look.jpg` copy that `render`, `look` and `review` print, never the PNG;
    - at most 8 pictures per effect: the matrix first, then only what was wrong (`--theme`, `--bg`, `--from`, `--to`);
    - one effect per agent session: when it is committed and recorded, report and stop;
    - print little: read line ranges, not whole files; the gate's full report is `.preview/check/<id>.json`.
13. **Keep your files in your folder** (owner, 16 Dec 2026). Never create temporary folders, scratch exports, trial
    runs, or per-effect worktrees directly in the parent folder beside `OpenVFX` or at the repository root. Everything
    outside the repository goes in the single dedicated working folder `../OpenVFX-work/` (or `OPENVFX_WORK`); see
    [Where files go](#where-files-go).
14. **Reuse agent slots and clean up after merge** (owner, 16 Dec 2026). Never make a separate git worktree per
    effect: reuse one slot per concurrent agent under `../OpenVFX-work/slots/slot-<n>`. After branches are merged into
    `main`, delete the merged local branches, prune obsolete worktrees, and delete temporary scratch folders once
    verified as junk.

## Where files go

| What | Where |
| --- | --- |
| Your deliverables | Only the paths your task in the table above allows |
| Per-task scratch inside a worktree: notes, test scripts, temporary JSON, downloads, logs | `.work/<your id>/` (the effect id, or a short task name), never anywhere else in the repo |
| Tool output: sheets, gate reports, videos | `.preview/` (the tools choose the path) |
| Reusable agent git worktrees (one slot per concurrent agent) | `../OpenVFX-work/slots/slot-<n>` (or `$OPENVFX_WORK/slots/`) |
| Outside-repo temp files: static exports, staging, merge scripts, dry runs | `../OpenVFX-work/scratch/` (delete when finished) |
| A/B benchmarks, game trials, verification runs | `../OpenVFX-work/trials/` |
| Coordination for a swarm of agents (claims, briefs, ledgers, queues) | `../OpenVFX-work/swarm/` (never inside the repository) |
| Preserved research or study archives | `../OpenVFX-work/archive/` |

`.work/` and `.preview/` are ignored by git and local to each worktree. Never create files at the repository
root, beside source files, or directly in the parent folder beside `OpenVFX` (no `OpenVFX-*` or `VFX-*` clutter
outside `../OpenVFX-work/`). Delete `.work/<your id>/` and temporary folders under `../OpenVFX-work/scratch/` once
your work is committed and merged, unless your report points to something in them.

## Every effect is fully customisable

Owner's standing rule, 14 Dec 2026: effects must be "fully customisable in terms of color, size, combination of
colors, intensity etc, everything and anything". A game changes any effect without editing it, through the
options every effect takes (`Styling` in `core/types.ts`, `core/options.ts`, `core/mix.ts`). So every effect:

1. never defeats those options: no fixed colours, sizes, forces or timings; colour only through the roles
   `primary`, `secondary`, `accent`, `core` (three of them on a real share of the effect); falls with `io.gravity`
   and `io.wind`; no branch on a theme's or element's id;
2. names every drawn layer;
3. declares 6 to 24 parameters (4 for a whole-screen effect), each visibly working across its whole range;
4. has at least three named variants built only from options, parameters and parts.

The gate enforces it and the critic scores it (`customisable`, rejected under 3). A gap a game cannot change is a
defect. How to build it and every check that tests it: [docs/AUTHORING.md](docs/AUTHORING.md#every-effect-is-fully-customisable).

## Repositories and the live site

Owner, 14 Dec 2026. One live site, `https://openvfx.ai/`, built from the separate private website repository;
`https://openvfx.antgames.ai/` 301-redirects to it. No GitHub Pages, `gh-pages` branch or `github.io` mirror. This
public repository, `https://github.com/open-era/OpenVFX`, holds only the library. Private deploy notes stay in
`.local/site-handoff/`, never committed.

## Commands

```
npm install                               # dependencies, then generates effects/index.ts and the registry
node tools/queue.mjs next                 # what to make next
node tools/new.mjs <id>                   # start an effect file that already renders
node tools/render.mjs <id> --matrix       # contact sheet; prints the PNG, then the .look.jpg copy to open
node tools/check.mjs <id>                 # the gate, one effect; --all for every effect
node tools/review.mjs request|verdict|status|log|verify
npm test                                  # unit tests and the tests that prove the gate rejects bad effects
npx tsc --noEmit -p tsconfig.json         # types (the gate does not type-check)
```

Other tools (`bake`, `video`, `portable`, `warm-check`, `plain`, `prebuilt`, `permute`, `site`) are documented in
`docs/`. Needs Node 22.18+ and Chrome or Edge (`OPENVFX_BROWSER` for another Chromium, `OPENVFX_SOFTWARE=1`
without a GPU).

## Layout

| Path | What it holds |
| --- | --- |
| `core/` | The contract (`types.ts`), the layer compiler, the player. No DOM, no WebGL. |
| `render/` | The renderers; they only draw the frame data the core produces. |
| `hosts/` | One file per kind of game or engine. |
| `effects/<category>/<name>.ts` | The effects. |
| `shapes/` | Fragment-shader shapes effects draw with. |
| `themes/`, `elements/`, `events/` | Art styles, elemental recolours, the game-event vocabulary. |
| `tools/` | Render, gate, review, queue, registry and the rest. |
| `registry/gate/`, `registry/review/` | Per effect: that it passed the gate, and who approved it. |
| `queue/` | Effects waiting to be made. |
| `catalog/` | The idea bank (53,568 briefs). A source of ideas, not the library. |
| `.work/`, `.preview/` | Agents' scratch and tool output; ignored by git. |

## Changing the contract

Maintainers change `core/`, renderers, hosts, themes, elements, events, shared shapes, tools, tests, docs and
packaging without asking, as long as the change is compatible. Two kinds need a `Contract: <what>` issue (need,
smallest change, impact, test) and the owner's approval first: breaking the core API or behaviour that effects,
games or hosts rely on, and weakening or bypassing a required check. Rules 6 to 14 apply to everyone.
