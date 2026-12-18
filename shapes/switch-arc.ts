import { defineShape } from '../core/index.ts';

// Distance to the open loop, capped at the two contacts either side of the switch.
export const switchArc = defineShape({
  name: 'switch-arc',
  about: 'An interrupted power loop whose two contacts drain towards the bottom.',
  params: { opening: 0.6, width: 0.14, pin: 1, bloom: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 tip = 0.68 * vec2(sin(p_opening), cos(p_opening));
  float side = q.x * tip.y - q.y * tip.x;
  float loopDist = side < 0.0 ? length(q - tip) : abs(length(q) - 0.68);
  float pinDist = length(vec2(q.x, q.y - clamp(q.y, 0.0, 0.87 * p_pin)));
  float d = min(loopDist, pinDist) - p_width * 0.5;
  vec3 body = mix(c1, c0, smoothstep(-0.62, 0.3, q.y));
  vec3 col = mix(body, c2, 1.0 - smoothstep(0.0, p_width * 0.48, min(pinDist, length(q - tip))));
  float a = fillw(d, p_width);
  float light = halo(max(d, 0.0), 0.18) * p_bloom;
  return vec4(inked(col, d), max(a, light));
}`,
});
