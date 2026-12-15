// Shapes for a boss name card: a jagged, slanted title band that is cut across the screen, and a horned silhouette.
import { defineShape } from '../core/define.ts';

/**
 * A slanted card with zigzag long edges. The quad's half-size is the card's reach in units. `len` and `hh` are the
 * card's half length and half height in units, `in` sweeps its body in from the left, `out` wipes it away from the
 * left. Body c0, top band c1, bottom stripe c2.
 */
export const nameCard = defineShape({
  name: 'name-card',
  about: 'A slanted title card with zigzag long edges, cut in from the left and wiped out the same way. Body c0, top band c1, bottom stripe c2.',
  params: { len: 3.4, hh: 1.4, jag: 0.16, teeth: 0.9, in: 0, out: 0, slant: 0.35 },
  glsl: `float tri(float t) { return abs(fract(t) - 0.5) * 2.0; }
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float slant = p_slant * q.y;
  float x = q.x - slant;
  float reach = p_len + 1.2;
  float eIn = -reach + 2.0 * reach * p_in;
  float eOut = -reach + 2.0 * reach * p_out;
  float zig = p_jag * (tri(q.y / p_teeth) - 0.5) * 2.0;
  float dRight = max(x - eIn - zig, x - p_len);
  float dLeft = max(-p_len - x, eOut + zig - x);
  float dY = abs(q.y) - (p_hh - p_jag * tri(q.x / p_teeth));
  float d = max(max(dRight, dLeft), dY) / SIZE.y;
  if (p_in <= 0.0005 || p_out >= 0.999) return vec4(0.0);
  vec3 col = c0;
  col = mix(col, c1, step(p_hh * 0.3, q.y));
  col = mix(col, c2, step(q.y, -p_hh * 0.3));
  return vec4(inked(col, d), fill(d));
}`,
});

/** A horned, cloaked silhouette seen from behind, with claws spread and a ragged hem. */
export const figure = defineShape({
  name: 'figure',
  about: 'A horned, cloaked silhouette of c0 with claws spread and a torn hem, outlined in c1.',
  params: { ragged: 0.07, rim: 0.05 },
  glsl: `float tri(float t) { return abs(fract(t) - 0.5) * 2.0; }
float seg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x), uv.y);
  float head = length(p - vec2(0.0, 0.5)) - 0.2;
  float horn = min(seg(p, vec2(0.1, 0.62), vec2(0.3, 0.9), 0.045), seg(p, vec2(0.3, 0.9), vec2(0.34, 0.98), 0.02));
  float hem = -0.92 + p_ragged * tri(p.x * 6.0 + 0.3);
  float w = 0.26 + 0.4 * clamp((0.3 - p.y) / 1.2, 0.0, 1.0);
  float body = max(max(p.x - w, p.y - 0.3), hem - p.y);
  float arm = seg(p, vec2(0.28, 0.2), vec2(0.88, 0.56), 0.06);
  float claw = min(seg(p, vec2(0.88, 0.56), vec2(0.98, 0.72), 0.025), min(seg(p, vec2(0.88, 0.56), vec2(1.0, 0.58), 0.025), seg(p, vec2(0.88, 0.56), vec2(0.97, 0.44), 0.025)));
  float d = min(min(min(head, horn), body), min(arm, claw));
  float rim = stroke(d + p_rim * 0.5, p_rim);
  return vec4(inked(mix(c0, c1, rim), d), fill(d));
}`,
});
