import { defineShape } from '../core/define.ts';

/** A coloured vane turns inside the glass, independently of the two surface reflections. */
export const sinkingMarble = defineShape({
  name: 'sinking-marble',
  about: 'Glass marble with a twisted ribbon inside and a crescent of refracted light below.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.74;
  float r = length(q);
  float d = length(uv) - 0.74;
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  float sun = clamp(dot(vec3(q, z), vec3(-0.42, 0.55, 0.7)), 0.0, 1.0);
  vec3 glass = mix(c1, c0, 0.12 + 0.8 * sun * sun);
  vec2 v = rot2(p_turn) * q;
  float bend = v.y - 0.34 * sin(3.5 * v.x + 0.5 * p_turn) * z;
  float band = abs(bend) - 0.25 * z * z;
  glass = mix(glass, mix(c2, c0, smoothstep(-0.16, 0.21, bend)), fillw(band, 0.28));
  float lens = length(q - vec2(-0.11, 0.18));
  float arc = smoothstep(0.88, 1.06, lens) * (1.0 - smoothstep(0.84, 0.96, r));
  glass = mix(glass, c2, arc);
  glass = mix(glass, c0, smoothstep(0.9, 0.98, r));
  vec2 glint = rot2(0.66) * (q - vec2(-0.37, 0.49));
  float spot = min(length(glint * vec2(1.0, 1.45)) - 0.18, length(q - vec2(-0.05, 0.66)) - 0.07);
  glass = mix(glass, mix(c0, c2, 0.23), fillw(spot, 0.11));
  return vec4(inked(glass, d), fill(d));
}`,
});
