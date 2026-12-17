import { defineShape } from '../core/define.ts';

export const clayBed = defineShape({
  name: 'clay-bed',
  about: 'A thumb-smoothed patch of clay with a rolled lip, shallow pores and streaks of slip.',
  params: { grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(PLAY * 7.0, 3.0);
  float ridges = vnoise(q * vec2(4.0, 13.0));
  float grit = vnoise(q * 42.0);
  float edge = length(uv * vec2(1.0, 1.08)) - 0.86
             + 0.14 * (vnoise(q * 4.0) - 0.5) + 0.013 * (grit - 0.5);
  float lip = smoothstep(-0.19, -0.055, edge);
  float pits = smoothstep(0.75, 0.88, grit);
  float clay = clamp(0.38 + 0.18 * uv.y + p_grain * (0.3 * (ridges - 0.5)
             + 0.17 * (grit - 0.5) - 0.22 * pits), 0.0, 1.0);
  vec3 pigment = mix(c1, c0, clay + (1.0 - clay) * 0.39);
  pigment = mix(pigment, c2, lip * smoothstep(-0.48, 0.6, uv.y) * 0.72);
  pigment *= 1.0 - 0.38 * lip * smoothstep(0.1, 0.75, -uv.y);
  return vec4(inked(pigment, edge), fillw(edge, 0.14));
}`,
});
