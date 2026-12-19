# Volume layers

`fx.volume` draws an upright box of matter in a three.js WebGL2 scene. It follows the [host quality setting](INTEGRATIONS.md#rendering-quality). Everywhere else it draws an ordinary shape. No solver runs in a game, and procedural boxes need no downloads.

```ts
import { billow } from '../shapes/matter.ts';

// Inside build(fx), with a declared turbulence parameter:
fx.volume({
  name: 'cloud', material: 'smoke', fallback: billow,
  at: 0, dur: 1.4, pos: u => [0, 0.3 + u],
  size: u => 0.4 + 0.7 * u, thickness: 0.8,
  density: 1.2, turbulence: fx.p.turbulence, flow: 0.6,
  alpha: u => 1 - u * u, p: { age: u => u },
});
```

The required `fallback` is a `ShapeDef`, not a callback, a flash, a warp or `'none'`. Its shape layer supplies the clock, seed, half extents, rotation, position, opacity, part overrides, closing curves and material colours for both paths. `size` is a half extent or a pair `[halfWidth, halfHeight]`. In a floor-based view the box stands along `groundX` and `groundN`, with depth along `-groundY`; the fallback faces the camera at the same centre. In a screen view the basis follows the view. Use `color`, `color2`, `color3` (defaults `core`, `primary`, `secondary`) and `glow` as on shapes. `material` is required. A fire material defaults to 0.65 glow; others default to 0.

- `thickness` is half depth divided by half width (default 1). Non-positive values use the shape.
- `density` controls extinction (default 1); zero hides the layer. Values below 1 also fade its shape.
- `turbulence` controls noise amplitude (default 1). `flow` animates noise vertically in local time (default 0.45, plus look lift). These four options take curves. Drive ordinary shape parameters through `p` too: the gate measures the fallback, so a control that changes only the ray march will not demonstrate its range there.
- `sequence` optionally names a host-provided bake. No URL is constructed from an effect name. While loading, on failure, or without a matching key, the layer draws the shape. `describeEffect` lists the volume, its material, fallback name and optional sequence. Warming includes the shape. Portable export bakes that shape as a normal layer, not a 3D asset.

## Automatic matter

An upright `fx.shape` with material `smoke`, `steam` or `fire` is eligible. Without a material the layer can name `puff`, `rolling-smoke`, `plume`, `steam`, `wisp`, `flame` or `fireball`. The `smoke-bank` shape also identifies smoke without a sheet. Graphic `core`, `glow`, `burst`, `disc`, `ring` and `shockfront` shapes stay flat even if they borrow a fire palette. The evaluated shape or installed matter sheet supplies the transform, clock and fallback. Rolling smoke and plume use their respective sequences under `./vfx/sheets/volumes/`; the others need no density download. Flat or pixel looks, ground layers, clip masks, multiply/screen blends and part picture overrides keep their ordinary drawing. Opt out with `volumetric: false` on the layer or `parts: { smoke: { volumetric: false } }`. This is separate from the numeric sound volume on a play. Sprites and fields are never converted. Use `fx.volume` for an explicit recipe.

## Host and performance

```ts
const host = mountThree(THREE, {
  scene, camera, effects, theme, lights: true, volumes: true,
  budget: { volumes: 3 },
  // Optional: a separate depth texture from the opaque scene, same camera and viewport.
  softParticles: { depth: opaqueDepth, distance: 0.08 },
});
```

For a direct `createThreeRenderer(THREE, { volumes: true })`, request packets too: `renderer.update(vfx.frame(view, false, { volumes: true }), camera)`. `mountThree` does this for you. A normal `frame()` gives the ordinary shapes, so Canvas, gl2, the gate and portable baking need no special set-up. Even if passed an enabled packet, Canvas, gl2 and a disabled three.js renderer draw its shape. Clipped layers, multiply/screen blends and explicit mark overrides use the ordinary path.

Plays receive boxes in frame order. Within a play a larger procedural matter layer can replace a smaller automatic one when slots run out, without displacing an explicit volume or changing draw order. `budget.volumes: 0` disables them, `profile.quality: 'low'` defaults to 0, `'mid'` to 2 and other direct-player profiles to 3. An explicit cap wins; adaptive `budget.frameMs` scales a finite cap down. Overflow still draws. The gate records the declared volume count and warns that fallback timings do not measure GPU cost.

At High, each box marches 28 intervals within its projected bounds at half viewport width and height. A shared RGBA8 target is consumed immediately in layer order. Explicit volumes composite their own colour and opacity. Automatic layers instead march a lighting and depth field and use the original full-resolution shape or sheet shader for colour, coverage and glow. The opacity centroid shifts foreground folds on oblique views. At reduced resolution, four neighbouring samples are weighted by depth and coverage before shading. The outer silhouette remains camera-facing; this is relief, not a reconstruction of the back of the artwork. The shader estimates transmittance toward a sky light and up to the first four frame lights (the three.js host can collect these without adding scene lights) with four extra density samples per direction. Cost depends on projected area, overlapping layers and lights. Separate boxes are ordered transparent draws, not a single global scattering solution.

Supply standard non-reversed, non-logarithmic depth from a separate opaque pass for correct intersections. Never sample a texture attached to the framebuffer being drawn. Without a texture the explicit composite tests the front of the box, not its interior. Automatic layers keep the depth test of the underlying shape or sheet. `depthTest: false` disables both tests. `depthBias` is for billboards, not boxes. Depth textures are used for ray termination; the soft distance still controls fallback shapes.

## Bake and load

```sh
node tools/volume-bake.mjs rolling-smoke --seed 1 --frames 24 --software --out public/clouds
node tools/volume-bake.mjs plume --software --out public/clouds
```

Use a fluid preset from [the sheet baker](FLIPBOOKS.md), not a jet preset. `--frames` accepts 2 to 32 (default 24), `--seed` is an unsigned 32-bit integer, `--software` makes the offline solver use software WebGL2 and `--out` defaults to `.work/volume-bake`. The two 24-frame sequences `sheets/volumes/rolling-smoke.json` and `sheets/volumes/plume.json` ship with the source. `node tools/registry.mjs` hashes both under `index.volumes` without running the solver. The publisher copies both to `files/sheets/volumes/`.

Use `node tools/volume-bake.mjs --verify` to rebake both with software WebGL2 and compare the JSON byte for byte without writing. A missing or different file fails verification. To intentionally regenerate the committed files, run `node tools/volume-bake.mjs --ship` and review the changes. Install from a registry that includes them with `node tools/vfx.mjs add --host three --volume plume --volume rolling-smoke --to game` and serve `game/vfx/sheets/volumes/` unchanged.

```ts
// Instead of volumes: true, and with sequence: 'plume' on the layer:
const volumes = {
  sequences: { plume: '/clouds/plume.json' },
  onError: (name: string, error: unknown) => console.warn(name, error),
};
```

The renderer fetches the key on first admitted use, caches it until disposal and aborts outstanding requests on disposal. Serve trusted assets. Decoding needs `DecompressionStream('gzip')`. Version 1 JSON carries `preset`, `seed`, `grid: [32,32,24]`, `frames`, `loop`, `encoding: 'r8-gzip-base64'` and `data`. Decode base64 then gzip to linear unsigned-byte density in x-fastest, then y, z, frame order. Each frame is 24,576 bytes. The solver's 64×64×48 dye grid is box-filtered before the existing overlap and temporal resampling. Playback interpolates adjacent frames at normalized layer age, wrapping looping data and including the last frame for bursts. The shader samples a tiled 3D texture with trilinear filtering and a seed-dependent rotation.

## Orbit example

Bundle `examples/three-app/volume.ts` with `npx esbuild examples/three-app/volume.ts --bundle --outfile=.preview/volume/volume.js`, copy `examples/three-app/volume.html` alongside it and serve that directory over HTTP. The left panel is the ordinary shape; the right uses ray marching. Both orbit a post crossing the smoke. To try a bake, put its JSON beside the page and append `?sequence=plume` or `?sequence=rolling-smoke`.
