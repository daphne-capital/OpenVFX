import { defineShape } from '../core/index.ts';

export const cheekDot = defineShape({
  name: 'cheek-dot',
  about: 'A round dab of cheek colour with a lower crescent of deeper pigment and a tiny catchlight.',
  params: { tint: 0, gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.84;
  float shade = smoothstep(0.59, 0.75, length(uv - vec2(-0.05, 0.17)));
  vec3 paint = mix(mix(c0, c2, p_tint), c1, shade);
  float spot = fillw(length(uv - vec2(-0.28, 0.32)) - 0.19, 0.2);
  return vec4(inked(mix(paint, c2, p_gleam * spot), d), fill(d));
}`,
});
