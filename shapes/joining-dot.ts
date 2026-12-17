import { defineShape } from '../core/define.ts';

/** The inner point and its surrounding light travel as one mark. */
export const joiningDot = defineShape({
  name: 'joining-dot',
  about: 'A bright round point with a coloured rim and a diffuse or solid halo.',
  params: { radius: 0.25, spread: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float body = fillw(d, p_radius);
  vec3 bead = mix(c1, c0, smoothstep(0.32, 0.88, r / p_radius));
  if (EDGE <= 0.2) {
    float rim = r - p_spread;
    return vec4(inked(mix(c2, bead, body), rim), fill(rim));
  }
  float light = halo(max(d, 0.0), p_spread) * (1.0 - smoothstep(0.65, 0.96, r));
  return vec4(mix(c2, bead, body), max(body, light * 0.78));
}`,
});
