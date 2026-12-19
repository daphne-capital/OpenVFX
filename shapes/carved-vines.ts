import { defineShape } from '../core/define.ts';

// A lance cut from one block. The two pairs of side lobes share a raised centre fold.
export const carvedLeaf = defineShape({
  name: 'carved-vine-leaf',
  about: 'A fluted acanthus leaf with a bevel around the cut edge and gouges between the lobes.',
  params: { bevel: 0.12, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float t = (uv.y + 0.94) / 1.88;
  float blade = x - 0.44 * (1.0 - abs(2.0*t - 1.0));
  float upper = abs(x - 0.81*t) - 0.27 * (1.0 - abs((t - 0.51) / 0.28));
  float lower = abs(x - 1.38*t) - 0.31 * (1.0 - abs((t - 0.29) / 0.24));
  float d = min(blade, min(upper * 0.78, lower * 0.62));
  float fold = min(abs(x - 0.81*t), abs(x - 1.38*t));
  float groove = min(abs(x - 0.49*t), abs(x - 1.04*t));
  float facet = smoothstep(-0.018, 0.018, -uv.x);
  vec3 face = mix(c1 * 0.68, c0, 0.24 + facet * 0.76);
  face = mix(face, c2, (0.36 + 0.34*p_shine) * (1.0-smoothstep(0.02,0.08,fold)));
  face *= 1.0 - 0.62 * (1.0-smoothstep(0.012,0.048,groove));
  face = mix(face, c2, 1.0-smoothstep(0.018,0.056,x));
  vec3 rim = mix(c1*0.42,c2,clamp(0.3 + 0.48*facet + 0.35*uv.y,0.0,1.0));
  vec3 rgb = mix(face,rim,smoothstep(-p_bevel,-p_bevel+0.025,d));
  return vec4(inked(rgb, d*1.8), fillw(d,0.18));
}`,
});
