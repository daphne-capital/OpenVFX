import { defineShape } from '../core/define.ts';

/** Fold the five tips into one sector, then shade its two facets independently. */
export const fallingStarGem = defineShape({
  name: 'falling-star-gem',
  about: 'A cut five-point star with alternating facets and a small hot centre.',
  params: { notch: 0.44, rays: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = fract(atan(uv.x, uv.y) / 1.25663706 + 0.5) - 0.5;
  float angle = abs(a) * 1.25663706;
  vec2 pt = length(uv) * vec2(cos(angle), sin(angle));
  vec2 tip = vec2(0.91 - 0.38 * p_rays, 0.0);
  vec2 edge = p_notch * vec2(0.809017, 0.587785) - tip;
  vec2 q = pt - tip;
  float d = dot(q, normalize(vec2(edge.y, -edge.x)));
  float face = smoothstep(-0.025, 0.025, a);
  vec3 facets = mix(c1, c0, face);
  vec3 paint = mix(c2, facets, smoothstep(0.14, 0.46, length(uv)));
  if (p_rays > 0.0) {
    float ray = abs(fract(atan(uv.y, uv.x) * 1.27323954 + 0.5) - 0.5);
    float flash = length(uv) - p_rays * (0.24 + 0.61 * pow(max(0.0, 1.0 - ray * 2.0), 2.0));
    paint = mix(paint, c1, smoothstep(-0.03, 0.01, d));
    d = min(d, flash);
  }
  return vec4(inked(paint, d), fillw(d, 0.36));
}`,
});
