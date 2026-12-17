import { defineShape } from '../core/define.ts';

export const thawFern = defineShape({
  name: 'thaw-fern',
  about: 'Faceted rime that thaws from the ends of its six fronds toward the centre.',
  params: { thaw: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  vec2 b = vec2(dot(a, vec2(0.5,0.8660254)), abs(dot(a, vec2(0.8660254,-0.5))));
  vec2 q = a.x > b.x ? a : b;
  float len = length(uv);
  float w = p_weight * (1.0 - p_thaw * 0.55);
  float d = max(q.y - (0.082 - q.x * 0.058) * w, q.x - 0.925);
  for (int j=0; j<4; j++) {
    float f = float(j);
    vec2 r = q - vec2(0.14 + f * 0.177, 0.0);
    float side = abs(dot(r, vec2(-0.78,0.626)));
    float along = dot(r, vec2(0.626,0.78));
    float edge = side - w * (0.052 - 0.082 * along);
    d = min(d, max(edge, max(-along, along - 0.33 + f * 0.046)));
  }
  float grain = vnoise(uv * 11.0 + SEED * 5.0);
  float cut = len - (1.07 - p_thaw * 1.23) + (grain - 0.5) * 0.22;
  d = max(cut, d - grain * 0.013);
  vec3 face = mix(c0, c1, smoothstep(-0.055, -0.008, d));
  face = mix(face, c2, max(smoothstep(-0.12,0.0,cut), smoothstep(0.50,0.87,grain)));
  return vec4(inked(face, d * 2.7), fillw(d,0.10));
}`,
});
