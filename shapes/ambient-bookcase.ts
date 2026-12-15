// A bookcase seen from above, and the dark opening it leaves, for ambient.secret-passages.
import { defineShape } from '../core/define.ts';

/**
 * A long wooden case seen from above: a frame in c0 round a band of book tops that cycle through c1, c2 and a blend of
 * the two. With spines at 0 it is a plain slab in c0, and shade darkens everything toward black, which makes the dark
 * opening a swung bookcase leaves behind. The quad is stretched to the case, so uv runs -1..1 along its length and
 * across its width. round is a share of the width; band is how much of the width the books take.
 */
export const bookcase = defineShape({
  name: 'bookcase',
  about: 'A long case from above: c0 frame, books cycling c1 and c2 along the middle; spines 0 for a plain slab, shade darkens toward black.',
  params: { spines: 9, band: 0.62, round: 0.18, shade: 0, depth: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  // The case fills 0.92 of its quad, so the ink outline is never cut off by the quad's edge.
  uv /= 0.92;
  vec2 q = abs(uv) - vec2(1.0 - p_round, 1.0 - p_round);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  vec3 col = c0;
  if (p_spines > 0.5) {
    float x = (uv.x * 0.5 + 0.5) * p_spines;
    float k = floor(x);
    float m = mod(k, 3.0);
    vec3 book = m < 0.5 ? c1 : (m < 1.5 ? c2 : mix(c1, c2, 0.5));
    float gap = smoothstep(0.82, 0.92, fract(x));
    float inBand = 1.0 - smoothstep(p_band - 0.04, p_band, abs(uv.y));
    col = mix(c0, mix(book, c0 * 0.45, gap), inBand * step(abs(uv.x), 1.0 - 1.5 * p_round));
  } else {
    // A plain slab shades deeper toward its middle, like a doorway into the dark.
    col = c0 * mix(1.0, 0.6, p_depth * (1.0 - smoothstep(0.0, 1.0, abs(uv.y))));
  }
  col *= 1.0 - 0.85 * p_shade;
  return vec4(inked(col, d), fill(d));
}`,
});
