import { defineShape } from '../core/define.ts';

/** A round glass light with a four-point reflection and soft spill in the same footprint. */
export const pipeLamp = defineShape({
  name: 'pipe-lamp',
  about: 'A lit bead opening into a four-point star as it brightens.',
  params: { shine: 0.5, ray: 0.7, crossSpan: 0.6, glass: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float bulb = max(0.65 * PIXEL, p_glass);
  float glass = fillw(r - bulb, bulb);
  float ray = max(0.08, p_ray);
  vec2 q = abs(uv) / vec2(p_crossSpan, 1.0);
  float starDist = q.x + q.y + 3.4 * sqrt(q.x * q.y) - ray;
  float star = fillw(starDist, 0.2) * smoothstep(0.0, 0.3, p_shine);
  float light = max(glass, star);
  float spill = max(0.0, 1.0 - r / 0.93);
  float haze = EDGE * spill * spill * (0.32 + 0.64 * p_shine);
  vec3 bead = mix(c1, c0, smoothstep(0.0, bulb, r));
  vec3 point = mix(c1, c2, smoothstep(0.36, 0.93, length(q) / ray));
  vec3 body = mix(bead, point, star);
  return vec4(mix(c0, body, light), max(haze, light));
}`,
});
