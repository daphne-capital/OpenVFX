import { defineShape } from '../core/define.ts';

export const loomSkein = defineShape({
  name: 'loom-skein',
  about: 'A wool ball with curved windings and a final diagonal bundle laid across them.',
  params: { turns: 4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.85;
  float r = length(q);
  float under = q.x + 0.38 * (1.0 - q.y*q.y);
  float over = dot(q, vec2(0.55, 0.835)) - 0.27 * (1.0 - r*r);
  float band = 1.0 - smoothstep(0.39, 0.43, abs(over));
  float coil = mix(under, over, band);
  float ply = cos(coil * p_turns * 6.283185);
  float groove = smoothstep(0.48, 0.92, ply);
  float edge = 1.0 - smoothstep(0.01, 0.08, abs(abs(over) - 0.43));
  vec3 wool = mix(c0, c2, 0.18 + 0.63 * band);
  wool = mix(wool, c1, clamp(0.72*groove + 0.6*edge + 0.42*smoothstep(0.7, 1.0, r), 0.0, 1.0));
  float d = length(uv) - 0.85 + 0.012*ply;
  return vec4(inked(wool, d), fill(d));
}`,
});
