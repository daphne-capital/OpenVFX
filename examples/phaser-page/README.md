# Phaser Arena (Phaser 4 and Phaser 3)

A small top-down Phaser game: the camera follows the player and zooms, crates, enemies and coins are Phaser shapes.
The same `main.ts` builds against Phaser 4.2.1 (`phaser`) and Phaser 3.90.0 (the `phaser3` package, aliased to
`phaser` at build time). OpenVFX draws on a transparent WebGL2 canvas laid over the game through `hosts/phaser.ts`.

Build and play (offline, everything is bundled from `node_modules`):

```bash
node tools/hosts-check.mjs --build-only --only phaser
# then open .preview/hosts/phaser4/index.html or .preview/hosts/phaser3/index.html
```

Controls: arrows or WASD move, Space slash, click shoot, E blow up a crate, L lightning, R rain on/off, H heal on/off,
hold G charge, T scene change, mouse wheel zoom. Walk into a coin to pick it up. The first click or key starts the sound.

How it is wired, in `main.ts`:

- `mountPhaser(game, { camera: () => scene.cameras.main, ... })` makes the overlay, follows the camera's matrix (scroll, zoom
  and shake) every frame, and advances the effects on Phaser's own clock.
- Effects are played in world coordinates, the same numbers the sprites use.
- `feel` becomes `cameras.main.shake(...)` and a hit-stop that pauses the scene's motion and the effects clock.

`?proof=1` turns on the deterministic mode that `node tools/hosts-check.mjs --only phaser` drives; see `docs/HOSTS.md`.
