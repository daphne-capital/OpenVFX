// One flat plane of a faceted head: a slanted band cut out of an ellipse.
import { defineShape } from '../core/define.ts';

/**
 * A plane of a head. The head is the ellipse of radii rx and ry (in uv, the quad being -1..1); the plane is the part of
 * it between the left edge x0 and the right edge x1 at the middle height, both leaning by `slant` (the shift of an
 * edge for each unit of height, so a plane's sides run along the line of the nose). c0 is the plane, c1 a light that
 * lifts its upper side. The edge of an outer plane may be given far outside the head (x0 -9, x1 9).
 */
export const facet = defineShape({
  name: 'facet',
  about: 'A slanted band of an ellipse, flat in c0 with a lift of c1 towards its top. x0, x1 are its edges, slant their lean, rx and ry the head.',
  params: { x0: -9, x1: 9, slant: 0.2, rx: 0.6, ry: 0.88, light: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  float ell = (length(uv / vec2(p_rx, p_ry)) - 1.0) * min(p_rx, p_ry);
  float lean = inversesqrt(1.0 + p_slant * p_slant);
  float left = (p_x0 + p_slant * uv.y - uv.x) * lean;
  float right = (uv.x - p_x1 - p_slant * uv.y) * lean;
  float d = max(ell, max(left, right));
  vec3 col = mix(c0, c1, p_light * smoothstep(-0.2, 0.9, uv.y / p_ry));
  return vec4(inked(col, d), fill(d));
}`,
});
