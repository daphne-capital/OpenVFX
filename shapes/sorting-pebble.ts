import { defineShape } from '../core/define.ts';

/** A water-worn stone with a flattened base, a mineral seam and a chipped shoulder. */
export const sortingPebble = defineShape({
  name: 'sorting-pebble',
  about: 'An asymmetric river pebble with a slanted vein and a polished upper face.',
  params: { skew: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + p_skew * uv.y, uv.y * 1.24);
  float d = length(q) - 0.81 + 0.09*q.x*q.y;
  d = max(d, -q.y - 0.62 + 0.07*q.x);
  d = max(d, dot(q, vec2(0.74, 0.67)) - 0.68);
  d = max(d, dot(q, vec2(-0.94, 0.34)) - 0.74);
  float ridge = q.y - 0.24*q.x + 0.16*q.x*q.x;
  float face = smoothstep(-0.42, -0.30, ridge) * (1.0 - smoothstep(0.54, 0.8, length(q)));
  vec3 rock = mix(c1 * 0.5, c0, 0.36 + 0.64*face);
  float seam = abs(q.x + 0.36*q.y + 0.07*sin(6.0*q.y) - 0.28);
  rock = mix(rock, c2, 0.38 * (1.0 - smoothstep(0.025, 0.07, seam)));
  float gleam = length((q - vec2(-0.23,0.38)) * vec2(0.55,1.2));
  rock = mix(rock, c2, 0.75 * (1.0 - smoothstep(0.09,0.16,gleam)));
  return vec4(inked(rock,d), fill(d));
}`,
});
