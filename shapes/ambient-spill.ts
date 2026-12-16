import { defineShape } from '../core/define.ts';

export const ambientSpill = defineShape({
  name: 'ambient-spill',
  about: 'Diffuse reflected light with a curved shoulder and layered contours in flat styles.',
  params: { falloff: 2, bend: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += p_bend * q.x * q.x;
    float d = length(q) * 1.09;
    float weight = pow(max(0.0, 1.0 - d*d), p_falloff);
    if (p_flat > 0.5) {
      float level = floor(weight * 4.0) / 4.0;
      return vec4(mix(c0, c1, level), fill(d - 0.76));
    }
    return vec4(mix(c0, c1, weight * 0.75), weight);
  }`,
});
