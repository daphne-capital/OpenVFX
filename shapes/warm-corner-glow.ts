import { defineShape } from '../core/define.ts';

// Measure from the nearest corner in fractions of the two screen edges. Each
// lobe runs out before the edge midpoint, including on very wide displays.
export const cornerLight = defineShape({
  name: 'warm-corner-light',
  about: 'Four soft pools of light with a slightly different spread in each corner.',
  params: { reach: 0.8, bias: 0, bend: 0.2, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = 1.0 - abs(uv);
  float side = sign(uv.x) * sign(uv.y);
  float extent = p_reach * (1.0 + side * p_bias);
  float r = (length(q) + p_bend * q.x * q.y / max(0.001, q.x + q.y)) / max(0.001, extent);
  float pool = halo(r, 1.16) * (1.0 - smoothstep(0.45, 1.0, r));
  vec3 shade = mix(c1, c0, 1.0 - smoothstep(0.06, 0.68, r));
  return vec4(mix(shade, c2, p_heat * halo(r, 0.28)), pool);
}`,
});

export const cornerSpill = defineShape({
  name: 'warm-corner-spill',
  about: 'A pair of tapered light leaks running out along the adjoining edges of each corner.',
  params: { reach: 0.8, width: 0.05, bias: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = 1.0 - abs(uv);
  float run = max(q.x, q.y) / p_reach;
  float tail = 1.0 - smoothstep(0.0, 1.0, run);
  float wide = p_width * (1.0 + p_bias * sign(uv.y)) * (0.3 + 0.7 * tail);
  float line = halo(min(q.x, q.y), wide);
  return vec4(mix(c0, c1, line * tail), line * tail);
}`,
});
