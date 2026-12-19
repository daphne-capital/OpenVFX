import { defineShape } from '../core/define.ts';

export const lanternHopper = defineShape({
  name: 'lantern-hopper',
  about: 'A spotted lantern beetle with a luminous tail, folding hind legs and two clubbed antennae.',
  params: { kick: 0, curl: 0, blink: 0 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float thin = max(0.043, PIXEL * 0.55);
  vec2 knee = mix(vec2(-0.44, -0.08), vec2(-0.53, -0.32), p_kick);
  vec2 toe = mix(vec2(-0.26, -0.45), vec2(-0.84, -0.51), p_kick);
  float legs = min(limb(q, vec2(-0.04, -0.16), knee) - 0.068, limb(q, knee, toe) - thin);
  legs = min(legs, limb(q, toe, toe - vec2(0.1, 0.0)) - thin);
  for (int i = 0; i < 2; ++i) {
    float side = float(i);
    vec2 hip = vec2(0.09 + side * 0.21, -0.1);
    vec2 joint = hip + vec2(0.03 + side * 0.14, -0.18);
    vec2 foot = vec2(0.01 + 0.55 * side - 0.24 * p_kick, -0.45 + 0.08 * p_kick);
    legs = min(legs, min(limb(q, hip, joint), limb(q, joint, foot)) - thin);
    legs = min(legs, limb(q, foot, foot + vec2(0.09, 0.0)) - thin);
    vec2 bend = vec2(0.39 + 0.23 * side, 0.48 - 0.09 * side);
    vec2 tip = bend + vec2(0.09 + 0.15 * side - p_curl, 0.18 - 0.12 * side + p_curl);
    legs = min(legs, min(limb(q, vec2(0.36, 0.17), bend), limb(q, bend, tip)) - thin * 0.8);
    legs = min(legs, length(q - tip) - 0.072);
  }
  float lamp = length((q + vec2(0.48, 0.025)) * vec2(0.89, 1.08)) - 0.25;
  float shell = length((q - vec2(-0.14, 0.07)) * vec2(0.76, 1.0)) - 0.34;
  float face = length(q - vec2(0.35, 0.045)) - 0.275;
  float eye = length(q - vec2(0.435, 0.1));
  float spots = min(length(q - vec2(-0.27, 0.205)) - 0.087, length(q - vec2(-0.005, 0.105)) - 0.068);
  vec3 paint = mix(c1, c2, fillw(lamp, 0.24));
  vec3 back = mix(c1, c0, smoothstep(-0.14, 0.08, q.y));
  back = mix(back, c1, fillw(spots, 0.08));
  back = mix(back, c2, fillw(limb(q, vec2(-0.18, 0.318), vec2(-0.04, 0.296)) - thin, 0.06));
  paint = mix(paint, inked(back, shell), fillw(shell, 0.35));
  paint = mix(paint, c1, fillw(face, 0.27));
  paint = mix(paint, c2, fillw(eye - 0.139, 0.14));
  paint = mix(paint, c1, fillw(length(q - vec2(0.474, 0.104)) - 0.077, 0.08));
  paint = mix(paint, c2, fillw(length(q - vec2(0.449, 0.144)) - 0.032, 0.04));
  float body = min(min(lamp, shell), face);
  float d = min(legs, body);
  paint = mix(paint, c2, p_blink * fillw(body, 0.3) * (1.0 - smoothstep(0.0, 0.62, q.x)));
  return vec4(inked(paint, d * 1.6), max(fillw(legs, 0.07), fillw(body, 0.34)));
}`,
});
