import { defineShape } from '../core/index.ts';

/** A glint with concave sides, a bright pinpoint and a wider coloured haze. */
export const silkGlint = defineShape({
  name: 'silk-glint',
  about: 'Four tapered rays where a travelling spark catches a silk strand.',
  params: { haze: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.23, 1.0);
  float r = length(q);
  float d = (q.x + q.y + 7.0*q.x*q.y - 0.88) / (1.41 + 7.0*r);
  float star = fillw(d, 0.21);
  float pin = fillw(r - 0.105, 0.12);
  float haze = p_haze * halo(r, 0.72);
  vec3 tint = mix(c0, c1, pin * 0.94);
  return vec4(tint, max(star, haze));
}`,
});
