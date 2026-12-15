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

## Script tags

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

`openvfx.js` is the runtime. It defines one global, `OpenVFX`, which holds everything the hosts, themes, elements,
event bindings and `core/index.ts` export, under the same names. So every example in
[INTEGRATIONS.md](INTEGRATIONS.md) works with `OpenVFX.` in place of an import. It also holds `VERSION` and
`EFFECTS`, the list of loaded effects, which starts empty.

Each effect is one more script: `classic/effects/<category>/<name>.js` for the id `<category>.<name>`. Load the
runtime first, then the effect scripts, then mount a host: a host takes its effects when it is mounted. A script in
the wrong order, loaded twice, or loaded after `openvfx.all.js` fails with a message that says what to change.
Classic scripts need no server and no header, so the page works opened from disk.

`openvfx.all.js` is the runtime with every effect of the library already in `EFFECTS`. One tag is enough, which is
handy for trying things out. It grows with every effect the library gains: 294 kB with 12 effects, and 4.7 MB
measured with the 404 effects of the first two waves. A game loads the runtime and the effects it plays.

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

**Sizes** (`node tools/prebuilt.mjs` prints them for the current tree). The runtime does not grow with the
number of effects:

| A page loads | Files | Minified | Gzipped |
|---|---|---|---|
| `openvfx.js` and one effect script | 2 | 203 to 223 kB | 76 to 83 kB |
| Each further effect script | 1 | 5 to 27 kB | 2 to 9 kB |
| Modules: canvas host, neon, bindings, one effect | 12 to 14 | 138 to 158 kB | 55 to 61 kB |
| `openvfx.all.js`, 12 effects | 1 | 294 kB | 108 kB |
| `openvfx.all.js`, 404 effects | 1 | 4.7 MB | 1.6 MB |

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
  `.ts`, `.txt` or `.js`. A site that pins each file of a release by checksum has to accept the `.js` ending.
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
