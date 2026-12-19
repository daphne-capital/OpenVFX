# Keywords: from a few words to a playing effect

A game asks for an effect in words ("red explosion", "coin pickup", "frost nova") and gets one that plays, with a
number that says how likely it is to be what was meant. This page explains where that answer comes from, how sure
it is, and how to use it in a few lines.

## The few lines

In a web page, with nothing installed (the page must be served over http or https):

```html
<canvas width="640" height="360"></canvas>
<script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>
<script>
const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });
host.start();
OpenVFX.play(host.vfx, 'red explosion', { x: 320, y: 180 });
</script>
```

`OpenVFX.find(words)` gives the matches instead, best first, each with its effect, its options, `p` and `q` (below)
and why it was chosen. `OpenVFX.load(id)` loads one effect by id. To see the answer before you ship it, run
`node vfx.mjs find "red explosion" --code`: it prints the page with that effect's own script tag and one plain
`fx.play(...)` line, which also works from a page opened from disk. Details: [PLAIN-JS.md](PLAIN-JS.md).

Run `node vfx.mjs find --each "red explosion" "coin pickup" --code` for one page with both effects. Each query gets one match by default; `--limit` applies to each. Pass up to 100 queries, or use `--each-file queries.txt` (or `-` for stdin), one query per line, skipping blank lines and `#` comments.

## From words to play options

Search keeps the full phrase for exact matches. With a subject present it also searches without colours, art
styles and manner words, so `tiny slow green sparks` can find a spark effect and set `scale: 0.35`, `speed: 0.5`
and `colors: ["#22dd55"]`. A modifier on its own is still searchable. Options from the query override the same
options on a link. A named variant must actually exist on the selected effect.

| Words | Play options |
| --- | --- |
| tiny, small, big, huge, giant | `scale` 0.35, 0.65, 1.5, 2, 2.5 |
| slow, fast, quick, lingering | `speed` 0.5, 1.6, 2, 0.4 |
| faint, soft, intense, violent | `intensity` 0.45, 0.7, 1.6, 2; faint also lowers `opacity`, soft increases `edge` |
| sparse, dense | `density` 0.4, 1.8 |
| wide, narrow | `stretch` across the forward axis by 1.6 or 0.55 |
| upward, downward, leftward, rightward | `rotation` and a matching example target for effects that fly |
| clockwise, counterclockwise | `spin` 2 or −2 radians per second |

Direction assumes screen coordinates with positive y down. A target you supply takes precedence. The effect
still determines what the options can change: for example, `density` affects particles, not solid geometry.

Search only sets [playback options](INTEGRATIONS.md#backwards-and-repeated-plays) for words the answer would
otherwise miss. `reverse`, `reversed`, `reversing`, `backward`, `backwards`, `rewind`, `rewinding` and `rewound`
play a one-shot, transition or loop backwards. `twice`, `thrice`, `x2` to `x5` and `2x` to `5x` repeat a one-shot
in place. Starts are 40% of its duration apart, at most 0.4 seconds. Unsupported words stay in `missed`.
A link's `reverse` or `repeat` wins, and each chain step reads only its own clause. `double`, `triple`, `twin`,
`echo` and `repeating` usually describe the subject (such as twin rainbows), so they never set playback options.

When the first literal answer has `p` below 0.20, search can offer the nearest kind's lead ahead of it if at least
half the subject words point to that kind. For a named material plus an explicit kind, alias or complete mode,
it does so below 0.70: a partial match on the material alone may miss the requested shape. For example,
`blue fire tornado` can use the `vortex` lead with the `fire` element and a blue palette. A mode such as `spark fan`
helps identify the kind; it is not sent as a variant unless the lead declares it. The split index stores mode
phrases as an optional fourth entry on each kind. Indexes without it still load.

A composed result has `level: 'kind'`. Its `why` names the kind, any matched mode and material, and the actual
options. It uses the kind prior (`p` 0.20 by default), **not** the probability of the literal answer it displaced.
Distinct literal alternatives remain available. Without any hits or kind evidence the first lead has the lower
no-match prior (0.05). This is separate from compiled `kind+words` links, which keep their own calibration.

Fire, ice, water, poison, holy, shadow and blood use their corresponding elements when supported; electricity
uses lightning. On a composed lead, smoke, sparks, steam and dust approximate the material with shadow,
lightning, water and earth respectively and a tint. Non-elemental leads can only take a tint, and an explicit
colour wins. A kind lead approximates the requested look, not necessarily every detail of the object or motion.

## Search for a game

Pass a `profile` to prefer effects that work in your game. Keep it for the host as well as the search:

```js
const profile = { view: 'top', look: 'real', backdrop: 'light' };
const [best] = await OpenVFX.find('dust puff', { profile, theme: 'pixel' });
// Or load and play the best match in one call:
await OpenVFX.play(host.vfx, 'dust puff', { x, y }, { profile, theme: 'pixel' });
```

The same options work with `findIndexed(words, store, { profile })` and `rank(rows, words, { profile })`.
`playCode(best)` includes the canvas host setup for a profiled match (supply `canvas`, `x` and `y`). Without a
profile it prints just the play or compose call for an existing `fx`. The command line can print the whole page:

```sh
node vfx.mjs find "dust puff" --view top --look real --backdrop light --theme pixel --code
node vfx.mjs find "dust puff" --profile '{"view":"top","look":"real","backdrop":"light","theme":"pixel"}' --code
```

Individual flags override JSON. Search checks the grades for the fields you name: `view` (`side`, `top`, `iso`,
`3d`), `look` (`game`, `real`), `backdrop` (`dark`, `light`) and `size` (`tiny`, `huge`). A numeric `size` is
on-screen pixels per effect unit. Below 12 px (for example, `--size 8`) search uses `tiny`; at 160 px or above
it uses `huge`. Sizes from 12 up to but not including 160 px, `small`, `normal`, `large`, `backdrop: 'auto'`,
`ambient` and `quality` carry no ranking penalty. The host receives the original size.
The theme to check and play is the explicit `theme` option, then `profile.theme`, then a theme in the words,
then the link's own theme. Use `{ profile: {} }` to check just the theme in the words or link. **Without a
profile**, even a theme word keeps the original order and there is no extra request.

Search uses the worst applicable grade across the requested fields and both effects of a pair. It multiplies
the specificity-weighted rank by **0.1** for `n` (does not fit), **0.9** for `c` (needs adjustments), or **1** for `y` or no grade.
These are ordering weights, not measured probabilities. They apply once, before the result limit, never filter out
a match, and leave `p` (fit to the words) and `q` (quality) unchanged. Ties keep the original order.
A missing axis neither helps nor hurts. For example, screen-only effects omit view, size and speed. Measured
view, size and speed grades are relative to the effect's own dark baseline; search does not apply the dark
backdrop grade unless you request it. Speed is recorded but is not a profile field.

The registry combines `registry/fit/<id>.json` and the `themes` grades in `registry/tags/<id>.json` in each
graded row's optional `fit` field. A profiled search reads one extra [index file](REGISTRY.md#the-keyword-index),
`fit/<revision>.json`. If the store cannot supply it, search keeps the ordinary ranking.

## Keywords

The words the library answers come from five places:

- **Effects' own words**: every effect's id, title, search phrases and events. An effect always answers its own name.
- **Search words**: `registry/tags/<id>.json` keeps `search`, the phrases a tagger wrote after looking at the effect
  (20 to 40 for the effect, 3 to 8 for each variant, and optionally Chinese), and `learned`, requests that a
  benchmark judge said the effect fits although search missed it. Every phrase has a closeness level: `e` exact
  (who types it wants exactly this effect), `c` close (a good answer, among others) or `l` loose (a related use,
  scene or mood). Learned requests are exact.
- **Keyword sets**: the closed lists every effect library is asked for: the categories, the three art styles, each
  category in each style, the kinds of effect (a burst, a ring, a beam, a cloud…), the elements, the game events and
  the game genres, and a few hundred **head keywords**, the terms asked most (`keywords/head.json`).
- **The catalogue**: hundreds of thousands of effect ideas grouped in domains and families (`catalog/domains/`).
  Each idea is a keyword with a title and a short description.
- **Other languages**: per-effect phrases and term tables, described below.

Names of brands, games, studios, franchises and their characters are never keywords: `keywords/block.json` lists
them, and `node tools/hygiene.mjs check` fails when one appears in anything served. Near-duplicate ideas are folded
to one by `node tools/hygiene.mjs fold`.

## Other languages

Search works without a language hint. If you know the page language, pass it to avoid ambiguous spellings.
`OpenVFX.find`, the last argument of `OpenVFX.play`, `rank` and `findIndexed`
accept `lang`; `vfx.mjs find` and `search` take `--lang`. Use `es`, `pt`, `fr`, `de`, `ru`, `ar`, `ja` or `ko`.
A regional tag such as `pt-BR` selects `pt`.

```js
const [match] = await OpenVFX.find(words, { lang: document.documentElement.lang });
await OpenVFX.play(fx, 'lluvia de ceniza', { x, y }, { lang: 'es' });
```

```sh
node vfx.mjs find "lluvia de ceniza" --lang es --code
```

- With no `lang`, Cyrillic tries `ru`, Arabic script `ar`, Hangul `ko`, and hiragana or katakana `ja`, in that
  order of precedence. A miss continues to standard search. Han-only text tries Chinese first.
- Standard phrases and the existing `keywords/i18n/<lang>.json` term tables take precedence. Fully covered
  unaccented queries stay standard unless a translated phrase matches literally or a rare style word resolves
  the ambiguity. Strong standard matches retain shared spellings such as `regen`.
- A compact vocabulary filter estimates coverage, counting function words. Compare up to three candidates
  within one token of the leader. Prefer an exact phrase, then the highest returned probability, then standard,
  `es`, `pt`, `fr`, `de` in that order. Only `ja` competes with Chinese for Han-only text. A lower-coverage
  reading of the same effect keeps the standard answer. Use explicit `lang` for ambiguous spellings.
- In a multiword query, a word such as `rouge` can select a language when it occurs in fewer than two standard
  effects, isn't an English style word, and its first dictionary meaning is a style in only one tied language.
  The first phrase of each effect (its name) outranks later phrases of equal quality.
- Explicit `lang` disables detection. A supported translation language tries only its own keys first
  (for example `de:gift`), then standard search. `en`, `zh`, unsupported languages and literal effect ids use
  standard search directly.

A translated hit sets `match.lang` (also in `vfx.mjs find --json`). Standard results have no `lang` field.
Translated tokens use their dictionary meanings, not English lookalikes: Spanish `red` does not request red,
but `explosión roja grande` requests red and `scale: 1.5`. For Latin words of three letters or fewer on their
own, detection requires a whole localized phrase. Unambiguous standard queries need no vocabulary download.

Latin words lose accents and common articles and prepositions. Russian folds `ё` to `е`; Arabic ignores vowel
marks and tatweel. Japanese and Korean match runs and substrings like Chinese, including kana and Hangul. Whole
runs are indexed at any length; all substrings are indexed up to a run length of 12. Registry rows expose the
phrases as `find.<lang>`. The split index stores their weighted keys, not a second copy of the text on effect pages.

### Dictionaries and word forms

When a language is selected, its dictionary adds English alternatives to the subject words.
Spanish and Portuguese keep exact translated phrases first. Otherwise the resolver reads the first listed
meanings as an English query, including style words, and offers later meanings as alternatives of the same
subject. It picks the language before applying this English reading, so an unrelated meaning cannot win a
language tie. Other languages combine their own words with English alternatives at reduced weight.
They reach the same effects, links, kinds and variant names as English tokens. Exact translated names and
phrases have priority. Colours, size, speed, materials, elements and themes use the ordinary play-option rules.
For in-memory search pass `input.dictionaries` to `rank` or `buildIndex` as `{ es: { roja: ['red'] }, ... }`.
The optional `manifest.hints` hash names `dict/id.<hash>.json` for scripts that need disambiguation.
The `manifest.slices` hashes pin tables at `dict/<lang>.<hash>.json`. Each table lists hashes for
`dict/<lang>/<number>.<hash>.json` slices of normalized words and their postings. English alternatives
normally share English slices across languages. Spanish and Portuguese bundle the English postings in their
word slices to avoid a request for each sense. Older indexes with `manifest.dict` or no dictionary still work.

Literal words remain searchable alongside alternate forms. Spanish, Portuguese and French recognize common
plural and gender endings. German folds umlauts and matches inflections and compounds whose two parts are
known. Russian recognizes common case endings. Arabic folds letter variants and tries prefixes and the article
only with a known base. Korean similarly checks particles. Japanese matches runs longest-first against
stored phrases and the dictionary, retaining unrecognized spans for diagnostics. Two-word dictionary entries
are matched before splitting compounds. A token contributes only its best match to each candidate.
These are small spelling rules, not a general translator.

```sh
node tools/i18n.mjs import-dict <dir> [<more-dirs>...]
node tools/i18n.mjs check
node tools/i18n.mjs report
node tools/keywords.mjs
```

Supply `<dir>/<lang>/part-0.json` through `part-13.json` as available, each shaped like
`{ "v": 1, "lang": "es", "part": 0, "words": { "red": ["rojo", "roja"] } }`.
Use up to four lowercase translations per English word, each one or two words in the target script. An empty
list supplies no mapping. Import the complete set of parts together: import replaces each supplied language
with the sorted inverse map `keywords/i18n/dict/<lang>.json`. Multiple English alternatives are allowed.
A separate directory may contain direct `gapfill-<lang>.json` files such as
`{ "lang": "es", "words": { "roja": ["red"], "tambien": [] } }`. Here an empty list marks a word to
ignore, even if it occurred in an inverted source. This does not change `keywords/i18n/es.json` or the default word tables.

### Measuring translated queries

`node tools/i18n.mjs bench` reports acceptable effects at rank one and in the first three, both with and without
`lang`, using the same graded effect ids for every language. Add `--misses` for up to 15 automatic misses per
language where English hit, including unmapped tokens and the selected language. These diagnostics identify
possible causes, not new grades. The fixtures are isolated from the English benchmark under `keywords/bench/i18n/`.
Use `--set b` on both import and measurement for a separate held-out set in `keywords/bench/i18n/b/`.
To replace them, `node tools/i18n.mjs import-bench <dir>` reads `sample.json` with
`{ "queries": [{ "n": 1, "q": "rain", "y": ["weather.rain"] }] }` and `out-<lang>.json` files with
`{ "lang": "es", "queries": { "1": "lluvia" } }`.

### Importing phrases

Use a current `registry/index.json` for coverage and id checks. A chunk in `<dir>/<lang>/` looks like this:

```json
{ "v": 1, "lang": "es", "chunk": "00", "effects": { "weather.rain": ["lluvia", "gotas de lluvia"] } }
```

```sh
node tools/i18n.mjs import <dir>
node tools/i18n.mjs check
node tools/i18n.mjs report
node tools/registry.mjs --keywords
```

Import replaces the listed ids only, keeping other entries and sorting ids in
`keywords/i18n/phrases/<lang>/<category>.json`. Each file has the chunk format without `chunk`; the category is
before the dot in each id. Use 1–8 distinct, nonempty phrases per id in the language's script. Invalid files,
repeated entries and blocked names fail validation. Former ids resolve through aliases. Unknown or retired ids
produce warnings and do not count towards coverage. `report` counts served effects, excluding quality zero.

## Links

A **link** joins a keyword to an effect played a certain way:

```json
{ "k": "idea:volcanoes/lava-geyser", "e": "fire.geyser", "o": { "colors": ["#ff5a1f", "#ffd23f"], "scale": 1.4 },
  "g": "y", "j": "look:<model>", "h": "3f9a0c11b2de" }
```

- `k` the keyword (`idea:`, `fam:`, `head:`, `cat:`, `theme:`, `cell:`, `kind:`, `element:`, `event:`, `genre:`).
- `e` the effect, or two effects played together as one combination.
- `o` the options it is played with: only what `play` takes (variant, parameters, colours, parts, style, element,
  scale, speed…). `objects: false` hides the effect's object parts, so a flame can play without its torch.
- `g` the grade a judge gave: `y` it fits, `c` close, `n` it does not.
- `j` the judge: `text:<model>` read a card, `look:<model>` saw the picture, `audit:<model>` a strong model that saw
  the picture (the reference), `critic` an approved review, `user` reports from people using the site.
- `h` a short hash of the effect file(s) and the options. When the effect changes, the hash no longer matches and
  the link is **stale**: it is not served, and it is planned to be judged again.

Candidates are first made by code (words, kind, colours named in the idea); only judged links are kept in the
repository (`catalog/presets/`, `keywords/links/`).

## The probability `p`

`p` is the chance that a link is right, measured, not guessed. Each judge's grades are compared with the reference
judge's on the same links: `p` for a judge's `y` is the share of its `y` grades the reference upheld, counted as
`(upheld + 1) / (n + 2)`. A candidate made by code and never judged takes the measured rate of the rule that made it.
The table is `registry/calibration.json`, written only by `node tools/coverage.mjs calibrate`. A page shows a match
for an idea only when its best link has `p` at or above the threshold in `keywords/required.json` (0.5); below it the
idea is listed with "no match yet".

## Quality `q`

`q` is the chance that a strict review approves the effect itself, from its records: 1 when approved on the current
gate, 0 when rejected, otherwise the measured first-pass approval rate (0.58), lowered for an older gate, gate
warnings or a known defect, and moved by a quick picture screen while there is no verdict. An effect that does not
pass the gate is never served. Search returns both numbers. For ordering only, it multiplies `p * q` by the strongest
applicable specificity weight: 1 for a partial match, 1.5 for a whole phrase (including a link keyword), 2.5 for
the effect's first English or Chinese find phrase, 4 for that first phrase matching its short id too, or for an
exact id or alias. Thus `snow` favours `weather.snow` over a scene mentioning snow, without raising its probability.

## Compound requests and missed words

Ask for stages in one query: `node vfx.mjs find "pixel red explosion then blue coin pickup" --code`.
`splitQuery` returns the clauses in order, or just the trimmed request. English cues include `then`,
`followed by`, `ending in`, `and finally`, `on impact`, `when it lands`, `that splits into`, `->`, `→`
and `;`. Each stage needs a subject, as in `glow before a blast` or `gust that kicks up dust`. A comma
or `and` alone does not start a stage. `Snail leaving a trail` stays together, but `leaving a trail behind`
marks a result, and `leap then spin leaving a trail` names three stages. `Sparks on impact`, `rain on
impact resistant glass` and `fabric twisting then unwinding` each describe one effect. For ambiguous
motions, use an arrow to make the stages explicit. Search keeps a non-English reading together.

The chain competes with matches for the whole phrase. Each clause uses ordinary search, including its kind
fallback. A sequence step names one effect: if the best match is a simultaneous pair, search uses the first
single-effect alternative in the clause results. Without one, only whole-query answers are returned. The first
art style in the request (`pixel`, `cartoon`, etc.) applies throughout, unless a profile overrides it. Colours,
elements and motion words stay in their own clause. A chain's `p` is the lowest step `p`, its `q` the product
of the qualities. It gets no whole-phrase bonus, so a good single match can still win.

`chain: true` means use `fx.sequence` rather than `fx.compose`. Each step has its clause `q`, fit `p`,
`effect`, `options` and `after`. Normally the next step waits for the previous one to end. After an unbounded
loop it starts one declared period later; the loop can keep playing. `playCode` and `--code` omit the default
`after: 'end'`. `--each` shares scripts across all steps and requests. `OpenVFX.play` uses the player's
`sequence` method for a chain and `compose` for a pair. If the required method is absent, it plays only the
first effect with `play`; it never turns a sequence into a simultaneous group.

`missed` lists subject words that scored nothing for that answer, once each in request order. For example,
`homing daggers` can find homing missiles but report `missing: daggers`. A synonym, prefix or exact phrase can
cover a word. Stop words and words read as styling do not count. Chains combine the gaps from each clause.
Fully covered answers omit `missed`; coverage explains a result without changing its score.

## Open search and the benchmark

There is no fixed list of keywords to cover. Any words can be sent, and the index returns the closest effects it has,
best first. Search words make this work: an effect's exact phrases join its own words, so a request naming only
some of their words still finds it; every close or loose phrase becomes a link with the match probability `p` of its
level (0.5 and 0.25 until measured; exact matches count like the effect's own words, 0.8), and a variant's phrases
are links that play that variant. Search lists one answer (the same effects with the same options) only once. The benchmark
measures each level: of the graded results found through it, the share judged `y`. `registry/calibration.json`
`tag.<level>.p` replaces the starting value once measured.

The open-query benchmark measures how well any words are answered:

- `keywords/bench/queries/<name>.json` holds requests as games and agents send them. `node tools/bench.mjs seed`
  writes `head.json` from the head keywords and `sets.json` from every member of the closed sets (categories, art
  styles, a category in a style, kinds, elements, game events, genres). The others are short requests written from
  catalogue ideas, never using the idea's own title. They cover the whole catalogue breadth first: one idea of every
  domain, then a second from another family, and so on until every idea has been asked, paced so that at most a
  wave of 1,000 written requests waits for grading. `node tools/bench.mjs report` shows how much of the whole list
  has been asked.
- `keywords/bench/grades/<job>.json` holds a judge's grade for each result: `y` they would use it, `c` close, `n`
  not what was asked. When no result is `y`, the judge names an existing effect that fits (a search-word miss) or
  marks a gap (nothing in the library shows it).
- `node tools/bench.mjs run` sends every query through the built keyword index (run `node tools/keywords.mjs`
  first) and saves the top results in the work folder (`<work>/bench/runs/latest.json`).
- `node tools/bench.mjs report` prints the share of queries with an acceptable result at rank 1 and in the top 3,
  the search-word misses and the build gaps.

A grade is kept for its query, effect and options, so a later run reuses it and only new results need grading. A
miss teaches search: the query joins that effect's `learned` words. A gap becomes work: when a judge called one of
its results close (`c`), a `variant` job gives that effect a named variant for it, built only from options, with the
request among the variant's search words (`node tools/words.mjs variant`). A variant takes minutes where a new
effect takes much longer, and most gaps are close to something. Only the rest become new effects, alike requests
sharing one build (one effect, the others as its variants). The catalogue is a test set and a source of ideas for
new effects.

The sets in `keywords/required.json` are reported, not required. `node tools/coverage.mjs numbers` prints how many
members of each set have a match, and the share of catalogue keywords with one.

## Pinning

The index is rebuilt as links are judged, so the same words may give a better answer later. To keep a shipped game's
answers fixed, pass `{ revision: '<r>' }` to `find`, `load` or `play` (`node vfx.mjs find` prints the revision): that
revision's files stay published. Or point `{ index }` at your own copy of the registry, or write the effect id and
options into your code with `vfx.mjs find --code` and use no index at run time.

## Keeping addresses

Every page address published on the site stays: `registry/pages.lock.json` lists them, and `node tools/pages.mjs
check` fails if the registry would stop producing one. An effect moved to another id keeps its old id as an alias,
and the old address redirects.

## Checks

After `npm install`, run `node tools/release.mjs check --strict --logs` on a clean checkout. It checks types and
the generated registry, compiles preset candidates, builds the keyword index and browser bundle, runs the tests
and checks coverage, pages, hygiene and resolution. Set `OPENVFX_ACCEPT_BROWSER=1` to include the headless
browser trial of the example at the top of this page. Full logs go in `.work/release/<commit>/`. The push hook requires a
complete, passing run on the same commit with a clean tree at both ends. A run with `--skip` is diagnostic only.

Add `--since <ref>` to list effects that draw differently since that commit (`node tools/digest.mjs diff <ref>`).
`node tools/accept.mjs` measures, per host,
how often code written from the public instructions alone gets a playing effect from a keyword.

## Game requests, staged answers and reading cost

`keywords/bench/queries/agent.json` adds requests from game events, such as “player takes damage flash”. A request
like “sword slash then hit sparks on the enemy” belongs in `keywords/bench/compound/` instead. Its `parts` are the
single requests in play order. Each part is graded in the ordinary benchmark, either under an existing query or
in `queries/parts.json`. The staged request itself never becomes a request to build one effect. A one-part example
such as “stripes breaking into square tiles” checks that a single effect is not split by mistake.

Run `node tools/bench.mjs compound` against the local keyword index. The split score checks the clause count and
looks for each part's subject words in the corresponding clause, ignoring common joining words and plurals. The
single controls need just one clause. “No splitter yet” means the split score is unavailable, not zero.

The answer score checks the top result independently. A chain must play one step per part in order for full credit;
a simultaneous pair is not a chain. Each step uses the ordinary grade for that part, effect and play options.
The two rows count `y` alone and `y` or `c`. Partial means at least one credited step without a complete answer.
A request with an ungraded part or an ungraded step takes no credit or penalty until graded. `--json` includes
the clauses, steps and per-part grades. Only an explicit `--work <dir>` saves a copy, in
`<dir>/bench/compound/latest.json`, separate from ordinary runs.

`node tools/tokens.mjs` samples 15 evenly spaced head terms and 15 game requests in file order. It measures the
text printed by `find --each ... --code` both individually and in one batch, `info` for the first effect of each
top answer, and the guide `registry/llms.txt`. The table shows mean costs per request or answer and the whole
guide. Tokens are an estimate: characters divided by four, rounded up. Fresh `add` bytes count unique source files
copied for one effect and the default TypeScript runtime, including dependencies but not generated files. Nothing
is installed. Use `--json` for individual measurements or `--max-guide <tokens>` to exit with status 1 when the
guide exceeds the budget.
