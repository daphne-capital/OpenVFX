# Shape portability: can it be written as WGSL?

[Overview](../README.md) · [How it works](ARCHITECTURE.md) · [Authoring](AUTHORING.md) · [Contributing](../CONTRIBUTING.md)

Effects draw with small GLSL shapes (`shapes/`) over shared shader code (`core/glsl.ts`), and both renderers run
that GLSL on WebGL2. WebGPU does not take GLSL: its shader language is WGSL. So a WebGPU renderer needs every shape
and every shared shader as WGSL, and each shape written in GLSL that WGSL cannot express makes that renderer harder
to build.

This check answers one question for every shader: does it convert to valid WGSL as it stands? It runs in Node with
no browser, in the gate, in `npm test` and as a command. It reports. It does not fail an effect: whether it should
is the owner's decision ([Making it a failing check](#making-it-a-failing-check)).

There is no WebGPU renderer yet. This check keeps the way to one open; it does not draw anything.

## The command

```sh
node tools/portable.mjs                      # the shared shaders of core/glsl.ts and every shape file in shapes/
node tools/portable.mjs impact.hit-spark     # the shape files that effect uses (several ids may be given)
node tools/portable.mjs shapes/bolt.ts       # one shape file, by its path from the repository root
node tools/portable.mjs --branches           # a survey of work in flight (see below)
```

| Option | Does |
| --- | --- |
| `--json` | Prints the full report as JSON, without the WGSL text. |
| `--out <dir>` | Also writes the WGSL of every program that converts into `<dir>`, one `.wgsl` file each. |
| `--browser` | A second opinion: also compiles the WGSL in headless Chrome's or Edge's own WebGPU and builds a render pipeline from each fragment program and its vertex program. It needs a machine whose browser has a WebGPU adapter; elsewhere it says it was not checked. |

Exit code 0 when everything asked about converts, 1 when something does not, 2 on a usage error or when the
converter is not installed (`npm install` installs it).

A shape that does not convert is printed with its line and the reason:

```text
shapes/example.ts
  FAIL  example-glow (line 4 of its GLSL: if (isnan(glow)) glow = 0.0;): isnan(): WGSL has no test for
        not-a-number. Keep the value finite instead: guard the division or the square root that could make one
```

## What "converts" means

A program is the GLSL exactly as `core/glsl.ts` assembles it for WebGL2: `shapeFragment('gl2', def)` for a shape,
once for each blend (the usual mix, `VFX_MULTIPLY`, `VFX_SCREEN`), `warpFragment(def)` for a warp, and the shared
`marksVertex`, `marksFragment`, `ribbonVertex`, `ribbonFragment`, `quadVertex` and `textFragment`. A shape converts
when every one of its programs passes all of these, in order (`convert` in `tools/lib/portable.mjs`):

1. A mechanical rewrite to the GLSL the converter reads ([the rewrite](#the-rewrite)). It changes declarations only.
2. naga, the shader translator of the wgpu project, reads that GLSL.
3. naga's validator accepts the module.
4. naga writes it as WGSL.
5. naga reads its own WGSL back and validates it again, so what is kept is text that parses.
6. The WGSL calls no function outside the WGSL specification. naga's reader accepts a few of its own that browsers
   refuse; its writer does not use them today, and this step guards the day it does.

## What a pass does not prove

- **That it draws the same picture.** Nothing renders the WGSL or compares it with the WebGL2 picture. Only a
  WebGPU renderer and a picture comparison (as `tools/compare3.mjs` does for three.js) can show that.
- **That a browser accepts it.** naga's validator is not a browser's. `--browser` asks a real one, and needs a GPU.
  On 14 December 2026 it was run on one machine (Chrome on Windows, with a GPU): every program of the base and
  of every shape then committed on an `effect/*` branch compiled, and built a pipeline with its vertex program.
  CI has no GPU and does not run it.
- **Derivatives in branches.** GLSL lets a shader call `fwidth`, `dFdx` or `dFdy` anywhere. WGSL refuses one where
  control flow depends on a value that differs between fragments. Every WGSL module the check keeps starts with
  `diagnostic(off, derivative_uniformity);`, which turns that refusal off, so the WGSL behaves as the GLSL does:
  such a derivative is undefined, not an error. The shared marks shader needs this. A WebGPU renderer that wants
  the strict rule has shader code to restructure first.
- **Precision.** `highp`, `mediump` and `lowp` are dropped: WGSL has one float, `f32`.
- **The three.js form.** Only the `gl2` target is converted. The `three` target holds three.js's own `#include`
  chunks and its depth corrections, which are three's to translate, not GLSL of ours.
- **The uniform layout.** The rewrite gathers a program's uniforms into one block, in the order they are declared.
  A renderer has to fill that block by WGSL's layout rules, and the vertex and fragment programs of one pipeline
  have a block each.

## What does not convert, and what to write instead

Found by running constructs through the converter on 14 December 2026 (naga 31.0.1). The first four are fixtures
in `tools/fixtures/portable/fx-portable-bad.ts`, so `npm test` shows each is still caught.

| GLSL | Why not | Write instead |
| --- | --- | --- |
| `isnan(x)`, `isinf(x)` | WGSL has no test for not-a-number or infinity. | Keep the value finite: guard the division or square root that could make one (`x / max(d, 1e-4)`). |
| A `switch` case that runs on into the next | WGSL has no fall-through. | End every case with `break`, or use `if` and `else`. (The source rules forbid `break` in a shape, so in practice: `if` and `else`.) |
| `outerProduct(a, b)` | WGSL has no outer product. | Build the matrix from its columns: `mat2(a * b.x, a * b.y)`. |
| `modf(x, whole)` | The converter does not read it. | `floor(x)` and `fract(x)`; for negative numbers `trunc(x)` and `x - trunc(x)`. |
| A sampler other than `sampler2D` | The rewrite handles `sampler2D` only. | Shapes take no textures at all (the source rules already forbid them). |
| A name that is not declared | It is not valid GLSL either. | Declare it, or use the shape's own `p_<name>` parameters. |

These do convert, so there is no need to avoid them: integer and bit arithmetic (shifts, `^`, `&`, `uint`),
`floatBitsToUint`, structs, arrays and `.length()`, `const` values, `#define` macros, `out` and `inout` parameters,
function overloads, a `switch` with no fall-through, an early `return`, loops, `inverse()` of a matrix (the
converter writes the inverse out as a function of the module), `mod` on vectors, comparisons of whole vectors,
`mix` with a `bvec`, and `dFdx`, `dFdy` and `fwidth`.

The list is what was tried, not everything WGSL lacks. The check is the authority: run it.

## The rewrite

naga reads GLSL 4.50 with Vulkan's rules, not WebGL2's GLSL ES 3.00. `toVulkanGlsl` in `tools/lib/portable.mjs`
rewrites one into the other. It changes declarations; no expression and no statement of a shader's body changes,
and every line keeps its number, so an error's line is the line of the original.

- `#version 300 es` becomes `#version 450`, and the `precision` lines go.
- Plain uniforms move into one uniform block in group 0: binding 0 for a vertex program, binding 1 for a fragment
  program. Vulkan and WebGPU have no loose uniforms.
- `uniform sampler2D x` becomes a texture `x_t` and a sampler `x_s` with a binding each, from 2 up, and each use of
  `x` becomes `sampler2D(x_t, x_s)`. WGSL keeps the two apart.
- `in` and `out` variables get a location. Vertex inputs and fragment outputs are numbered in order. Varyings get
  the location of their name in a fixed list, so a vertex program and a fragment program converted apart still
  meet; `npm test` checks that every fragment program reads each varying where its vertex program writes it.
- `gl_VertexID` and `gl_InstanceID` become `int(gl_VertexIndex)` and `int(gl_InstanceIndex)`.

A change to `core/glsl.ts` that the rewrite cannot follow (a new kind of declaration, say) shows as a shared
program that no longer converts, and the test "the shared shaders of core/glsl.ts" fails.

## In the gate

`node tools/check.mjs <id>` runs the check as `shape-portable`, on the shape files the effect uses (the same list
the source rules scan). Its levels:

- `pass`: every shape converts, or the effect uses no shape files.
- `note`: a shape does not convert, or the converter is not installed. A note is printed under the effect
  (`note  shape-portable: ...`) and is in the JSON report. It is not a failure and not a warning: the effect's
  verdict, its `warned` list and its gate record are exactly what they would be without the check.

Adding the check changed no gate record and did not change `GATE_VERSION`.

### Making it a failing check

One line, in `tools/lib/portable.mjs`:

```js
export const SHAPE_PORTABLE_LEVEL = 'note';   // 'fail' makes the gate refuse an effect whose shape does not convert
```

What goes with that change:

- `tools/portable.test.mjs` has one test that holds the level at `'note'` on purpose, and one that expects an
  effect with such a shape to pass. Both say so in their names; change them with the level.
- `tools/gate.test.mjs` lists, for each fixture, exactly which checks fail and warn. `impact.fx-broken-glsl` draws
  with a shape that does not convert (its GLSL names a variable it never declares). Today it is in `PICTURE_ONLY`,
  the fixtures the offline gate passes because only a browser can see their mistake; a failing `shape-portable`
  sees it offline, so its row moves to the fixtures the offline gate rejects. It is the only fixture this changes.
- Raise `GATE_VERSION` in `tools/lib/records.mjs` only if every effect should be checked again: it voids every
  gate record. Without it, an effect whose record is current still fails `check.mjs --verify` in CI once its shape
  stops converting, because `--verify` runs the checks as well as reading the record.
- `'warn'` is the level between: the effect passes, and `shape-portable` joins its `warned` list, which is written
  into its gate record. The `PICTURE_ONLY` row of `impact.fx-broken-glsl` then gains it as a warning.

Run the survey first: it says how many effects in flight the change would refuse.

## The survey of work in flight

```sh
node tools/portable.mjs --branches            # add --browser for the second opinion, --json for the full report
```

For every local branch `effect/*` it lists the shape files the branch adds or changes and whether each converts,
then the totals and the reasons, commonest first. It reads everything through git, in four git calls however many
branches there are, and never opens another worktree. A shape file counts as a branch's own when its content was
never in the history of the commit the survey is run from, so a branch that only started from an older commit shows
nothing. To assemble a shape its file has to be imported, so each branch's `shapes/` folder is written to a
throwaway folder under `.preview/portable/`, and removed afterwards. The survey sees committed work only.

When this was written (14 December 2026), from one checkout:

| What | Count |
| --- | --- |
| Shared programs of `core/glsl.ts` that convert | 12 of 12 |
| Shapes in `shapes/` on the base that convert | 18 of 18, in 10 files |
| Branches `effect/*` | 189, of which 129 add or change shape files |
| Shape files of their own on those branches | 129, holding 219 shapes |
| Of those shapes, convert | 219 of 219 |
| The same 655 fragment programs, in a browser's own WebGPU | all compile and build a pipeline |

The counts move with every commit. Run the command for the current ones.

## The converter

naga, built to WebAssembly: the npm package `naga-wasm`, a development dependency pinned to one exact version in
`package.json` (31.1.0, which holds naga 31.0.1; licence MIT or Apache-2.0; no dependencies and no install script;
about 2 MB). It is not part of the runtime a game installs. `tools/lib/portable.mjs` loads it on first use, and a
checkout without it is told to run `npm install`.

A newer naga may read more GLSL or refuse some it read before, so update it on purpose: change the version, run
`npm test`, run `node tools/portable.mjs --browser` on a machine with a GPU, and run the survey. The reasons in
[the table above](#what-does-not-convert-and-what-to-write-instead) are matched from the converter's own messages
(`REASONS` in `tools/lib/portable.mjs`); a message that changed still fails the shape, with the converter's words
in place of the advice.
