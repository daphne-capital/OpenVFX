// The rules of a tiny game, written so that its effects can be tested: it is handed the player (`fx`) instead of
// making one. The game's page gives it a real host's player (`host.vfx`); its test gives it the probe's
// (`probe.vfx`). The test is beside this file:
//   node --test examples/game-test/game.test.ts
import type { Vfx } from '../../core/player.ts';
import type { Handle } from '../../core/types.ts';

export interface Enemy { x: number; y: number; hp: number }

export interface Game {
  readonly score: number;
  /** A blow lands on an enemy: a heavy one from 3 damage up. An enemy that runs out of hit points bursts. */
  strike(enemy: Enemy, damage: number): void;
  /** The player walks over a coin worth `value`. */
  collect(x: number, y: number, value: number): void;
  /** Rain starts or stops. */
  rain(on: boolean): void;
}

/** `width` and `height`: the size of the game's screen in its own pixels, which the rain is centred on. */
export function createGame(fx: Vfx, width = 640, height = 360): Game {
  let score = 0;
  let raining: Handle | null = null;
  return {
    get score() { return score; },
    strike(enemy, damage) {
      enemy.hp -= damage;
      fx.cue(damage >= 3 ? 'hit.heavy' : 'hit.light', { x: enemy.x, y: enemy.y });
      if (enemy.hp <= 0) fx.cue('death.enemy', { x: enemy.x, y: enemy.y });
    },
    collect(x, y, value) {
      score += value;
      fx.cue('pickup.coin', { x, y, text: `+${value}` });
    },
    rain(on) {
      if (on && !raining) raining = fx.cue('weather.rain', { x: width / 2, y: height / 2 });
      else if (!on && raining) {
        raining.stop();
        raining = null;
      }
    },
  };
}
