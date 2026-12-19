import { defineShape } from '../core/define.ts';

/** The same tooth pitch and rake locate the moving grains in the effect. */
export const staticComb = defineShape({
  name: 'static-comb',
  about: 'A pocket comb with tapered teeth, a polished spine and a pierced thumb grip.',
  params: { teeth: 13, length: 0.78, rake: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.85, 0.9);
  q.y -= q.x * p_rake;
  float pitch = 2.36 / (p_teeth - 1.0);
  float indexX = clamp(floor((q.x + 1.49) / pitch + 0.5), 0.0, p_teeth - 1.0);
  float dx = q.x + 1.49 - indexX * pitch;
  float down = clamp((0.35 - q.y) / p_length, 0.0, 1.0);
  float radius = pitch * mix(0.34, 0.15, down);
  float tooth = length(vec2(dx, q.y - clamp(q.y, 0.35 - p_length + radius, 0.37))) - radius;
  float spine = length(vec2(q.x - clamp(q.x, -1.49, 1.48), q.y - 0.39)) - 0.145;
  float grip = length((q - vec2(1.39, 0.34)) * vec2(0.68, 1.0)) - 0.211;
  float hole = length(q - vec2(1.48, 0.35)) - 0.082;
  float d = max(min(min(spine, grip), tooth), -hole);
  float bevel = smoothstep(-0.8, 0.5, -dx / radius);
  vec3 plastic = mix(c1, c0, 0.18 + bevel * 0.72);
  plastic = mix(plastic, c1, smoothstep(0.16, 0.26, q.y));
  plastic = mix(plastic, c0, smoothstep(0.27, 0.41, q.y));
  float gleam = 1.0 - smoothstep(0.01, 0.046, abs(q.y - 0.46));
  plastic = mix(plastic, c2, max(gleam * 0.88, smoothstep(0.73, 0.96, down)));
  return vec4(inked(plastic, d * 3.5), fillw(d, 0.046));
}`,
});
