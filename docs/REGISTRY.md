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
| `registry/llms.txt` | The page an agent reads to use the library with no other help. Host set-up comes from each host file's own header example. The player, option and handle lists come from the doc comments in `core/types.ts` and `core/player.ts`. "Customise any effect" lists every `Styling` member in the groups of the owner's rule, with the range `core/style.ts` holds it to, then every `PartStyle` member and the richer values of `core/options.ts` from their doc comments, and examples built from real effects, parts, parameters, sounds and variants: one or more per group, a stack of variants, a take by number (`vary`), a restyle while it plays, the game's own pictures, `follow`, a sequence and a group, and two combos (`combos` in the player's options), one nested in the other, played, styled by name and cued from a game event bound to one. "Endless styles and elements" lists what `core/mix.ts` makes, with the setting names read from its `ThemeChanges` and `ElementSpec`, and an example of each maker: a style between two, a brand colour, an element from a colour, a style and an element by number, and look number N. `tools/vfx.test.mjs` runs every example. |

| `registry/k/v1/` | The split keyword index: see [The keyword index](#the-keyword-index). |

Each compact effect entry contains `id`, `title`, `category`, `use`, `find {en, zh}`, `events`, `timing`, `duration`, `release`, `extent`, `center`, `elemental`, `needs` and `params`, with `default`, `min`, `max` and `about` for each parameter. It also has `layers` (kinds), `parts` (the names of its parts), `variants` (`name` and `about` of each), `sounds` (names), `feel`, `flash`, `warp`, `verified`, `files` (the paths it needs beyond the shared runtime) and `hash`.

`customise` in the index names what a game can change on any effect: `options` (the members of `Styling` in `core/types.ts`), `partOptions` (the members of `PartStyle`) and `groups` (the options in the groups of the owner's rule, plus the play options `follow`, `onEnd` and `shared`). `vfx.mjs info` prints them; `info --json` adds its `example`, `variantExample`, `stackedExample`, `restyleExample` and `takeExample` lines (a take is null for an effect with no parameters) and a `comboExample`: two takes of the effect a moment apart under the name `<id>.twice`, as the `options` entry for `createVfx` and the `play` line. `endlessExamples` holds `mix` (in a style between the first two themes), `element` (in an element made from one colour; null unless the effect is elemental) and `generated` (in generated style number 7, and element 7 for an elemental effect).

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

`registry/k/v1/` lets a page or a tool find effects and presets by words while fetching only a few small files, from
any static host, however large the library grows. `core/find.ts` is the one resolver: it builds the index
(`buildIndex`, `splitIndex`), reads it (`findIndexed`) and ranks in memory (`rank`). `tools/lib/keywords.mjs` writes it
with the rest of the registry.

| File | Contents |
| --- | --- |
| `manifest.json` | `format`, `revision`, the number of `effects` and `presets`, `buckets`, rows per `page`, the theme and element ids, and the preset `cap`. |
| `t/<n>.json` | Bucket `n`: `{ key: [number, weight, number, weight, ...] }` for every key whose FNV-1a hash modulo `buckets` is `n`. A key is a word stem, `=` and a whole phrase, or `z:`/`Z:` and Chinese text (by its first character, so one query's substrings share a bucket). |
| `e/<n>.json` | Effects `n * page` onwards as `[id, title, timing, duration, needs, elemental, variants, target]`. |
| `p/<n>.json` | Presets `n * page` onwards as `[id, effect number, options, title]`. |

A search reads `manifest.json` once, one bucket per distinct key of the query, and the page of each match it returns:
a three-word query reads three to five files. Effects are numbered fewest id words first, presets shortest title
first, so the number is the final tie-break and no page is needed to sort. At most 256 presets (the shortest-titled)
and 2,048 effects (the highest-scoring) are kept under one key, and words such as "the" are no keys, so a common word
never makes a bucket large. The bucket count is the power of two that keeps about 2,048 numbers in a bucket; a page
holds 64 rows.

Presets are read from `catalog/presets/<domain>.json` when that folder exists: each file an array of
`{ id, e, o, k? }`, `id` the idea's id in `catalog/domains/<domain>.json` (or `<domain>/<idea>`), `e` the effect id, `o`
the plain-JSON play options (theme and element by id) and `k` optional keywords. Without `k`, the idea's catalogue
title is its keyword and its family and domain titles score as context words. A preset whose effect does not exist,
or that has no keyword, is left out and counted in a warning.

`node tools/resolve-check.mjs --n 300` resolves random keywords through the index exactly as the page runtime does
and plays each result through the core player; `--browser 20 --site <dir>` also runs the real script-tag page
headless against a registry published with `--out <dir> --js`.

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

## The fetch tool

`tools/vfx.mjs` is one file that uses only Node built-ins, so it can be copied into any repository. It needs Node 22.18 or newer.

```sh
node vfx.mjs search <words> [--limit 10] [--json]
node vfx.mjs find <words> [--code] [--limit 5] [--json]
node vfx.mjs info <id> [--json]
node vfx.mjs add <id>... [--to <dir>] [--host canvas,...] [--theme <theme ids>|all] [--events] [--elements] [--force]
node vfx.mjs list [--to <dir>] [--json]
node vfx.mjs verify [--to <dir>]
node vfx.mjs update [--to <dir>] [--force]
```

- **Source.** `--from` takes a URL, a folder made by `--out` or an OpenVFX checkout. A checkout's metadata is in `registry/` and its files are in place. Without `--from`, the tool reads the checkout it sits in, or else `https://openvfx.ai/registry/`.
- **Search.** Search matches tokens against the id, title, `find.en`, events, category, `use`, the names of the effect's parts, parameters and variants (camelCase names also by their words), and the words of each variant's `about`. It applies a light plural stem and a small English and Chinese synonym table. Chinese input matches `find.zh` by substring. An unknown id gets the nearest ids by spelling and exits with code 2.
- **find.** `find` gives the best effects and presets for words, with the play options their colour, style,
  element and variant words ask for, through the registry's keyword index (`k/v1/`) when the source has one, else
  over `index.json` (effects only). `--code` prints a whole page that plays the first match. The search code is a
  copy of `core/find.ts` between two marker lines; `node tools/find-sync.mjs` rewrites it and `tools/find.test.mjs`
  fails when it is stale.
- **add.** `add` writes into `<dir>/vfx/` and keeps the repository layout, so imports resolve unchanged. Hosts and themes default to the registry's defaults on the first install. Later adds reuse whatever the lock has. `vfx/effects/index.ts` lists only the installed effects. `vfx/vfx.lock.json` records the registry `version`, `revision` and `source` (`"local folder"` for a folder), the installed `sets` and `effects`, and every file with its sha256.
- **Adding again.** Adding again is idempotent: the lock stays byte-identical. Adding more is additive. A file edited locally that the registry did not change is kept and reported. If the registry did change it, the tool aborts and writes nothing; `--force` replaces the edited file.
- **verify and update.** `verify` re-checks every file in the lock and exits 1 on any change. `update` re-installs every effect in the lock. It reads from `--from`, or from the lock's source if that is a URL, or else from the default.
- **Safety.** The tool never runs anything it fetches. `runtime.json` must match its sha256 in `index.json`, and each record must match its `hash`. It fetches and checks every file before writing any, so a mismatch leaves the folder as it was. Read from a checkout, a mismatch usually means the checkout's generated `registry/` is older than its files: the message says to run `node tools/registry.mjs` in that checkout, then the command again. Writes go through a temporary file and a rename. Registry paths must be plain relative paths, with no `..`, absolute or drive paths, backslashes or device names. The registry may not supply `vfx.lock.json` or `effects/index.ts`. Plain http is allowed only for this computer, redirects are followed only within the same origin, and responses are capped in size.
- **Exit codes.** 0 means done. 1 means the command failed or files differ. 2 means an unknown id or bad arguments.
