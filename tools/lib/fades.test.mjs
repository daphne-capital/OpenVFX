// Tests of the flat-fades measure (tools/lib/fades.mjs) on made-up frames: what counts as a ghost, what as checker
// dither, and what is neither (a solid shape's anti-aliased edge, added light, a diagonal line of art pixels).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FADES, fadeCounts, fadeLine, fadeVerdict } from './fades.mjs';

const W = 48;

/** A blank premultiplied rgba frame W x W, and a way to paint one pixel (rgb straight, then premultiplied by a). */
function frame() {
  const px = new Uint8Array(W * W * 4);
  const set = (x, y, rgb, a) => {
    const o = (y * W + x) * 4;
    px[o] = Math.round(rgb[0] * a / 255);
    px[o + 1] = Math.round(rgb[1] * a / 255);
    px[o + 2] = Math.round(rgb[2] * a / 255);
    px[o + 3] = a;
  };
  return { px, set };
}

/** Fill a disc: solid inside, with a one-pixel soft rim at `rimA`. */
function disc(set, cx, cy, r, a, rimA = a) {
  for (let y = 0; y < W; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r) set(x, y, [240, 120, 40], a);
      else if (d <= r + 1) set(x, y, [240, 120, 40], rimA);
    }
  }
}

describe('fadeCounts', () => {
  test('a half-transparent disc of paint is a ghost, all but its rim', () => {
    const { px, set } = frame();
    disc(set, 24, 24, 10, 128);
    const c = fadeCounts(px, W, W, 0, FADES);
    assert.ok(c.ghost / c.drawn > 0.7, JSON.stringify(c));
    assert.equal(c.checker, 0);
  });

  test('a solid disc with an anti-aliased edge has no ghosts', () => {
    const { px, set } = frame();
    disc(set, 24, 24, 10, 255, 128);
    assert.equal(fadeCounts(px, W, W, 0, FADES).ghost, 0);
  });

  test('a soft glow of added light (colour above its alpha) is not a ghost', () => {
    const { px } = frame();
    for (let y = 10; y < 38; y += 1) {
      for (let x = 10; x < 38; x += 1) {
        const o = (y * W + x) * 4;
        px[o] = 200; px[o + 1] = 160; px[o + 2] = 60; px[o + 3] = 60;
      }
    }
    assert.equal(fadeCounts(px, W, W, 0, FADES).ghost, 0);
  });

  test('a checkerboard of 3-pixel art pixels is checker dither; a solid block and a diagonal line are not', () => {
    const paint = (on) => {
      const { px, set } = frame();
      for (let j = 0; j < W / 3; j += 1) {
        for (let i = 0; i < W / 3; i += 1) {
          if (!on(i, j)) continue;
          // Art pixel (i, j) counts from the bottom-left, as gl_FragCoord does; rows are stored top row first.
          for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) set(i * 3 + x, W - 1 - (j * 3 + y), [255, 200, 0], 255);
        }
      }
      return fadeCounts(px, W, W, 3, FADES);
    };
    const board = paint((i, j) => i >= 3 && i < 13 && j >= 3 && j < 13 && (i + j) % 2 === 0);
    assert.ok(board.checker / board.drawn > 0.8, JSON.stringify(board));
    assert.equal(paint((i, j) => i >= 3 && i < 13 && j >= 3 && j < 13).checker, 0);
    assert.equal(paint((i, j) => i === j && i >= 2 && i < 14).checker, 0);
  });
});

describe('fadeVerdict', () => {
  const run = (shares) => ({ theme: 'toon', bg: 'dark', fps: 15, frames: shares.map((s, k) => ({ t: (k + 0.5) / 15, drawn: 1000, ghost: Math.round(s * 1000), checker: 0 })) });

  test('a short bad moment warns only when it lasts two drawings', () => {
    assert.equal(fadeVerdict([run([0, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])])[0].warns, false);
    const [two] = fadeVerdict([run([0, 0.3, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])]);
    assert.equal(two.warns, true);
    assert.equal(two.worst[0].s, 0.3);
  });

  test('a little ghosting throughout warns once it passes the share over the play', () => {
    assert.equal(fadeVerdict([run(Array(20).fill(0.04))])[0].warns, false);
    assert.equal(fadeVerdict([run(Array(20).fill(0.06))])[0].warns, true);
  });

  test('its line says which it mostly is, ghosts or checker dither, and when it is worst', () => {
    assert.equal(fadeLine(fadeVerdict([run(Array(4).fill(0.06))])[0]), 'toon on dark: 6.0% over its play (mostly ghosts), worst 6% at 0.03s, 6% at 0.10s, 6% at 0.17s');
    const dither = { ...run([0.2, 0.2]), theme: 'pixel', bg: 'light' };
    dither.frames = dither.frames.map((f) => ({ ...f, ghost: 0, checker: 200 }));
    assert.match(fadeLine(fadeVerdict([dither])[0]), /^pixel on light: 20\.0% over its play \(mostly checker dither\), worst 20% at /);
  });
});
