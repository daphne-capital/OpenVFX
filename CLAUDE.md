# OpenVFX

1. Read [AGENTS.md](AGENTS.md) first. It holds the rules for every agent working in this repository.
2. Read [HANDOFF.md](HANDOFF.md) next. It says what exists today, what is verified and what is open.

The project owner's latest instructions govern. Where they differ from these files, follow the owner.

## Standing rule from the owner: commit work when it lands

Set on 14 December 2026. The owner's words: "yes commit when land", then "put that a rule".

1. When a piece of work has landed, meaning it is finished and its checks pass, commit it on its branch straight
   away. Finished work is never left only in a working tree: other agents can only build on what is committed.
2. Commit only what is yours to commit. In a working tree shared with other windows, their unfinished files stay
   out of your commit. A checkpoint that others must branch from says plainly what in it is still unfinished.
   Generated files are never committed ([AGENTS.md](AGENTS.md)).
3. The owner has not asked for pushes: pushing still waits for the owner's word.

## Standing rule from the owner: every effect is fully customisable

Set on 14 December 2026. It applies to every effect in the library, the existing ones and every future one. The
owner's words: effects need "to be fully customisable in terms of color, size, combination of colors, intensity etc,
everything and anything", and "this shall be a general rule for every effect we have, so patch existing ones, and
future ones".

What the rule means here:

1. **Options every effect takes.** The core applies these to every effect (`Styling` in `core/types.ts`), for one
   play, for one game event, or for the whole game. An effect file must never defeat them: no fixed colours, sizes,
   forces or timings that ignore them.
   - Colour: one colour, a combination of colours, exact colour roles, or exact colour stops over life; hue shift,
     saturation, brightness; the background it is drawn over.
   - Art style: another theme for one play, or any single part of a theme: edge softness, ink outline, pixel size,
     animation frame rate, particle chunkiness, how fades are drawn, the font of its text, particle shapes; the
     game's own pictures in place of particle shapes; how it is laid over the game's picture (blend).
   - Size and place: size, stretch, mirroring, spin, draw order; a clip area (a box, a circle or a mask); following
     something that moves.
   - Strength and time: intensity, speed, start delay, opacity, glow, amount of particles, particle size.
   - Forces: gravity, wind, drift, jitter; a floor its particles bounce on.
   - Sound: loudness, pitch, which sounds it makes; the game's own audio or code in place of a sound.
   - Camera and light: shake, zoom punch, hit-stop, full-screen flash, light, the reduced-motion version on request.
   - A callback when the effect has ended.
   - All of it again while the effect plays (`handle.style`), and for a chain or a group of effects under one shared
     style (`vfx.sequence`, `vfx.compose`).
   - A different take by number (`vary`): every declared parameter moved inside its own range, the same way for the
     same number, so a game gets endless versions of one effect that are each repeatable.
   - Several effects under one name (`combos`), played, cued and bound to a game event like a single effect, with
     combos inside combos.
2. **Named parts.** Every drawn layer of an effect has a `name`. A game can recolour, tone, resize, fade, dim, thin
   out, delay, speed up, move, turn, stretch, re-blend, redraw with another shape or picture, or switch off any part
   by that name.
3. **The effect's own parameters.** Every number a game might reasonably want different is a declared parameter with
   a range that keeps the effect looking right: how many, how big, how fast, how long, and the shape of each main
   part. An effect declares at least six, and each must visibly change the effect across its range.
4. **Named variants.** Every effect declares at least three ready-made restyles under `variants` (for example
   `toxic`, `mini`, `slow`), each built only from the options and parameters above, so a game gets a different look
   by naming one, or several stacked (`['toxic', 'mini']`).
5. **Enforced, not hoped for.** The gate checks all four for every effect, and a reviewer scores how customisable
   an effect is. An effect that fails is not accepted, and a change that makes any effect less customisable is not
   accepted either.
6. **A gap is a defect.** When a game cannot change something about an effect, fix it: add the option to the core if
   it makes sense for every effect, otherwise add a parameter or a named part to that effect.

[AGENTS.md](AGENTS.md) and [docs/AUTHORING.md](docs/AUTHORING.md) carry the same rule with the details authors need.

## Standing rule from the owner: separate website and library repositories

Set on 14 December 2026.

- **One live site only** at `https://openvfx.ai/`. Use the private website build for deployments. Keep GitHub Pages disabled and do not create a `gh-pages` branch or a `github.io` mirror.
- **Legacy redirect:** `https://openvfx.antgames.ai/` permanently redirects (`301`, preserving path and query) to `https://openvfx.ai/`.
- **GitHub code repository:** `https://github.com/open-era/OpenVFX` (repository homepage set to `https://openvfx.ai`).
- **Website source** goes only to the separate private website repository. Keep the public repository for the open-source library. A website release does not require a public push. Private server deploy instructions and scripts stay in `.local/site-handoff/` (never committed).
