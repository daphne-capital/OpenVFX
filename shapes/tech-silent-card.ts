// Screen shapes for a silent-film title card (fx.post): the card, its frame, its block lettering and the scratches on
// its print. uv is -1..1 across the whole screen; every shape works in "card space", the screen's round coordinates
// divided by `k`, the card's scale, so the card swells from the centre of the frame and everything on it swells too:
// at k = 1 the card is exactly the screen, ASPECT x 1 in half-size.
import { defineShape } from '../core/define.ts';

/** Card space and the card's own rounded rectangle, in card units (negative inside). Used by every shape here. */
const CARD = `vec2 tcSpace(vec2 uv, float k) {
  return (uv - ANCHOR) * vec2(ASPECT, -1.0) / max(k, 0.0001);
}
float tcRect(vec2 c, float r) {
  vec2 q = abs(c) - (vec2(ASPECT, 1.0) - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

/**
 * The card: a rounded rectangle the shape of the screen, scaled by `k` (the effect asks 1.08 for full cover, so the
 * rounded corners are past the screen's). `corner` is its corner radius and `feather` how soft its edge is in soft
 * themes. In the theme's own colours (`whole` 0) it is the theme's dark ink, a black card; recoloured (`whole` 1) its
 * margin is c0 and the panel inside the frame's rules is c1.
 */
export const silentCard = defineShape({
  name: 'silent-card',
  about: 'A title card scaled by k from the centre of the screen: dark ink, or c0 with a panel of c1 inside the rules when whole is 1.',
  params: { k: 0, px: 0, corner: 0.05, feather: 0.2, whole: 0 },
  glsl: `${CARD}
vec4 shape(vec2 uv) {
  vec2 c = tcSpace(uv, p_k);
  float d = tcRect(c, p_corner) * p_k;
  float cover = fillw(d, 0.04 + p_feather * min(1.0, p_k * 4.0));
  cover = mix(cover, step(d, 0.0), step(0.5, p_px));
  cover *= step(0.002, p_k);
  float panel = step(0.5, p_px) > 0.5 ? step(tcRect(c, p_corner), -0.115) : fillw((tcRect(c, p_corner) + 0.115) * p_k, 0.02);
  return vec4(p_whole > 0.5 ? mix(c0, c1, panel) : INK, cover);
}`,
});

/**
 * The frame: two thin lines inset from the card's edge, the outer one `border` times as thick as the inner. c0.
 */
export const silentFrame = defineShape({
  name: 'silent-frame',
  about: 'A double rule inset from the edge of a title card scaled by k; border is the outer line\'s half-width in card units.',
  params: { k: 0, corner: 0.05, border: 0.012 },
  glsl: `${CARD}
vec4 shape(vec2 uv) {
  vec2 c = tcSpace(uv, p_k);
  float d = tcRect(c, p_corner);
  float outer = stroke(abs(d + 0.07) * p_k, p_border * p_k);
  float inner = stroke(abs(d + 0.115) * p_k, p_border * 0.45 * p_k);
  return vec4(c0, max(outer, inner) * step(0.002, p_k) * step(0.0001, p_border));
}`,
});

/** One stroke glyph: p in letter space (height 1, about 0.7 wide), kind 0 to 8, w the stroke width. */
const GLYPH = `float tcSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float tcGlyph(vec2 p, float kind, float w) {
  float d = 9.0;
  if (kind < 1.0) {
    d = min(tcSeg(p, vec2(0.0, -0.5), vec2(0.0, 0.5)), min(tcSeg(p, vec2(-0.22, 0.5), vec2(0.22, 0.5)), tcSeg(p, vec2(-0.22, -0.5), vec2(0.22, -0.5))));
  } else if (kind < 2.0) {
    d = abs(length(p / vec2(0.3, 0.5)) - 1.0) * 0.3;
  } else if (kind < 3.0) {
    d = min(tcSeg(p, vec2(-0.3, 0.5), vec2(0.3, 0.5)), tcSeg(p, vec2(0.0, 0.5), vec2(0.0, -0.5)));
  } else if (kind < 4.0) {
    d = min(tcSeg(p, vec2(-0.25, 0.5), vec2(-0.25, -0.5)), tcSeg(p, vec2(-0.25, -0.5), vec2(0.3, -0.5)));
  } else if (kind < 5.0) {
    d = min(min(tcSeg(p, vec2(-0.25, 0.5), vec2(-0.25, -0.5)), tcSeg(p, vec2(0.25, 0.5), vec2(0.25, -0.5))), tcSeg(p, vec2(-0.25, 0.0), vec2(0.25, 0.0)));
  } else if (kind < 6.0) {
    d = min(min(tcSeg(p, vec2(-0.3, -0.5), vec2(0.0, 0.5)), tcSeg(p, vec2(0.0, 0.5), vec2(0.3, -0.5))), tcSeg(p, vec2(-0.16, -0.12), vec2(0.16, -0.12)));
  } else if (kind < 7.0) {
    d = min(min(tcSeg(p, vec2(-0.25, 0.5), vec2(-0.25, -0.5)), tcSeg(p, vec2(-0.25, 0.5), vec2(0.28, 0.5))), min(tcSeg(p, vec2(-0.25, 0.0), vec2(0.2, 0.0)), tcSeg(p, vec2(-0.25, -0.5), vec2(0.28, -0.5))));
  } else if (kind < 8.0) {
    d = min(min(tcSeg(p, vec2(-0.25, 0.5), vec2(-0.25, -0.5)), tcSeg(p, vec2(0.25, 0.5), vec2(0.25, -0.5))), tcSeg(p, vec2(-0.25, -0.5), vec2(0.25, -0.5)));
  } else {
    d = min(tcSeg(p, vec2(-0.3, 0.5), vec2(0.0, -0.5)), tcSeg(p, vec2(0.0, -0.5), vec2(0.3, 0.5)));
  }
  return d - 0.5 * w;
}
`;

/**
 * Block lettering: `lines` rows of stroke capitals, each row as wide as the card, a little shorter on some rows, with
 * gaps between words. `h` is the letter height as a share of the card's height, `track` the space between letters and
 * `bold` the weight of the strokes. The letters are made up (nine shapes picked by chance for each place and play),
 * a card to read as lettering, not a message. c0.
 */
export const silentLetters = defineShape({
  name: 'silent-letters',
  about: 'Rows of made-up block capitals filling a title card scaled by k; h is the letter height as a share of the card.',
  params: { k: 0, px: 0, lines: 3, h: 0.12, track: 0.15, bold: 1 },
  glsl: `${CARD}${GLYPH}
vec4 shape(vec2 uv) {
  vec2 c = tcSpace(uv, p_k);
  float h = p_h * 2.0;
  float pitch = h * 1.55;
  float n = floor(p_lines + 0.5);
  float yy = (n * pitch * 0.5 - c.y) / pitch;
  float row = floor(yy);
  float inRow = step(0.0, row) * step(row, n - 1.0);
  float ly = (fract(yy) - 0.5) * pitch / h;
  float rowF = mix(1.0, 0.68, step(0.5, hash21(vec2(row, PLAY * 17.0))) * step(0.5, row));
  float adv = h * 0.8 * (1.0 + p_track);
  float cols = max(floor(2.0 * ASPECT * 0.9 * rowF / adv), 3.0);
  float xx = (c.x + cols * adv * 0.5) / adv;
  float col = floor(xx);
  float inCol = step(0.0, col) * step(col, cols - 1.0);
  float lx = (fract(xx) - 0.5) * adv / h;
  vec2 id = vec2(col, row) + PLAY * 13.0;
  float gap = step(hash21(id), 0.14) * step(0.5, col) * step(col, cols - 1.5);
  float kind = floor(hash21(id * 1.7 + 3.0) * 9.0);
  float d = tcGlyph(vec2(lx, clamp(ly, -0.9, 0.9)), kind, 0.17 * p_bold) * h * p_k;
  float cov = fillw(d, clamp(0.085 * p_bold * h * p_k, 0.004, 0.3));
  cov = mix(cov, step(d, 0.0), step(0.5, p_px));
  cov *= inRow * inCol * (1.0 - gap) * step(abs(ly), 0.8) * step(0.002, p_k);
  return vec4(c0, cov);
}`,
});

/**
 * The marks of an old print, drawn over the card only: thin vertical scratches and specks of dust that change every
 * twelfth of a second. `amount` 0 draws none. c0.
 */
export const silentScratches = defineShape({
  name: 'silent-scratches',
  about: 'Flickering vertical scratches and dust specks over a title card scaled by k; amount 0 is clean.',
  params: { k: 0, corner: 0.05, amount: 0.5 },
  glsl: `${CARD}
vec4 shape(vec2 uv) {
  vec2 c = tcSpace(uv, p_k);
  float inside = step(tcRect(c, p_corner), -0.04);
  float frame = floor(T * 12.0);
  // Scratches: a vertical line in some of the columns, each with its own stretch, changing every frame.
  float gx = c.x * 7.0;
  float cell = floor(gx);
  float r = hash21(vec2(cell, frame));
  float here = step(r, p_amount * 0.25);
  float x0 = 0.15 + 0.7 * hash21(vec2(cell + 11.0, frame));
  float y0 = hash21(vec2(cell + 23.0, frame)) * 1.6 - 1.1;
  float len = 0.5 + 1.2 * hash21(vec2(cell + 37.0, frame));
  float scratch = stroke(abs(fract(gx) - x0) / 7.0 * p_k, 0.0035 * p_k) * here * step(y0, c.y) * step(c.y, y0 + len);
  // Specks: one possible speck in each cell of a coarse grid.
  vec2 g = c * vec2(5.0, 5.0);
  vec2 sc = floor(g);
  float sr = hash21(sc + frame * 7.0 + 51.0);
  vec2 ctr = sc + 0.2 + 0.6 * vec2(hash21(sc + frame + 3.0), hash21(sc + frame + 9.0));
  float speck = fillw((length(g - ctr) / 5.0 - 0.012 - 0.012 * hash21(sc + 5.0)) * p_k, 0.01) * step(sr, p_amount * 0.12);
  return vec4(c0, max(scratch, speck) * inside * step(0.002, p_k) * step(0.0001, p_amount));
}`,
});
