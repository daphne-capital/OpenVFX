// A small wedge-winged spacecraft, seen from the side as it rolls about its own length.
import { defineShape } from '../core/define.ts';

/**
 * A delta-wing craft, nose toward +x, length 1.7 of the quad (nose at +0.95, tail at -0.75). `roll` (radians) turns it
 * about its length: at 0 the wings are seen full width from above, with the canopy showing, and at pi/2 they are edge
 * on and the craft is a thin needle; past pi it shows its underside. c0 is the hull, c1 the canopy and the bright
 * chevron down the middle, c2 the engine and the wing trim. `burn` is the length of the engine flame behind it, 0 for
 * none.
 */
export const wedge = defineShape({
  name: 'wedge',
  about: 'A delta-wing craft seen from the side: c0 hull, c1 canopy and chevron, c2 engine and trim. roll turns it about its length (0 wings flat to the viewer, 1.57 edge on); burn is the engine flame, 0 for none.',
  params: { roll: 0, wing: 0.5, burn: 1, notch: 0.3 },
  glsl: `
float triD(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
               vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
vec4 shape(vec2 uv) {
  float face = cos(p_roll);
  float wp = max(0.1, p_wing * abs(face));
  vec2 q = vec2(uv.x, abs(uv.y));
  // The hull: a wedge with a notch cut in its tail.
  float dHull = triD(q, vec2(0.95, 0.0), vec2(-0.75, wp), vec2(-0.75, -wp));
  float dNotch = triD(q, vec2(-0.8, 0.0), vec2(-0.75 + p_notch, 0.0), vec2(-0.8, p_notch * 0.9));
  float dShip = max(dHull, -dNotch);
  // The flame behind the engines.
  float fl = 0.06 + 0.12 * p_burn;
  float dFlame = max(abs(uv.y) - 0.07, max(-0.7 - uv.x, uv.x + 0.7 + fl)) * 0.9;
  dFlame = max(dFlame, abs(uv.y) - 0.07 * (1.0 + (uv.x + 0.7) / fl));
  float lit = step(0.001, p_burn);
  // The chevron down the middle of the hull, and the canopy on the upper face.
  float chev = stroke(abs(q.y - (0.55 - q.x) * 0.22 * (wp / max(p_wing, 0.1))) - 0.0, 0.018) * step(-0.4, q.x) * step(q.x, 0.6);
  float dCan = length((uv - vec2(0.3, 0.0)) / vec2(0.3, max(0.05, 0.09 * abs(face)))) - 1.0;
  vec3 hull = mix(c0, c0 * 0.55, step(face, 0.0));
  vec3 col = hull;
  col = mix(col, c2, smoothstep(0.55, 0.9, q.y / max(wp, 0.01)) * (1.0 - step(wp, 0.12)) * 0.9);
  col = mix(col, c1, chev * 0.8);
  col = mix(col, c1, fill(dCan) * step(0.0, face) * 0.95);
  vec3 rgb = inked(col, dShip);
  float a = fill(dShip);
  float aFlame = fill(dFlame) * lit;
  rgb = mix(mix(c2, c1, smoothstep(-0.7 - fl, -0.7, uv.x)), rgb, a);
  return vec4(rgb, max(a, aFlame));
}`,
});
