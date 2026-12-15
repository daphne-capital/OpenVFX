import { defineShape } from '../core/define.ts';

/** A diamond kite with two panels and two crossed spars. c0 and c1 are the two panels, c2 the spars. */
export const kite = defineShape({
  name: 'kite',
  about: 'A diamond kite, pointing up: c0 left panel, c1 right panel, c2 the spars. wide, top and bottom are fractions of the quad half-size.',
  params: { wide: 0.6, top: 0.7, bottom: 0.95, cross: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float h = q.y > 0.0 ? p_top : p_bottom;
  // Distance to the diamond's edge, in uv units: the edge x/w + y/h = 1, scaled to a true length.
  float d = (q.x * h + abs(q.y) * p_wide - p_wide * h) / length(vec2(h, p_wide));
  float spar = min(abs(uv.x), abs(uv.y - p_cross));
  float line = 1.0 - smoothstep(0.0, 0.07 + PIXEL, spar);
  vec3 panel = mix(c0, c1, step(0.0, uv.x));
  panel = mix(panel, c2, line * step(d, -0.02));
  return vec4(inked(panel, d), fill(d));
}`,
});
