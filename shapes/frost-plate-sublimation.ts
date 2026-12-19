import { defineShape } from '../core/define.ts';

export const frostPlate = defineShape({
  name: 'sublimating-frost-plate',
  about: 'A low hexagonal prism with chipped bevels, split facets and a six-armed frost fern.',
  params: { thickness: 0.17, fern: 0.65, phase: 0.4, wear: 0.1 },
  glsl: `float twig(vec2 q, vec2 v) {
  return length(q - v * clamp(dot(q,v) / dot(v,v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - 0.5 * p_thickness);
  float grit = vnoise(uv * 17.0 + vec2(p_phase, 3.2));
  float chip = p_wear * (0.52 * grit + 0.48 * vnoise(uv * 7.0 + p_phase));
  float ledge = min(0.49, 0.97 * (0.94 - abs(q.x)));
  float top = abs(q.y) - ledge + chip;
  float d = max(0.0, max(q.y, -q.y - p_thickness)) - ledge + chip;
  float facet = step(0.44, abs(q.x)) * (0.42 - 0.28 * sign(q.x));
  float split = fract(5.0 * q.x + 0.36 * q.y + p_phase);
  vec3 side = mix(c1, c0, facet + 0.21 * step(0.77, split));
  side = mix(side, c2, 0.5 * stroke(d + 0.031, 0.015));
  vec2 face = vec2(q.x, q.y * 1.7);
  float sun = q.x - 0.72 * q.y + 0.2 * U;
  float ray = step(0.0, sun + 0.52) * step(sun, -0.34) + step(0.0, sun - 0.36) * step(sun, 0.42);
  float plane = step(0.0, face.y + 0.58 * abs(face.x));
  vec3 ice = mix(c0, c1, 0.19 + 0.28 * (1.0-plane) + 0.11 * grit);
  ice = mix(ice, c2, 0.29 * ray + 0.18 * smoothstep(0.52, 0.94, grit));
  float a = atan(face.y, face.x + 0.00001) + 0.06 * p_phase;
  float sector = abs(mod(a + 0.523599, 1.047198) - 0.523599);
  vec2 arm = length(face) * vec2(cos(sector), sin(sector)) / p_fern;
  float vein = twig(arm, vec2(0.97, 0.0));
  vein = min(vein, twig(arm - vec2(0.45, 0.0), vec2(0.22, 0.23)));
  vein = min(vein, twig(arm - vec2(0.69, 0.0), vec2(0.14, 0.15)));
  vein = min(vein, abs(arm.x - 0.27) * step(arm.y, 0.16) + step(0.16, arm.y));
  ice = mix(ice, c1, fillw(vein - 0.054, 0.06));
  ice = mix(ice, c2, fillw(vein - 0.031, 0.045));
  ice = mix(ice, c2, fillw(top + 0.064, 0.06) * stroke(top + 0.11, 0.018));
  ice = mix(ice, c2, 0.87 * fillw(-top - 0.045, 0.04));
  vec3 col = mix(side, ice, fillw(top, 0.09));
  return vec4(inked(col, d * 1.55), fillw(d, 0.13));
}`,
});
