import { defineShape } from '../core/define.ts';

export const pelletDent = defineShape({
  name: 'pellet-dent',
  about: 'A chipped rim around a recessed bowl lit from above.',
  params: { depth: 0.58 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.12);
  float r = length(q) + 0.12 * (vnoise(q * 4.5 + SEED * 9.0) - 0.5);
  float d = r - 0.88;
  float light = smoothstep(-0.62, 0.76, q.y - q.x * 0.34);
  vec3 lip = mix(c2, c1, light);
  float slope = smoothstep(0.16, 0.75, r) * (1.0 - light);
  vec3 bowl = mix(c0 * 0.36, c1, slope);
  vec3 col = mix(lip, bowl, fillw(r - p_depth, 0.35));
  return vec4(inked(col, d), fillw(d, 0.4));
}`,
});
