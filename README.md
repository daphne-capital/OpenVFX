# OpenVFX

OpenVFX is a library of ready-made game visual effects for AI coding agents: an agent adds a finished effect to a
game instead of writing particles, shaders and screen shake itself. Each effect is one small TypeScript file over a
small shared core, copied into the game as checksummed source, with no package to install.

Gallery and registry: https://openvfx.ai/ (the registry is under `/registry/`, the page for agents is
`/llms.txt`). Repository: https://github.com/open-era/OpenVFX.

**State on 14 December 2026:** the library is counted in named effects, themes (art styles) and elements:
`registry/coverage.json` counts each after `node tools/registry.mjs`, and `registry/index.json` lists the effects
and themes. Those counts are not the limit of what a game can get: on top of them every effect plays a different
take by number (`vary`), stacks its ready-made variants, takes options for each named part, and joins any other
effect in a combo, so the looks are not a product of the counts. The automatic checks were made stricter that day
to enforce the owner's rule that every effect is fully customisable, and the effects are being brought up to them:
`node tools/review.mjs status` prints which pass now. Independent review is in progress.

## Use an effect in a game

The fetch tool `vfx.mjs` is one file with no dependencies. It needs Node 22.18 or newer. The published copy is at
https://openvfx.ai/registry/vfx.mjs and reads the published registry. In a clone of this repository it is
`tools/vfx.mjs`, and it reads the checkout with no network:

```sh
node tools/vfx.mjs search coin                  # English or Chinese: node tools/vfx.mjs search 爆炸
node tools/vfx.mjs info pickup.coin             # parameters, events and a ready snippet
node tools/vfx.mjs add impact.hit-spark explosion.blast weather.rain --to ../my-game --host canvas --theme neon --events
node tools/vfx.mjs verify --to ../my-game       # every installed file still matches its sha256
```

`add` writes a `vfx/` folder into the game: the effect files, the shared runtime for that host and theme,
`vfx/effects/index.ts` (the `EFFECTS` list of what you installed) and `vfx/vfx.lock.json` (every file with its
sha256). The files are TypeScript that import each other with `.ts` paths, so bundle the game with a
TypeScript-aware bundler such as esbuild.

**When nothing fits.** `node tools/vfx.mjs find "<words>"` ranks the effects for any words, and every match carries
`p`, the chance that it fits them. When the best `p` is below 0.5, or nothing is found, `find` says so: do not
force that effect on the game. Build the effect with OpenVFX, use it in the game, and, if your policy allows
publishing code, contribute it back as a pull request. [docs/BUILD-AN-EFFECT.md](docs/BUILD-AN-EFFECT.md) says how,
with a prompt to give a coding agent.

A game with no build step, such as one HTML file, needs no bundler: `add --js` installs the same files as plain
JavaScript modules, and a registry published with its prebuilt files serves the library to plain script tags.
[docs/PLAIN-JS.md](docs/PLAIN-JS.md) has both, and [examples/no-build/](examples/no-build/) is a game written that
way.

Then, with the `canvas` host (this is the example from the header of `hosts/canvas.ts`; it type-checks and bundles
against the files the command above installs):

```ts
import { mountCanvas } from './vfx/hosts/canvas.ts';
import { neon } from './vfx/themes/neon.ts';
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountCanvas(canvas, { theme: neon, effects: EFFECTS, events: BINDINGS });
host.start();                                   // updates and draws every animation frame
const fx = host.vfx;
fx.cue('hit.heavy', { x: 320, y: 180 });        // say what happened; the binding picks the effect
fx.play('explosion.blast', { x: 320, y: 180 }); // or play one by name
const rain = fx.cue('weather.rain', { x: 320, y: 180 });
rain.stop();                                    // effects that run until stopped
```

Positions are the canvas's CSS pixels, origin top left, y down. One effect unit is 48 pixels unless you pass
`unit`. An unknown effect or event never throws: it does nothing and warns once. Every other host is set up in
[docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## Customise any effect

A game changes anything about any effect without editing it. Every effect takes the same options: colour (one colour,
a combination, exact colour roles, exact colours over life, hue, saturation, brightness), art style (another theme
for one play, or its edge, outline, pixel size, frame rate, particle shapes, font and how it blends with the picture
under it), the game's own pictures in place of particle marks, size and place (including a clip area), strength and
time, forces (gravity, wind, a floor to bounce on), sound (including the game's own audio), camera shake, zoom and
hit-stop, light, something to follow, and a callback when it ends. Each effect also has named parts, each of which
takes its own colour, size, opacity, timing, place, turn, stretch, picture and blend, at least six parameters of its
own and at least three ready-made variants, which stack. `vary` plays a different take by number, every parameter
moved inside its range the same way for the same number, so each enemy keeps its own look (`vary: enemy.id`). Give
the options for one play, for one game event (`events`) or for the whole game (`styles`). A running play is restyled
with `handle.style(changes)`, without a restart, and `fx.sequence` and `fx.compose` play several effects as one, one
after another or all at once. `combos` gives several effects one name that plays, binds to a game event, nests in
another combo and takes styles like a single effect. These lines are among the examples `registry/llms-full.txt` prints;
the tests type-check them, run them and check that every option changes the effect:

```ts
import { createVfx } from './vfx/core/player.ts';
import { neon } from './vfx/themes/neon.ts';
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';
import { toon } from './vfx/themes/toon.ts';   // install it too: --theme neon,toon

const x = 320;
const y = 180;
const fx = createVfx({
  theme: neon, effects: EFFECTS,
  events: { ...BINDINGS, 'hit.light': { effect: 'impact.hit-spark', intensity: 0.8, colors: '#ffd400' }, 'death.boss': { effect: 'boss.fall' } },   // one game event in gold, one that plays a combo
  styles: { '*': { glow: 0.7, volume: 0.8 }, 'pickup.coin': { colors: '#7cff6b', scale: 1.2 }, 'boss.fall': { hue: 30 } },   // the whole game, a combo by its name too
  combos: {   // several effects under one name
    'boss.fall': { steps: [{ effect: 'explosion.blast' }, { effect: 'lightning.strike', delay: 0.2 }], style: { scale: 1.5 } },   // together, under one style
    'boss.finale': { steps: [{ effect: 'portal.swirl', hold: 0.6 }, { effect: 'boss.fall' }], chain: true },   // one after another, with the combo above inside
  },
});
fx.play('explosion.blast', { x, y, colors: ['#ff2d95', '#7a00ff', '#fff36b'], saturation: 0.6 });   // a combination, toned down
fx.play('impact.hit-spark', { x, y, parts: { burst: { colors: '#ffffff' }, embers: { off: true } }, params: { sparks: 22 } });   // one part white, another off, its own parameter
fx.play('heal.aura', { x, y, variant: 'holy' });   // its ready-made "holy" look
fx.play('explosion.blast', { x, y, variant: ['plasma', 'huge'] });   // "huge" laid over "plasma"
fx.play('explosion.blast', { x, y, vary: 7 });   // take 7: each of its parameters moved inside its range, the same way every time
// Restyle anything: a ready-made variant, in another art style for this play only, then a second effect where it ended.
fx.play('explosion.blast', { x, y, variant: 'toxic', theme: toon, onEnd: () => fx.play('pickup.coin', { x, y }) });
// The game's own pictures in place of particle marks.
const coin = new Image(); coin.src = 'coin.png';
fx.play('explosion.blast', { x, y, shapes: { spark: { image: coin, tint: true } } });   // its sparks drawn as coins, in its colours
// Restyle a play while it runs, then play effects one after another as one.
const playing = fx.play('weather.rain', { x, y });
playing.style({ opacity: 0.6, wind: 40, parts: { farDrops: { colors: '#7cff6b' } } });   // at any moment, without a restart
fx.sequence([{ effect: 'portal.swirl', hold: 0.6 }, { effect: 'explosion.blast' }, { effect: 'impact.hit-spark', after: 0.2 }], { x, y, colors: '#7cff6b' });   // one after another, under one style
// The combos named in createVfx above: by name, through the game event bound to one, and one inside another.
fx.play('boss.fall', { x, y });   // two effects as one, by name
fx.cue('death.boss', { x, y });   // the game event bound to it
fx.play('boss.finale', { x, y, hue: 200 });   // a charge, then the combo inside it, toned for this play
```

Every option, with its range, is in [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md#customise-any-effect) and
`registry/llms-full.txt`. `node tools/vfx.mjs info <id>` lists an effect's parts, parameters and variants, with
examples that use their real names: a play, a variant, a stack of two variants and a restyle while it plays.

## Endless styles and elements

The named themes and elements are starting points. `core/mix.ts` mixes any two (`mixThemes`, `mixElements`), makes
one from another with things changed or from a colour (`makeTheme`, `makeElement`), generates style and element
number `n` of an endless family (`themeFrom`, `elementFrom`), and picks look number `n` of everything installed
(`permute`). Each result is a complete theme or element that goes wherever a named one goes. A generated style is a
starting point to look at, not a guarantee of taste.

```ts
import { createVfx } from './vfx/core/player.ts';
import { elementFrom, makeElement, makeTheme, mixElements, mixThemes, permute, themeFrom } from './vfx/core/mix.ts';
import { neon } from './vfx/themes/neon.ts';
import { toon } from './vfx/themes/toon.ts';
import { THEMES } from './vfx/themes/index.ts';
import { ELEMENTS, fire, ice } from './vfx/elements/index.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const brand = makeTheme(neon, { colors: '#ff2d95' });   // the game's own style, from its brand colour
const fx = createVfx({ theme: brand, effects: EFFECTS });
fx.play('explosion.blast', { x, y, theme: mixThemes(neon, toon, 0.5) });   // a style half way between two
const acid = makeElement({ color: '#7cff6b' });   // an element from one colour
fx.play('explosion.blast', { x, y, element: acid });
fx.play('explosion.blast', { x, y, element: mixElements(fire, ice, 0.5) });   // half one element, half the other
const level = { number: 7 };
const levelStyle = themeFrom(level.number, THEMES);   // style number 7: the same every time, so the level keeps it
fx.play('impact.hit-spark', { x, y, theme: levelStyle, element: elementFrom(level.number) });   // and element number 7
const look = permute({ effects: EFFECTS, themes: THEMES, elements: ELEMENTS }, 42);   // look number 42 of everything installed
fx.play(look.effect, { x, y, ...look.style, theme: look.theme, element: look.element });
```

[docs/INTEGRATIONS.md](docs/INTEGRATIONS.md#endless-styles-and-elements) says what each one takes. `node
tools/render.mjs <id> --mix neon~toon@0.5`, `--theme-seed 7` and `--element-seed 7` render an effect in them.

## What an effect includes

| Part | What it is |
| --- | --- |
| Sight | Layers of particles, ribbons, shader shapes and text, drawn in the game's theme. |
| Timed sound | 33 named sounds at set moments, passed to the game through `on.sound`. `hosts/sound.ts` can play them with no audio files. |
| Camera feel | Shake, hit-stop and zoom punch, passed through `on.feel` for the game to apply. `vfx.mjs info` prints them in numbers. |
| Light (optional) | A short-lived light, shown only by hosts that have lighting. |
| Reduced motion | With `reducedMotion: true`: no shake or zoom, hit-stop capped at 60 ms, no flashes or scene warps, half the particles. Some effects add their own calmer version. |
| Flash limit | At most three full-screen flashes in any second, across all effects (`flashSafe`, on by default). |
| Parameters | At least six named numbers (four for a whole-screen effect), at most 24, each with a default, a minimum and a maximum, plus `seed`, `rotation` and `text` on every play. |
| Named parts | Every drawn layer has a name, so a game can recolour, retone, resize, fade, dim, thin out, delay, speed up, move, turn, stretch, re-blend, redraw with its own picture or switch off any part. |
| Variants | At least three ready-made restyles, picked by name with `variant`, or stacked with a list of names. |
| Options | The options every effect takes, from colours to camera feel (see [Customise any effect](#customise-any-effect)). |

## Hosts

A host connects the player to one kind of game, one file each in `hosts/`. The same effect files run in all of
them. `sound` and `feel` are helpers for games that have no audio or camera system of their own.

| `--host` | For | Status |
| --- | --- | --- |
| `canvas` | A canvas you give OpenVFX to draw on: a game with no engine, a preview. | Reference host for the proofs. |
| `canvas2d` | A Canvas 2D game: effects are copied into the game's own context, at a point in its draw order. | Proof: `tools/hosts-check.mjs`, `tools/bridge-check.mjs`. |
| `three` | A three.js game using `WebGLRenderer`: effects are meshes in the game's scene. | Proof: `tools/hosts-check.mjs`, `tools/compare3.mjs`. Not `WebGPURenderer`. |
| `overlay` | A transparent canvas over a game canvas OpenVFX did not create, any engine. | The base of `phaser` and `pixi`. |
| `phaser` | Phaser 3 and Phaser 4, through the overlay. | Proof: `tools/hosts-check.mjs` (Phaser 4.2.1 and 3.90.0). |
| `pixi` | PixiJS 8, through the overlay. | Proof: `tools/hosts-check.mjs` (PixiJS 8.23.0). |
| `opengames2d` | An [OpenGames](https://github.com/open-era/OpenGames) WebGL2 Stage2D game. | Proof: `tools/opengames-check.mjs`. |
| `opengames-canvas` | An OpenGames Canvas 2D (StageCanvas2D) game. | Proof: `tools/opengames-check.mjs`. |
| `opengames3d` | An OpenGames Stage3D (three.js) game. | Proof: `tools/opengames-check.mjs`. |
| `sound` | The built-in Web Audio synthesiser for games with no audio of their own. | Measured by `tools/sound-check.mjs`. Nobody has listened to it yet. |
| `feel` | Camera shake, hit-stop and zoom punch for games with no camera system of their own. | Proof: `tools/bridge-check.mjs`. |

The proof tools run headless Chrome or Edge. They were not re-run for this page. Engines that cannot run the code
can play baked sprite sheets ([docs/SPRITE-SHEETS.md](docs/SPRITE-SHEETS.md)). Playback is checked in Phaser;
Unity and Godot import is untested.

## Claude Code plugin

The repository is also a Claude Code plugin with three skills: `openvfx-use` (add effects to a game),
`openvfx-author` (make a new effect) and `openvfx-critic` (judge someone else's effect). Install it with:

```
/plugin install openvfx --marketplace open-era/OpenVFX
```

Other agents can read the same skills as plain files in [.agents/skills/](.agents/skills/).

## The idea catalogue

[catalog/](catalog/README.md) holds 837 domains and 53,568 idea briefs. It is the brief bank behind the library:
the backlog that new effects are made from. It is not the library. An effect names the brief it came from in its
`source` field. `node tools/catalog.mjs verify` checks the catalogue.

## Licence

zlib. See [LICENSE](LICENSE).

## More

- [CONTRIBUTING.md](CONTRIBUTING.md): how a change gets in.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the core, renderers, hosts, gate and registry work.
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): how to set up each host, and sound.
- [docs/AUTHORING.md](docs/AUTHORING.md): how to write an effect.
- [docs/REGISTRY.md](docs/REGISTRY.md): the registry and the fetch tool.
- [docs/SPRITE-SHEETS.md](docs/SPRITE-SHEETS.md): sprite sheets for other engines.
- [docs/PORTABLE.md](docs/PORTABLE.md): sampled particle tracks, lights and cues, with sheets for unsupported layers.
- [docs/VIDEO.md](docs/VIDEO.md): a timeline of effects as a video file.
- [docs/TESTING.md](docs/TESTING.md): checking a game's effects in its own tests, with no browser.
- [docs/WARM-UP.md](docs/WARM-UP.md): shader warm-up, so a first play does not stall.
- [docs/PORTABILITY.md](docs/PORTABILITY.md): whether the shapes convert to WGSL, for a WebGPU renderer.
- [Offline browser games](docs/OFFLINE.md) shows how to add effects and sound to a Canvas 2D game using local scripts.
  The `llms.txt` next to the prebuilt scripts includes this example and the effect IDs in that build.
- [Quick setup](docs/PLAIN-JS.md#quick-setup) puts the combined script, a short example, an offline search tool and
  the licence in a game's `vendor/` folder with `node tools/quick.mjs --out <game folder>`.
- [Plain JavaScript](docs/PLAIN-JS.md) covers script tags and modules for games with no build step.
- [Issue tracker](https://github.com/open-era/OpenVFX/issues)
