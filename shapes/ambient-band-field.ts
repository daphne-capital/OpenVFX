// A field seen from above for a marching band: a rectangle with mown stripes, a yard line at each stripe edge, a
// border and a centre circle. Sized by its quad: the rectangle fills the quad's half-size minus `margin` (in units).
import { defineShape } from '../core/define.ts';

export const bandField = defineShape({
  name: 'band-field',
  about: 'A top-down field: c0 the mown grass, c1 its lines. The quad is the field; lines counts stripes across it.',
  params: {
    /** Space left between the field and the quad's edge, in units. */
    margin: 0.1,
    /** Stripes across the field. Rounded. */
    lines: 6,
    /** Width of the border line, in units. */
    border: 0.06,
    /** Radius of the centre circle in units, 0 for none. */
    circle: 1.5,
    /** 1 draws with no see-through paint (no grass tint), for themes that have none. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 pu = uv * SIZE;
  vec2 hs = SIZE - vec2(p_margin);
  vec2 q = abs(pu) - hs;
  float dB = max(q.x, q.y);
  float n = max(2.0, floor(p_lines + 0.5));
  float fx = (pu.x / hs.x * 0.5 + 0.5) * n;
  float stripe = mod(floor(fx), 2.0);
  float dyard = abs(fract(fx + 0.5) - 0.5) * (2.0 * hs.x / n);
  float inBox = fill(dB);
  float yard = stroke(dyard, 0.035) * step(dB, -0.02);
  float circ = stroke(length(pu) - p_circle, 0.03) * step(0.1, p_circle);
  float border = stroke(dB + p_border * 0.5, p_border * 0.5);
  float line = max(border * 0.9, max(yard * 0.45, circ * 0.6));
  float body = (1.0 - S) * 0.26 * mix(1.0, 0.55, stripe) * inBox;
  float a = max(body, line);
  return vec4(mix(c0, c1, line / max(a, 1e-4)), a);
}`,
});
