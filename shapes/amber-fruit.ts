import { defineShape } from '../core/define.ts';

export const amberFruit = defineShape({
  name: 'amber-fruit',
  about: 'A plump drupe with a stem dimple, a crescent of reflected light and a glossy skin.',
  params: { shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.08 - uv.y * 0.1, 1.0);
  q.y += 0.19 * smoothstep(0.24, 0.7, q.y) * (1.0 - smoothstep(0.0, 0.33, abs(q.x)));
  float d = length(q) - 0.83;
  float shadow = smoothstep(0.55, 0.96, length(q + vec2(0.19, -0.19)));
  vec3 body = mix(c0, c1, shadow * 0.68);
  float rim = smoothstep(0.6, 0.8, length(q)) * smoothstep(0.12, 0.8, -q.y);
  body = mix(body, c0, rim);
  float spot = length((uv - vec2(-0.32, 0.32)) * vec2(1.25, 0.93));
  float gleam = fillw(spot - 0.23 - 0.09 * p_shine, 0.2);
  body = mix(body, c2, gleam);
  return vec4(inked(body, d), fill(d));
}`,
});

export const fruitLeaf = defineShape({
  name: 'fruit-leaf',
  about: 'A curled lance-shaped leaf split into two planes along a pale vein.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float arc = 0.81 - uv.x * uv.x;
  float v = uv.y - arc * 0.18;
  float d = abs(v) - 0.53 * arc;
  vec3 side = mix(c1, c0, 0.48 + 0.52 * smoothstep(-0.08, 0.06, v));
  return vec4(inked(mix(side, c2, stroke(v, 0.06)), d), fill(d));
}`,
});
