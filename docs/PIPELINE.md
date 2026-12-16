# Running many agents on the library

The library is built and maintained by many agents working at once: command-line agents of different models,
on one machine or several. They share one work queue, `tools/work.mjs`. The queue hands each agent one job at a
time, checks what the agent returns by code, and brings accepted work into the target branch in batches. No agent
ever edits a shared file, and two agents never hold the same job.

## Set up once

```
git config openvfx.work <dir>        # the work folder, outside the repository (or OPENVFX_WORK, or --work <dir>)
git config openvfx.target <branch>   # where finished work lands (default: main)
git worktree add <dir> <branch>      # the target branch checked out somewhere, for collect and land
```

Both settings live in the repository's shared config, so every worktree sees them.

## The round

A coordinator (a person or a script) runs rounds; agents loop on `next` and `done`.

1. `node tools/work.mjs plan` derives the jobs still needed from the repository. It is idempotent: a job that
   exists in any state is never made twice.
2. Agents work. Each one runs, in its own loop:
   ```
   node tools/work.mjs next --agent <name> [--slot <n>] [--tier cheap|standard|strong] [--types a,b]
   ... does what the printed brief says ...
   node tools/work.mjs done <type>/<id> --agent <name>      # exit 1: fix what it printed and run done again
   ```
   An agent that cannot finish gives the job back with `fail <job> --agent <name> --why "…"`; the next taker sees
   the note. A job given back three times is set aside as failed.
3. `node tools/work.mjs round` collects accepted data outputs (one commit per type), lands accepted slot branches
   (one commit per batch of up to 50), regenerates the registry, runs the coverage check, plans again and prints the
   numbers.

`node tools/work.mjs status` shows a stuck run at a glance: jobs per type and state, jobs done in the last hour,
claims older than the lease (with agent and slot), and agents whose work is rejected more than one time in five.
`reap` frees stale claims of data jobs.

## Commands

| Command | Does |
| --- | --- |
| `plan [--types a,b] [--limit n]` | make the jobs still needed (at most n new per type) |
| `next --agent a [--slot n] [--tier t] [--types a,b]` | print one job: id, brief, input path, output path, the `done` command. `NO WORK` and exit 3 when there is none |
| `done <job> --agent a` | check the output by code; accept it, or print what is wrong and exit 1 (the job stays yours) |
| `fail <job> --agent a --why "…"` | give the job back with a note |
| `beat <job>` | keep a long job's claim alive (claims expire after 90 minutes without one) |
| `status [--json] [--minutes 90]` | counts, rate, stale claims, reject rates |
| `reap [--minutes 90]` | free stale claims of data jobs; stale slot jobs are only reported |
| `collect [--types a,b]` | write accepted outputs into the target worktree, one commit per type |
| `land [--limit n]` | apply accepted slot branches to the target worktree, then delete them |
| `round` | collect, land, registry, coverage, plan, status |
| `browser -- <command…>` | run a command holding one of the machine's browsers |

Exit codes: 0 done, 1 refused or rejected (the reason is printed), 2 usage, 3 no work.

`next` prefers, in order: a job the agent already holds; a slot job left open in the agent's slot (by an agent
that stopped); then the highest-priority open job of the tiers and types asked for. An agent that gives no
`--slot` never gets a slot job.

## Job types

| Type | Unit | Tier | Slot | Output |
| --- | --- | --- | --- | --- |
| `tag` | 25 effects | cheap | no | `registry/tags/<id>.json` (kind, objects with evidence, bare, category grades) |
| `migrate` | 1 effect | standard | yes | the effect file with `kind`/`objects`/`aliases`, defects fixed, current gate, review requested |
| `lead` | 1 kind | strong | yes | the kind's lead effect widened to the kind's shared parameters and modes |
| `build` | 1 effect | standard | yes | a new effect for a required keyword with no match |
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
check runs. `land` skips a branch whose paths changed on the target since it was cut, and reports it.

Bulk judging jobs carry planted items with known answers; a batch that misses them is rejected, and `status` shows
each agent's reject rate.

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
| `log.jsonl` | one line per claim, accept, reject, fail, reap, collect and land |
| `locks/` | `plan.lock`, `repo.lock`, and `browser/<n>.lock` |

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
  verify(job, ctx),       // slot types, optional: run by land on the target before the commit -> { ok, errors }
};
```

- `ctx` is `{ root, work, state, target, here, readJson(path), effects(), kinds(), tags(id), registry(), git(...args), known(type) }`.
  `root` is the worktree with the target branch checked out; paths given to `readJson` are relative to it.
- A job id is letters, digits, dot, dash and underscore. A higher `priority` is taken first.
- For a slot job, `out` in `accept` is `{ branch, base, head, dir, changed: [{ status, path }] }`. Without
  `paths`, a slot job may change its effect's file and records (`job.effect`, else `job.in.effect` or `job.in.id`).
- `plan` may throw: the queue reports it and carries on with the other types.
- A type with `example: true` makes jobs only when named (`plan --types <type>`).
