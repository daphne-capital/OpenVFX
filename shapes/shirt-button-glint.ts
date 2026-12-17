import { defineShape } from '../core/define.ts';

export const sewnButton = defineShape({
  name: 'sewn-button',
  about: 'A rolled metal rim around four recessed eyelets with crossed thread.',
  params: { lip: 0.2, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.91;
  float face = d + p_lip;
  float slant = dot(uv, vec2(0.86, 0.51));
  float band = abs(slant - p_sweep);
  float beam = 1.0 - smoothstep(0.04, 0.32, band);
  float shine = smoothstep(-0.8, 0.7, uv.y + 0.21 * uv.x);
  vec3 plate = mix(c1, c0, 0.15 + 0.63 * shine);
  plate = mix(plate, c2, 0.8 * beam + 0.17 * shine);
  float crest = 1.0 - abs(1.0 + 2.0 * d / p_lip);
  float reflectance = smoothstep(0.2, 0.92, abs(slant));
  vec3 rim = mix(c1, c0, smoothstep(0.0, 0.38, crest));
  rim = mix(rim, c2, max(beam, reflectance * smoothstep(0.22, 0.75, crest)));
  vec3 col = mix(rim, plate, fillw(face, 0.13));
  float holes = length(abs(uv) - vec2(0.245)) - 0.151;
  col = mix(col, c2, fillw(holes - 0.028, 0.1));
  col = mix(col, 0.26 * c1, fillw(holes, 0.11));
  vec2 q = abs(uv);
  float yarn = length(q - vec2(min(0.245, 0.5 * (q.x + q.y)))) - 0.059;
  col = mix(col, c1 * 0.43, fillw(yarn - 0.026, 0.07));
  col = mix(col, c2, fillw(yarn, 0.06));
  return vec4(inked(col, d), fillw(d, 0.31));
}`,
});

export const rimStar = defineShape({
  name: 'button-rim-star',
  about: 'Four tapered points with a bright diamond at their intersection.',
  params: { breadth: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float h = min(a.x, a.y);
  float w = max(a.x, a.y);
  float d = h - p_breadth * pow(max(0.0, 1.0 - w / 0.94), 2.45);
  d = max(d, w - 0.94);
  vec3 col = mix(c0, c1, smoothstep(0.05, 0.63, w));
  col = mix(col, c2, fillw(d + 0.039, 0.12));
  float bloom = EDGE * 0.64 * halo(length(uv), 0.46);
  return vec4(inked(col, d * 2.8), max(bloom, fillw(d, 0.12)));
}`,
});
