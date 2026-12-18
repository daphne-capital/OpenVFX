# Running many agents on the library

Agents working in one Git checkout share a queue through `tools/work.mjs`. It gives each agent one job at a
time, checks the result and brings accepted work into the target branch in batches. Use one coordinator
per checkout. The locks track local processes, so run the coordinator and workers on the same machine.

## Set up once

```
git config openvfx.work <absolute-path-outside-repo>
git config openvfx.target <branch>   # where finished work lands (default: main)
git worktree list
```

Both settings live in the repository's shared config. Use an absolute path so every slot finds the same queue.
`--work <dir>` or `OPENVFX_WORK` overrides the work folder. If no worktree has the target branch checked out,
use `git worktree add <dir> <branch>` once. In the clean target checkout, run `npm install`, then
`npm run test:foundation`. For browser acceptance jobs, also run `node tools/prebuilt.mjs`.

## The round

Run queue commands in the target checkout. Each worker gets a unique name and keeps it for the whole job.
Assign a separate slot number to each worker that edits repository files.

1. Run `node tools/work.mjs round` before the first assignments. This prepares the registry, compiled
   candidates, keyword index, coverage reports and jobs. `words`, `screen` and benchmark grading need each
   effect's small picture: run `node tools/work/types/screen.mjs prepare --limit 50` before planning. To measure
   search, run `node tools/bench.mjs run` and `node tools/bench.mjs report`
   ([KEYWORDS.md](KEYWORDS.md#open-search-and-the-benchmark)).
2. Each agent repeats the following commands.
   ```
   node tools/work.mjs next --agent <name> [--slot <n>] [--tier cheap|standard|strong] [--types a,b]
   ... does what the printed brief says ...
   node tools/work.mjs done <type>/<id> --agent <name>      # exit 1: fix what it printed and run done again
   ```
   For a slot job, edit and commit in the printed slot on its assigned branch, then return to the target
   checkout for `done`. If blocked, use `fail <job> --agent <name> --why "…"`. The next worker sees the note.
   After three give-backs the queue sets the job aside.
3. `node tools/work.mjs round` collects accepted data outputs (one commit per type), lands accepted slot branches
   (one commit per batch of up to 50) and refreshes the inputs before planning again. Missing coverage is
   reported; it and the benchmark's build gaps feed new jobs. Generation or planning errors fail the round. The
   separate release check requires every set marked required in `keywords/required.json` to be covered.

`node tools/work.mjs status` shows a stuck run at a glance: jobs per type and state, jobs done in the last hour,
claims older than the lease (with agent and slot), and agents whose work is rejected more than one time in five.
`reap` frees stale claims of data jobs.

## Commands

| Command | Does |
| --- | --- |
| `plan [--types a,b] [--limit n] [--strict]` | plan from existing inputs, with at most n new jobs per type. Strict mode returns a failure if a type fails to plan |
| `next --agent a [--slot n] [--tier t] [--types a,b]` | print one job: id, brief, input path, output path, the `done` command. `NO WORK` and exit 3 when there is none |
| `next --agent a [--slot n] --job <type>/<id>` | hand out exactly that job, when it is open: for a coordinator who has to send one job out first |
| `done <job> --agent a` | check the output by code; accept it, or print what is wrong and exit 1 (the job stays yours) |
| `fail <job> --agent a --why "…"` | give the job back with a note |
| `beat <job> --agent a` | renew a long job's 90-minute lease every 45 minutes |
| `status [--json] [--minutes 90]` | counts, rate, stale claims, reject rates |
| `reap [--minutes 90]` | free stale claims of data jobs; stale slot jobs are only reported |
| `collect [--types a,b]` | write accepted outputs into the target worktree, one commit per type |
| `land [--limit n]` | apply accepted slot branches to the target worktree, then delete them; work that cannot land reopens its job |
| `round` | collect, land, registry, preset compilation, keyword index, coverage gaps, strict planning, status |
| `browser -- <command…>` | run a command holding one of the machine's browsers |

Exit codes: 0 done, 1 refused or rejected (the reason is printed), 2 usage, 3 no work.

`next` resumes a job the agent already holds. Another worker can take over that slot only after the lease
expires and only if eligible for the unfinished job. Otherwise the queue offers the highest-priority eligible
job matching the requested tiers and types. A new slot job requires `--slot`. Naming a job with `--job`
preserves these filters and the exclusion of authors and fixers from their own reviews.

## Reviewing near-duplicates

`node tools/dedupe.mjs report [--kind k] [--min-score 0.60] [--json]` writes `.preview/dedupe/report.json`.
The score is a review aid, not a probability: 48% gate shape and motion similarity, 12% same known kind,
14% search words, 8% title words, 10% parameter names and 8% layer types and shapes. Overlaps use Dice
similarity (twice the shared count divided by both counts together). The report gives a histogram and counts at
the cutoff and four points either side. Every pair in a group clears the cutoff. The keeper ranks first by
quality, then current approval, link count, earliest Git addition and id. Inspect a group with
`node tools/dedupe.mjs sheet <keeper>`: the keeper is on the left of the `.look.jpg`.

`node tools/dedupe.mjs merge <keeper> <member>` previews one merge. Use a clean branch and add `--yes` only
after checking the pictures. The automatic plan is conservative: shared drawing code and compatible controls,
changed defaults expressible by styling, and room to preserve all existing variant names. Separate builds need
manual authoring. The tool checks variant behaviour, locked pages and rendered pictures before installing edits.
For each preset and the default, each of eight frames in neon, toon and pixel must have mean absolute RGBA error
at most 0.5 on the byte scale and at most 0.2% of pixels differing by more than 16 in any channel.

`aliases` retains former ids; `aliasVariants` maps a former id to its default named look for play, search and
page redirects. Variant phrases live in `search.variants` and `search.variantsZh`. Links keep their settings;
only previously current hashes are refreshed. Run the printed gate and review request, then rebuild the registry,
keywords and check the page lock before publishing. Neither a high score nor a successful merge is approval.

## Job types

| Type | Unit | Tier | Slot | Output |
| --- | --- | --- | --- | --- |
| `tag` | 25 effects | cheap | no | `registry/tags/<id>.json` (kind, objects with evidence, bare, category grades) |
| `words` | 10 effects, pictures | standard | no | search words for each effect and each of its variants: `search` in `registry/tags/<id>.json` |
| `bench` | 40 ideas to write, or 13 queries to grade | cheap | no | benchmark requests (`keywords/bench/queries/`) or graded results (`keywords/bench/grades/`); a `fit` adds the query to that effect's `learned` words |
| `screen` | 1 effect, picture | standard | no | a quick picture grade and theme grades in the tags record; never an approval |
| `fit` | 1 effect, picture | standard | no | optional [context grades](#context-fit) in `registry/fit/<id>.json`, only when requested |
| `migrate` | 1 effect | standard | yes | the effect file with `kind`/`objects`/`aliases`, defects fixed, current gate, review requested |
| `automigrate` | 1 effect | tool | yes | a clean migration made by `node tools/migrate.mjs auto`, with no model |
| `fix` | 1 effect | standard | yes | a rejected effect fixed as its review notes say, or an effect that fails the gate fixed as its failing checks say; gate passed, review requested again |
| `lead` | 1 kind | strong | yes | the kind's lead effect widened to the kind's shared parameters and modes |
| `variant` | 1 effect, up to 6 requests | standard | yes | new named variants of an existing effect for benchmark gaps a judge called close to it, built only from options, each with search words (`node tools/words.mjs variant`); nothing else in the file changes; gate passed, review requested |
| `build` | 1 effect | standard | yes | a new effect for a build gap: a benchmark request nothing fits (up to 4 alike requests share one build, the others as its variants), or a required keyword with no match |
| `hero` | 1 candidate for an existing effect, opt-in only | strong | no | gate-checked source and comparison sheet in the work folder |
| `duel` | up to 3 blind comparisons, opt-in only | strong | no | picks, confidence and reasons in the work folder |
| `review` | 1 effect | strong | yes | a critic verdict through `tools/review.mjs`; theme grades into the tags record |
| `assign` | 200 families | cheap | no | `catalog/kinds/<domain>.json` |
| `judge` | 40 links, cards | cheap | no | graded links (`text:<model>`) |
| `look` | 8 links, pictures | standard | no | graded links (`look:<model>`) |
| `audit` | 20 links, pictures | strong | no | graded links (`audit:<model>`), the calibration reference |
| `names` | 400 vocabulary tokens | cheap | no | `keywords/block.json` additions |
| `translate` | 300 terms, one language | cheap | no | `keywords/i18n/<lang>.json` |
| `accept` | 1 trial | cheap | no | a snippet written from the public instructions only; code runs it |

**Data jobs** (`slot: no`) write one JSON output file in the work folder; `collect` turns accepted outputs into
repository files. **Slot jobs** edit the repository: each gets a branch `work/<type>/<id>`, cut from the target
branch when it is claimed and opened in the agent's slot (below). `done` checks the branch by git: it has commits
beyond its base, the slot has nothing uncommitted, only the paths the type allows changed; then the type's own
check runs.

`land` never leaves accepted work stuck, and never lets one job overwrite another:

- A record file (`.json`) that the target changed too since the branch was cut is merged key by key: a change made
  on one side is kept, and so is the other side's. This is the common case: a data job's output is collected into
  `registry/tags/<id>.json` while a slot job on the same effect renews another field of it.
- Two different changes to one value, or any other file changed on both sides, cannot land. The job goes back to
  open with the reason as a note. Its branch moves to `stale/<type>/<id>` with a numeric suffix if needed.
  Cleanup removes only a branch the queue set aside, at the recorded commit, after its slot has released it.
  The next taker starts from the current target. This note does not count as a give-back.
- Two accepted jobs that change the same path never land in one commit: the second waits for the next `land`,
  which then merges it or reopens it by the rules above.

Bulk judging jobs carry planted items with known answers. A batch that misses the required controls is rejected.
`status` shows each agent's reject rate. Once a data job is accepted, leave its output unchanged until collection.

## Hero effects

This lane is off by default. Default planning and `next` skip both types, even at tier `strong`. Start it only on
request. Use one work folder throughout (`--work <dir>` on every command or `OPENVFX_WORK`).

1. In the target checkout run `node tools/hero.mjs open impact.hit-spark --candidates 8`. Choose 2–12 authors,
   normally 6–12. Give each a different name and `node tools/work.mjs next --types hero --tier strong --agent <name>`.
   Follow the brief and [quality standard](QUALITY.md). Edit the draft, not the effect. `preview` renders it and
   prepares the JSON output. `done` gates that exact source and renders a fresh sheet. Fix a rejection and preview
   again. For `hero` only, an explicit `fail` sets that candidate aside immediately. Wait for every entry to pass
   or be set aside. `node tools/hero.mjs status [id]` counts passing, waiting and failed jobs.
2. Run `node tools/hero.mjs pairs impact.hit-spark`. Give a fresh judge `next --types duel --tier strong --agent <name>`.
   Each batch uses random sides, identical themes, extent, seed and times from the original, and excludes both
   authors of every pair. The judge picks a side, gives confidence from 0 to 1 and explains one visible difference.
   Repeat `pairs` after the batch finishes. It favours uncertain, close comparisons among contenders and spreads
   the work across the field.
3. `node tools/hero.mjs rank impact.hit-spark` shows the latest round. A Bradley–Terry fit with a unit normal prior
   weights each vote by `(1 + confidence) / 2`. The lead is called settled when it exceeds 1.645 estimated standard
   errors against every rival (approximate one-sided 95% per comparison, not a joint guarantee). The extra-duel
   estimate assumes more wins against the least certain rival at confidence 0.8. Split votes can take much longer.
4. Optionally `open impact.hit-spark --round 2 --candidates 3` after comparing everyone. Each new author gets
   the winner's sheet and reasons, and a finalist to develop from the top two or three. Repeat judging from zero.
5. A maintainer chooses from either round. `node tools/hero.mjs promote impact.hit-spark <candidate>` prints the diff.
   Repeat with `--yes` to replace only the source. That voids any approval. Run the gate and request a new review.

Both jobs are data only. Drafts, draw settings and pictures live under `<work>/hero/`; the queue's accepted
`done/hero/` and `done/duel/` snapshots keep source and ballots so retries cannot double-count votes. `collect`
and `land` never publish them. A temporary tool tree runs the existing gate and renderer with the usual imports
and id without writing into the library. This lets candidates coexist without sharing a slot or changing the index.

## Context fit

```sh
node tools/fit.mjs measure impact.hit-spark pickup.coin --pictures
node tools/fit.mjs measure --all --limit 100
node tools/fit.mjs check
```

`measure` writes one optional source record per effect. `--all` visits categories in turn, starting in the middle
of each sorted list. Supply `--limit n` to sample or explicitly confirm the entire library with `--all --yes`.
It uses one headless browser at a time, in batches of 25. A batch that fails to build or load is retried one effect
at a time. `--software` selects software rendering. The raw numbers can vary between GPU and software
renderers; grades are generally stable. `--pictures` also saves small `.look.jpg` grids under
`context-fit/` in the work folder (`OPENVFX_WORK` or `git config openvfx.work`). The tool keeps current critic
grades and replaces malformed JSON on re-measurement. `check` (optionally followed by ids) rejects malformed
records, stale sources and measured grades that disagree with their numbers. `node tools/registry.mjs --verify`
only warns about those problems. Missing records are fine. Re-measure a stale record; rebuilding the registry does not renew it.

`registry/fit/<id>.json` has `v: 1`, `id`, `src` (source paths mapped to SHA-256 hashes), `fit` (`ContextFit`
in `core/context.ts`), `by` (`measure` or `critic:<name>`) and `metrics`. For example, `fit.size` might be
`{"tiny":"c","huge":"y"}`. Each applicable context has a row of numbers in `metrics`, such as `metrics.tiny.peak`.
Whole-screen effects with only post layers omit `view`, `size`, `speed` and those six rows. Mixed effects retain them.
`src` always includes the effect file. Only with a current `registry/roles/<id>.json` does it also include
that file and grade `look`. Adding roles later does not invalidate a record without `look`; measure again to add it.

**Reading the grades.** `y` works as drawn; `c` suggests trying options such as more intensity, a different scale
or a longer play; `n` does not read. These estimates are not approvals or proof that an option fixes a problem.
The tool plays the default neon effect with seed 1, changing one condition at a time. It samples 12 moments across
the usual play and release, at 60 Hz display times. Six appear on the grid. At normal size each cell is 144 px.
A pixel counts if any channel differs from the backdrop by more than 24. `peak` and `coverage` are the maximum
and mean fractions of pixels that count, `active` the fraction of samples with at least 0.3% coverage, and
`contrast` the mean largest channel difference among counted pixels (0–255).

Use the worst applicable grade. In each pair below the first limit qualifies for `y`, the second for `c`;
missing both gives `n`. Retained coverage is mean coverage divided by the dark reference.

- Backdrop and look need peak coverage of at least 1.5% / 0.3%, active samples of at least 30% / 8%, and contrast
  of at least 52 / 30. Backdrop uses these alone, with the player's `onLight` handling.
- View, size and speed instead compare with this effect's own dark row. They must retain at least 40% / 10%
  of peak, active share and mean coverage, and 75% / 50% of contrast. Additional requirements follow.
- `view.side` uses gravity 1 and ground squash 0.45; `view.top` uses 0 and 1. Both need at least 40% / 12% of the reference's shorter bounding-box side at peak (`short`). The gate's
  wider crop measures spill beyond the frame and off-canvas drawing weight. The larger fraction must be at most
  2.5% / 18%. Screen layers are excluded from that crop test.
- `size.tiny` and `size.huge` frame the declared diameter at about 24 and 600 px (26 and 648 px with margin).
  Tiny needs at least 18 / 4 visible pixels at peak and 16 / 2 on average. Huge needs at least 65% / 25%
  retained coverage and at most 1% / 10% spill, including the share of visible pixels in the outer two pixels
  for effects without screen layers. `steps` must be at most 25% / 65%: among horizontal and vertical changes
  in contrast of at least 12, the fraction jumping by at least 64 with flat neighbours (within 2) on both sides.
  This flags blocky edges, not every kind of pixelation. The grid shows tiny at actual size and reduces huge.
- `speed.slow` (0.5×) and `speed.fast` (2×) need at least 6 / 3 estimated visible display frames
  (`visibleFrames`, active share times run length in frames, rounded). `change` compares sampled frames with
  their immediate predecessors: summed absolute changes in pixel contrast divided by summed larger contrasts,
  at most 65% / 90%. Both the stop time and the release follow the speed.
- `look.game` reuses dark. `look.real` switches off parts marked `cue` or `ornament` and needs at least
  55% / 15% retained coverage. This measures what survives, not whether the remaining art looks photographic.

**Optional picture judgement.** To check cases such as lost silhouettes or misleading motion, run `measure`
with `--pictures` for the chosen ids in the target checkout. A coordinator can then run
`node tools/work.mjs plan --types fit`, assign `next --types fit --tier standard --agent <name>` and use the
usual `done` and `collect --types fit` steps. Ordinary planning skips this type. Only matching grids are eligible;
role comparisons and borderline grades have priority. Judges return only `by` and the complete `fit`. Collection
keeps the measured numbers and source hashes, and discards a late answer if the measurement or source changed
or another critic already graded it. A still grid cannot establish exact pacing or full-resolution detail.

## Slots

A slot is one worktree that one agent keeps for as long as it works, switched from branch to branch:

```
node tools/slot.mjs open <slot> <effect id>                                   # the branch effect/<id>
node tools/slot.mjs open <slot> --branch <name> [--effect <id>] [--base <ref>] # any branch (made from --base)
node tools/slot.mjs status
node tools/slot.mjs close <slot>
```

Slots live in `<work>/slots/slot-<n>` (or `--home`, or `OPENVFX_SLOTS`). A slot checks out everything except the
large catalogue, keeping only the effect's own domain file, and links `node_modules` to the main checkout's.
`open` refuses a slot with uncommitted work. Never delete a slot folder by hand: its `node_modules` is a link, and
a recursive delete can follow it. `close` unlinks it first. Run one agent per slot; `next` opens slot jobs itself.

## Where state lives

Everything the queue knows is in `<work>/swarm/work/`, outside the repository; nothing there is committed.

| Path | Holds |
| --- | --- |
| `jobs/<type>/<id>.json` | a job: its input (`in`), priority, and notes from agents that gave it back |
| `jobs/<type>.index.json` | the type's open jobs in priority order (what `next` reads) |
| `claims/<type>/<id>.json` | who holds the job, since when, last beat; slot jobs add slot, branch, base, folder |
| `out/<type>/<id>.json` | a data job's output, written by the agent |
| `done/<type>/<id>.json` | the accepted job; when it was collected or landed, and in which commit |
| `failed/<type>/<id>.json` | a job set aside after three give-backs |
| `stale/<type>/<name>.json` | the branch and exact commit the queue set aside on a conflict |
| `log.jsonl` | one line per claim, accept, reject, fail, reap, collect and land |
| `locks/` | locks for the coordinator, workers, jobs, effects, slots and browsers |

A claim is made by creating its file with the exclusive flag, so two agents can never both get one job. A file
that several processes read is replaced by an atomic rename, so no reader sees half of it.

## Browsers

When a work folder is configured, at most `OPENVFX_BROWSERS` (default 6) headless browsers run at once on the
machine: every tool that renders waits for a free lock file under `<work>/swarm/work/locks/browser/` and prints one
line while it waits. A lock whose process has gone, or older than 30 minutes, is taken over. With no work folder
configured, nothing waits. `node tools/work.mjs browser -- <command…>` holds one browser for a whole command.

## Adding a job type

Add `tools/work/types/<type>.mjs`; the file name is the type. `tools/work/types/demo.mjs` (a data type) and
`demo-slot.mjs` (a slot type) are complete examples.

```js
export default {
  type: 'tag', tier: 'cheap', slot: false,
  plan(ctx),              // -> [{ id, in, priority?, effect? }] jobs still needed
  brief(job, ctx),        // -> string, at most 60 lines, self-contained
  accept(job, out, ctx),  // -> { ok, errors: [], stats?: {} }   code only; never trusts the agent
  collect(job, out, ctx), // data types: -> [{ path, json | text }] repository files to write
  paths(job, ctx),        // slot types, optional: -> globs of the paths the job may change
  ready(job, ctx, agent), // optional: can this agent take the job with the current inputs?
  verify(job, ctx, accepted), // slot types, optional: check the staged target and accepted record before committing
};
```

- `ctx` is `{ root, work, state, target, here, readJson(path), effects(), kinds(), tags(id), registry(), git(...args), known(type) }`.
  `root` is the worktree with the target branch checked out; paths given to `readJson` are relative to it.
- A job id is letters, digits, dot, dash and underscore. A higher `priority` is taken first.
- For a slot job, `out` in `accept` is `{ branch, base, head, dir, changed: [{ status, path }] }`. Without
  `paths`, a slot job may change its effect's file and records (`job.effect`, else `job.in.effect` or `job.in.id`).
- `plan` may throw: the queue reports it and carries on with the other types.
- A type with `example: true` makes jobs only when named (`plan --types <type>`).
