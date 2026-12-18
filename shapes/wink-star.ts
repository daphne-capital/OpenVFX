import { defineShape } from '../core/define.ts';

export const winkStar = defineShape({
  name: 'wink-star',
  about: 'Four curved points with a cut diamond at the heart and light falling away along each ray.',
  params: { pinch: 3, haze: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * 1.24;
  float r = q.x + q.y;
  float edge = r + p_pinch * q.x * q.y - 0.93;
  float d = edge / length(vec2(1.0) + p_pinch * q.yx);
  float face = smoothstep(-0.04, 0.04, uv.x * uv.y);
  vec3 rays = mix(c0, c1, smoothstep(0.26, 0.86, r) * 0.88 + face * 0.1);
  vec3 star = mix(rays, c2, fillw(r - 0.26, 0.28));
  float body = fillw(d, 0.42);
  float aura = halo(length(q), 0.82) * p_haze;
  return vec4(mix(c0, inked(star, d), body), max(body, aura));
}`,
});
