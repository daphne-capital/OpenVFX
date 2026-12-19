# Plain JavaScript: no build step

The library's source is TypeScript. A game that has a bundler installs the TypeScript files, as the
[README](../README.md) shows. A game with no build step, such as one HTML file, uses one of the two forms on this
page. Both are generated from the same TypeScript files, and the tests hold each to the source: every effect draws
the same frames and sends the same events from the JavaScript as from the TypeScript. Neither form is committed.

| You have | Use | What the game does |
|---|---|---|
| One page, nothing installed | Script tags | `<script src=".../openvfx.js">` and one script for each effect, then the global `OpenVFX` |
| A folder of files, no bundler | `add --js` | `import ... from './vfx/hosts/canvas.js'` in a `<script type="module">` |
| A bundler that reads TypeScript | `add` | `import ... from './vfx/hosts/canvas.ts'` ([README](../README.md)) |

## Quick setup

Run `node tools/quick.mjs --out <game folder>` to install four files under `vendor/` in a game. Without
`--out`, the tool prints a versioned folder under `dist/quick/` that you can copy. Running it again with the
same files is safe. It leaves other assets alone and stops if a destination file has different contents.

Open [the short example](QUICK.md) or read `vendor/llms.txt`. From the game folder, run
`node vendor/find.mjs rain heal "hit spark"` to search by word or phrase. Each query returns up to three
results. Ask for an exact ID with `node vendor/find.mjs explosion.blast` to see parameter defaults, ranges
and variants. The search reads the matching local bundle and works offline.

To paste calls into a game, run `node vendor/find.mjs --code "blue dash" "gold coin" rain`.
The lookup uses only the installed effects and includes a sample target, text or hold time when needed.
You can ask for colours and styles in the same query. For example, `"golden hit spark"` adds a gold
palette and `"cartoon rain"` requests the toon theme. With Node you can also import the search function
from the same file.

```js
import { search } from './vendor/find.mjs';
const hits = search('blue dash', { limit: 2 });
for (const hit of hits) console.log(hit.id, hit.code);
```

The default limit is three. Each result has an ID, title, timing, duration in seconds and a play call.
Use `search('*', { limit: 1000 })` to list up to 1,000 installed effects. The calls assume a player named
`fx`, a position `x, y` and the OpenVFX browser script. Include each ID when creating your player.
Replace any example target or text. Each result also gives the named parts, extent in effect units and the
attack and release times. For loops, sustained effects and reactive effects, duration is one period. The call
holds for one period of game time and then fades out. At a constant play speed, the fade takes
`release / speed` seconds. An ordinary one-shot lasts `duration / speed` seconds regardless of hold.
These times exclude delays and assume a play starting at age zero.

The game loads only `vendor/openvfx.all.js`. Filtering IDs limits shader preparation. The download still
includes the full script. To ship fewer bytes, switch to the runtime and individual effect scripts below.

### View matches without a server

Run `node tools/quick.mjs --preview --out <game folder>` to include a fifth file, `vendor/preview.html`.
Open it directly to search the installed effects, compare three frames, replay a match or copy the same
call as `--code`. Use `?q=blue+dash` for a specific search. Multiple `q` parameters show the top result
for each query, up to eight. The game still loads just the browser script.

With `playwright-core` available to the game, a single command prints the calls and captures the frames
in headless Chrome. Use a new PNG name for each sheet. Set `OPENVFX_BROWSER` to the path of another
Chromium browser if needed.

```
node vendor/find.mjs --code --view looks.png "blue dash" "gold coin" rain
```

The sheet waits for shader setup before capturing three frames per play. The final sample for a loop
shows its release. On Windows the screenshot process uses software GL for consistent results across
drivers. This setting applies only to the headless preview.
The preview uses a fixed grid behind each effect and scales it to fit. Your game's art and scale change
the final appearance. The local page and plain searches work without Playwright.

## Script tags

For a game opened from disk, the [offline Canvas 2D example](OFFLINE.md) uses local scripts,
an existing game loop and the built-in sound synthesiser. Every prebuilt folder includes `llms.txt` beside
`openvfx.js`. It contains that example and a searchable index of every effect in the build, grouped by category.
Copy it alongside the scripts for offline reference. The page only loads the scripts.

```html
<canvas width="640" height="360"></canvas>
<script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>
<script src="https://openvfx.ai/registry/dist/v0/classic/effects/explosion/blast.js"></script>
<script>
const { mountCanvas, neon, EFFECTS } = OpenVFX;
const host = mountCanvas(document.querySelector('canvas'), { theme: neon, effects: EFFECTS });
host.start(); host.vfx.play('explosion.blast', { x: 320, y: 180 });
</script>
```

**By words, in a few lines.** The runtime finds effects by words in the registry's keyword index and loads the
matching effect's script when asked, so a page needs no effect script tag at all:

```html
<canvas width="640" height="360"></canvas>
<script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>
<script>
const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });
host.start();
OpenVFX.play(host.vfx, 'red explosion', { x: 320, y: 180 });
</script>
```

- `OpenVFX.play(fx, words, options)` finds the best match for the words, loads its effect script, adds the effect
  to the player (`fx.add`) and plays it with the options the words and its link ask for under yours; a link to a pair
  loads both and plays them as one combination (`fx.compose`). It always plays something: with no word matched, the
  nearest kind's lead effect, at a low `p`. It resolves with the handle.
- `OpenVFX.find(words, { limit, lang })` resolves with the matches, best first: `{ kind, id, effect, title, p, q, level,
  why, options, steps, ... }`, `kind` being `'effect'`, `'link'` or `'kind'`, `steps` every effect to play with its
  options (two for a pair), ranked by `p * q`. Colour words (`red`, `gold`), art styles (`pixel`, `cartoon`), element
  words for effects that take one (`icy`, `toxic`) and an effect's variant named in full become `options`.
  Without `lang`, search detects Cyrillic, Arabic, Hangul and Japanese kana. Otherwise vocabulary coverage
  decides whether to use Japanese for Han-only text or Spanish, Portuguese, French or German for Latin text. A translated hit reports its language in `match.lang`. Pass `{ lang: document.documentElement.lang }` to `find` or as the fourth
  argument of `play` to prefer the page language; `en` and `zh` force standard search. See
  [Other languages](KEYWORDS.md#other-languages) for the exact matching order. Dictionaries load on demand;
  `await OpenVFX.find('explosión roja grande', { lang: 'es' })` can use English keyword matches with the same
  red and size options as `big red explosion`. Passing the language skips the identification step.
- `OpenVFX.load(id)` adds one effect's script and resolves with its definition (an earlier id loads the live one). It adds each script once however
  often it is asked for, and answers from `OpenVFX.EFFECTS` for an effect already there (with `openvfx.all.js`).
- The index is fetched from `k/v1/` beside the runtime's registry, the scripts from the runtime's own folder. Pass
  `{ index: '<url>/k/v1/', scripts: '<url>/dist/v0/' }` as the last argument of any of the three to read them from
  elsewhere. These three need the page served over http(s): a page opened from disk cannot fetch the index, so use
  the script tags below there. One search fetches `manifest.json`, one small bucket file per word and the page of each
  match ([REGISTRY.md](REGISTRY.md#the-keyword-index)).
- **Pinning.** The index is rebuilt as links are judged, so the same words can give a better answer tomorrow. To keep
  a shipped game's answers fixed, pass `{ revision: '<r>' }` (the index revision; `node vfx.mjs find` prints it) to
  `find`, `load` or `play`: they then read that revision's manifest, `k/v1/m/<r>.json`, which stays published with
  its files. Or pass `{ index }` pointing at a pinned copy of the registry. Or take no index at all at run time:
- `node vfx.mjs find "red explosion" --code` prints the same page with the effect's own script tag and a plain
  `fx.play` line (an `fx.compose` line for a pair) naming the effect and its options inline, which also works opened
  from disk.
- ES modules: the resolver is exported from the core entry (`findIndexed`, `rank`, `playOptions`, `playCode`), so a
  module build can read a keyword index through its own `get(path)`.

`openvfx.js` is the runtime. It defines one global, `OpenVFX`, which holds everything the hosts, themes, elements,
event bindings and `core/index.ts` export, under the same names. So every example in
[INTEGRATIONS.md](INTEGRATIONS.md) works with `OpenVFX.` in place of an import. It also holds `VERSION`,
`EFFECTS`, the list of loaded effects, which starts empty, and `find`, `load` and `play` above.

Each effect is one more script: `classic/effects/<category>/<name>.js` for the id `<category>.<name>`. Load the
runtime first, then the effect scripts, then mount a host: a host takes its effects when it is mounted. A script in
the wrong order, loaded twice, or loaded after `openvfx.all.js` fails with a message that says what to change.
Classic scripts need no server and no header, so the page works opened from disk.

`openvfx.all.js` includes the runtime and every effect. One script tag is enough. With that file, choose the
effects the player will use before creating it. Otherwise the first warm-up prepares shaders for the whole catalog.

```js
const ids = new Set(['explosion.blast', 'heal.aura']);
const effects = OpenVFX.EFFECTS.filter(effect => ids.has(effect.id));
const fx = OpenVFX.createVfx({ effects, theme: OpenVFX.neon, unit: 40, yDown: true });
const bridge = OpenVFX.createCanvas2dBridge();
bridge.warm(fx);
```

In an async loading function, use `await bridge.warm(fx)` to wait for the shaders. Include effects used by
event bindings and combos in the selection. Filtering reduces shader preparation. To reduce the
download as well, ship `openvfx.js` and the individual scripts for those IDs.

**Modules.** The same folder holds each file as an ES module at the path of its source file, sharing one copy of
the core. A page downloads only what it names:

```html
<script type="module">
import { mountCanvas } from 'https://openvfx.ai/registry/dist/v0/hosts/canvas.js';
import { neon } from 'https://openvfx.ai/registry/dist/v0/themes/neon.js';
import blast from 'https://openvfx.ai/registry/dist/v0/effects/explosion/blast.js';
const host = mountCanvas(document.querySelector('canvas'), { theme: neon, effects: [blast] });
host.start(); host.vfx.play('explosion.blast', { x: 320, y: 180 });
</script>
```

`effects/index.js` exports `EFFECTS` with every effect. A browser imports modules from another site only when that
site answers with `access-control-allow-origin`, and never from a page's own folder on disk. That is why the classic
scripts exist.

**Sizes** measured from the 404-effect manifest, with the smaller development catalog for comparison.
One KiB is 1,024 bytes. `node tools/prebuilt.mjs` reports sizes for the current tree.

| A page loads | Files | Minified | Gzipped |
|---|---|---|---|
| `openvfx.js` and one effect script | 2 | 209.3 to 231.6 KiB | 78.8 to 86.0 KiB |
| Each further effect script | 1 | 4.5 to 26.7 KiB | 2.1 to 9.3 KiB |
| Modules with the canvas host, neon, bindings and one effect | 12 to 15 | 135.8 to 158.0 KiB | 53.9 to 62.1 KiB |
| `openvfx.all.js`, 12 effects | 1 | 302.3 KiB | 111.0 KiB |
| `openvfx.all.js`, 404 effects | 1 | 4749.5 KiB | 1560.7 KiB |

`manifest.json` in the folder lists every file with its size, its sha256 and, for a module, the files it loads.

**The folder's name.** `v0` is the major version: every 0.x release is published in `dist/v0/`, so an address a
page wrote keeps working when the library gains effects. Each release rewrites the folder. Do not pin its files
with `integrity`, and load the runtime and the effect scripts from the same folder.

[examples/no-build/](../examples/no-build/) is a small game written both ways: with script tags and with modules.

## Installed JavaScript files

```sh
node vfx.mjs add explosion.blast --to . --host canvas --theme neon --js
```

`--js` installs the same files as plain JavaScript: every path ends in `.js`, the list of installed effects is
`vfx/effects/index.js`, and `vfx/vfx.lock.json` says `"language": "js"`. The files import each other by relative
path, so a page loads them with `<script type="module">` and no bundler:

```js
import { mountCanvas } from './vfx/hosts/canvas.js';
import { neon } from './vfx/themes/neon.js';
import { EFFECTS } from './vfx/effects/index.js';
const host = mountCanvas(document.querySelector('canvas'), { theme: neon, effects: EFFECTS });
host.start(); host.vfx.play('explosion.blast', { x: 320, y: 180 });
```

- Serve the page over http. A browser does not load modules from a file opened directly.
- One `vfx/` folder holds TypeScript or JavaScript, never both. Later `add`, `update`, `verify`, `list` and `info`
  commands in a JavaScript install need no flag. Mixing is refused with exit code 2. To switch, delete `vfx/` and
  add the effects again.
- The files are checked against their sha256 like the TypeScript ones, and `verify` re-checks them.
- The JavaScript is the TypeScript with its types removed, file for file, comments kept. It comes with no type
  declarations.
- A registry that was published without its JavaScript says so, and the tool writes nothing.

## Building and publishing

TypeScript stays the only source. Both forms are generated, are never edited and are never committed.

```sh
node tools/registry.mjs && node tools/plain.mjs   # the mirror `add --js` reads in a checkout: registry/js/
node tools/prebuilt.mjs                           # the script-tag files: dist/prebuilt/v0/, and their sizes
node tools/plain.mjs --verify                     # exit 1 when the mirror is older than the registry
node tools/prebuilt.mjs --verify                  # exit 1 when the folder is not what this tree builds
```

A release carries them inside the published registry folder:

```sh
node tools/registry.mjs --out <dir>        # the TypeScript registry alone, as before
node tools/registry.mjs --out <dir> --js   # the same, plus <dir>/js/ and <dir>/dist/v0/
```

- Without `--js` the folder holds the files it held before the JavaScript existed: no `.js` file, and an
  `llms.txt` that does not mention JavaScript. With `--js`, the TypeScript registry in it is the same bytes,
  `llms.txt` gains the "No build step" section, and every address in that section is a file of the folder. So a
  release never offers files it does not hold.
- Every path in the folder has plain folder names (letters, digits, `_` and `-`) and ends in `.json`, `.mjs`,
  `.ts`, `.txt` or `.js`. The only binary files are the shipped simulation sheets `files/sheets/<name>.png`,
  their optional `files/sheets/<name>.six.png` lighting panels and the four position textures
  `files/paths/{debris,sparks,vortex,fountain}.bin`. A checksum-pinned site needs only these binary paths
  alongside the text files. Volume densities are JSON in `files/sheets/volumes/`.
- The server must send a JavaScript content type for `.js`, and `access-control-allow-origin: *` for the folder, or
  no page on another site can import the modules. Because each release rewrites `dist/v0/`, it must not be cached
  as immutable.

`tools/plain.test.mjs`, `tools/prebuilt.test.mjs` and the `add --js` tests in `tools/vfx.test.mjs` check all of
this: the same frames as the source, the same bytes from the same tree, the examples above run as written in a
headless browser, and the refusals.

## Limits

- No `.d.ts` files: an editor gives no types for the JavaScript.
- A copy of `vfx.mjs` from before `--js` existed does not know the lock's `language` field. Run in a JavaScript
  install, it would add TypeScript files. Use the copy the registry publishes.
- The prebuilt files were run in headless Chrome and Edge on Windows only.
