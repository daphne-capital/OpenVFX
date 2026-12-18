# Animated pictures and baked matter

For a colour sprite sheet give a `Picture` a `grid: { columns: 8, rows: 8 }`. Cells run left to right, top row first, inside `region` if given. `frames` excludes unused cells at the end. `fps: 'life'` (default) goes from first to last over each particle's life; a positive number uses elapsed particle seconds. `loop: true` blends the last cell into the first, otherwise the last holds. `randomStart: true` adds a fixed random cell offset before wrapping or holding. Simulations can supply `age`, `life` and `rand` to `pen.mark`; otherwise playback follows the simulation clock, effect duration and zero offset. Clip masks stay static.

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
