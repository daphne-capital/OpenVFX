# How OpenVFX works

[Overview](../README.md) · [Integrations](INTEGRATIONS.md) · [Authoring](AUTHORING.md) · [Registry](REGISTRY.md) · [Contributing](../CONTRIBUTING.md)

For someone about to change the core. The code is the authority: `core/types.ts` documents every field of the
contract, and this page points into it. Contributors can make compatible changes independently, including in `core/`.
Only breaking the shared core contract or weakening a required core check needs a proposal and maintainer approval.

## The idea

What an effect draws is a pure function of the effect, the play options, the seed and the age. The core turns that
into a `Frame`, plain data, once per drawn frame. A renderer only puts the Frame on screen. A host connects the
player and a renderer to one kind of game.

```text
effects/<category>/<name>.ts      defineEffect({ id, timing, params, build(fx) { fx.sprites(...); fx.sound(...) } })
        |
        v  built once per play, from (effect, options, seed)
core/   player (createVfx) ---- play / cue / update(dt) / setTime(t) ----> sound, feel and signal callbacks
        |
        v  frame(view): every layer drawn at the current age
Frame   marks, ribbon vertices, shapes, text, lights (typed arrays and plain objects)
        |
        +--> render/gl2/     plain WebGL2       (canvas, canvas2d, overlay, phaser, pixi, opengames2d, opengames-canvas)
        +--> render/three/   three.js meshes    (three, opengames3d)
                 both compile the same GLSL from core/glsl.ts
        +--> render/canvas2d/  Canvas 2D paths and images when WebGL2 is unavailable or lost
```

The rule is enforced on the effect source by the gate: no `Math.random`, `Date`, `performance`, timers, DOM,
globals or module-level `let`/`var` in an effect file ([AUTHORING.md](AUTHORING.md)). Random choices come from the
seed: `fx.rand` for choices made once per play, and four fixed random numbers per particle.

## What that buys

- **Seeking.** `setTime(t)` jumps to any moment without firing sounds or feel. Going back to a time gives the same
  picture as before. A host can show any frame on demand, and a game can start an effect part-way in (`offset`).
- **Repeatable checks.** The gate builds frames in Node, with no browser, and compares them: the same frame twice
  (`deterministic`), seeking against stepping (`seek-equals-step`), bounds, endings and loop seams. That is
  `tools/lib/behave.mjs`.
- **Baking.** Because any moment can be drawn on demand, `tools/bake.mjs` records an effect into a sprite sheet for
  engines that cannot run the code ([SPRITE-SHEETS.md](SPRITE-SHEETS.md)). `frame(view, true)` asks for a seamless
  frame, so a baked loop repeats exactly.

The one exception is `fx.sim`, the escape hatch for particles that react to each other. It is stepped at a fixed
1/60 s, and on a backward seek it is replayed from zero, so it still gives the same result for the same age.

## The core's files

| File | Holds |
| --- | --- |
| `types.ts` | The contract: the effect definition, the play options, `Styling` and `PartStyle`, the handle, the player and the host callbacks. |
| `options.ts` | The richer values a game can hand an effect: its own pictures (`Picture`), `Blend`, `Floor`, `Clip`, colour stops (`ColorStop`), its own audio (`SoundAsset`, `SoundSwap`), the steps of a chain (`Step`), a take by number (`Vary`) and a combo (`Combo`). `types.ts` exports them all. |
| `define.ts` | `defineEffect` and `defineShape`, which check a definition once, at import. |
| `player.ts` | `createVfx`: playing by id or game event, the clock and seeking, restyling a play while it runs, `follow`, and sending sounds, feel and signals. |
| `resolve.ts` | Working out what one play draws with, when it is played and again when it is restyled: `resolveLook` (theme and element), `resolveParams`, `resolveIntensity`, `resolveStyle` (the styles that apply, with their variants stacked and a take by number laid in), `varyOf` and `varied` (a take: each declared parameter moved inside its range by the seed and its own name), `sharedChain` (a shared style and the shared styles it is laid over), `checkParams` (an unknown parameter warns once), `restyled` (a play's own options with a restyle laid over them), and the floor and clip area in the effect's own units. |
| `style.ts` | `mergeStyles`, and what a merged style does to the theme and the look. A list of colours is laid in turn on the roles the effect really paints (`slotsOf`: the main colour, then secondary, accent and core, skipping any it does not paint), and a part's own list on what that part paints; `describe.ts` finds those roles by building the effect once, unplayed. |
| `mix.ts` | Endless styles and elements, as pure functions: `mixThemes` and `mixElements` (any point between two), `makeTheme` and `makeElement` (one with things changed, or from a colour), `themeFrom` and `elementFrom` (number `n` of an endless generated family), `permute` (look number `n` of a library: an effect, a style, an element and a take). The same input always gives the same result, and each result is a complete `Theme` or `Element`. |
| `layers.ts` | Turns the layers an effect declares into draw functions of age and seed. |
| `part.ts` | What a style does to one layer besides recolouring it: its part's size, opacity, density, timing, place, turn and stretch, the game's own pictures in place of marks, the blend, and the floor its particles bounce on. The layers call it; effect files never do. |
| `sim.ts` | The `fx.sim` layer: stepped at a fixed 1/60 s, replayed from zero on a backward seek. |
| `flash.ts` | The flash limiter: at most three full-screen flashes in any one second, whatever the effects ask for. |
| `compose.ts` | `sequence` and `compose`: chains and groups of effects under one shared style. Built on `play` and `cue` alone, so they work with any host's player. `Groups` plays a combo by its name and keeps the chains, groups and combos a player started, so `clear()` can end those still waiting for a step. |
| `events-standard.ts` | Opt-in timing events: normalized signal names, hit markers and peak estimates. The player collects them across plays in one update and sends them in scheduled order. See [Standard timing events](INTEGRATIONS.md#standard-timing-events). |
| `frame.ts` | The Frame, the plain data a renderer draws. |
| `curve.ts`, `rng.ts` | Curves and seeded random numbers, for effects to build motion with. |
| `glsl.ts` | Every shader, once, for both renderers. |
| `describe.ts` | What an effect declares without playing it, for the registry, the gallery and the gate. |
| `index.ts` | What effect files and games import from the core. |

## The player

`createVfx(options)` in `core/player.ts` makes the player. The options (`VfxOptions` in `core/types.ts`) fix the
theme, the effects the game installed, the event bindings, the host's units and y direction, density, reduced
motion, the flash limit, lights and whether the host can hand over its picture.

- `play(id, options)` builds the effect once: parameters are clamped to their range, `intensity` to 0.25..3, and the
  seed comes from the play options or from the player's seed and a counter. It returns a `Handle` (`stop`, `kill`,
  `moveTo`, `aim`, `set`, `style`). An unknown id warns once and returns a handle that does nothing. An id that
  names a combo (`VfxOptions.combos`) and no installed effect plays the combo; `cue` plays one too when the event's
  binding names it.
- `sequence(steps, shared)` and `compose(steps, shared)` play several effects as one, one after another or all at
  once, through `play` and `cue` (`core/compose.ts`). Each step's options are laid over `shared`, passed to the
  play as `PlayOptions.shared`, which sits between the event's binding and the play in the merge. The group's handle
  restyles, moves, stops and kills every step, those still to come included.
- A combo is several steps under one name. `Groups.play` lays the combo's `style`, the game's `styles[name]`, the
  event's binding (without its `hold`), any shared style the play was given and the play's own options each over the
  one before, as one chain of shared styles (each one's `shared` is the one under it), and plays the steps with it through `compose`, or
  `sequence` when `chain` is true. A step that names a combo plays it the same way. The shared style a combo hands its
  steps carries the combo's name, so a combo asked to play under a shared style that already carries its own name (at
  once, as a later step of its own chain, or through a game event bound to it) is inside itself: it warns once and is
  not played. `has(name)` is true for a combo.
- `clear()` kills every effect and ends the chains, groups and combos still waiting for a step. `createVfx` returns
  a `VfxPlayer`: the `Vfx` interface with `setOptions`, `sequence` and `compose` always present.
- `update(dt)` advances the clock and fires the sound, feel and signal events that fall inside the step.
- `frame(view?)` draws every live effect at its current age. Effects are drawn far to near along the view direction;
  in a flat 2D host every depth is equal and they are drawn in the order they were played.
- `moveTo` records a path of positions with times (up to 512 points), so the effect's position at any age can be
  found again when seeking. `follow` in the play options is asked where to go as the clock advances, and moves the
  play as `moveTo` does; a callback that throws warns and is not called again.
- Stepped themes (`theme.fps` above 0) hold each drawing for one step, at the middle of the step.
- A held drawing can put a sim a few steps past a later stop. When those steps must run again, the sim uses the
  aim and live input values from the original steps. It records changes only, bounded by the ten-minute replay
  window. A backward seek drops the later changes. New steps and drawing use the live controls.
- Effects that run until stopped fade their looping layers in over `attack` (default 0.2 s) and out over `release`
  after `stop()`.
- `onEnd` in the play options is called once when the play finishes by itself, or after `stop()` once its release
  is over; not when it is killed, cleared or ended because its code failed.

### Performance budgets

Give `createVfx` a `budget` to share limits across all the effects on that player. Leave out any field to leave
that resource alone. With no budget, the game controls density as before. These example limits are not defaults.

```ts
const fx = createVfx({
  theme: neon, effects: EFFECTS,
  budget: { particles: 4000, effects: 100, frameMs: 19, brightness: 80 },
});
const hit = fx.play('explosion.blast');
if (!hit.alive) { /* No free effect slot, or the effect could not play. */ }
// In the game loop, after fx.update(dt): fx.budgetLevel is the current automatic multiplier.
```

- **`particles`** caps the marks in one `frame()`, including pictures, shapes replaced with marks and `fx.sim`
  output. It doesn't count ordinary shapes, text or ribbon vertices. When demand exceeds the cap, the player
  estimates live births from each emitter's schedule and maximum lifetime. It keeps one mark per active emitter
  when possible, then gives one-shots priority over ambient, looping, sustained and reactive plays. Within each
  group it divides slots proportionally in play and layer order, independent of camera depth. A seeded shuffle
  selects sprites without changing their birth times or indices. A clipped or faded mark doesn't spend a slot:
  the layer tries more candidates, up to its quality level. It can still run out before filling its share. A custom
  simulation has no declared count, so it gets a share of the slots and its pen stops submitting marks at that
  limit. Its private state, `io.density` and fixed steps are left intact; this is not a cap on custom code or memory.
- **`effects`** caps live plays, including delayed plays and releases. Each combo child needs its own slot.
  At capacity a non-ambient `once` effect of at most one second (declared duration) can take the oldest looping,
  sustained, reactive or ambient play's slot, then the oldest longer `once` play's slot. This ends the displaced
  play immediately like `kill()`, without a release or `onEnd`, but only if the new effect builds successfully.
  Other requests at capacity, including more hits when all slots hold short hits, return the usual inactive handle
  (`id: 0`, `alive: false`) from `play` or `cue`. `stop()` normally lets the release finish. Thinning never ends a play.
- **`frameMs`** sets a target for the interval passed to `update(dt)` in seconds, not the cost of a GPU draw.
  Use elapsed frame time, not fixed physics steps, to adapt to slow devices. `core/budget.ts` averages those
  intervals with a weight of 1/8 for each new sample, capped at twice the target. Six consecutive averages above
  105% of target lower `fx.budgetLevel` by 0.25; 45 below 90% normally raise it by 0.25. If a raise forces a
  drop within 45 updates, the next attempt needs four times as many fast frames (up to 2,880). A sustained
  raise or a cost drop of more than 15% from the pre-raise average resets this wait.
  The level runs from 1 down to 0.25. It scales new and running particle layers after game, play and part density,
  without rewriting those settings. It scales the shared particle ceiling too, so a saturated player still does less
  work on slow frames. It stays at 1 without `frameMs`. Seeking or drawing twice doesn't change it.
- **`brightness`** limits a frame-wide estimate of stacked light. Add each visible scene light's intensity (with
  `lights: true`) and `alpha × additive share` for each mark, shape and ribbon segment. Above the limit, the player
  scales light intensities and additive alpha by `gain = limit / total`. On a mixed item the ordinary coverage
  fades more gently, by `sqrt(gain)`. Fully plain items stay unchanged. This measures submissions, not pixel
  colour, area or overlap. In particular, 2D light passes take a per-channel maximum rather than adding lights
  together. Lower additive alpha can still switch bloom off abruptly at a renderer's bright-pass threshold.
  The budget does not replace `flashSafe`.

Counts round down. Zero allows no marks, live plays or additive light respectively. Negative and non-finite limits
are ignored, as is a zero `frameMs`. Run `node tools/budget-bench.mjs` to compare CPU time and mark counts for
10, 50 and 200 dense loops. The loose limits are a control: they do the bookkeeping without reducing the workload.

### Game profile

Pass `profile` once to `createVfx` to set defaults for every play, including effects added later. Leave it out
for the usual behaviour. This top-down game hides the hit ring by default and brings it back for one important
hit. Both switches use the part's name, so they work even when the effect has no role metadata.

```ts
const fx = createVfx({
  theme: neon, effects: EFFECTS, unit: 24, yDown: true,
  profile: { view: 'top', size: 24, look: 'real', backdrop: 'light', quality: 'mid' },
  styles: { 'impact.hit-spark': { parts: { ring: { off: true } } } },
});
fx.play('impact.hit-spark', { x, y, parts: { ring: { off: false } } });
```

All fields of `Profile` (`core/context.ts`) are optional. `core/profile.ts` maps them to player and style defaults.
An invalid field value warns once through `on.warn` (otherwise `console.warn`) and falls back as if omitted.
The other fields still apply. Numeric sizes must be positive and finite.

- `view: 'side'` keeps the usual motion and ground projection. `'top'` sets `gravity: 0` (also `io.gravity` in
  simulations) and `groundSquash: 1`. Sprite launches closer to vertical than horizontal spread in all directions
  instead of flying up or down the screen. Lift spreads only these launches and particles with no direction.
  The same seed keeps the same bearings. Ground-space directions and forward shots keep their aim. Custom
  simulations and paths still control their own positions; the player cannot infer a launch direction from a
  hand-drawn path.
- `view: 'iso'` halves the vertical span of 2D ground layers (`groundSquash: 0.5`) without flattening upright
  layers. `'3d'` leaves projection to the host: `fx.frame(view)` takes the camera's `right`, `up` and `normal`
  and the ground's `groundX`, `groundY` and `groundN`. It does not create a camera or change gravity.
- `look: 'game'` leaves the art alone. `'real'` sets `saturation: 0.85` and hides parts marked `ornament` in
  the effect's `roles`. A definition without roles keeps its original colours and parts.
- Gameplay cues such as warnings, telegraphs and damage indicators stay on by default at every size and look.
  Set `profile.hideCues: true` to hide parts marked `cue`. If the profile would leave no drawable layer, the
  player keeps the remaining cues, or ornaments if there are no cues. Explicit part switches still win.
- `size` describes pixels per effect unit, not a change to `unit` or `scale`. Below 12 is `'tiny'`, 12 to under
  32 is `'small'`, 32 to under 80 is `'normal'`, 80 to under 160 is `'large'`, and 160 or more is `'huge'`.
  Tiny hides ornaments and uses half the particles. Small uses three quarters and keeps every part. Other
  sizes leave detail alone. `quality` multiplies that budget: `'low'` by 0.5, `'mid'` by 0.75, `'high'` by 1.
  The example uses 0.75 × 0.75 = 0.5625 of the normal particle density.
- `backdrop: 'dark'` or `'light'` selects the player's backdrop. `'auto'` leaves the default (`'dark'`) in place
  until a host measures the scene. `ambient` is a scene colour in `'#rrggbb'` form. Hosts can read it from
  `fx.options.profile?.ambient` and renderers from `fx.frame().ambient`. It does not recolour the palette.

Explicit player options (`gravity`, `groundSquash`, `density`, `backdrop`) replace the corresponding defaults.
`VfxOptions.gravity` is an optional game-wide particle gravity multiplier. It lets a top-down game keep its
camera and still give debris weight, for example `{ profile: { view: 'top' }, gravity: 0.5 }`. Omit it for
zero gravity in top view or the usual multiplier of 1 without a profile or in other views. Unlike a multiplier
in `styles['*']`, this default drops out when a style or play supplies its own gravity.
`styles['*']`, named styles, event bindings and individual plays can override the profile's gravity, saturation
and part switches. For example, `gravity: 1` restores normal fall and `off: false` restores a hidden part.
A style's `density` still scales the player's budget, as usual.

### Where styling sits

Every play has a style: the options every effect takes (`Styling` in `core/types.ts`), merged by `mergeStyles` in
`core/style.ts` from, outermost first, the game's `styles['*']`, its `styles[id]`, the event's binding, the
`shared` style of a chain or group, and the play. The nearest style that names a `variant` (one of the effect's own
ready-made restyles, or a list of them stacked in order) has them placed just under it (`resolveStyle` in
`core/resolve.ts`). Then the nearest style that names a `vary` has a take placed just under it: `varied` moves each
parameter the effect declares from what the styles under it give (a variant's included, else the default) toward a
point of its range picked by the seed and the parameter's name, `amount` of the way. Parameters named in that style
or a nearer one win, and a parameter keeps its pick when the effect gains or loses others. The style
sits between the theme's look and the effect's build: `styledTheme` and `styledLook` lay it over the theme and
element (colours, hue and tone, glow, art style, particle shapes, gravity, wind, lift and jitter) to make the `Look`
the build reads, and the player applies the rest around the build: size, stretch, mirror and spin through the
play's placement, speed and delay through its clock, density, particle size, flash and named parts in the layers it
builds, opacity and light when the Frame is written, and volume, pitch, sounds, shake, zoom and hit-stop on the
events it sends. `core/part.ts` applies a part's own timing, place, turn and stretch, the game's pictures in place of
marks, the blend and the floor in the layers the player builds, and the clip area goes on the Frame for the renderer
to cut. `objects: false` (the nearest style that gives it wins) adds, last of all, a style that switches off each of
the effect's object parts (`EffectDef.objects`), so it works wherever a part can be switched off and no part style
brings an object back. So an effect file never sees most of the options and cannot defeat them. A sprite layer's `each` callback is
the one place an effect's code sees a particle after the style: the core runs it, then puts back the blend's share of
added light when the game asked for a blend, and holds at the floor a particle that started above it. Anything else
`each` writes stands.

`reverse` keeps elapsed time for lifetime, attack, stop and release, but samples a one-shot or transition at
`duration - age`, or rewinds one loop period at a time. The player passes that clock to layers, motion and the
particle budget, mirrors finite plays' timed cues and counts flash entrances in playback order. Live sustained
and reactive plays and active simulations stay forward with a warning: a backwards simulation would step from
zero every frame. `repeat` expands the nearest setting once per effect step into a `Group` of ordinary plays,
each admitted by the same budget, with staggered starts, host-space offsets and seeds derived by copy index.

A play can be restyled while it runs (`Handle.style`; `style` in `core/player.ts`). The change is laid over the
play's own options by `restyled` and the style is resolved again. Options read as the play is drawn or its events
sent (opacity, light, scale, stretch, mirror, spin, order, shake, zoom, hitstop, volume, pitch, sounds, clip, speed)
take effect at once; any other change builds the layers again. Layers are pure functions of age, so the play goes
on from the age it has reached as if it had always had the new style. Only a sim remembers its past: it keeps its
state, unless density, intensity, params, a variant, a take (`vary`), reduced motion, or a part's density, speed,
delay or off changed, which replays it to this moment. A new speed keeps the age reached, and the rest of a `hold` keeps its length
in the game's seconds. A restyle to `volume: 0` ends the looping sounds the play started; another loudness does not
reach a loop already playing. `delay`, `seed` and `onEnd` cannot change, and a seek does not replay earlier
restyles. This is why an effect's look must come only from what its build is given: a layer that reads module-level
state would not be rebuilt the same.

## The Frame

`core/frame.ts`. One Frame is reused from frame to frame.

| Field | Holds |
| --- | --- |
| `marks` | Particles and other quads: 20 floats each (position, shape, two axes, colour, softness, outline and more). |
| `verts` | Ribbon and trail vertices: 12 floats each. |
| `items` | The draw list, in order: `marks` and `ribbon` ranges into those arrays, `shape` items (a quad or the whole screen with a shader and its parameters), and `text` items. |
| `lights` | Point lights: position, colour, intensity and radius. |
| `style`, `ink` | The theme's pixel size, edge softness and outline width, and the ink colour, for the shaders. |
| `art` | The same four for the play being drawn when its art style differs from the frame's (a play's own `theme`, `pixel`, `edge`, `outline` or ink colour). The player sets it before each play's layers. |

Every draw item of such a play carries `art` (`{ pixel, edge, outline, ink }`); items of plain plays carry none,
and one `marks` or `ribbon` run never mixes two art styles. A renderer draws an item with `item.art` when it is
present, otherwise with the frame's `style` and `ink`; `render/gl2` and `render/three` both do, so every host and
the sprite-sheet baker draw a play in its own art style. A play's own frame rate, particle chunkiness, fade, font and
colours need no `art`: the core puts them into the Frame data itself. `node tools/compare3.mjs --art` checks that a
play given another theme draws exactly as the plain play on a stage of that theme, in both renderers, including
one frame that holds plays in four styles.

A draw item can also carry what a game's style asks of it (`Styled` in `core/frame.ts`); an ordinary item carries
none of these, and a run never mixes two of them. `blend` (`'multiply'` or `'screen'`) lays it over the picture by
multiplying or screening in place of the usual plain-and-added mix; `'add'` and `'normal'` need no field, because
the core sets the added-light share of what it writes. `tex` is the game's own picture that the item's marks of
shape `PICTURE_MARK` are drawn from (float 11 of such a mark says whether the picture is tinted by the mark's
colour). `clip` is a `ClipArea`: a box or a circle in host x and y, kept inside (or outside, with `invert`), fading
over `soft` host units, with an optional `mask` picture whose alpha multiplies. A renderer draws an item with these
when they are present, as it does with `art`.

Positions in the Frame are already in host space. `Place` maps effect units onto the view (`right`, `up`) or onto
the ground (`groundX`, `groundY`), scaled by `unit` and the play's `scale`. `view2d(yDown, groundSquash)` gives the
view of a flat 2D host; the three.js host builds one from the camera every frame.

## Layer kinds

An effect's `build(fx)` declares layers. [AUTHORING.md](AUTHORING.md) explains each for authors.

| Call | Draws or does |
| --- | --- |
| `fx.sprites` | Particles: a burst or a stream, with motion from speed, gravity, drag, orbit, pull and wobble. |
| `fx.ribbon` | A band along a path whose head and tail sweep over time. |
| `fx.trail` | A ribbon that follows the effect as it moves. |
| `fx.volume` | [Upright matter](VOLUMES.md): a flat fallback or a quality-budgeted ray march in three.js. |
| `fx.mesh` | Ground-local instance transforms (`core/mesh.ts`), unit triangles (`core/mesh-geometry.ts`) and a shared material (`core/glsl-mesh.ts`). |
| `fx.shape` | A quad drawn by a small fragment shader from `shapes/`. |
| `fx.post` | A whole-screen shape: flash, tint, transition, or a warp that bends the picture. |
| `fx.text` | A number or word. |
| `fx.light` | A short-lived light, for hosts that show lights. |
| `fx.sim` | Stepped particles, the escape hatch. |
| `fx.feel`, `fx.sound`, `fx.signal` | Timed events: camera feel, one of 33 named sounds, a named moment such as `covered`. |
| `fx.motion` | Makes the whole effect travel by itself. |

A layer can start at `at`, last `dur`, repeat, start its clock at `stop()` (`when: 'stop'`), and lie in `view` or
`ground` space.

## Timing modes

| Mode | Meaning |
| --- | --- |
| `once` | Plays for `duration` and ends by itself. |
| `loop` | Repeats every `duration` until stopped. |
| `sustained` | Starts, holds until stopped, then plays an ending. |
| `reactive` | Sustained, and follows numbers the game sets live with `handle.set`. |
| `transition` | A screen change that signals `covered` when the game should swap scenes. |

`loop`, `sustained` and `reactive` effects must declare `release`. A play's `hold` stops them by themselves after
that many seconds.

## Themes and elements

A theme (`themes/`) is an art style: colours for the ten colour roles, which mark each themed sprite name becomes,
edge softness, ink outline, glow policy, frame rate, pixel size, particle size, motion character, sound pitch and
brightness, a font, and optionally its own event bindings. An element (`elements/`) recolours elemental effects
(`elemental: true`) and adds drift and jitter; `elements/index.ts` lists them (the `ELEMENTS` list). A game may also
mix, make or generate them (`core/mix.ts`), so there is no fixed set: an effect can meet any theme or element.
`mixThemes` and `themeFrom` make only styles that are clearly soft (edge over 0.2, `solid` 0) or clearly flat (edge
0.2 or less, `solid` over 0), so an effect that reads `look.edge > 0.2` or `look.solid > 0` gets one answer;
`makeTheme` makes whatever it is told. An element passed by name (a string) is not an element: the play warns once
and is drawn with the game's element.

`resolveLook` in `core/resolve.ts` combines them into a `Look`. For each role the colour comes from, in order: the
element's light-backdrop colour (on a light backdrop), the element's colour, the theme's light-backdrop colour (on
a light backdrop), the theme's colour. On a light backdrop glow counts for a quarter, so effects read as colour
instead of light. Effects name roles and read the theme's numbers; they never branch on a theme's or element's id.
`fx.recoloured(part?)` (and `Look.recoloured` inside a layer) tells an effect whether the game gave this play, or
that part, colours of its own, for the rare effect that draws a fixed dark or light tone unless recoloured.

With [automatic backdrops](INTEGRATIONS.md#automatic-backdrops), `Look.backdrop` is still always dark or light.
When `vfx.needsBackdrop` is true, a host can pass a third argument to `vfx.frame(view, seamless, { probe })`. The probe
receives the centre x and y and half-width and half-height in host units. It returns mean brightness from 0 to 1,
or null for no picture. The player calls it after resolving motion, before drawing layers. A changed choice rebuilds
the play with the same seed, clock and simulation state, without replacing the requested style. A host that omits
the probe needs no change.

The 2D hosts cache one 64 by 40 RGBA picture (10 KiB per read) across plays. `backdropIntervalMs` limits
refreshes to one per 200 ms of game time by default (100–250 ms). Loop checks share quarter-second boundaries.
A cold read is synchronous. On WebGL2, a refresh writes to a pixel pack buffer and a later sample checks its
fence without waiting. The last complete picture stays usable in between. At 1280 × 720, frames starting a
read averaged 4.0 ms for `mountCanvas` and 10.1 ms for the WebGL2 bridge in [one test](INTEGRATIONS.md#automatic-backdrops).

## Events, bindings and the fallback

`events/vocabulary.ts` lists the game events OpenVFX understands, each a `moment` or a `state`.
`events/bindings.ts` maps events to effects, with the parameters, intensity, scale and `hold` that suit the event.

`cue(event, options)` in `core/player.ts` decides in this order:

1. The theme's own binding for the event, otherwise the binding the game passed in `events`.
2. If that binding names an effect the game installed, play it with the binding's settings.
3. Otherwise, the first installed effect that lists the event in its own `events`.
4. Otherwise, warn once and return a handle that does nothing.

So a game that copies in only a few effects still gets every event those effects answer.

## Safety

- **Reduced motion.** With `reducedMotion`, the player uses the effect's own `reduced` builder if it has one.
  Either way the core sets shake and zoom to 0, caps hit-stop at 60 ms, drops flash layers and warps, and halves
  particle density.
- **Flash limit.** At most three full-screen flashes in any one second, across all effects (WCAG 2.3.1). Every
  flash counts, not every effect that starts: each flash layer of every play, and each period of a looping one. A
  flash past the limit is not drawn. Flashes are decided in the order they start as the clock passes them, so a
  seek decides exactly as stepping did. A play in reduced motion shows no flash and is not counted, and neither is
  one whose `flash` option is 0. `flashSafe: false` turns the limit off.

## Renderers and the shared GLSL

`core/glsl.ts` holds every shader once, in GLSL ES 3.00. The two GPU renderers differ only in a short header and in how
the final colour is written.

- `render/gl2/renderer.ts`: plain WebGL2, no dependencies. `draw(frame, { viewProj, width, height, pixelRatio,
  scene })`. With `scene` (the picture already drawn) it can run warps; without it, warp items are skipped.
  With `hdr` above 0 it draws through the light path, and only the canvas host passes that on
  ([Hotter light](INTEGRATIONS.md#hotter-light)):
  - Every item program takes a uniform `uLight`. Left at zero it writes what it always wrote, so no program is
    added and a frame without `hdr` is the same picture, byte for byte.
  - The items are drawn twice. The body pass draws each as always, less its light share. The light pass draws
    that share alone into a half-float target the size of the picture, as linear light lifted above 1.0 by a gain
    (`vfxLit` in `core/glsl.ts`). An item's plain coverage goes into that target's alpha, so smoke drawn later
    still hides light behind it.
  - Four small programs follow (`LIGHT_FRAGMENTS`): the bright part goes down a chain of half-size targets and back
    up as bloom, and the light with its bloom is rolled off, with its hue kept until it is far over 1, and screened
    over the target the draw was given, whose alpha is left alone.
  - The renderer does not read the picture under the light. It takes that picture to be dark, which is exact over a
    dark scene and a little strong over a bright one.
  - `prepareHdr()` builds the four programs ahead. `programs` and `unprimed` count them, and `lit` says whether
    the last draw used the path. Without `EXT_color_buffer_float` or `EXT_color_buffer_half_float` the frame is
    drawn the usual way.
- `render/three/renderer.ts`: puts the Frame into a three.js scene as ordinary meshes (`ShaderMaterial` with
  GLSL3), so effects depth-test, sort and post-process with the game's objects. The game passes its own `THREE` in;
  the file never imports three at run time. It can drive a pool of point lights from the Frame's lights. Optional
  `emissiveGain` scales the additive share in linear light. `softParticles` compares view distances against a
  borrowed depth texture. `sceneColor` supplies a separate scene image for screen warps; the host sets `sceneImage`
  for both playback and warm-up, so only the warp or its fallback is built. Neither texture is owned by the renderer.
  It does not work with three's `WebGPURenderer`.

- `render/canvas2d/renderer.ts` reads the same Frame with the Canvas 2D API when the Canvas 2D bridge cannot
  create a WebGL2 context or loses it later. A lost context leaves its canvas bound to WebGL2, so the bridge
  creates a fresh canvas for the remaining draws. It approximates local shapes and omits warps and unsupported
  screen shaders.
  [Canvas 2D integration](INTEGRATIONS.md#a-canvas-2d-game) describes the differences.
- The [optional Canvas 2D lighting pass](INTEGRATIONS.md#lighting-a-canvas-2d-game) projects `Frame.lights` into a
  small image in `render/canvas2d/renderer.ts`. Both paths take channel maxima where lights overlap. The WebGL2
  pass in `hosts/canvas2d.ts` brightens the scene texture and blurs bright local layers. The Canvas fallback
  uses colour dodge on the game canvas. It thresholds local paints at quarter resolution, masks them by the
  light field and screens the blurred result over the game without reading pixels back into JavaScript.
  Neither pass runs in the standalone renderers or in sprite sheets.

Both GPU renderers build their shader programs ahead, when the host is mounted, from the list `programsOf` in
`core/describe.ts` gives for the installed effects, so a first play does not wait for them
([WARM-UP.md](WARM-UP.md)). `tools/portable.mjs` checks that every shape and shared shader converts to valid WGSL,
which is what a WebGPU renderer would need ([PORTABILITY.md](PORTABILITY.md)); no such renderer exists yet.

`tools/compare3.mjs` compares the two renderers' pictures; with `--art` it checks that a play in its own art style
draws as the plain play does on a stage of that theme.

## Hosts

One file per kind of game in `hosts/`: `canvas`, `canvas2d`, `three`, `overlay`, `phaser`, `pixi`, `opengames2d`,
`opengames-canvas`, `opengames3d`, `probe` (the player with no renderer, for a game's own tests:
[TESTING.md](TESTING.md)), plus the `sound` synthesiser and the `feel` helper, which turn the player's sound
and feel callbacks into audio and camera numbers. Each drawing host sets the units and y direction, owns the clock
or follows the game's, and decides whether it hands over its picture (`sceneImage`) and shows lights. Each file
starts with a set-up example, which the registry copies into `llms.txt`. [INTEGRATIONS.md](INTEGRATIONS.md) covers
them for game authors.

## Effect ids and former ids

The player finds an effect by its id, and else by a former id one of its effects lists in `aliases`
(`effectsById` in `core/define.ts`). A live id always wins over a former id, and a game's combo of that name wins
over a former id too. The same lookup serves `play`, `has`, an event's binding, a combo step and the game's style for
an effect (`styles[id]`, or the style kept under a former id). Hosts hand their calls to the player, so they resolve
the same way.

## Kinds

`kinds/<kind>.json` is one file per visual kind (glow, rings, spray, vapour...): what the kind draws, the words that
find it, the parameter names its members share, its modes, its lead effect and what it is not.
`tools/lib/kinds.mjs` reads and checks them. An effect names its kind in `kind` and the parts that draw the thing it
happens to in `objects` ([AUTHORING.md](AUTHORING.md#kind-objects-and-aliases)).

## The gate and the per-effect records

`node tools/check.mjs <id>` is the gate. It runs, in groups: source rules (`tools/lib/scan.mjs`), behaviour in Node
(`tools/lib/behave.mjs`), completeness, the picture in headless Chrome or Edge (`tools/lib/look.mjs`), safety and
cost. [AUTHORING.md](AUTHORING.md) lists every check. `--no-look` skips the browser.

Two small records per effect are kept in git, one file each so authors on different branches never collide
(`tools/lib/records.mjs`):

- `registry/gate/<id>.json`, written by the gate when an effect passes with its picture measured. It holds the
  sha256 of every source file the effect uses, so editing the effect voids it.
- `registry/review/<id>.json`, written by `tools/review.mjs`. It holds the reviewer, the scores and the sha256 of the
  source judged. The tool refuses an approval by the author.
- `registry/tags/<id>.json`, written by the tagging jobs: the effect's kind and object parts until its file declares
  them, whether it can be played without its objects (`bare`), and grades per category and theme.

`quality()` in `tools/lib/records.mjs` turns these records into the chance that a strict review approves the effect:
1 when approved on the current gate, 0 when rejected, never offered when it does not pass the gate as it stands, and
otherwise the measured first-pass approval rate, lowered for an older gate version, a gate warning or a known
defect. Each number in its table says where it was measured.

`npm test` includes the gate's own tests: fixtures in `tools/fixtures/` each carry one mistake, and each must be
rejected by the right check. Tests marked `todo` are known gate defects, kept failing on purpose.

## The registry and what is generated

`node tools/registry.mjs` derives everything an agent or the fetch tool needs from the code: `effects/index.ts`,
`registry/index.json`, `registry/runtime.json`, `registry/effects/<id>.json`, `registry/coverage.json`,
`registry/llms.txt` (short: get an effect by keywords) and `registry/llms-full.txt` (the full reference); `node tools/keywords.mjs`
builds the keyword index, `registry/k/v1/`. The same tree always gives byte-identical files. They are never edited by hand or committed.
An effect is `verified` in the registry only while its gate record matches its source. `core/describe.ts` tells the
registry, the gallery and the gate what an effect declares, without parsing its source. Each effect record also has
`kind`, `objects` and `aliases` (from the effect file, else its tags record) and `quality`; `index.json` has the table
of former ids, `aliases`, and `coverage.json` and `llms.txt` list the kinds.

The runtime is split into sets (`core`, one per renderer, host and theme, `themes`, `elements`, `events`), found by
following real imports. `tools/vfx.mjs` installs an effect with exactly the sets it needs and checks every file's
sha256. `node tools/site.mjs` builds the gallery and a static copy of the registry into `dist/site`.
[REGISTRY.md](REGISTRY.md) has the details.

## Where the catalogue sits

Outside the product. No effect, host or renderer reads it. `tools/catalog.mjs` checks every domain file in
`catalog/domains/` against `schema/domain.schema.json` and runs in CI (`node tools/catalog.mjs verify`).

The catalogue is the brief bank: 837 domains of idea briefs that new effects are made from. An effect names its
brief in `source`.
