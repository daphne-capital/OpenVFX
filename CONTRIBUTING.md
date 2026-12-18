# Contributing to OpenVFX

This page explains how contributions are authored, checked, reviewed, and merged.

## Four kinds of contribution

| Kind | How it gets in | Read |
| --- | --- | --- |
| A new effect | Through the work queue and the author skill: claim one item, write one file, pass the gate, request a review. | `.agents/skills/openvfx-author/SKILL.md`, then [docs/AUTHORING.md](docs/AUTHORING.md) |
| A new effect from outside the team | Fork the repository, build the effect, pass the gate, open a pull request. Usually an effect a game needed and the library did not have. | [docs/BUILD-AN-EFFECT.md](docs/BUILD-AN-EFFECT.md), then [docs/AUTHORING.md](docs/AUTHORING.md) |
| A review | Judge an effect someone else wrote with the critic skill, and record the verdict with `tools/review.mjs`. | `.agents/skills/openvfx-critic/SKILL.md` |
| Library maintenance | Proceed independently. Only breaking the shared core contract or weakening a required core check needs a proposal and maintainer approval. | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |

Compatible changes can proceed in any library directory, including `core/`. Effect authors still work within
the scope of their claimed item. Maintain the website separately in its private repository.

When adding an option every effect takes, make it easy for games to find. Place it in a
group of `OPTION_GROUPS` in `tools/lib/registry.mjs` (`tools/registry.test.mjs` fails on an option in no group),
give it an example in the "Customise any effect" section that file writes, copy the regenerated `registry/llms.txt`
examples into docs/INTEGRATIONS.md and the use skill, and say in docs/AUTHORING.md how an effect file could defeat
it. `tools/vfx.test.mjs` runs every example and checks that each option in it changes the effect.

### A new effect

```sh
node tools/queue.mjs next                  # the first open items
node tools/queue.mjs claim <id>            # creates the branch effect/<id>; fails if someone else has it
node tools/new.mjs <id>                    # an effect file that already renders
node tools/render.mjs <id> --matrix        # prints the path of a PNG contact sheet: open it and look
node tools/check.mjs <id>                  # the gate: pass or fail, with the reason for each failure
node tools/review.mjs request <id> --author <name>
```

Look at the contact sheet and fix the worst thing at least three times before you run the gate. A pass writes
`registry/gate/<id>.json`. Editing the effect afterwards voids that record.

**Commit when it lands.** As soon as the gate passes and the review is
requested, commit on the `effect/<id>` branch: your effect file, your new shape file if any, the gate and review
records and the queue item. Nothing else: no other contributor's files, no generated file. Commit again after each later
change that passes the gate.

### A new effect from outside the team

You do not need the work queue. When a game asks for an effect and the best match is weak (its `p` is below 0.5,
or nothing is found), build the effect in a fork and send it as a pull request.
[docs/BUILD-AN-EFFECT.md](docs/BUILD-AN-EFFECT.md) has the whole procedure as a prompt for a coding agent.

```sh
node tools/new.mjs <id>                    # an effect file that already renders
node tools/render.mjs <id> --matrix        # prints the path of a contact sheet: open it and look
node tools/check.mjs <id>                  # the gate: it must pass
```

Look at the contact sheet and fix what looks wrong at least three times before you run the gate. Commit only the
effect file, and a new shape file if you made one, on a branch `effect/<id>` in your fork. Open a pull request to
this repository titled "New effect: <id>". In it, give the words asked for, the closest existing effect, what the
new effect does with its parameters and variants, the contact sheet, and the output of the gate. A maintainer runs
the gate again, and a reviewer who did not write the effect judges it with the critic skill.

### A review

```sh
node tools/review.mjs verdict <id> --by <name> --approve|--reject --scores reads=4,timing=4,style=4,distinct=4,complete=4,customisable=4 --notes "..."
```

The record is `registry/review/<id>.json`. It holds the sha256 of the source that was judged. `tools/review.mjs`
refuses an approval by the author, an approval with any score under 3, and a verdict on source that changed since
the review was requested. A new verdict or request keeps the old verdicts in the record's `history`;
`node tools/review.mjs log <id>` prints them, oldest first.

How customisable the effect is ([docs/AUTHORING.md](docs/AUTHORING.md#every-effect-is-fully-customisable)) is the sixth score, `customisable`: an
effect that scores under 3 on it is rejected, however good it looks (the critic skill explains how to judge it).

**An author never approves their own effect.** A different person, or a fresh agent that did not write it, does.

## Before you propose a change

For a change to shared code, `npm run test:foundation` runs a fixed set of tests one file at a time. It checks the
player, layers, hosts, renderer lifecycle and shared tooling without starting a browser or importing the full effect
index. It uses synthetic fixtures and a fixed example, so the workload stays the same as the catalogue grows.
The full suite and the per-effect gate still cover the installed library.

Run these from the repository root. They are the steps of the CI workflow (`.github/workflows/gate.yml`) and the
scripts in `package.json`. You need Node 22.18 or newer. The gate's picture checks also need Chrome or Edge.

```sh
npm install                                     # dependencies; its prepare step runs node tools/registry.mjs
npx tsc --noEmit -p tsconfig.json               # types; prints nothing when there are no errors
npm test                                        # unit tests and the tests that prove the gate rejects bad effects
node tools/queue.mjs verify                     # prints "<n> queue item(s), all well formed."
node tools/check.mjs --all --software --verify  # the gate on every effect, as CI runs it
node tools/review.mjs verify                    # exits 1 unless every effect is approved as it stands
node tools/site.mjs                             # builds the gallery and the published registry into dist/site
```

- `npm test` also renders the picture-check fixtures in headless Chrome or Edge when one is installed. Set
  `OPENVFX_NO_BROWSER=1` to skip that group; it is then reported as skipped.
- `npm run typecheck` runs `node tools/registry.mjs` and then the type check.
- `node tools/check.mjs --all --no-look` runs the gate without a browser: the source and behaviour checks only.
  It prints one `PASS` or `FAIL` line per effect.
- `node tools/registry.mjs --verify` writes nothing. It exits 1 and lists every generated file that is stale.
- When `node tools/vfx.mjs` reports a checksum mismatch in a checkout, the generated registry is older than the
  files: run `node tools/registry.mjs`, then the command again.
- CI also installs two effects from the built registry into an empty folder, then checks them:

```sh
node tools/vfx.mjs add impact.hit-spark pickup.coin --to <empty folder> --from dist/site/registry --host canvas --theme neon --events
node tools/vfx.mjs verify --to <empty folder>
```

- A change to the idea catalogue in `catalog/` is checked by `node tools/catalog.mjs verify`. It exits 1 and lists
  every problem.

In the pull request, say which commands you ran and what they printed. A step you skipped or that failed is
reported as skipped or failed.

## Generated files

Generated files are never edited by hand and never committed. `npm install` and `node tools/registry.mjs` write
them, and `.gitignore` lists each one (`effects/index.ts`, `registry/index.json`, `registry/runtime.json`,
`registry/coverage.json`, `registry/llms.txt`, `registry/llms-full.txt`, `registry/effects/`, `registry/k/`, `registry/js/`,
`dist/`). If a generated file is
wrong, fix the source it is generated from.

## Everything else

Original work only (no code, shaders, art or text copied from other libraries, shader sites or games), nothing private
or local (no credentials, machine paths or user names), and tools run headless without opening windows.
