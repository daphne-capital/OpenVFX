# A game that tests its own effects

The rules of a tiny game (`game.ts`) and their tests (`game.test.ts`). The tests say that a heavy blow sparks on the
enemy, shakes the camera and is heard, that a coin shows its value where it lay, that rain runs until it is switched
off, and that nothing is left playing afterwards. They run in plain Node: no browser, no canvas, no GPU.

```bash
node --test examples/game-test/game.test.ts
```

How it is wired:

- `createGame(fx)` in `game.ts` is handed the player instead of making one. A game's page passes `host.vfx` from its
  real host; the test passes `probe.vfx` from `hosts/probe.ts`. Nothing else in the game changes for the test.
- `createProbe({ theme, effects, events })` takes the options the game's host takes. `probe.advance(seconds)` steps
  the clock as the game's loop would, `probe.look()` says what the frame draws, and `probe.sounds`, `probe.feel` and
  `probe.calls` say what was sent and asked for. `probe.settle()` is false when something was never stopped.

[docs/TESTING.md](../../docs/TESTING.md) lists everything the probe reports and what it cannot see.
