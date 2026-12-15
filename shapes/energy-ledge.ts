// A short bright bar with a soft bloom round it: a damp ledge lit up where a ring of sound strikes it.
import { defineShape } from '../core/define.ts';

export const ledge = defineShape({
  name: 'ledge',
  about: 'A short horizontal bar, hot along its middle line, with a halo round it. len is its half-length and thick its half-thickness, as fractions of the quad half-size.',
  params: { len: 0.5, thick: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  // Never thinner than one art pixel, so a pixel theme still draws the bar.
  float t = max(p_thick, PIXEL);
  float d = length(vec2(max(abs(uv.x) - p_len, 0.0), uv.y)) - t;
  float a = max(fill(d), EDGE * 1.0 * halo(max(d, 0.0), t * 4.0 + 0.3));
  float heat = clamp(1.0 - abs(uv.y) / max(t, 0.001), 0.0, 1.0);
  return vec4(inked(mix(c0, c1, heat), d), a);
}`,
});
