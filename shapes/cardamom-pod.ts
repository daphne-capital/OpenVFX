import { defineShape } from '../core/define.ts';

/** A cardamom husk seen broadside. The three flutes converge at the neck. */
export const cardamomPod = defineShape({
  name: 'cardamom-pod',
  about: 'Plump, tapered spice capsule with a dry stalk and raised longitudinal seams.',
  params: { girth: 0.43, turn: 0, tint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x + 0.055) / 0.81;
  float swell = max(0.0, 1.0 - x*x);
  float y = uv.y - 0.054*swell;
  float side = p_girth * (1.0 - 0.17*x) * (0.96 + 0.04*swell);
  float shell = (length(vec2(x, y/side)) - 1.0) * side;
  vec2 stalk = vec2(uv.x - 0.78, y - 0.24*(uv.x - 0.69));
  float stem = length(vec2(max(abs(stalk.x) - 0.105, 0.0), stalk.y)) - 0.055;
  float d = min(shell, stem);
  float v = y / max(0.095, side * sqrt(swell));
  float ridge = abs(fract((v + p_turn) * 1.54 + 0.5) - 0.5);
  float grooves = smoothstep(0.27, 0.47, ridge);
  float gloss = (1.0 - smoothstep(0.02, 0.21, ridge)) * smoothstep(-0.75, 0.15, v);
  float grain = vnoise(vec2(uv.x * 12.0, y * 39.0) + SEED * 8.0);
  vec3 skin = mix(c0, c1 * 0.4, 0.67 * grooves + 0.24 * smoothstep(0.0, 0.8, -v));
  skin = mix(skin, c2, gloss * 0.72 * swell);
  skin *= (0.68 + 0.22 * v + 0.16 * grain) * p_tint;
  skin = mix(skin, c1 * 0.36, smoothstep(-0.06, 0.01, shell - stem));
  return vec4(inked(skin, d), fillw(d, 0.28));
}`,
});
