# Crate Run (Canvas 2D)

A small side-view game drawn with the plain Canvas 2D API: a scrolling, zooming camera, crates, enemies and coins.
OpenVFX draws into the game's own 2D context through `hosts/canvas2d.ts`, after the world and before the HUD.

Build and play (offline, everything is bundled from `node_modules`):

```bash
node tools/hosts-check.mjs --build-only --only canvas2d
# then open .preview/hosts/canvas2d/index.html in a browser
```

Controls: arrows or A/D move, Space slash, click shoot, E blow up a crate, L lightning, R rain on/off, H heal on/off,
hold G charge, T scene change, + and - (or the wheel) zoom. Walk into a coin to pick it up. The first click or key
starts the sound.

How it is wired, in `main.ts`:

- `createVfx({ unit: 48, yDown: true, ... })` plays effects in world pixels; `createCanvas2dBridge()` draws them.
- `bridge.draw(ctx, fx)` is called while the camera transform the world was drawn with (scroll, zoom, rotation,
  shake) is still set, so the effects sit in world coordinates and follow the camera.
- Camera feel (`feel`) becomes the game's own screen shake and hit-stop; `prefers-reduced-motion` is passed on.

`?proof=1` turns on the deterministic mode that `node tools/hosts-check.mjs --only canvas2d` drives; see `docs/HOSTS.md`.
