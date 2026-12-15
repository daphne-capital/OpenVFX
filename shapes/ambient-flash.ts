// Shapes for the ambient time-travel effects.
import { defineShape } from '../core/define.ts';

/**
 * An upright capsule: the body-sized flash a traveler leaves behind. c1 is the hot centre line, c0 the rim. `r` is its
 * half-width and `len` the half-length of its straight part, both as fractions of the quad's half-size; the capsule
 * reaches `len + r` up and down. In soft themes a halo spreads round it.
 */
export const capsule = defineShape({
  name: 'capsule',
  about: 'An upright capsule, hot along its middle, for a body-sized flash of light.',
  params: { r: 0.4, len: 0.4, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float seg = clamp(uv.y, -p_len, p_len);
  float d = length(vec2(uv.x, uv.y - seg)) - p_r;
  float t = clamp(1.0 + d / max(p_r, 0.001), 0.0, 1.0);
  float box = max(abs(uv.x), abs(uv.y));
  float a = max(fill(d), EDGE * 0.6 * p_bloom * halo(max(d, 0.0), p_r * 0.9 + 0.05) * (1.0 - smoothstep(0.7, 0.97, box)));
  return vec4(inked(mix(c1, c0, t), d), a);
}`,
});
