// A conveyor belt seen from above: a long band whose half-height widens after a fork, with side rails and cross
// ticks that run along it. Distances are in effect units, so lines keep their weight at any quad size. The quad must
// be square (pass one size); the belt lies along x, centred on the quad.
import { defineShape } from '../core/define.ts';

export const windBelt = defineShape({
  name: 'wind-belt',
  about:
    'A conveyor belt from above: c0 the belt, c1 the ticks that run along it, c2 its rails. hl is the half-length in ' +
    'units, hh0 the half-height at the start and hh1 after the fork, which opens between fork0 and fork1 along x.',
  params: {
    /** Half-length, units. */
    hl: 3,
    /** Half-height at the start and after the fork, units. */
    hh0: 0.7,
    hh1: 1,
    /** Where the belt opens out, as x in units from the centre. */
    fork0: -0.5,
    fork1: 1,
    /** Distance between ticks, and how many ticks the belt carries past in one period (whole number). */
    pitch: 0.5,
    turns: 6,
    /** Strength of the ticks, 0..1. */
    ticks: 0.7,
    /** How far c0 is darkened toward black, 0..1. */
    shade: 0.5,
  },
  thin: 'hh0',
  glsl: `vec4 shape(vec2 uv) {
  float Q = SIZE.x;
  vec2 q = uv * Q;
  float k = smoothstep(p_fork0, p_fork1, q.x);
  float hh = mix(p_hh0, p_hh1, k);
  float dBody = max(abs(q.y) - hh, abs(q.x) - p_hl) / Q;
  float rail = stroke((abs(q.y) - hh + 0.04) / Q, 0.035 / Q);
  float x = q.x - floor(p_turns + 0.5) * p_pitch * U;
  float f = fract(x / max(p_pitch, 1e-3));
  float dd = min(f, 1.0 - f) * p_pitch / Q;
  float tick = stroke(dd, 0.07 / Q) * step(abs(q.y), hh - 0.08);
  vec3 body = c0 * (1.0 - p_shade);
  vec3 col = mix(body, c1, tick * p_ticks);
  col = mix(col, c2, rail);
  float a = fill(dBody);
  return vec4(inked(col, dBody), a);
}`,
});
