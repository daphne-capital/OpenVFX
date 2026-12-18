# When no effect fits

OpenVFX answers any words with the closest effect it has. Sometimes the closest effect is not close enough. This
page says how to tell, and what to do then: build the effect with OpenVFX, use it in the game, and, if the
owner's policy allows publishing code, contribute it back as a pull request, so the next game gets it too.

## A weak match

Every match carries `p`, the chance that the effect fits the words
([KEYWORDS.md](KEYWORDS.md#the-probability-p)). A match is weak when the best result's `p` is below the threshold
in `keywords/required.json`, which is 0.5, or when nothing is found. `find` says so after its results:

```sh
node tools/vfx.mjs find "<words>"
```

```text
No strong match (best p 0.05 is below 0.5): build it with OpenVFX, and contribute it if your owner allows. See https://openvfx.ai/prompts/build-an-effect.md or docs/BUILD-AN-EFFECT.md.
```

With `--json`, the answer has `weak: true` and the address of the prompt below as `build`. A strong answer has
`weak: false`.

Do not force a weak match on a game. An effect that does not show what was asked for is worse than none. First
try other words, and the closest effect's variants, parameters, colours and parts (`node tools/vfx.mjs info <id>`
lists them). If none of them fits, build the effect.

## The prompt

Paste this into the coding agent working on the game. Replace `{{WORDS}}` with the words the game asked for,
`{{WORDS_URL}}` with the same words encoded for a URL, and `{{BEST}}` with the closest effect found: its id, title
and `p`, such as `ambient.bugs (Insect swarm, p 0.05)`, or `none` when nothing was found. The same text is at
https://openvfx.ai/prompts/build-an-effect.md.

```text
I need a visual effect for my game: "{{WORDS}}".

My game uses OpenVFX (https://openvfx.ai), an open library of game visual effects. Its closest effect is a weak
match: {{BEST}}. A match probability p below 0.5 means the effect does not fit. Build the effect with OpenVFX, use it
in my game, and contribute it back to the library so others get it too.

1. Check first. Read https://openvfx.ai/llms.txt. Search again with other words: `node vfx.mjs find "{{WORDS}}"`
   in the game (`node tools/vfx.mjs find` in a checkout of the library), or
   https://openvfx.ai/playground/?q={{WORDS_URL}}. If an existing effect fits, either directly or with its
   variants, parameters, colours and part options, use it and stop here.
2. Set up. Fork https://github.com/open-era/OpenVFX, clone your fork, and run `npm install`. Read
   docs/AUTHORING.md and .agents/skills/openvfx-author/SKILL.md in it.
3. Create the effect. Choose an id `<category>.<name>`: a category from CATEGORIES in core/define.ts and a short
   lowercase-hyphenated name for what happens on screen. Run `node tools/new.mjs <id>`. It writes
   effects/<category>/<name>.ts, which already renders.
4. Write it to the rules in docs/AUTHORING.md:
   - import only from core/ and shapes/;
   - colours only through the primary, secondary, accent and core roles, never fixed;
   - fall with io.gravity and drift with io.wind;
   - 6 to 24 parameters, each visibly changing the effect across its whole range;
   - at least three named variants, built only from options, parameters and parts;
   - a name on every drawn layer;
   - `find` words people would type, in English and Chinese, including "{{WORDS}}".
   Original work only: no code, shaders, art or text copied from other libraries, websites or games, and no
   brand, game or character names.
5. Look at it. `node tools/render.mjs <id> --matrix` prints the path of a contact sheet. Open its .look.jpg copy,
   fix what looks wrong, and repeat. Do at least three rounds.
6. Pass the gate. `node tools/check.mjs <id>` must pass. Never weaken a check or tune the effect only to get under
   a number. If a check looks wrong, say so in the pull request.
7. Use it in my game now. If the game has the installed TypeScript copy (a `vfx/` folder), copy the file to
   `vfx/effects/<category>/<name>.ts`, plus any file it imports that `vfx/` does not have yet (a new shape file,
   or a shared one from `shapes/`). Then `import effect from './vfx/effects/<category>/<name>.ts'`,
   `fx.add(effect)` and `fx.play('<id>', { x, y })`. Show me it working.
8. Contribute it, if my policy allows it: only when the rules I (or my organisation) set for this project allow
   publishing code. If you are not sure, ask me first; if not, stop after step 7. Share only the effect file you
   wrote, never my game's own code, art or anything private. On a branch `effect/<id>` in your fork, commit only
   the effect file (and a new shape file if you made one). Push, and open a pull request to open-era/OpenVFX
   titled "New effect: <id>". In the description, give:
   - the words asked for: "{{WORDS}}";
   - the closest existing effect: {{BEST}};
   - what the new effect does, with its parameters and variants;
   - the contact sheet;
   - the output of `node tools/check.mjs <id>`.
   If you cannot open a pull request, open an issue on open-era/OpenVFX with the same description and the
   effect file attached.
```

## For maintainers: reviewing a contributed effect

A pull request titled "New effect: <id>" usually comes from the prompt above.

- It changes only the effect file, and a new shape file if one was needed. Gate and review records and generated
  files are never part of it: they are made on our side.
- Run the gate on our side: `node tools/check.mjs <id>` must pass on the pull request's branch. A pass reported
  by the contributor is not enough.
- A fresh reviewer who did not write the effect judges it with the critic skill,
  [.agents/skills/openvfx-critic/SKILL.md](../.agents/skills/openvfx-critic/SKILL.md), and records the verdict with
  `tools/review.mjs`. An author never approves their own effect.
- Original work only: no code, shaders, art or text copied from other libraries, shader sites or games, and no
  brand, game or character names. Ask where anything came from when it is unclear, and do not merge copied work.
