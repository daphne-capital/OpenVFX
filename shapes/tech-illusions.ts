// Shapes for the endless stair: a single stair tread seen from above at an angle, and the column it climbs round.
// Both are drawn in world units (hx, hy are the quad's half-size in those units) so the core can scale the quad
// without redrawing a different part of the world.
import { defineShape } from '../core/define.ts';

/**
 * One tread of a spiral stair, seen from a camera above it: a plank whose long side points out from the column at the
 * angle `theta` round it (0 to the right, a quarter turn is straight away from the camera), foreshortened by `tilt`
 * (the camera's height: 0 edge on, 1 straight down), with a visible thickness `th` below it. c0 is its top, c1 its
 * side and c2 its front edge.
 */
export const stairTread = defineShape({
  name: 'stair-tread',
  about: 'A plank of a spiral stair seen from above at an angle, pointing out from a column at theta. c0 top, c1 side, c2 front edge.',
  params: { hx: 0.6, hy: 0.4, theta: 0, tilt: 0.45, hl: 0.45, hw: 0.22, th: 0.12, shade: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * vec2(p_hx, p_hy);
  float cs = cos(p_theta);
  float sn = sin(p_theta);
  vec2 c1v = p_hl * vec2(cs, sn * p_tilt);
  vec2 c2v = p_hw * vec2(-sn, cs * p_tilt);
  float det = c1v.x * c2v.y - c2v.x * c1v.y;
  float sc = 0.7 * min(length(c1v), length(c2v));
  float dTop = 1e3;
  float dSide = 1e3;
  float aTop = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 q = w + vec2(0.0, p_th * float(k) / 3.0);
    float a = (c2v.y * q.x - c2v.x * q.y) / det;
    float b = (-c1v.y * q.x + c1v.x * q.y) / det;
    float d = (max(abs(a), abs(b)) - 1.0) * sc;
    if (k == 0) { dTop = d; aTop = a; } else { dSide = min(dSide, d); }
  }
  float d1 = dTop / p_hy;
  float d2 = min(dTop, dSide) / p_hy;
  vec3 top = mix(c0 * p_shade, c2, smoothstep(0.62, 0.8, aTop) * 0.85);
  vec3 side = inked(c1 * (0.7 + 0.3 * p_shade), d2);
  float aSide = fill(d2);
  float aT = fill(d1);
  return vec4(mix(side, inked(top, d1), aT), max(aSide, aT));
}`,
});

/**
 * The column a spiral stair climbs round: a rounded upright with a light side and a dark side and a ring every `ring`
 * units. c0 is its dark side, c1 its light side and c2 its rings.
 */
export const stairColumn = defineShape({
  name: 'stair-column',
  about: 'A rounded upright column, shaded left to right, with rings. c0 dark side, c1 light side, c2 rings.',
  params: { hx: 0.6, hy: 2.2, pw: 0.3, ph: 2, ring: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * vec2(p_hx, p_hy);
  float rc = min(p_pw, 0.2);
  vec2 q = abs(w) - vec2(p_pw, p_ph) + rc;
  float d = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rc) / p_hy;
  float t = clamp(w.x / p_pw * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(c0, c1, smoothstep(0.45, 0.95, 1.0 - abs(t - 0.3) * 1.6));
  float band = step(0.86, fract((w.y + p_ph) / p_ring)) * step(abs(w.y), p_ph - 0.15);
  col = mix(col, c2, band * 0.85);
  return vec4(inked(col, d), fill(d));
}`,
});
