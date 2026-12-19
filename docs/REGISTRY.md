# Registry and fetch tool

The registry tells an agent, or the fetch tool `tools/vfx.mjs`, what effects exist and which files each one needs. `node tools/registry.mjs` derives all of it from the code. The same source tree always gives byte-identical files, with `\n` line ends and no timestamps.

## Generate, check and publish

```sh
node tools/registry.mjs               # write the generated files listed below
node tools/registry.mjs --verify      # write nothing; exit 1 and list stale files (for CI)
node tools/registry.mjs --out <dir>   # write a complete static registry for the site
```

`--verify` compares every generated file with the copy on disk. It also reports effect records in `registry/effects/` that are no longer produced. It does not check `registry/gate/` or `registry/signatures.json`, because `tools/check.mjs` writes those as measurements.

`--out` writes the folder that the site serves at `https://openvfx.ai/registry/`. It contains the files below without the `registry/` prefix, plus three extras: `vfx.mjs`, a copy of the gate results in `gate/`, and `files/<path>` with a copy of every source file the registry names. `--out` refuses a non-empty folder that is not an earlier OpenVFX registry. The in-repository `registry/` holds no copies of source.

## Generated files

| File | Contents |
| --- | --- |
| `effects/index.ts` | The `EFFECTS` list, written through `writeEffectIndex` in `tools/lib/effects.mjs`. |
| `registry/index.json` | `format`, `name`, `version` from `package.json` and `revision`, the first 16 hex digits of a hash over every named source file. Also `counts`, default `host` and `theme`, `hosts`, `themes`, `runtime` (path and sha256 of `runtime.json`), `tool` (sha256 of `vfx.mjs`), `customise` and one compact entry per effect. |
| `registry/effects/<id>.json` | The full record for one effect. |
| `registry/runtime.json` | The shared runtime as named sets. |
| `registry/coverage.json` | The six numbers the site shows: `effects`, `categories {covered, of}`, `events {bound, of}`, `themes`, `elements` and `hosts`. |
| `registry/llms.txt` | The short page an agent reads first: get an effect by keywords (script tag, command line, plain Node, a bundler, each run by a test), what `p` and `q` mean, pinning, then the options, kinds, categories and hosts one line each. Under 250 lines. |
| `registry/llms-full.txt` | The full reference an agent reads to use the library with no other help. Host set-up comes from each host file's own header example. The player, option and handle lists come from the doc comments in `core/types.ts` and `core/player.ts`. "Customise any effect" lists every `Styling` member in the groups of the owner's rule, with the range `core/style.ts` holds it to, then every `PartStyle` member and the richer values of `core/options.ts` from their doc comments, and examples built from real effects, parts, parameters, sounds and variants: one or more per group, a stack of variants, a take by number (`vary`), a restyle while it plays, the game's own pictures, `follow`, a sequence and a group, and two combos (`combos` in the player's options), one nested in the other, played, styled by name and cued from a game event bound to one. "Endless styles and elements" lists what `core/mix.ts` makes, with the setting names read from its `ThemeChanges` and `ElementSpec`, and an example of each maker: a style between two, a brand colour, an element from a colour, a style and an element by number, and look number N. `tools/vfx.test.mjs` runs every example. |

| `registry/k/v1/` | The split keyword index: see [The keyword index](#the-keyword-index). |

Start with `registry/llms.txt` for a runnable chain and the category list. Do not load `registry/llms-full.txt` whole: fetch `registry/effects/<id>.json` for one effect or `registry/llms/<category>.txt` for a category (for example, `registry/llms/projectile.txt`). Estimate the cost from the category count and the guide's average tokens per entry. Each file starts with its size in bytes and approximate tokens, then a key and the same entries in the same order as the full reference. `--verify` also reports category files that are no longer generated.

Each compact effect entry contains `id`, `title`, `category`, `use`, `find {en, zh}`, `events`, `timing`, `duration`, `release`, `extent`, `center`, `elemental`, `needs` and `params`, with `default`, `min`, `max` and `about` for each parameter. It also has `layers` (kinds), `parts` (the names of its parts), `variants` (`name` and `about` of each), `sounds` (names), `feel`, `flash`, `warp`, `verified`, `files` (the paths it needs beyond the shared runtime) and `hash`.

An optional `roles` map in both the compact and full records gives each part's purpose: `physical`, `light`,
`cue` or `ornament`. The generated `EFFECTS` list, installed TypeScript and JavaScript, and prebuilt scripts
carry the same map on each definition. For example, `parts: { '@cue': { off: true } }` hides its gameplay
signals. Effect checksums and hashes cover the original files, not the maps. The installer writes the selected
maps to `core/role-data.ts` (or `.js`) and checksums that module in the lock. Direct imports and the index
share one frozen definition. In a source checkout, import the generated index to attach the records; prebuilt
modules and classic scripts carry their own data.

`node tools/roles.mjs seed [id ...] --write` builds `registry/roles/<id>.json` from draw calls and object tags.
`by` records the rule for each name. The optional `undecided` list in source, compact and full records
names provisional `physical` parts. Consumers can keep them visible or omit them from role-based edits.
These are inferences, not measured labels. A warning or progress display can consist entirely of cues,
so switching off `@cue` can hide the entire display. `node tools/roles.mjs check --json` lists these parts and checks each record against live
builds and the source hash. `node tools/tags.mjs check` checks roles too. Effects without records still work;
stale records are left out of the build.

`customise` in the index names what a game can change on any effect: `options` (the members of `Styling` in `core/types.ts`), `partOptions` (the members of `PartStyle`) and `groups` (the options in the groups of the owner's rule, plus the play options `follow`, `onEnd` and `shared`). `vfx.mjs info` prints them; `node vfx.mjs info <id> --brief` keeps the effect facts, parameter defaults and ranges, variants, parts and snippet without the extra examples. `info --json` adds its `example`, `variantExample`, `stackedExample`, `restyleExample` and `takeExample` lines (a take is null for an effect with no parameters) and a `comboExample`: two takes of the effect a moment apart under the name `<id>.twice`, as the `options` entry for `createVfx` and the `play` line. `endlessExamples` holds `mix` (in a style between the first two themes), `element` (in an element made from one colour; null unless the effect is elemental) and `generated` (in generated style number 7, and element 7 for an elemental effect).

`hash` is the sha256 of the lines `<path> <sha256> <bytes>\n` for the effect's files, sorted by path. The fetch tool recomputes it from the full record, so a record cannot drift from the index.

`verified` is true only when all of these hold:

- `registry/gate/<id>.json` exists.
- Its `pass` and `looked` fields are both `true`.
- Every file listed in its `source` still has the recorded sha256.

So an effect edited after it passed is no longer verified. Until the gate writes these files, the generator falls back to the key list in `registry/signatures.json`. That fallback is the function `legacyVerified` in `tools/lib/registry.mjs`.

The full record adds the following fields:

- `attack` and `source`
- `extentMax` (the reach with its parameters at their largest; `extent` when the effect gives none)
- `parts`: each named part in draw order with the layer kinds under it (`describeEffect` over the normal build, plus names only the reduced build has, marked `reducedOnly`), and `unnamedLayers`, the count of layers the `parts` option cannot reach
- `variants`: each with `name`, `about` and `style`, the styling it applies (a theme given by its id)
- the sound, feel and signal timings, `flashes`, `warps`, `warpsWithFallback` and `moves`
- `target` (whether the effect reads `fx.target`) and `inputs` (names it reads through `fx.input`)
- `bindings` (the game events bound to it in `events/bindings.ts`)
- a ready `snippet`
- `requires` (runtime sets) and `packages`
- `files`, each with `path`, `sha256` and `bytes`

### The keyword index

`registry/k/v1/` lets a page or a tool find effects, judged links and compiled candidates by words while fetching
only a few small files, from any static host, however large the library grows. `core/find.ts` is the one resolver: it
builds the index (`buildIndex`, `splitIndex`), reads it (`findIndexed`) and ranks in memory (`rank`). It is its own
build step, so an effect author's `node tools/registry.mjs` stays fast: `node tools/keywords.mjs` (or
`node tools/registry.mjs --keywords`) builds it from the inputs listed in `tools/lib/keywords.mjs`. With no input
changed it stops after hashing them; otherwise it writes only files not already there and removes files no kept
revision names (`--keep <n>` keeps the newest n revisions; by default all stay).

| File | Contents |
| --- | --- |
| `manifest.json` | `format`, `revision` (of this index), `registry` (the registry revision it was built from), the number of `effects` and `links`, `buckets`, rows per `page`, theme and element ids, the link `cap`, `priors` (`own`, `kind`, `none`), `kinds` as `[id, lead effect number, word stems]`, `aliases` (`{ earlier id: live id }`), and every file's content hash: in `files` by group, or for a group of more than 512 files in `tables`. |
| `m/<revision>.json` | A copy of each manifest built: what a game pinned to a revision reads. |
| `fit/<revision>.json` | Optional [game context grades](KEYWORDS.md#search-for-a-game) by effect id, for example `{"glow.ring":{"view":{"top":"n"},"themes":{"pixel":"c"}}}`. The revision includes these grades, so a pinned search keeps them without changing the v1 manifest or page formats. Only searches with a profile request this file. |
| `t/<n>.<hash>.json` | Bucket `n`: `{ key: [number, value, ...] }` for every key whose FNV-1a hash modulo `buckets` is `n`. A key is a word stem, `=` and a whole phrase, or `z:`/`Z:` and Chinese text. `value` is the key's weight times 1000 plus the candidate's prior (q, or p * q of a link, in thousandths); a link's weight also carries its title's word count. |
| `e/<n>.<hash>.json` | Effects `n * page` onwards as `[id, title, timing, duration, needs, elemental, variants, target, q]`. |
| `l/<n>.<hash>.json` | Links `n * page` onwards as `[keyword ref, effect numbers (one, or a pair), options per effect, title, p, 'j' judged or 'c' compiled]`. |
| `x/<group>/<n>.<hash>.json` | The hashes of 256 files of a large group. |

Every name but the manifest's carries a hash of its content, so a file never changes once written and may be cached
for good. A search reads the manifest, one bucket per distinct key of the query and the page of each match: three to
five files for a short query (plus a hash table or two for a very large index).

Links: judged links from `catalog/presets/<domain>.json` and `keywords/links/<set>.json`, compiled candidates from
`registry/compiled/` when it exists (`{ v, links: [...] }`). A judged link replaces the compiled candidate with the
same `k`, `e` and `h`; one whose `h` no longer matches a candidate for the same keyword and effect is stale and the
candidate stands; a link graded `n` is left out. `p` is `registry/calibration.json`'s `judges[j][g].p` or
`compiled[rule].p` (0.5 for `y`, 0.1 for `c`, 0.2 for a rule it does not list yet). A keyword reference's words come
from the catalogue (`idea:`, `fam:`), `keywords/head.json` (`head:`), `kinds/` (`kind:`) or the reference itself.
Effect ids in links resolve through the records' `aliases` and `the alias table in `index.json``; `objects: false` becomes
`off` on each of the effect's `objects` parts when its objects come from its tags record (an effect whose file
declares them takes `objects: false` itself), and is dropped for an effect tagged `bare: n`. Effects with `quality` 0
are not indexed. Terms in `keywords/block.json` are never keys. Each term of `keywords/i18n/<lang>.json` becomes a
key holding what its English tokens find, so a query in that language ranks as the English one does, through the
same files.

Every result carries `p` (the chance it fits the words), `q` (the effect's `quality`, 1 when the record has none),
`level` (`own`, `judged`, `compiled`, `kind`) and `why`. Ranking: the highest `p * q`, then the most query words
matched, then the score. An effect found by its own words has `p` = `priors.own` (0.8) times the square of how strongly
they matched (all query words in its id or title is 1). A link whose keyword is the query exactly (colour and style
words aside) counts at its own `p`; otherwise at most half of it, times the share of its title's words the query
named and how strongly they matched. A query that
matches nothing gets the lead effect of the kind sharing most words with it (`kinds/<kind>.json`; without kinds, each
category led by its best effect) at `priors.kind` (0.2), or `priors.none` (0.05) when no word is shared, with its
colour, style and element words as options: a query never comes back empty. `calibration.json` may set
`own.p`, `kind.p` and `none.p`.

A match may also include `missed`, the uncovered subject words in request order. For a [compound request](KEYWORDS.md#compound-requests-and-missed-words), `chain: true` means play `steps` in order with `fx.sequence`, not together with `fx.compose`. Each chain step adds `q` (the clause text), `p` (its fit) and `after` (when to start relative to the previous step) to `effect` and `options`. The match itself keeps the first step's `effect` and `options`; its numeric `q` is the product of all step qualities. These are answer fields, not new files or postings in the v1 index.

`node tools/resolve-check.mjs --n 300` resolves random keywords through the index exactly as the page runtime does,
plays each answer through the core player, and reports the mean `p * q` of the top answers and the share answered at
each level; `--browser 20 --site <dir>` also runs the real script-tag page headless against a registry published with
`--out <dir> --js`.

### Runtime sets

The generator finds sets by scanning folders and follows real `import` and `export ... from` statements to fill them, including type-only imports. The installed tree must type-check as well as bundle.

| Set | Root files |
| --- | --- |
| `core` | every `.ts` file under `core/` |
| `render:<name>` | each folder under `render/` |
| `host:<name>` | each `hosts/<name>.ts` |
| `theme:<name>` | each `themes/<name>.ts` |
| `themes` | `themes/index.ts` |
| `elements` | the files under `elements/` |
| `events` | the files under `events/` |

The walk stops at a file that another set owns and records that set in `requires`. For example, `host:phaser` requires `host:overlay`, and `host:canvas` requires `core` and `render:gl2`. Bare imports such as `three` are listed in `packages`. The game must provide those packages. Every set entry has `about`, `requires`, `packages`, `bytes` and `files`.

The tests check two things. Every host plus every theme plus any one effect gives a tree whose imports all resolve. The import walker also finds every file that esbuild bundles.

## Search API and MCP server

Without installing anything, `GET https://openvfx.ai/api/search?q=<words>` returns the best matches (`format=json`,
the default; `format=code` for the play line; `format=html` for a whole page). Repeat `q`, up to 50 times, to look
up several effects in one call: the answer lists each script to load once, then one play line per query.

`https://openvfx.ai/mcp` is the same search as a remote MCP server (Streamable HTTP, no sign-in), with the tools
`find_effects` (many descriptions in one call) and `get_effect` (one effect's parameters, variants and parts).
The [Claude Code plugin](../plugins/README.md#claude-code) connects to this server automatically.
See the [install guide](../plugins/README.md) for other clients and manual setup.

## The fetch tool

`tools/vfx.mjs` is one file that uses only Node built-ins, so it can be copied into any repository. It needs Node 22.18 or newer.

```sh
node vfx.mjs search <words> [--limit 10] [--json]
node vfx.mjs find --each "red explosion" "coin pickup" --code
node vfx.mjs find <words> [--code] [--limit 5] [--json]
node vfx.mjs info <id> [--json]
node vfx.mjs add <id>... [--to <dir>] [--host canvas,...] [--theme <theme ids>|all] [--events] [--elements] [--force]
node vfx.mjs list [--to <dir>] [--json]
node vfx.mjs verify [--to <dir>]
node vfx.mjs update [--to <dir>] [--force]
```

- **Source.** `--from` takes a URL, a folder made by `--out` or an OpenVFX checkout. A checkout's metadata is in `registry/` and its files are in place. Without `--from`, the tool reads the checkout it sits in, or else `https://openvfx.ai/registry/`.
- **Search.** Search matches tokens against the id, title, `find.en`, events, category, `use`, the names of the effect's parts, parameters and variants (camelCase names also by their words), and the words of each variant's `about`. It applies a light plural stem and a small English and Chinese synonym table. Chinese input matches `find.zh` by substring. An unknown id gets the nearest ids by spelling and exits with code 2.
- **find.** `find` gives the best effects and links for words, each with `p`, `q` and `why` and the play options its
  colour, style, element and variant words ask for, through the registry's keyword index (`k/v1/`) when the source
  has one, else over `index.json` (effects only). `--code` prints a whole page that plays the first match with its
  effect id and options inline, so it needs no index at run time; `--revision <r>` answers from that pinned index
  revision, and the page's by-words line passes it on. The search code is a
  copy of `core/find.ts` between two marker lines; `node tools/find-sync.mjs` rewrites it and `tools/find.test.mjs`
  fails when it is stale.
- **add.** `add` writes into `<dir>/vfx/` and keeps the repository layout, so imports resolve unchanged. Hosts and themes default to the registry's defaults on the first install. Later adds reuse whatever the lock has. `vfx/effects/index.ts` lists only the installed effects. `vfx/vfx.lock.json` records the registry `version`, `revision` and `source` (`"local folder"` for a folder), the installed `sets` and `effects`, and every file with its sha256.
- **Adding again.** Adding again is idempotent: the lock stays byte-identical. Adding more is additive. A file edited locally that the registry did not change is kept and reported. If the registry did change it, the tool aborts and writes nothing; `--force` replaces the edited file.
- **verify and update.** `verify` re-checks every file in the lock and exits 1 on any change. `update` re-installs every effect in the lock. It reads from `--from`, or from the lock's source if that is a URL, or else from the default.
- **Safety.** The tool never runs anything it fetches. `runtime.json` must match its sha256 in `index.json`, and each record must match its `hash`. It fetches and checks every file before writing any, so a mismatch leaves the folder as it was. Read from a checkout, a mismatch usually means the checkout's generated `registry/` is older than its files: the message says to run `node tools/registry.mjs` in that checkout, then the command again. Writes go through a temporary file and a rename. Registry paths must be plain relative paths, with no `..`, absolute or drive paths, backslashes or device names. The registry may not supply `vfx.lock.json` or `effects/index.ts`. Plain http is allowed only for this computer, redirects are followed only within the same origin, and responses are capped in size.
- **Exit codes.** 0 means done. 1 means the command failed or files differ. 2 means an unknown id or bad arguments.
