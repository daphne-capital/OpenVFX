# Authoring an effect

One effect is one TypeScript file: `effects/<category>/<name>.ts`, with the id `<category>.<name>`. It says what
the effect is and builds it from layers. The core draws it in every theme, element and host. You never write a
render loop, touch WebGL, or call `Math.random`.

Read these before writing:

- [`core/types.ts`](../core/types.ts): the contract. Every field is documented there, and it wins over this page.
- [`core/curve.ts`](../core/curve.ts): the motion helpers.
- [`shapes/basic.ts`](../shapes/basic.ts): how shapes are written.
- Two finished effects close to what you are making. Good ones to start from:
  [`impact/hit-spark.ts`](../effects/impact/hit-spark.ts) (a one-shot),
  [`shield/bubble.ts`](../effects/shield/bubble.ts) (runs until stopped, has an ending),
  [`weather/rain.ts`](../effects/weather/rain.ts) (a loop),
  [`transition/iris.ts`](../effects/transition/iris.ts) (a screen change).

## The loop: render, look, fix

```
node tools/render.mjs <id> --matrix     # every theme, three elements, light backgrounds, a second seed, reduced motion
node tools/check.mjs <id>               # the gate: pass or fail, with the reason for each failure
```

`render` prints the effect's timing on its first line, then the path of a PNG contact sheet, and on its last line
the path of a small `.look.jpg` copy of it: one row per look, time running left to right. **Open the copy and look
at it** (never the PNG: every picture an agent opens is re-sent with each later step). Find the worst thing, fix it, render again.
Do at least three rounds before you run the gate. The gate measures what can be measured; it cannot tell you the
effect is ugly.

Useful variations. A single row is 8 frames of 320 px. Each set of options is saved under its own name in
`.preview/`, so one sheet never overwrites another.

```
node tools/render.mjs <id> --theme toon --bg mid              # a close look at one row
node tools/render.mjs <id> --seed 5 --intensity 2
node tools/render.mjs <id> --param <name>=max                 # a declared parameter: a number in its range, min or max
node tools/render.mjs <id> --param <name>=min --param <other>=2   # repeat --param for more than one
node tools/render.mjs <id> --theme toon --from 0.1 --to 0.3   # 8 frames spread over that window, each labelled
node tools/render.mjs <id> --squash 0.45                      # ground layers as a side view shows them
node tools/render.mjs <id> --reduced
node tools/render.mjs <id> --scene                            # over a test picture, so a warp runs, not its fallback
node tools/render.mjs <id> --matrix --cell 96                 # at a small size, in every theme
node tools/render.mjs <id> --style '{"colors":"#ff2d95"}'     # restyled as a game can (Styling in core/types.ts), as JSON
node tools/render.mjs <id> --param <name>=max --extent <extentMax>   # framed on another half-size, in units
node tools/render.mjs <id> --style '{"vary":7}'               # take 7: every parameter moved inside its range
node tools/render.mjs <id> --takes 12                         # 12 takes side by side at one moment (--at s, --amount a)
node tools/render.mjs <id> --mix neon~toon@0.5                # in a style half way between two themes
node tools/render.mjs <id> --theme-seed 7 --element-seed 7    # in generated style 7 and generated element 7
node tools/render.mjs <id> --matrix --elements all            # the matrix with every named element (or a list: water,holy)
node tools/render.mjs <id> --text 1234567                     # an effect that draws text: a long number, or --text 暴击
```

A line starting `warning  OpenVFX:` under a render means an option was ignored (a misspelled name): the picture does
not show what you asked for. A theme or element named inside `--style` that does not exist stops the render.

For a looping or sustained effect, `--from` and `--to` may be past `duration`; the sheet calls `stop()` at the
time its first line prints. A `speed`, `delay` or `hold` in `--style`, or in a variant it names, stretches or shifts
the play: the sheet then follows the play as styled, and the second line says when it starts, stops and ends.
`--scene` cannot be combined with `--from`/`--to`. Without `--extent`, every sheet is framed on the effect's
`extent`, so a parameter that grows the effect runs off the cells unless you pass its `extentMax`.

## Units and framing

- 1 unit is about one character's width. y is up. Directional effects point along +x.
- The effect's origin (0, 0) is where the game plays it: the point of impact, the character's feet for an aura,
  the spot a bolt lands on.
- `extent` is the half-size of the square that contains everything drawn, at default parameters and intensity 1.
  `center` is the middle of that square when it is not the origin: a lightning bolt that stands on its origin and
  reaches 4 units up has `center: [0, 2]`. Previews, sprite sheets and the bounds check all use both.
- `extentMax` is the same half-size with the parameters at the values that make the effect largest (intensity 1).
  Give it whenever a parameter grows the effect past `extent` (a radius, a reach, an area). It must hold with all
  of those parameters at their largest together, not only one at a time: a larger radius and a longer throw add
  up. Render that combination (`--param a=max --param b=max --extent <extentMax>`) before you settle the number. The gate measures it:
  `param-reach` fails when the effect draws past it, and `extent-max-used` warns when it is far larger than needed.
  Default: `extent`. `node tools/vfx.mjs info <id>` prints it as the "largest reach".

## Rules the gate enforces on the source

- Everything drawn is a pure function of age and seed. No `Math.random`, `Date`, `performance`, timers, DOM,
  globals, `console`, or module-level `let`/`var`. Random choices come from `fx.rand` (made once per play) or are
  made for you per particle (`[min, max]` ranges, and `p.r` inside `each`).
- Colours are roles, never values: `'core'` (the hot near-white centre), `'primary'` (the effect's main colour),
  `'secondary'` (its deeper shade), `'accent'`, `'dark'` (smoke, shadow), `'light'`, `'ink'`, and three that keep
  their meaning in every theme: `'good'`, `'bad'`, `'gold'`. Set `elemental: true` when an element (the
  `ELEMENTS` list in `elements/index.ts`) should recolour the effect. A game's recolour reaches only some roles: see
  [Every effect is fully customisable](#every-effect-is-fully-customisable).
- Sprites are themed names where possible: `'spark'`, `'mote'`, `'puff'`, `'shard'`, `'flare'`. The theme picks the
  actual mark, so one file reads as neon, cartoon and pixel art, and a game's `shapes` swaps a themed name for
  another mark or its own picture. The mark `'glow'` is not themed: it is soft-edged
  in every theme (see [How the flat themes draw](#how-the-flat-themes-draw)).
- Never branch on a theme's or element's id. To adjust weight, read the numbers in `fx.look`: `edge` (0 hard, 1
  soft), `glow`, `outline`, `chunk`, `solid` (0 to 1, how much of a fade the theme turns into shrinking), `jitter`,
  `lift`, `theme.pixel`, `theme.fps`. A theme added next year must work without your file changing.
- Your effect will meet themes and elements nobody named: a game mixes two (`mixThemes`, `mixElements`), makes
  one from a colour (`makeTheme`, `makeElement`) or plays style number `n` of an endless generated family
  (`themeFrom`, `elementFrom`, all in `core/mix.ts`). So never assume one of the named themes. Branch on the
  look's own numbers: `fx.look.solid > 0` for a flat style (no see-through paint), `fx.look.edge > 0.2` for a soft
  one, `fx.look.theme.pixel > 0` for art pixels, `fx.look.theme.fps > 0` for stepped time. `themeFrom` and
  `mixThemes` only make styles that are clearly soft (`edge` over 0.2 and `solid` 0) or clearly flat (`edge` 0.2 or
  less and `solid` over 0), so those two tests always agree there; `makeTheme` makes whatever a game asks for. Do
  not assume more than that: a generated flat style may be smooth (`fps` 0) or step at 8 to 15 drawings a second, a
  soft one may have an ink outline, step at up to 30, or have art pixels (a mix of neon and pixel does), and art
  pixels run from 2 to 4 screen pixels.
- Imports only from `../../core/*.ts`, `../../blocks/*.ts` and `../../shapes/*.ts`. The file ends in `export default defineEffect({...})`,
  stays under 900 lines, and has no `any` and no suppression comments.
- Do not change anything under `blocks/`, `core/`, `render/`, `hosts/` or `tools/`. If the contract cannot express what you
  need, say so in your report; do not work around it.

### Type errors

The gate type-checks your effect file and the blocks and shapes it uses under the repository's `tsconfig.json` (the `types`
check). An effect can run and still fail it, and one such file fails the type check of the whole library. The usual
causes, and the fix for each:

| The error says | Cause | Fix |
| --- | --- | --- |
| `'x' is possibly 'undefined'` in a helper function | A helper that takes `fx` reads `fx.p.x`: outside `build` the parameter names are not known | `const { a, b } = fx.p as Record<'a' | 'b', number>;` at the top of the helper, or read `fx.p` in `build` and pass plain numbers |
| `must have a '[Symbol.iterator]()' method`, or `possibly 'undefined'` after `list[i]` | An entry read by index may be missing | `const [x, y, r] = spots[i] as [number, number, number];` or `list[i]!` when the index is known to exist |
| `'kind' does not exist in type 'Origin'` | A sprites `from` names its shape with `shape` | `from: { shape: 'point', at: [x, y] }` (also `disc`, `ring`, `arc`, `box`, `line`) |
| `'gain'`, `'glow'`, `'alpha'`, `'scale'` ... `does not exist in type` | The engine has no such option there, so it was never read | Delete it, or use the option that exists: `volume` for a sound, `opacity` and `size` in a part's style |
| `not assignable to parameter of type 'SoundName'` | Only the names in `SOUND_NAMES` (`core/types.ts`) make a sound | Pick the closest of those names |
| `'mote'` (or another themed name) `is not assignable` in a part's style | A part's `sprite` takes a mark shape or a picture, not a themed sprite name | Name a mark shape (`MarkShape` in `core/types.ts`), or leave the part's `sprite` out |

A cast (`as`) and `!` change nothing at run time. Never use `any` or a suppression comment to quiet an error.

### The seed must reach the drawing

A game plays one effect many times, and two plays must not be the same picture. The gate plays your effect with
twelve seeds and compares the frames at one instant (the `seeds` check): all twelve must differ. So take something
it draws from `fx.rand`: a start angle, a spacing, a size, a phase, the place of a spark. A small amount is enough,
and it applies to interface effects too (a tick drawn by a slightly different hand each time). The same seed must
still give the same frames, which `fx.rand` does by itself.

## Timing modes

| Mode | Meaning | Examples |
| --- | --- | --- |
| `once` | Plays for `duration` and ends by itself | hit, explosion, pickup |
| `loop` | Repeats every `duration` until stopped | rain, portal, fire |
| `sustained` | Starts, holds until stopped, then plays an ending | shield, aura, charge |
| `reactive` | Sustained, and follows numbers the game sets live (`fx.input`) | speed lines, graze sparks |
| `transition` | A screen change that signals `covered` when the game should swap scenes | iris, fade |

For `loop`, `sustained` and `reactive`:

- Every layer repeats every `duration` unless it sets `loop: false`. Use `loop: false` for the opening burst.
- A layer with `when: 'stop'` starts its clock when the game calls `stop()`. It is not faded by the release and
  ignores `close`.
- **Endings.** Without `close`, a looping or sustained layer fades over the release. Give `close` to whatever
  stands, such as a disc, circle or beam, and to particles still in flight: `size` to shrink it shut, or to swell
  and then collapse; `p` to drive the shape's own inputs, for example to spin up or wind tighter; `alpha` only for
  lights and soft glows. A layer with only `close.size` stays solid. Each curve runs over the release, 0 at the stop
  and 1 at its end, and multiplies the layer's own value. Use a `when: 'stop'` layer only for something that
  happens once at the end: a burst, motes drawn in, a light where it shuts, a sound. Flat themes need endings by
  size, not alpha: a fade is a full-size ghost in toon and a checker in pixel, and particles left in flight end as
  single blocks, so give them `close: { size }` reaching 0 within about a third of the release. Have everything at
  zero before the release ends. Check with `--from` and `--to` over the release in toon and pixel, on light and
  dark backgrounds.
- `close.p` multiplies one of the shape's inputs by its curve. Use it only on an input where scaling makes sense,
  such as a width or an offset, never on one the shader multiplies by time: scaling that changes the speed, and the
  pattern jumps.
- **Loops must close.** A stream of particles repeats every *longest life*, so the longest life must divide the
  period (period 2 s: lives up to 1 s, 0.5 s, ...). Make the period a multiple of 1/3 s (1, 2, 3 ...), which is
  a whole number of drawings in the stepped themes; anything else stutters there.

## Compose shared blocks

Use a block when the motion already has a name: a pressure wave, a rolling cloud, a branching strike.
Write a layer for what makes this effect different, such as the paving that reflects a strike. Import the block
from its module; do not edit shared files to tune one effect. `node tools/blocks.mjs` renders every block alone
in neon, toon and pixel to `.preview/blocks/library.look.jpg`.

Call `block(fx, prefix, options)` in draw order. All take `at` (seconds, default 0), `duration` (seconds),
`pos` (`[x, y]`, default origin) and `radius` (effect units, default 1). Leave room for the whole motion:
`radius` is a scale, not a bound. Use positive sizes and durations. Counts are before intensity, density and budget.
The prefix `vent` makes `smoke` into `ventSmoke`; `''` keeps `smoke`. Use different prefixes for independent copies.
`parts: { ventSmoke: { opacity: 0.45 } }` changes just the smoke. The normal part and role rules apply:
assign a role such as `cue` to the **resulting part name** before styling it with `@cue`.

```ts
import { defineEffect } from '../../core/index.ts';
import { fireBurst } from '../../blocks/fire.ts';
import { sparkStreaks } from '../../blocks/impact.ts';
export default defineEffect({
  id: 'fire.vent-pop', category: 'fire', title: 'Vent pop', timing: 'once', duration: 1, extent: 3, extentMax: 5,
  use: 'Play when a pocket of gas catches fire at a vent.', elemental: true, events: ['hit.heavy'],
  find: { en: ['vent pop', 'gas ignition', 'fire burst'], zh: ['喷火', '燃气爆燃'] }, kind: 'spray', objects: [],
  params: {
    radius: { default: 1, min: 0.5, max: 1.5, about: 'Radius of the flame.' },
    rise: { default: 0.6, min: 0, max: 1, about: 'Lift in flame radii.' },
    smoke: { default: 0.7, min: 0, max: 1, about: 'Opacity of the soot.' },
    count: { default: 20, min: 4, max: 40, about: 'Sparks in the jet.' },
    speed: { default: 9, min: 5, max: 12, about: 'Jet speed in units per second.' },
    spread: { default: 2, min: 1, max: 4, about: 'Fan angle in radians.' },
  },
  variants: { clean: { about: 'A clear flame.', params: { smoke: 0 } },
    narrow: { about: 'A tight jet.', params: { spread: 1 } }, wide: { about: 'A wide fan.', params: { spread: 4 } } },
  build(fx) {
    const { radius, rise, smoke, count, speed, spread } = fx.p;
    fireBurst(fx, 'vent', { radius, rise, smoke });
    sparkStreaks(fx, 'vent', { count, speed, spread });
  },
});
```

Costs are peak **marks / ribbon vertices / procedural quads**, sampled at 60 Hz, neon, seed 9, default options,
no pictures. A sheet replaces a procedural quad with one budgeted mark. Sprite counts vary with seed and age.
`flashLight` also emits one point light. Angles are radians, speeds units/s and accelerations units/s².

| Module in `blocks/` | Block | Parts before prefix | Other options | Cost |
| --- | --- | --- | --- | --- |
| `fire.ts` | `fireBurst` | smoke, fireball | smoke 0–1, rise, turbulence 0–1 | 0 / 0 / 6 |
| `fire.ts` | `embers` | embers | count, buoyancy, spread | 17 / 0 / 0 |
| `smoke.ts` | `smokeLobes` | smoke | lobes 2–7, spread 0–2, rise, opacity 0–1 | 0 / 0 / 4 |
| `smoke.ts` | `risingPlume` | plume, feed | height in radii, count | 9 / 0 / 1 |
| `smoke.ts` | `steamWisp` | steam, wisp | height in radii, curl 0–1 | 0 / 0 / 2 |
| `impact.ts` | `sparkStreaks` | sparks | count, dir, spread, speed, width, gravity, material, name | 24 / 0 / 0 |
| `impact.ts` | `debrisChips` | chips | same as sparkStreaks | 14 / 0 / 0 |
| `impact.ts` | `shockRing` | ring, echo | depth 0.2–1, width 0.01–0.12, material | 0 / 0 / 2 |
| `impact.ts` | `dustRing` | scorch, dust | depth 0.2–1, heat 0–1, count | 13 / 0 / 2 |
| `impact.ts` | `flashLight` | flash, light | brightness 0–3, material | 0 / 0 / 2 |
| `energy.ts` | `electricArc` | pool, bolt, forks, contact | height, width, bend 0–0.4, forks 0–5, contact delay in seconds | 0 / 792 / 2 |
| `energy.ts` | `waterCrown` | crown, droplets | lift 0.4–1.5, count | 13 / 0 / 1 |
| `energy.ts` | `healingRise` | circle, sign, motes | height, count | 14 / 0 / 2 |

`describeEffect(def, theme).layers` lists the ordinary layers. Its optional `sheetSlots` lists their requested
pictures, also in the registry record. The installer follows block imports automatically; the optional pictures
are separate. See [loading block sheets](FLIPBOOKS.md#loading-block-sheets).

## Layers

Call these inside `build(fx)`. Later layers draw on top.

| Call | Draws |
| --- | --- |
| `fx.sprites({...})` | Particles: a burst (`count`, optional `emit` window) or a stream (`rate`). Motion from `from`, `dir`, `spread`, `speed`, `gravity`, `drag`, `orbit`, `pull`, `wobble`; look from `size`, `sizeOver`, `aspect`, `rot`, `color`, `alphaOver`, `glow`. `each(p)` has the last word on every particle and must be pure. |
| `fx.field({...})` | Thousands of particles in one draw call, moved on the GPU. See [Fields](#fields-many-particles). |
| `fx.ribbon({...})` | A band along `path(s, u)` whose `head` and `tail` sweep over time: slashes, arcs, beams. |
| `fx.trail({...})` | A ribbon that follows the effect as it moves. |
| `fx.shape(def, {...})` | A quad with a small fragment shader from `shapes/`: rings, discs, bursts, or your own. |
| `fx.volume({...})` | [Procedural or baked matter](VOLUMES.md) with a required ordinary shape fallback. |
| `fx.mesh({...})` | A batch of solid triangles with a moving material. See [Ground meshes](#ground-meshes). |
| `fx.text({...})` | A number or word: damage, score, combo. Declare `needs: ['text']`. |
| `fx.post(def, {...})` | A whole-screen shape: flashes, tints, transitions. A flash must set `flash: true`. |
| `fx.light({...})` | A short-lived light, shown by hosts that have lighting and skipped by the rest. |
| `fx.feel({...})` | Camera shake (0..1), hit-stop (milliseconds), zoom punch. A game scales each with its own option: `shake`, `hitstop`, `zoom`. |
| `fx.sound(name, {...})` | A timed sound from the fixed list `SoundName`. Looping sounds set `loop: true`. |
| `fx.sim({...})` | Escape hatch: your own stepped particles (`init`, `step`, `draw`). Only when particles must react to each other or to forces over time. Scale how many it makes by `io.density`. |
| `fx.motion(fn)` | Makes the whole effect travel by itself (a projectile). |
| `fx.signal(name, at)` | A named moment the game can listen for. |

Details that are easy to get wrong:

- `space: 'ground'` lays a layer on the floor. In 3D it lies flat in the world; in 2D it is squashed by the
  game's view. Use it for shockwave rings, pools of light and magic circles, so they look right in both.
- With `dir` omitted, particles leave outward from the origin shape, and `spread` then defaults to 0, so a ring
  or disc origin gives clean radial motion. With `dir` set, `spread` defaults to 0.5 radians.
- `count: 0` or `rate: 0` draws nothing. Scale counts by `fx.intensity`.
- The game's density setting and reduced motion already thin particles for you. Do not thin them again.
- Numbers that change over time are curves: a constant, or a function of `u` (0 at the layer's start, 1 at its
  end). Helpers: `ramp(a, b, ease.outCubic)`, `fall(from)`, `fade(up, down)`, `bump(peak)`, `keys([u, v], ...)`,
  `pulse(n)`.
- A sprite's `size` is its half-width in units and `size × aspect` its half-length, along its rotation. A spark
  stretched by `aspect` is still `2 × size` wide. The flat themes enlarge marks smaller than 0.8 units, by up to
  `fx.look.chunk` (1.7 in toon, 1.5 in pixel); neon draws the size you give.
- A ribbon's `path(s, u)` is called with `s`, the place along the band from 0 (tail end) to 1 (head end), and `u`,
  the layer's time 0..1, so a band can bend and travel over its life. `width` is the full width in units over `u`;
  it may go to 0, and the band then draws nothing. `taper(s)` multiplies it along the band.
- A ribbon's colour is laid along the band, not over time: with `color: ['core', 'primary', 'secondary']` the
  tail end of the path is `core` and the head end `secondary`, and the band shows the colours between `tail` and
  `head`. A tail that closes up on a head at 1 therefore shows only the last colour. Its `alpha` is one value for
  the whole band at each moment. In toon and pixel the core turns an alpha below 1 into a thinner band (see
  [How the flat themes draw](#how-the-flat-themes-draw)), but what is left is still partly see-through: in toon,
  alpha 0.2 draws a band about a third as wide at 0.62 opacity, a grey or beige streak over the scene. To end a
  ribbon with nothing see-through in any theme, keep `alpha` near 1 and take `width` to 0, or close `tail` up to
  `head`.
- A `fx.sim` layer sees the stop through `io.stopped` (true once the game called `stop()` or `hold` ran out) and
  `io.sinceStop` (seconds since then), in `step` and in `draw`. Stop making particles then and let the old ones
  finish. Its marks are also faded by the release: fainter in a soft theme, smaller in a flat one, as particles are.
  The alpha a sim gives a mark itself is drawn as given in every theme.
- A `fx.sim` that makes things fall multiplies the gravity it applies by `io.gravity` and adds `io.wind` to its x
  acceleration, in `step`, and bounces what falls on `io.floor` (the game's floor in the sim's own units, or null). That is how a game's `gravity` and `wind` options reach it: 0 for a top-down game, -1 to
  fall upward. Sprites need nothing: the core multiplies their `gravity` and adds the wind. Never fake a fall or a
  rise with a sprite's `dir` and `speed` (a downward or upward `dir` with no `gravity`) or an `each()` that writes
  `y`: the game's `gravity` and `wind` cannot reach it. Give the sprites real `gravity` instead, negative for
  something buoyant that rises (embers, bubbles, motes). The gate's `forces-kept` fails sprites that declare `gravity` while `gravity: 0`
  changes nothing, and warns for a sim that ignores it; a fall faked with `dir` and `speed` alone it cannot see, so
  the critic looks for it.

### Ground meshes

```ts
fx.mesh({ name: 'stones', geometry: 'chunks', count: 14, size: u => 0.16 * (1 - u),
  speed: 2, lift: 3, gravity: 8, drag: 0.6, spin: 7, variation: 0.4, fallback: 'none' });
fx.mesh({ name: 'shell', geometry: 'dome', size: u => 2 * (1 - (1-u)**3), erode: u => u,
  color: 'primary', color2: 'secondary', color3: 'core', rim: 0.7, emissive: 0.6,
  fallback: { shape: ring, spec: { size: u => 2*u, color: 'primary', alpha: u => 1-u } } });
```

`name`, `geometry`, `size` and `fallback` are required. Use a plain shape for Canvas 2D (`ring` above is
from `shapes/basic.ts`), or `'none'` only if the other layers carry the moment. Its own spec supplies the
fallback's timing and appearance. Every kind takes `count` (default 1, density-scaled, up to 4096), seeded
`variation` (0..1), and `size` as a constant or curve of normalized layer age. The gate counts each copy's
vertices against the same 6000-vertex budget as ribbons. Each batch is one draw item.

| Geometry | Size | Vertices per copy |
| --- | --- | ---: |
| `shards` | Tumbling wedge radius | 24 |
| `chunks` | Faceted stone radius | 72 |
| `dome` | Hemisphere radius | 1056 |
| `ring3` | Outside torus radius | 1152 |
| `cracks` | Length of a forked ridge | 96 |
| `column` | Cylinder height | 192 |
| `spikes` | Cone height | 42 |

`pos` is `[right, away, height]` in effect units. `radius` places copies around the origin. `rot` turns the
batch on the ground; `tilt` tips it off the ground (radians). Both and `radius` can be curves. `speed` launches
outward and `lift` upward in units/s. `gravity` pulls down in units/s²; `spin` is radians/s. Shards and chunks
start with speed 1, lift 1.5, gravity 4 and spin 6; other meshes start still. The same closed-form drag, wind,
gravity multiplier and floor bounces as particles apply to flight. Three uses the scene's ground and depth test;
the flat view looks down 30° before the host projection, in addition to any ground squash. Flat hosts preserve
layer order rather than writing scene depth.

The material shades `color` against `color2` with a key and up to four of this play's lights (`lights: true`).
`color3` lights the rim and dissolving edges. `erode` sweeps scrolling noise from intact (0) to gone (1);
`alpha` controls coverage and `emissive` sends a share to bloom. Use roles, never literal colours.

### Fields: many particles

```ts
fx.field({ name: 'embers', count: 12000, emit: 0.4, life: [0.8, 1.6], sprite: 'spark', from: { shape: 'disc', r: 0.4 },
  speed: [1, 4], gravity: 0.3, drag: 1.2, size: [0.02, 0.05], sizeOver: u => 1 - u,
  color: ['core', 'primary', 'secondary'], alphaOver: u => 1 - u * u, glow: 0.8,
  flow: { strength: 0.9, scale: 0.7, scroll: 1 } });
```

`fx.field` takes the options of `fx.sprites` and draws them as one item whose particles are computed in the vertex
shader, so a count in the tens of thousands costs about what a few hundred sprites cost. Use it when the number of
particles is the look: dust storms, ember showers, swarms, spray, snow.

- It has no `each`, `world`, `wobble` or `velocityStretch`: nothing runs per particle on the CPU.
- `color` is one role, or a list of roles the particle passes through over its life.
- `flow` adds curl motion: `strength` in units/s, `scale` the eddy size in units, `scroll` how fast the eddies change.
- Curves over life (`sizeOver`, `alphaOver`, colour) are sampled at 17 ages. Keep them smooth.
- Canvas 2D draws the first 1024 particles of the same stream. The same index is the same particle everywhere, so a
  lower density keeps a subset of the full picture.
- A field keeps its mark when a game replaces the sprite with a sheet of frames.
- The gate counts a field's particles apart from sprite marks; its reach, energy and endings are measured as for sprites.

#### Fields in three dimensions

For a stretched or animated sprite, `flight: { from3d: { shape: 'sphere', at: [0, 0, 0], r: .02 }, tilt: .2, dragZ: 1, flowZ: .1 }` gives a floor-view spray depth without losing its sprite cursor. Keep `from` for the planar projection. For an unstretched role-coloured spray, `flight.path` and `flight.pathScale` can select an instanced track. [Matter shapes](VOLUMES.md#automatic-matter) can use volumes automatically; `volumetric: false` keeps a shape flat.

Use `from3d` instead of `from` to fill a volume. A point-sized sphere still launches in every direction.

```ts
fx.field({ name: 'spray', sprite: 'mote', count: 100000, life: 1.6, size: 0.008,
  color: ['core', 'primary', 'accent'], from3d: { shape: 'sphere', r: 0.08 },
  speed: [0.4, 1.9], gravity: 0.8, gravityZ: -0.2, drag: 0.6, dragZ: 0.9,
  flow: { strength: 0.12, z: 0.25, scale: 0.7 } });
```

- `from3d.at` is `[x, y, z]`, default `[0, 0, 0]`. In the usual three.js floor view, positions use
  right, height and depth in world space; the quads still face the viewer. In a screen view the host
  projects the cloud onto its plane. With `space: 'ground'` the third axis is the ground normal instead.
- `sphere` fills radius `r` uniformly. Omit `dir` and `tilt` for radial flight. `box` fills full dimensions
  `w`, `h`, `d`. `cone` fills height `h`, base radius `r`, starting at its tip. Its rays point out from the
  tip, along an axis set by `dir` (default up) and `tilt`. The radius-to-height ratio sets the cone angle.
- `tilt` is the angle out of the xy plane in radians. `dir` and `spread` remain planar azimuth and width.
  `gravityZ` is signed acceleration, `dragZ` defaults to `drag`, and `flow.z` is signed velocity amplitude
  in units/s. `depth` remains a separate random offset. Leave the new options out for the original field.
- Use `budget: { particles: 8000 }` on the player to share an upper limit across plays. Zero drops the
  particles. Large counts are not free: overdraw grows with the area of the quads.

#### Baked paths

```ts
fx.field({ name: 'chips', path: 'debris', pathScale: 0.8, sprite: 'shard', count: 2500,
  life: 1.8, size: [0.01, 0.025], spin: [-8, 8], color: ['core', 'secondary', 'dark'],
  dir: Math.PI / 2, spread: 2.3, speed: [1.8, 4], gravity: 7, drag: 0.7 });
```

`path` names `debris` (floor and rounded obstacles), `sparks` (shower and rebound), `vortex` (rising
spiral) or `fountain` (upward spray). Install only the pairs you want, for example
`node tools/vfx.mjs add --path debris --path sparks --to my-game`. Serve `my-game/vfx/paths/` as static files.
Load before playing, outside the effect. No asset is fetched by the player itself.

```ts
import { createVfx, describeEffect, loadFieldPaths } from './vfx/core/index.ts';
const names = describeEffect(effect, theme).fieldPaths ?? [];
const fieldPaths = await loadFieldPaths(names, './vfx/paths');
const game = createVfx({ effects: [effect], theme, fieldPaths });
```

The same `fieldPaths` option goes to a host. Loading rejects missing or malformed pairs. To use the
fallback, omit the failed set. Without its data the layer follows its analytic launch; give it useful
`speed`, `dir` and forces. With data, `life` retimes the whole track and `pathScale` scales displacement
from the sampled origin. Launch velocity and acceleration are replaced by the recorded flight. Wind,
gravity styling, lift, flow, orbit, pull, the optional slide floor, size, spin and colour still apply.
The recorded collisions do not interact with game geometry. Canvas samples the same paths for its capped
prefix. The portable exporter renders the field as an isolated sheet, not a list of 100,000 tracks.

`node tools/pathbake.mjs --ship` rebuilds `paths/`; `--verify` compares the exact bytes without writing.
Both accept `--out <directory>`. Each JSON describes a raw RGBA8 `.bin` texture in row order
(`openvfx-path-rgb10-v1`): 96 columns from birth to death, 512 rows per take, three takes. `duration`
is the original number of seconds. R, G and B hold the low eight bits of x, y and z. The low six bits of A
hold their high two bits in that order. Decode each coordinate as `(value - 512) / 192` effect units.
The shader interpolates adjacent columns. The seed selects a take, rotation, reflection and a small
endpoint-preserving time shift. Above 512 instances the same tracks repeat at different angles and phases;
these are not 100,000 independent simulations. `decodeFieldPath(name, metadata, bytes)` accepts a pair
already in memory. Use `node tools/field-view.mjs` for a headless comparison and synchronized timings.

### Matter shapes

[`shapes/matter.ts`](../shapes/matter.ts) holds eight shapes that draw volume instead of flat marks. Each takes three
colour roles (`color`, `color2`, `color3`) and a few parameters to animate:

| Shape | Draws | Animate |
| --- | --- | --- |
| `fireball` | An expanding detonation | `age` 0 to 1; `color` the hottest light, `color3` the smoke |
| `flame` (named `matter-flame`) | A looping upright flame with a hot foot | `sway` for gusts, `width` as it dies down |
| `billow` | A rolling smoke bank | `light` toward the flash, then `age` 0 to 1 to tear it apart |
| `shockfront` | A pressure wave with an inner reflection | `radius` 0.1 to 0.9, `breakup` up to 1 |
| `core` | A charged nucleus with twisting filaments | `radius` pulse, `corona` on release |
| `flow` | Streaming bands for beams and auras | stretch along x; `erosion` 0 to 1 to dissolve |
| `splash` | An upright splash crown | `age` 0 to 1: rise, beads, fall |
| `scorch` | A charred scar with glowing fissures | `heat` 1 to 0, then fade the layer |

```ts
import { billow, fireball, scorch } from '../../shapes/matter.ts';

fx.shape(scorch, { name: 'scar', space: 'ground', size: R, dur: 2.4, color: 'secondary', color2: 'primary', color3: 'core',
  p: { heat: u => 1 - u }, alpha: u => 1 - u * u * u });
fx.shape(fireball, { name: 'fire', size: u => R * (0.5 + 0.7 * u), dur: 0.7, color: 'core', color2: 'primary', color3: 'secondary',
  p: { age: u => u }, glow: 0.9 });
fx.shape(billow, { name: 'smoke', at: 0.15, size: u => R * (0.8 + 0.6 * u), dur: 1.6, color: 'secondary', color2: 'primary', color3: 'core',
  p: { age: u => u, light: u => 2.3 * (1 - u) }, alpha: u => 1 - u });
```

Build an effect from matter first (the body), then add sprites, ribbons and lights as accents. One matter shape with
the right timing reads better than six flat rings.

### Materials keep their order of colours

A material says **how a layer uses its palette**, not which hues to use. An element supplies a palette, lift,
jitter and other styling to a whole play. Shared names use the element id: `lightning` for electricity, `ice`
for frost, `earth` for dust, `poison` for acid and `holy` for radiant light. A fire layer can still be played
with the water element. Neither is a part's purpose (`physical`, `light`, `cue`, `ornament`) or an impact surface.

```ts
// Import materialShape and materialPaint from core/index.ts and flame from shapes/matter.ts.
fx.shape(flame, { name: 'flames', size: 1, ...materialShape('fire') });
fx.sprites({ name: 'sparks', sprite: 'spark', count: 24, speed: [1, 3], life: 0.6, size: 0.06,
  color: materialPaint('embers') });
```

`materialPaint(id)` gives a role ramp over a sprite or field particle's life, or from tail to head along a
ribbon or trail. Use `materialPaint(id, 'head')` to start the law at the head. Pass the returned array directly:
copying just its entries drops the declaration. To use fewer stops or hold one longer, declare `material: 'fire'`
on the layer and give your own ordered `color` array. `materialShape(id)` gives the three slots for a matter
shape (highlight, body, shade); check that a custom shader uses those slots in that order. With a game palette,
`accent` shares the highlight with `core` so the fourth colour still has a place.

The [material table](../core/materials.ts) sets lightness in the resolved palette, after part styling, without
sorting or replacing its hues. On light backgrounds, **invert** puts the strongest contrast at the source and
the quietest at the cooling end, except where an ink outline already sets the source off. **Keep** leaves the
dark end dark. Smoke and mist mute saturation, as do opposing trim colours on fire and sparks, unless the game
supplies the palette. Exact role overrides and explicit colour stops take precedence over the law.

| Material | Axis | Roles in order | On light | Why |
| --- | --- | --- | --- | --- |
| `fire` | Heat | core → accent → primary → secondary → dark | Invert | The pale heart cools to char. |
| `smoke` | Thinning | dark → secondary → primary → accent → core | Keep | Dense soot disperses and catches more light. |
| `embers` | Heat | core → accent → primary → secondary → dark | Invert | Sparks lose white heat quickly and linger on secondary. |
| `lightning` | Charge | core → accent → primary → secondary → ink | Invert | The channel outshines the corona. |
| `ice` | Thickness | core → accent → primary → secondary → dark | Keep | A glint gives way to a shaded fracture. |
| `water` | Depth | core → primary → accent → secondary → dark | Keep | Surface light falls off with depth. |
| `steam` | Thinning | secondary → primary → accent → core → light | Keep | Vapour disperses into bright mist. |
| `earth` | Density | core → primary → accent → secondary → dark | Keep | Lit dust settles into heavier grit. |
| `poison` | Concentration | core → accent → primary → secondary → dark | Keep | Bright foam breaks over deep residue. |
| `holy` | Radiance | core → accent → primary → secondary → dark | Invert | Light falls off through the halo. |
| `shadow` | Transmission | ink → secondary → primary → accent → core | Keep | The umbra softens into a fringe. |
| `blood` | Drying | core → primary → accent → secondary → dark | Keep | A wet glint fades to a stain. |

### Lens shapes

[`shapes/lens.ts`](../shapes/lens.ts) bends, blurs or re-exposes the picture behind an effect. Five are warps, drawn with
`fx.post(shape, { anchored: true, fallback })`; a host without the game's picture draws the fallback shape instead, so
always give one unless the other layers carry the moment (`'none'`).

| Shape | Does | Parameters (defaults) |
| --- | --- | --- |
| `radialBlur` | Zoom streaks out of the anchor, easing to rest | `strength` 0.095, `decay` 2 |
| `fringe` | Splits red and blue toward the edges | `strength` 0.006, `falloff` 1.5 |
| `shockLens` | A travelling pressure crest that bends the scene | `start` 0.15, `end` 3.5, `width` 0.48, `strength` 0.16 |
| `heatBlur` | Rising air above the anchor | `width` 1.3, `height` 1.8, `grain` 0.38, `rise` 1.7, `strength` 0.12 |
| `focusPull` | A soft-focus pulse outside a sharp disc | `radius` 0.8, `feather` 0.9, `strength` 0.014 |
| `exposure` | A flash to a bright tint, a dip into shadow, a recovery. A flash, not a warp | `peak` 0.55, `dip` 0.18, `split` 0.24 |

```ts
import { ring } from '../../shapes/basic.ts';
import { exposure, shockLens } from '../../shapes/lens.ts';

fx.post(shockLens, { name: 'pressure', anchored: true, dur: 0.5, p: { strength: u => 0.16 * (1 - u) },
  fallback: { shape: ring, spec: { size: u => 3.5 * u, color: 'primary', alpha: u => 0.5 * (1 - u) } } });
fx.post(exposure, { name: 'flare', dur: 0.14, color: 'core', color2: 'secondary' });
```

Keep a lens short and small: it is the accent of a heavy moment, not a layer of every effect. `exposure` is counted
by the flash limiter and left out in reduced motion, like every flash.

### Velocity stretch

`fx.sprites({ ..., velocityStretch: 0.6 })` draws each particle longer along its motion, in proportion to its speed, so
fast sparks read as streaks and slow ones as dots. `{ amount: 0.6, max: 4 }` caps the length at `max` times the
particle's size (default 5). It is off in reduced motion and for sprites a game replaced with a picture.

## Every effect is fully customisable

Every effect in OpenVFX is required to be fully customisable: a game can change anything about any effect,
without editing it. The core applies the options every effect takes: `Styling` in
[`core/types.ts`](../core/types.ts), from colours, size, stretch, speed and intensity to glow, sound, camera feel,
the theme's settings and named parts, and the richer values in [`core/options.ts`](../core/options.ts): the game's
own pictures, colour stops, `blend`, a `floor`, a `clip` area and its own audio. A game can also restyle a play
while it runs (`handle.style`) and chain plays (`fx.sequence`, `fx.compose`). `registry/llms-full.txt` lists them all
under "Customise any effect". Your file must not defeat them, and must add what only it can give: named parts,
parameters and variants.

**Name every drawn layer.** Every `sprites`, `ribbon`, `trail`, `mesh`, `volume`, `shape`, `post`, `text`, `light` and `sim` layer
has a `name`. By that name a game recolours, retones, resizes, fades, dims or thins out a part, starts it later,
plays it faster, moves, turns or stretches it, lays it over the scene with another blend, draws its particles as
another mark or its own picture, or switches it off (`Styling.parts`).

- lowerCamelCase, one plain word or two for what the player sees: `ring`, `sparks`, `flash`, `smokeTrail`. Never
  how it is made (`layer2`, `quad`, `glowSprites`).
- Layers that make one thing together share a name: a ring drawn as a shape with a light at its centre can be one
  `ring`.
- Three to eight parts. The effect must still read with any one of them switched off.
- `describeEffect(def, theme).layers` in `core/describe.ts` lists each layer with its name. After
  `node tools/registry.mjs`, `node tools/vfx.mjs info <id>` prints the parts with their kinds, and the count of
  layers that still have no name.

**Paint with roles a recolour reaches.** One colour from the game sets `primary`, `good`, `bad` and `gold` to it,
works out `secondary` and `accent` from it, and pulls `core` from it toward white, or toward black over a light
background (`backdrop: 'light'`), where a pale core would vanish. A list of colours is laid in turn on the roles
your effect really paints: the main colour first (when it paints `primary`, `good`, `bad` or `gold`), then
`secondary`, `accent` and `core`, skipping any it does not paint, so every colour of the list lands on something
drawn. A part's own list is laid on what that part paints. `dark`, `light` and `ink` keep the theme's colours
unless the game names them in an object. So:

- Paint a real share of the effect with at least three of `primary`, `secondary`, `accent` and `core`, so a
  list of three colours shows three. A role painted only on a fringe or a glint shows its colour on almost nothing:
  the gate's `colours-all-seen` changes the second and the third colour of a list and measures
  how much of the effect follows.

- Paint the body of the effect with `core`, `primary`, `secondary` and `accent`. Use `good`, `bad` or `gold` where
  that is the meaning: a heal, a curse, a coin.
- `dark` is for real smoke and shadow, `light` for small paper-white highlights and `ink` for outlines. Never paint
  the body of an effect with them, on any backdrop: a game's one colour or list of colours sets only `primary` (and
  `good`, `bad` and `gold` with it), `secondary`, `accent` and `core`; `light` and `dark` keep the theme's unless
  the game names them in an exact role object (`colors: { light: '#ffe0e0' }`). Rain that painted its water with
  `light` over light backgrounds turned only half of each streak when recoloured, and left its splashes blue.
  Anything a game would expect to change colour is painted with `primary`, `secondary`, `accent` or `core` on
  every backdrop. Check a one-colour recolour on dark and on light in every theme:

  ```
  node tools/render.mjs <id> --theme <each theme> --style '{"colors":"#ff2020"}'
  node tools/render.mjs <id> --theme <each theme> --style '{"colors":"#ff2020"}' --bg light
  ```
- Never write a colour into a shape's GLSL. Colour it with `c0`, `c1` and `c2`, the layer's `color`, `color2` and
  `color3`.
- Never paint a layer with a colour function built at build time from fixed colours or from `fx.look.rgb` (a
  `color: (u, r) => mixRgb(...)` over colours you read once). The core resolves a part's own colours by role, so a
  game's `parts: { <name>: { colors } }` cannot reach a colour you already worked out: the part keeps it. Use a role
  (`color: 'primary'`) or a gradient of roles over the layer's life (`color: ['core', 'primary', 'secondary']`).
- Never fix a size, a count or a time that `scale`, `intensity`, `speed` or `density` should change. The core
  applies those; scale counts by `fx.intensity` as before.
- An effect that draws something in a fixed dark or light tone unless the game recolours it asks
  `fx.recoloured()` (or `fx.recoloured('<part>')` for one part): true when the game gave the play, or that part,
  colours of its own. Never guess it from the colours: a brightness setting or a theme whose gold matches its
  primary would fool you. A tone (`hue`, `saturation`, `brightness`) is not a recolour. A game may recolour the whole
  effect and one part on top of that: `fx.recoloured('<part>', true)` is true only when that part has colours of its
  own. Ask it wherever one colour given to a part must show as that colour (a part painted in the hot `core`, which one
  colour makes nearly white), and check the part recoloured alone and on top of a recolour of the whole effect.

**Keep what must stay on its path out of the particles.** The core adds the game's `wind` and `lift`, and an
element's own lift (fire rises), to every particle layer, with no opt-out: no effect may defeat the game's forces.
So a body drawn as long-lived particles is pushed off its own path while the rest stays on it (a bolt's head ran
two units ahead of its trail at `wind: 40`). Anything that must stay on a path or at a point (a projectile's head,
a core, a marker, anything a signal or a sound is timed to) is a shape, a ribbon or a trail that rides the path.
Particles are for what may be blown about: embers, sparks, smoke, debris.

**Leave the newer options their way in.** The core applies `blend`, pictures, a part's timing, place, turn and
stretch, a `floor`, a `clip` and a restyle while the play runs; there is nothing to write for them, but a file can
still break them:

- What the core puts back after an `each` callback: when the game asks for a `blend`, `p.glow` is set again to that
  blend's added light (all for `'add'`, none for `'normal'`), and a particle that started above a `floor` is held
  at the floor. So `each` can no longer break the blend or let a particle through the floor. Anything else `each`
  writes stands.
- So never set `p.rgb` to a colour of your own in `each`: the core has set it from the colours the game asked for,
  and does not put it back, so your colour defeats the recolour. A `p.glow` that `each` scales or sets is kept only
  when the game asks for no blend; fade with `alpha` where you can.
- Do not move particles by writing `p.x` or `p.y` in `each`: the game's `gravity` and `wind` and the bounce on a
  floor have already been applied, and what you write replaces them for that particle. Move them with the layer's
  own fields instead (`dir`, `speed`, `gravity`, `drag`, `orbit`, `pull`).
- A layer's look comes only from what its build is given: `fx`, the parameters, the age and the seed. A restyle
  while the play runs builds the layers again and goes on from the same age, so a layer that reads module-level
  state (a `const` object or array the build writes into and reads back later) is not rebuilt the same, and the
  play jumps. The gate already refuses module-level `let` and `var`.
- Use themed sprite names and roles, so `shapes`, a part's `sprite` and a recolour all reach the part.
- A part drawn with `fx.shape` takes a game's `sprite` too. A mark is drawn in place of each shape of the part:
  where the shape is, as large as its `size` box, turned by its `rot`, in its first colour, fading as a particle
  does. A picture is drawn once for the part, where its first shape is, so put a part's largest shape first. So a
  head that must ride a path can be shapes and still be swapped for the game's own art. Ribbons, trails, text,
  lights and full-screen layers have nothing to swap.

**Declare at least six parameters**, or four for a whole-screen effect; `defineEffect` allows up to 24. For each
main part, expose what a game would want different:

- how many: a count or a rate;
- how big: a radius, a length, a width;
- how fast or how long: a speed, a life, the length of a phase;
- its shape: a spread, a number of points, a curl, a wobble.

Defaults keep the look you intended. Choose ranges that look right at both ends and with every parameter at its
largest together. Give `extentMax` when a parameter grows the effect. Each parameter must visibly change the
effect across its range. At both ends of every range each named part still draws something; only a range that
starts at 0 may switch a part off, at that 0, and then the parameter's `about` says what 0 does ("0 for none", "0
leaves a plain ring"). The gate's `parts-at-ends` warns when the words are missing and fails a part silenced
anywhere else.

A game can also ask for a take by number (`vary: 7`, or `vary: { seed: enemy.id, amount: 1 }`): the core moves
every parameter you declare at once, each to a point of its range picked by the number and the parameter's name.
So a range must look right at every point in any mix with the others, not only at its ends: look at a dozen takes
side by side with `--takes 12` (framed on `extentMax`), and narrow a range that gives a broken take. Only
parameters move, so a take is only as varied as what you declared.

**Give it variants.** `variants` in the definition are named, ready-made restyles: each a `Styling` with an `about`
sentence, which a game picks with `variant: '<name>'`. Every effect declares at least three. A good variant:

- is a look a game would ask for by name: `toxic`, `holy`, `mini`, `slow`, `huge`, `frost`; not `v2` or `alt`;
- differs clearly from the plain effect and from the other variants, in more than colour where it can: a recolour
  with its own parameters (fewer, bigger sparks), a part switched off, a slower or larger version;
- is built only from the options every effect takes, the effect's own parameters (inside their ranges), its named
  parts and the sounds it makes; colours in a variant are written as colours (`'#7cff6b'`), as a game writes them.
  The newer options are open to it: colour stops, `blend`, and a part's hue, saturation, brightness, delay, speed,
  offset, rotation, stretch and blend (a `heavy` whose sparks start a beat late, a `void` that multiplies).
  `reverse: true` is open to it too, on an effect that plays once, as a transition or as a loop: a `rewind` or
  `gather` that runs the effect backwards. Leave `floor`, `clip`, `repeat`, pictures and audio files to the game:
  they are in its coordinates and its files, and a repeated play outlasts the effect's stated duration;
- has an `about` of one plain sentence: what it looks like and when to pick it.

`defineEffect` refuses more than 12 variants, a name that is not lowerCamelCase, an `about` under 8 characters and
a variant that names another variant. The gate refuses fewer than three (`variants-enough`), a parameter out of
range, a part or a sound the effect does not have (`variant-valid`), and a variant that draws the same as the plain
effect or as another variant, does not end empty or goes past its reach: its `extentMax` (or `extent`) times its own
`scale`, `stretch` and `intensity`, times 1.3 (`variant-works`). A game names a variant in a play, a binding or a
style, or a list of them to stack (`variant: ['toxic', 'mini']`, each laid over the one before); the variants go
just under the style that names them, so what that style and every nearer one say is laid over them. Variants that
change different things stack best: `node tools/vfx.mjs info <id>` prints a stack of two of yours. A variant under a
take by number is where the take starts from. A game can also play the effect in a combo with any other
(`combos` in its player's options); there is nothing to write for that.

**Look at it restyled.** Render what a game will do to it, and open each sheet:

```
node tools/render.mjs <id> --style '{"colors":"#3cf0ff"}'                         # one colour
node tools/render.mjs <id> --style '{"colors":["#ff2d95","#7a00ff","#fff36b"]}'   # a combination
node tools/render.mjs <id> --style '{"colors":"#ffffff"}' --bg light              # white over a light background
node tools/render.mjs <id> --style '{"parts":{"<part>":{"off":true}}}'            # each part off, one at a time
node tools/render.mjs <id> --style '{"parts":{"<part>":{"colors":"#00ff66"}}}'    # one part recoloured
node tools/render.mjs <id> --style '{"scale":2}' --extent <2 x extent>            # twice the size
node tools/render.mjs <id> --style '{"speed":0.5}'                                # slow motion
node tools/render.mjs <id> --style '{"variant":"<name>"}'                         # each variant
node tools/render.mjs <id> --style '{"variant":["<name>","<other>"]}'             # two variants stacked
node tools/render.mjs <id> --style '{"parts":{"<part>":{"delay":0.2,"offset":[0.5,0],"hue":90}}}'   # a part retimed, moved, toned
node tools/render.mjs <id> --style '{"colors":"#3a0066","blend":"multiply"}' --bg light   # darkening a bright scene
node tools/render.mjs <id> --style '{"colors":[{"at":0,"color":"#ffffff"},{"at":1,"color":"#ff2d00"}]}'   # colour stops
node tools/render.mjs <id> --style '{"theme":"pixel","hue":120}'                   # another art style, turned hue
node tools/render.mjs <id> --style '{"gravity":0,"wind":40}'                      # a top-down game, a breeze
node tools/render.mjs <id> --param <name>=min
node tools/render.mjs <id> --param <name>=max --extent <extentMax>
node tools/render.mjs <id> --style '{"vary":7}'                                   # a take by number
node tools/render.mjs <id> --takes 12 --amount 0.5                                # 12 takes as a plain vary number gives
```

The sheet's own parameters and intensity win over the same keys in `--style`: set those with `--param` and
`--intensity`. A recolour must change most of what you see. With any part off, the rest must still read. At each
end of each parameter, the effect must still be the same idea and look different from the default.

**What the gate checks.** `material-order` (warning): only on layers that declare a [material](#materials-keep-their-order-of-colours),
checks the order of roles and their resolved lightness in the standard and cinematic themes, on dark and light,
including reduced motion. It cannot tell where a custom shader puts each colour. `parts-named`: every drawn layer has a name. `params-enough`: at least six parameters,
four for a whole-screen effect. `param-works`: each parameter visibly changes the effect. `style-kept`: a recolour
changes most of what is drawn, each part can be switched off, and opacity, scale and speed hold. `tone-kept`: `hue`
and `saturation` move its coloured light. `forces-kept`: `gravity: 0` changes an effect whose particles fall.
`play-equals-game`: a theme or reduced motion asked for one play draws what a whole game in that theme draws.
`param-reach`: with its parameters at their largest, the effect stays inside `extentMax`. `variants-enough`,
`variant-valid`, `variant-works`: as above. `variants-stack`: every two variants stacked, in either order, build and
draw with no warning. `restyle-live`: restyled while it plays, it draws from then on what a play started with that
style draws (a sim need only take the restyle). `blend-kept`, `parts-placed`, `pictures-kept`, `clip-kept`,
`floor-kept`: a blend, a part's offset, delay, speed and tone, the game's pictures, a clip area and a floor each
reach everything they should; a sim that never reads `io.floor` and draws under the floor is warned about.
`vary-holds`: eight takes by number (four seeds, at amounts 0.5 and 1) build with no warning, stay inside 1.3 times
`extentMax`, end empty, seek as they step, repeat exactly, and more than half look different from the plain play.
`combo-holds`: in a combo with another effect, together and as a chain, under a shared recolour and scale, it draws
what a play given that style draws, the combo ends by itself and calls `onEnd` once, and `stop()` and `kill()` end
it. `parts-at-ends`: at both ends of each range every named part still draws (see above). `colours-all-seen`:
changing only the second, or only the third, colour of a list changes a real share of the effect's coloured light
in every theme, over dark and over light. `recolour-everywhere`: after a one-colour recolour little of the theme's
own colour is left, over light too, for the whole effect and for each part recoloured alone.

## Writing a shape

A shape is a few lines of GLSL ES 3.00 that return straight-alpha colour for a point `uv` in -1..1:

```ts
export const ring = defineShape({
  name: 'ring',
  about: 'A circle line.',
  params: { radius: 0.7, width: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float d = abs(length(uv) - p_radius) - p_width * 0.5;
  return vec4(inked(c0, d), fill(d));
}`,
});
```

- Parameters are read as `p_<name>` and can be animated from the effect: `p: { radius: ramp(0.2, 0.9) }`.
- `c0`, `c1`, `c2` are the layer's `color`, `color2`, `color3`.
- `U` is the layer's time 0..1 and `T` the seconds since it began. In a looping layer `T` keeps counting across
  periods and `U` wraps. They are macros: do not declare variables with those names.
- `PLAY` is a random number 0..1 fixed for the whole play. `SEED` is fixed per layer and, in a looping layer,
  changes every period; use `PLAY` for anything that must hold still across periods.
- `SIZE` is the quad's half-width and half-height in units, for detail that should keep its real size as the
  shape grows. `ASPECT` is width over height. For `fx.post`, `uv` spans the screen and
  `(uv - ANCHOR) * vec2(ASPECT, 1.0)` gives round coordinates centred on the effect.
- Always turn a distance into coverage with `fill(d)`, `stroke(d, w)` or `halo(d, r)`, and colour filled areas
  with `inked(rgb, d)`. `fill`, `fillw` and `stroke` apply the theme's edge softness and `inked` its ink outline.
  Use `fillw(d, s)` for a small detail inside a large shape (`s` is about the detail's size as a share of the
  quad), so its edge is not softened as if it were the whole shape.
- In pixel themes every fragment of one art pixel gets the same `uv`, so a shape is computed in whole art pixels:
  `fill`, `fillw`, `stroke` and `inked` give hard edges, and a `stroke` is never thinner than one art pixel.
  `PIXEL` is the size of one art pixel in `uv` units (the quad is 2 high), and 0 in other themes: use it to keep a
  detail at least one art pixel big. `halo` stays a smooth ramp, which the shape's alpha steps then cut into
  bands (see [How the flat themes draw](#how-the-flat-themes-draw)).
- The ink outline is a fixed share of the quad, not of the line: `inked(rgb, d)` inks where `d` is within
  0.22 × the theme's `outline` of the edge, in `uv` units. In toon (`outline` 0.16) that is 0.035 on each side, so
  a band narrower than about 0.07 in `uv` (a thin ring in a large quad) is drawn all ink. Colour a thin line
  without `inked` (`return vec4(c0, stroke(d, w));`), or keep the quad close to the size of what it draws.
- The distance must be smooth and in uv units. A distance with jumps in it draws stray lines at the jumps.
- `halo(max(d, 0.0), r)` is 1 everywhere inside a fill and fades outside it: the usual way to add a glow.
- `hash21`, `vnoise`, `fbm` and `rot2` are available. Keep what you feed a hash small (wrap large numbers with
  `fract` or `mod` first), or it loses precision on some GPUs and the pattern breaks up.
- Put a new shape in its own file under `shapes/`. No textures, no `discard`, no `while`, no loop over more than
  8 steps.

Write GLSL that WGSL can express, so a WebGPU renderer can draw the shape too: no `isnan`, `isinf`, `outerProduct`,
`modf` or a `switch` that falls through. `node tools/portable.mjs <id>` says whether your shapes convert, and the gate
reports it as the note `shape-portable`. [PORTABILITY.md](PORTABILITY.md) says what to write instead.

## How the flat themes draw

Toon and pixel have no see-through paint and no soft light, and neither has any flat style a game mixes or
generates: every style with `fx.look.solid` over 0. What looks right in neon can turn into a grey patch, a
checkerboard or a blob there. The numbers below are toon's and pixel's; a made style has its own frame rate and pixel
size, so read them from `fx.look.theme`. The core does this:

- **Stepped time.** Toon draws 15 pictures a second and pixel 12. Each is held for one step and shows the middle
  of the step: ages 0.033, 0.100, 0.167 s ... in toon and 0.042, 0.125, 0.208 s ... in pixel. A curve's value at
  `u = 0` is never drawn there, and a layer shorter than one step (1/15 s in toon, 1/12 s in pixel) is drawn once
  or not at all.
- **Fades become shrinking.** `fx.look.solid` (toon 1, pixel 0.85, neon 0) is how much of a fade the theme turns
  into shrinking. It applies to a particle's fade over its life (`alphaOver`), to an alpha its `each` callback
  lowers (the soft edge of an area, a flicker) and to the release, which make the mark smaller instead of fainter, and to a ribbon's or trail's `alpha`, which makes the band thinner. It also
  applies to an `fx.shape` layer's `alpha` below its curve's peak, which thins its `width` (or the parameter
  `ShapeDef.thin` names) or else shrinks it; a shape thinned under half its width pops. A constant level (a sprite
  layer's `alpha` below 1, a shape curve's peak) is drawn solid with its area times the level; a line keeps its
  width from 0.5 up. It does not apply to `'glow'` marks, the alpha a `fx.sim` gives its own marks (only their
  release is turned into shrinking), `fx.post` layers, or see-through paint inside a shape's own GLSL: the core
  cannot see alpha made inside a shader, so a shape that paints a see-through band itself draws it solid or
  narrower when `EDGE < 0.2`. So fade sprites, ribbons and shapes by alpha as usual, and look at the result in toon
  and pixel: what the theme turns it into must still read.
- **Pixel art has three levels of alpha:** below 0.2 nothing, from 0.2 to 0.6 a checkerboard of art pixels, from
  0.6 up solid. A fade by alpha is two jumps. This applies to sprites, ribbons, trails, text and `fx.shape`
  layers; `fx.post` layers fade smoothly.
- **`'glow'` is soft in every theme.** It ignores the theme's edge, gets no ink outline and is not shrunk by
  `solid`, so an effect built from `'glow'` marks looks like the neon version recoloured in toon and pixel. Use the
  themed sprites (`'mote'`, `'spark'`, `'puff'`, `'flare'`, `'shard'`): neon draws a `mote` as a glow, toon as an
  inked disc, pixel as a square. To use a glow only where the theme is soft, choose by `fx.look.edge` (0.9 in
  neon, 0.02 in toon, 0 in pixel) or `fx.look.theme.pixel`, never by the theme's id.
- **Sparks point along their motion** in every theme unless you set `rot`. Pixel art draws a spark as a square
  block and turns it only when its `aspect` is 1.25 or more, so a square spark stays square to the grid. A `shard`
  follows the same rule where the theme draws it as a square or a triangle (pixel, toon).
- **Text** in pixel themes has hard edges and fades in the same three alpha levels.

## The reduced-motion version

Some players turn motion effects down, and every effect must still tell them what happened. With reduced motion
on, the core already: removes shake and zoom, caps hit-stop at 60 ms, drops `flash: true` layers and scene warps,
and halves particle counts. Write `reduced(fx)` yourself when that is not enough: when the idea *is* motion
(spinning, streaming, parallax) give a calm version of the same idea. It must stay visible and keep the sounds.
Share one builder between `build` and `reduced` so the two cannot drift apart.

## What makes an effect good

- **Layer it in time.** A hit is a flash (2 frames), a shock (ring or burst, 0.15 s), debris (sparks, 0.3 s) and a
  linger (embers or smoke, 0.5 s). Each layer starts a little after the one before. One layer alone looks cheap.
- **Fast out, slow settle.** Use `ease.outCubic` or `ease.outExpo` for anything that bursts. Linear motion looks
  dead.
- **Size.** A sprite whose `size` (its half-width, whatever its `aspect`) is under 0.05 units vanishes at game
  scale: at 24 pixels a unit, the scale the gate judges at, 0.05 is about 2.4 pixels across. Give sizes a range so
  they are not uniform. The effect must still read in a 96 pixel thumbnail (`--cell 96`).
- **Leave quickly.** Bright things fade within 0.2 s; only small, dim things linger. Never end on a pop: in the
  stepped themes the last drawing is held for a whole step, so fade earlier than you think.
- **No ghosts.** Nothing may stay faintly visible after the effect has ended or after `stop()`. In the flat themes a
  shape that fades by transparency shows as a grey or beige patch in toon and a checkerboard in pixel instead of
  disappearing. Look at the end and a little past it on a light background. For a `once` or `transition` effect
  of `duration` D use `--from` 0.6 × D and `--to` D + 0.2; for a looping or sustained effect, take S and E from the
  first line `render` prints ("calls stop() at S s and runs to E s") and use `--from` S - 0.1 and `--to` E + 0.3:

  ```
  node tools/render.mjs <id> --theme toon --bg light --from <A> --to <B>
  node tools/render.mjs <id> --theme pixel --bg light --from <A> --to <B>
  ```
- **One idea per effect.** Parameters cover its natural range (size, count, spread). A different idea is a
  different effect. An effect that is a recolour or a small variation of an existing one is rejected.
- **Parameters hold up at their ends.** At each parameter's `min` and `max`, and with all of them at `max`, the
  effect stays inside its cells, still reads as the same idea, and looks different from the default:

  ```
  node tools/render.mjs <id> --param <name>=min
  node tools/render.mjs <id> --param <name>=max --extent <extentMax>
  node tools/render.mjs <id> --param <name>=max --param <other>=max --extent <extentMax>
  ```
- **Check every row of the sheet.** Neon (soft light on dark), toon (flat colour, ink outline, 15 drawings a
  second) and pixel (3 pixel blocks, 12 drawings a second) must all read. So must the light-background rows and
  the reduced-motion row. Pale colours on a light background are handled by the theme; a shape that relies on
  glow alone is not, so give it a body.
- **Hold under any style and element.** The named themes are three points of an endless space. Look at a style
  between two, a few generated styles (a soft and a flat one at least) and a generated element:

  ```
  node tools/render.mjs <id> --mix neon~toon@0.5
  node tools/render.mjs <id> --theme-seed 3 --bg light
  node tools/render.mjs <id> --element-seed 5
  node tools/render.mjs <id> --matrix --elements all     # every named element, not only the first three
  node tools/permute.mjs compare --effects <id> --styles 3,7,12   # the effect over time in those generated styles
  ```
- **The body stays on its path under the game's forces.** Play it with `wind: 40`, with `lift: 30` and with the
  fire element, and check that the body, its trail and its landing stay together:

  ```
  node tools/render.mjs <id> --style '{"wind":40}'
  node tools/render.mjs <id> --style '{"lift":30}'
  node tools/render.mjs <id> --element fire
  ```
- **Safety.** A whole-screen flash is brief and marked `flash: true`. Never alternate light and dark more than
  three times a second. No saturated red full-screen flashes.

## Kind, objects and aliases

Three optional fields say what an effect is, so a search for a look finds it and a game can use it for more than the
idea it was built for. `tools/new.mjs` writes `kind` and `objects` into every new file.

- **`kind`**: the visual kind it draws, one of the files in [`kinds/`](../kinds/README.md): `glow`, `rings`,
  `spray`, `vapour`, `sweep` and the rest. A kind is a kind of look, not a subject: a lantern that breathes, a
  reactor core that pulses and a will-o'-wisp are all `glow`. Each kind file says what the kind draws, the words
  that find it, the parameter names its members share (`count`, `speed`, `radius`...), its modes, its lead effect
  and the neighbouring kinds it is not. Pick the kind of the effect's main moving matter; when two fit, pick the
  one a player would name first. The gate fails a kind that is not in `kinds/`.
- **`objects`**: the named parts that draw the thing the effect happens to, never the effect's own moving matter.
  In "a lantern that glows" the lantern is an object and the glow is the effect; in "a crack that runs across a
  table" the table is the object and the crack the effect; in "sparks from a grinder" the grinder is the object
  and the sparks the effect. Smoke, sparks, glow, rings, motes, trails and flashes are never objects. A game that
  has its own lantern plays the effect with `objects: false` and gets the glow alone, over its own art. Give `[]`
  when the effect draws no object. Each name must be a part of a drawn layer, and the effect must still draw
  something with its objects off; the gate checks both. An object part is a part like any other: name it, give it
  colour roles, and make it switch off cleanly (nothing else may hang on it being drawn).
- **`aliases`**: former ids of the effect, for when it is renamed or moved to the right category. A play, a binding,
  a combo step or a game's style that names a former id plays the effect, so games and links made before the move
  keep working. A former id must never be an id an effect has now; the gate checks that. Leave it out for a new
  effect.

An effect that declares no `kind` passes the gate with the warning `no-kind`. Until it declares them, the registry
takes its kind and objects from its tags record, `registry/tags/<id>.json`, written by the tagging jobs; the
effect file wins for each field it declares.

## The header

- `title`: the plain name a player would use ("Explosion", not "Rising Fireball Dome").
- `use`: one sentence saying when a game needs it and where to place it.
- `find`: what people would type to look for it, in English and Chinese.
- `events`: the game events it answers, from [`events/vocabulary.ts`](../events/vocabulary.ts). A game calls
  `fx.cue('hit.heavy')` and the binding picks the effect, so an effect with no event is hard to reach.
- `params`: each with `default`, `min`, `max` and a sentence. At least six, four for a whole-screen effect, and at
  most 24. Every parameter must visibly change the effect.
- `extentMax`: the half-size with the parameters at their largest, when that is more than `extent`.
- `variants`: at least three named restyles, each with an `about` sentence.
- `kind`, `objects`, `aliases`: see [Kind, objects and aliases](#kind-objects-and-aliases).
- `needs`: `'text'` when it draws text, `'scene-image'` when it warps the scene (and then it must give a
  `fallback`).
- `source`: the catalogue idea it was built from, as `<domain>/<idea id>`, when there is one. `<domain>` is the
  name of a domain file, `catalog/domains/<domain>.json` (the domains are listed in
  [`catalog/README.md`](../catalog/README.md)), and `<idea id>` is the `id` of one idea in that file
  (`families[].ideas[].id`, see [`schema/domain.schema.json`](../schema/domain.schema.json)). A domain alone does
  not name a brief. The gate does not check this field. `node tools/catalog.mjs verify` checks the catalogue
  itself.

## What the gate checks

`node tools/check.mjs <id>` runs all of this and prints each failure with its reason. A pass writes
`registry/gate/<id>.json`, the record that the effect passed exactly as it stands; edit the file afterwards and
the record no longer counts. `node tools/check.mjs <id> --verify` runs the same checks, writes no record, and also
fails when the record is missing or out of date: reviewers and CI use that.

| Group | Checks |
| --- | --- |
| Source | `source-rules`, `definition`, `types` (its own files type-check: see [Type errors](#type-errors)), `seeds` (twelve seeds draw twelve different frames: see [The seed must reach the drawing](#the-seed-must-reach-the-drawing)) |
| Behaviour | `builds-everywhere` (every theme and element, normal and reduced), `deterministic`, `seek-equals-step`, `in-bounds`, `uses-extent`, `param-reach`, `extent-max-used`, `no-pop-at-end`, `ends-empty`, `hold-ends`, `loop-seamless`, `loop-steps`, `loop-sound-stops`, `params-live`, `seed-varies` |
| Completeness | `has-sound`, `events-known`, `has-event`, `has-params`, `needs-declared`, `warp-fallback` |
| Customisable | `parts-named`, `params-enough`, `param-works`, `style-kept`, `tone-kept`, `forces-kept`, `play-equals-game`, `variants-enough`, `variant-valid`, `variant-works`, `restyle-live`, `blend-kept`, `parts-placed`, `pictures-kept`, `clip-kept`, `floor-kept`, `variants-stack`, `vary-holds`, `combo-holds`, `parts-at-ends`, `colours-all-seen`, `recolour-everywhere` (see [Every effect is fully customisable](#every-effect-is-fully-customisable)) |
| Picture | `draws-in-browser`, `visible-everywhere` (dark, mid and light backgrounds), `reads-small` (96 pixels), `not-blown-out`, `not-a-copy`, `distinct`, `recolour-seen` (a recolour and colour stops change its colour on screen), `transition-clean` (a transition draws next to nothing at its exact first and last moments, in every way a game can play it, in every theme), `flat-fades` (in the flat themes, little half-transparent ghost or checker dither), `mix-holds` (it stays visible under mixed and generated styles and elements), `variants-visible` (each named variant is visible in every theme on dark and light) |
| Safety | `flash-rate`, `flash-safe`, `reduced-motion`, `reduced-no-flash`, `reduced-visible`, `reduced-keeps-sound` |
| Cost | `within-budget` (particles, ribbon and mesh vertices, draw items, time to build a frame), `render-time` |
| Keywords | `kind-known`, `objects-real`, `objects-off-draws` (with `objects: false` it still draws, unless its tags record says `bare: n`), `alias-free`, each only when the field is declared; the warnings `no-kind` (no kind declared) and `disc-hole-zero` (a `disc` shape with `hole` at 0 or left at its default 0 draws an edge at its centre: give it a small negative `hole`, such as `-0.1`) |

Do not tune an effect to the numbers. If a check fails on an effect that looks right, report it: the check may be
wrong, and fixing the check helps every later effect.

After the gate, `node tools/review.mjs request <id> --author <name>` asks for a review by someone else.
`node tools/review.mjs log <id>` prints every verdict the effect has had, oldest first: read the last rejection's
notes before you change a rejected effect.
