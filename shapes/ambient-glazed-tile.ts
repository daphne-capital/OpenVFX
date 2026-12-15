// A glazed ceramic tile, whole or one broken half of it, for craft and workshop effects.
import { defineShape } from '../core/define.ts';

/**
 * A square glazed tile with a banded border and an eight-pointed star in its field: field c0, star c1, border c2.
 * `side` 0 draws the whole tile; -1 and 1 draw only the part left or right of the vertical line at `cut`, whose
 * broken edge is ragged by `jag` the same way on both halves, so the two fit. half, round, cut and jag are in the
 * quad's uv units (the quad is 2 high); the effect sizes the quad and places each half.
 */
export const glazedTile = defineShape({
  name: 'glazed-tile',
  about: 'A glazed square tile with a star: field c0, star c1, border c2. side 0 whole, -1 or 1 one half cut along x = cut with a ragged edge of size jag.',
  params: { half: 0.86, round: 0.08, side: 0, cut: 0, jag: 0.03 },
  glsl: `float box(vec2 q, float h) { vec2 d = abs(q) - vec2(h); return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
vec4 shape(vec2 uv) {
  float h = p_half;
  float rr = clamp(p_round, 0.01, h * 0.5);
  vec2 q = abs(uv) - vec2(h - rr);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
  // A broken edge along x = cut, the same ragged line seen from both sides.
  float c = p_cut + p_jag * (vnoise(vec2(uv.y * 5.0 + PLAY * 9.0, 3.0)) - 0.5) * 2.0;
  float cutD = p_side < -0.5 ? uv.x - c : (p_side > 0.5 ? c - uv.x : -1.0);
  float edge = max(d, cutD);
  // Border band, field, then a star made of two squares, one turned a half-way round.
  float band = h * 0.2;
  float inField = fillw(d + band, 0.4);
  vec2 w = vec2(uv.x + uv.y, uv.y - uv.x) * 0.70711;
  float star = min(box(uv, h * 0.5), box(w, h * 0.5));
  float starFill = fillw(star, 0.3);
  float starLine = stroke(star, h * 0.04);
  float heart = fillw(length(uv) - h * 0.13, 0.15);
  vec3 col = mix(c2, c0, inField);
  col = mix(col, c1, starFill * inField);
  col = mix(col, c2, starLine * inField);
  col = mix(col, c0, heart * inField);
  return vec4(inked(col, edge), fill(edge));
}`,
});
