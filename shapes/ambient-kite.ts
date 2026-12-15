// A paper kite seen flat: the classic diamond with a cross of spars and four panels.
import { defineShape } from '../core/define.ts';

/**
 * A diamond paper kite, long point up. Its four panels alternate c0 and c2 and the cross of spars between them is c1.
 * `w` is its half-width as a share of the quad, `spar` the thickness of the spars.
 */
export const paperKite = defineShape({
  name: 'paper-kite',
  about: 'A diamond kite with four alternating panels and a cross of spars.',
  params: { w: 0.6, spar: 0.07 },
  glsl: `float kiteSide(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  return dot(p - a, normalize(vec2(-e.y, e.x)));
}
vec4 shape(vec2 uv) {
  vec2 A = vec2(0.0, 0.95);
  vec2 B = vec2(p_w, 0.25);
  vec2 C = vec2(0.0, -0.9);
  vec2 D = vec2(-p_w, 0.25);
  float d = max(max(kiteSide(uv, A, B), kiteSide(uv, B, C)), max(kiteSide(uv, C, D), kiteSide(uv, D, A)));
  vec3 col = mix(c0, c2, step(0.0, uv.x * (uv.y - 0.25)));
  float dSpar = min(abs(uv.x), abs(uv.y - 0.25)) - max(p_spar, 1.5 * PIXEL) * 0.5;
  col = mix(col, c1, fillw(dSpar, p_spar));
  return vec4(inked(col, d), fill(d));
}`,
});
