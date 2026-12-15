import { defineShape } from '../core/define.ts';

/**
 * A heavy timber box with two iron straps: a rounded rectangle, c0 the wood, c1 the straps. `w` and `h` are its
 * half-width and half-height as fractions of the quad half-size, `round` how round its corners are, `strap` how wide
 * each iron strap is as a share of the half-width.
 */
export const crate = defineShape({
  name: 'siege-crate',
  about: 'A rounded box with two straps: c0 the wood, c1 the straps.',
  params: { w: 0.8, h: 0.8, round: 0.14, strap: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_w, p_h) + p_round;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float strapped = step(abs(abs(uv.x) - p_w * 0.55), p_w * p_strap * 0.5);
  return vec4(inked(mix(c0, c1, strapped), d), fill(d));
}`,
});
