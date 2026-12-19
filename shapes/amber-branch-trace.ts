import { defineShape } from '../core/define.ts';

/** A bead of light that unfolds into a four-point glint as it settles. */
export const branchGlint = defineShape({
  name: 'branch-glint',
  about: 'Light running down a vein, with a soft penumbra and four tapered rays at rest.',
  params: { open: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 p = abs(uv);
  float star = (pow(sqrt(p.x) + sqrt(p.y), 2.0) - 0.68) * 0.28;
  float d = mix(r - 0.215, star, p_open);
  float light = fillw(d, 0.22);
  float haze = EDGE * 0.78 * pow(max(0.0, 1.0 - r), 2.1);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.25, r));
  return vec4(inked(col, d * 2.0), max(light, haze));
}`,
});
