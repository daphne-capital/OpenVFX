import { defineShape } from '../core/define.ts';

export const puncture = defineShape({
  name: 'puncture',
  about: 'A torn lip around a recessed hole, with radial splits and a bevel that catches light from above.',
  params: { bore: 0.32, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.0001) + p_phase;
  float r = length(uv);
  float chip = 0.035 * sin(8.0*a) + 0.022 * cos(13.0*a) + 0.024 * cos(5.0*a);
  float split = pow(max(0.0, cos(7.0*a + 0.9*sin(3.0*a))), 10.0);
  float edge = r - 0.56 - chip - split * (0.22 + 0.09*sin(4.0*a));
  float pit = length(uv + vec2(0.0, 0.04)) - p_bore - 0.48*chip;
  float facet = smoothstep(-0.28, 0.25, uv.y + 0.17*sin(6.0*a));
  vec3 lip = mix(c1, c0, facet);
  lip = mix(lip, c2, (1.0 - smoothstep(0.02, 0.135, pit)) * (1.0-facet));
  vec3 shadow = c1 * (0.07 + 0.18*smoothstep(-0.22, 0.0, pit));
  return vec4(inked(mix(lip, shadow, fillw(pit, 0.25)), edge), fillw(edge, 0.34));
}`,
});
