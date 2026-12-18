# Animated pictures and baked matter

For a colour sprite sheet give a `Picture` a `grid: { columns: 8, rows: 8 }`. Cells run left to right, top row first, inside `region` if given. `frames` excludes unused cells at the end. `fps: 'life'` (default) goes from first to last over each particle's life; a positive number uses elapsed particle seconds. `loop: true` blends the last cell into the first, otherwise the last holds. `randomStart: true` adds a fixed random cell offset before wrapping or holding. Simulations can supply `age`, `life` and `rand` to `pen.mark`; otherwise playback follows the simulation clock, effect duration and zero offset. Clip masks stay static.

## Cinematic particles

Install `--theme cinematic` by name. The theme works without assets and does not join the `THEMES` list. Its `sheets` field maps `puff` to the puff bake and `flare` to the looping flame bake. To opt in to both, from a checkout with a current registry:

```sh
node tools/simbake.mjs puff
node tools/simbake.mjs flame
node tools/vfx.mjs add explosion.blast --theme cinematic --sheet .work/simbake/puff.json --sheet .work/simbake/flame.json --to ../game
node tools/render.mjs explosion.blast --theme cinematic --hdr 1 --sheets .work/simbake
```

Serve the installed `vfx/sheets/` folder unchanged. Load once, not per frame:

```ts
import { cinematic } from './vfx/themes/cinematic.ts';
import { mountCanvas, loadThemeSheets } from './vfx/hosts/canvas.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const shapes = await loadThemeSheets(cinematic, './vfx/sheets', console.warn);
const host = mountCanvas(canvas, { theme: cinematic, effects: EFFECTS, lights: true });
host.start(); // or call host.vfx.update(dt) and host.render() from the game's own loop
host.vfx.play('explosion.blast', { shapes, colors: ['#67efbd', '#173484', '#b0c7fd'] });
```

For every play, put `styles: { '*': { shapes } }` on the host instead. That style also applies to plays in other themes; a play can replace a picture with a mark, e.g. `shapes: { puff: 'smoke' }`. Missing or invalid assets leave their marks intact. Omit the loader entirely for no requests. The preview command is stricter: `--sheets` requires all named files and enables point lights; omit it to compare the plain marks. `hdr: 0` overrides cinematic’s canvas default of 1.

## Bake and install

From a checkout, bake one of `fireball`, `plume`, `puff`, `flame`, `wisp`. The default `.work/simbake/` is ignored by Git. No sheets ship by default.

```sh
node tools/simbake.mjs fireball
node tools/vfx.mjs add explosion.blast --sheet .work/simbake/fireball.json --to ../game
node tools/vfx.mjs verify --to ../game
```

`--sheet` is repeatable. It takes a local metadata file and the matching PNG beside it. Both land in `vfx/sheets/` with their byte lengths and SHA-256 in `vfx/vfx.lock.json`. `update` retains these local assets; repeat `add --sheet` to install a fresh bake. Serve the two files as static assets. Do not rescale, colour-correct or recompress the data texture. For an ImageBitmap, request premultiplied alpha and no colour conversion when decoding.

```ts
const base = './vfx/sheets/fireball';
const image = new Image();
image.src = base + '.png';
await image.decode();
const { grid, frames, loop } = await (await fetch(base + '.json')).json();
const sprite = { image, grid, frames, loop, matter: true, fps: 'life' as const };
vfx.play('explosion.blast', { parts: { fireball: { sprite } } });
```

`matter` uses the bake's density (A copies R), temperature (G) and overhead transmittance (B). The shared GPU marks shader blends samples by coverage before applying the resolved secondary, primary, accent and core colours, cool to hot. Leave `tint` off unless you also want the particle colour multiplied in. Set `lights: true` on the player to enable point lighting. The first four positive-reach, positive-intensity, non-reduced lights in frame order illuminate each matter item; later lights do not affect that item. Lights are frame-wide, not isolated by play. This does not require a scene-light pool or an extra shader program. Canvas 2D draws the current cell without interpolation and uses the particle colour through the density mask, with no heat ramp or directional shading.
