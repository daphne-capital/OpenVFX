# Three Arena and Three Flat (three.js)

Two small games drawn with plain three.js 0.174, both using `mountThree` from `hosts/three.ts`. The effects are
meshes in the game's own scene, drawn by the game's own `WebGLRenderer`.

- `index.html` / `main.ts`, Three Arena: a 3D scene with a perspective camera that follows the player. Effects
  depth-test against the boxes and are lit by the scene's lights.
- `flat.html` / `flat.ts`, Three Flat: a 2D game with an orthographic camera (one unit per pixel, y up). It mounts
  with `ground: 'screen'` so ground rings lie in the screen plane, and `depthTest: false` with a high `renderOrder`
  so effects draw above the flat sprites.

Build and play (offline, everything is bundled from `node_modules`):

```bash
node tools/hosts-check.mjs --build-only --only three
# then open .preview/hosts/three/index.html or .preview/hosts/three/flat.html
```

Controls: WASD or arrows move, Space slash, click shoot (in 3D, click the floor), E blow up a crate, L lightning,
R rain on/off, H heal on/off, hold G charge, T scene change, mouse wheel zoom. Walk into a coin to pick it up. The first
click or key starts the sound.

Camera feel (`feel`) shakes the game's own camera; `prefers-reduced-motion` is passed on to OpenVFX.

`?proof=1` turns on the deterministic mode that `node tools/hosts-check.mjs --only three` drives; see `docs/HOSTS.md`.
