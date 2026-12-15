# Pixi Garden (PixiJS 8)

A small top-down PixiJS 8 game. A `world` container is the camera: its position, scale and pivot scroll, zoom and
shake everything in it. OpenVFX draws on a transparent WebGL2 canvas laid over the game through `hosts/pixi.ts`.

Build and play (offline, everything is bundled from `node_modules`):

```bash
node tools/hosts-check.mjs --build-only --only pixi
# then open .preview/hosts/pixi/index.html in a browser
```

Controls: arrows or WASD move, Space slash, click shoot, E blow up a crate, L lightning, R rain on/off, H heal on/off,
hold G charge, T scene change, mouse wheel zoom. Walk into a coin to pick it up. The first click or key starts the sound.

How it is wired, in `main.ts`:

- `mountPixi(app, { world: () => world, ... })` makes the overlay and, after every PixiJS render, draws the effects
  through that container's `worldTransform`, so they follow the camera exactly, shake included.
- Effects are played in the `world` container's coordinates, the same numbers its sprites use.
- `feel` becomes the game's own shake (an offset on the container) and hit-stop.

`?proof=1` turns on the deterministic mode that `node tools/hosts-check.mjs --only pixi` drives; see `docs/HOSTS.md`.
