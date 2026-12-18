import { defineShape } from '../core/define.ts';

export const foldedGlider = defineShape({
  name: 'folded-glider',
  about: 'Two swept paper wings meeting at a tucked keel, with a travelling reflection along the fold.',
  params: { bank: 0, gleam: 0 },
  glsl: `float foldEdge(vec2 p, vec2 a, vec2 b) {
  vec2 v = normalize(b - a);
  return dot(p - a, vec2(v.y, -v.x));
}
float foldFace(vec2 p, vec2 a, vec2 b, vec2 c) {
  return max(foldEdge(p,a,b), max(foldEdge(p,b,c), foldEdge(p,c,a)));
}
vec4 shape(vec2 uv) {
  vec2 nose = vec2(0.93, 0.0);
  vec2 farTip = vec2(-0.88, 0.60 - p_bank);
  vec2 spine = vec2(-0.38, 0.07);
  vec2 keel = vec2(-0.56, -0.39);
  vec2 root = vec2(-0.26, -0.14);
  vec2 nearTip = vec2(-0.68, -0.66 - p_bank);
  float farWing = foldFace(uv,nose,farTip,spine);
  float pleat = foldFace(uv,nose,spine,keel);
  float tuck = foldFace(uv,nose,root,keel);
  float nearWing = foldFace(uv,nose,root,nearTip);
  float d = min(min(farWing,nearWing), min(pleat,tuck));
  vec3 paper = mix(c0, c2, 0.32 + 0.28 * uv.x);
  paper = mix(paper, c1, fillw(pleat, 0.13));
  paper = mix(paper, mix(c1,c0,0.42), fillw(tuck, 0.13));
  paper = mix(paper, mix(c0,c2,0.80), fillw(nearWing,0.22));
  float sheen = 1.0 - smoothstep(0.02,0.23,abs(uv.x + uv.y * 0.46 - p_gleam));
  paper = mix(paper,c2,0.64 * sheen * (1.0 - fillw(pleat,0.12)));
  return vec4(inked(paper,d),fillw(d,0.23));
}`,
});
