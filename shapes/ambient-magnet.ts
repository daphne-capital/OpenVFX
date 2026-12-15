// The bar magnet of ambient.discovery: a rounded bar with a coloured pole end.
import { defineShape } from '../core/define.ts';

/**
 * A bar magnet lying along x. The quad is the bar plus a margin; its length and thickness are given in units
 * (`halfLong`, `halfThick`) so they keep their size as the quad changes. The end on the `face` side (+1 right, -1
 * left) is the pole: its outer `tip` units are c0, the rest of the bar is c1, with a thin c2 line where they meet.
 */
export const barMagnet = defineShape({
  name: 'bar-magnet',
  about: 'A rounded bar with one coloured pole end (c0), a plain body (c1) and a thin line (c2) between them. Size the quad to the bar plus a margin.',
  params: { halfLong: 0.6, halfThick: 0.25, tip: 0.35, face: 1, round: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q0 = uv * SIZE;
  vec2 q = abs(q0) - vec2(p_halfLong, p_halfThick) + p_round;
  float du = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float d = du / max(SIZE.y, 0.001);
  float along = q0.x * p_face;
  float split = p_halfLong - p_tip;
  vec3 col = along > split ? c0 : c1;
  float seam = 1.0 - smoothstep(0.0, 0.03 * SIZE.y + 0.01, abs(along - split));
  col = mix(col, c2, seam * 0.8);
  float a = max(fill(d), EDGE * 0.3 * halo(max(d, 0.0), 0.2));
  return vec4(inked(col, d), a);
}`,
});
