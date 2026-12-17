import { defineShape } from '../core/define.ts';

export const driftingOrb = defineShape({
  name: 'drifting-orb',
  about: 'An illuminated pearl with a tinted corona and a bright off-centre reflection.',
  params: { haze: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.235;
  float body = fillw(d, 0.22);
  float shine = fillw(length(uv - vec2(-0.042, 0.052)) - 0.11, 0.085);
  vec3 color = mix(c0, c1, 0.38 * smoothstep(0.08, 0.24, r));
  color = mix(color, c2, shine);
  if (EDGE < 0.2) {
    float rim = r - 0.235 - 0.075 * p_haze;
    return vec4(inked(mix(c0, color, body), rim * 2.0), fill(rim));
  }
  float aura = 0.65 * halo(max(0.0, d), 0.24 * p_haze) * (1.0 - smoothstep(0.8, 0.98, r));
  return vec4(mix(c0, color, body), max(body, aura));
}`,
});
