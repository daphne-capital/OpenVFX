import { defineShape } from '../core/define.ts';

// A raised face leaves a deep lower lip and a narrow highlight on the upper bevel.
export const passToken = defineShape({
  name: 'dust-pass-token',
  about: 'A bevelled disc or diamond skimming through the dust.',
  params: { diamond: 0 },
  glsl: `float tokenEdge(vec2 v) {
  return mix(length(v) - 0.76, (abs(v.x) + abs(v.y) - 0.91) * 0.7071, p_diamond);
}
vec4 shape(vec2 uv) {
  float edge = tokenEdge(uv);
  float face = tokenEdge(uv - vec2(-0.035, 0.075)) + 0.135;
  vec3 body = mix(c1, c0, fillw(face, 0.32));
  float rim = stroke(face + 0.075, 0.075) * smoothstep(0.12, 0.45, uv.y - uv.x * 0.5);
  return vec4(inked(mix(body, c2, rim), edge), fillw(edge, 0.38));
}`,
});
