import { defineShape } from '../core/define.ts';

/** A glazed cup seen just above the lip, with the handle behind the bowl. */
export const resonantCup = defineShape({
  name: 'resonant-cup',
  about: 'A flared ceramic cup with a rolled rim and a hollow loop handle.',
  params: { shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.115, 0.0);
  float h = clamp((q.y + 0.59) / 1.03, 0.0, 1.0);
  float side = abs(q.x) - (0.43 + 0.245 * (1.0 - (1.0 - h) * (1.0 - h)));
  vec2 corner = vec2(side, -0.59 - q.y) + 0.145;
  float bowl = max(q.y - 0.44, min(max(corner.x, corner.y), 0.0) + length(max(corner, vec2(0.0))) - 0.145);
  float rim = (length(vec2(q.x, (q.y - 0.44) * 3.5)) - 0.68) / 3.5;
  float body = min(bowl, rim);
  float loopD = abs(length((q - vec2(0.689, 0.039)) * vec2(1.07, 1.0)) - 0.275) - 0.079;
  float d = min(body, loopD);
  vec3 glaze = mix(c1, c0, 0.28 + 0.72 * smoothstep(-0.53, -0.04, q.x) * (1.0 - smoothstep(0.21, 0.58, q.x)));
  float stripe = abs(q.y + 0.18 - 0.28 * q.x * q.x) - 0.048;
  glaze = mix(glaze, c2, fillw(stripe, 0.15));
  float gleam = length(vec2((q.x + 0.378 - 0.22 * q.y) * 3.1, q.y - 0.056)) - 0.163;
  glaze = mix(glaze, c2, fillw(gleam, 0.14) * (0.51 + 0.49 * p_shine));
  glaze = mix(glaze, c2, fillw(rim, 0.19));
  float inside = (length(vec2(q.x, (q.y - 0.451) * 5.3)) - 0.55) / 5.3;
  glaze = mix(glaze, mix(c1, c0, 0.22 * smoothstep(0.4, 0.56, q.y)), fillw(inside, 0.12));
  vec3 handle = mix(c1, c0, smoothstep(-0.2, 0.29, q.y));
  return vec4(inked(mix(handle, glaze, fillw(body, 0.5)), d), fillw(d, 0.52));
}`,
});
