import { defineShape } from '../core/index.ts';

// An oblique cut through square hollow stock. Work in fractions of the
// section height so the wall thickness survives a change in stock length.
export const rolledStock = defineShape({
  name: 'rolled-stock',
  about: 'A hollow steel section with worn edges, mill scale and a freshly exposed cut.',
  params: { gauge: 0.24, wear: 0.5, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = p_gauge;
    float x = uv.x;
    float y = uv.y / h;
    float depth = 0.66 * h;
    float front = 0.94 - depth;
    float shift = clamp((x - front) / depth, 0.0, 1.0);
    float left = clamp((x + 0.94) / depth, 0.0, 1.0);
    float bottom = -0.5 + 0.29 * shift;
    float top = 0.21 + 0.29 * left;
    float d = max(abs(x) - 0.94, h * max(y - top, bottom - y));
    float sheet = y + 0.5 - 0.29 * shift;
    float grain = vnoise(vec2(x * 6.0, y * 3.0) + SEED * 13.0);
    float pits = vnoise(vec2(x * 39.0, y * 13.0) + SEED * 9.0);
    float scale = smoothstep(0.98 - 0.48*p_wear, 1.08 - 0.48*p_wear,
      0.58 * grain + 0.42 * pits + 0.17 * abs(y));
    float band = abs(fract(0.92*x - 0.11*y + SEED) - 0.5);
    float polish = 1.0 - smoothstep(0.045, 0.12, band);
    vec3 metal = mix(c1, c0, 0.16 + sheet * 0.52 + 0.19 * polish);
    metal *= 0.68 + 0.24 * pits + 0.08 * grain;
    if (y > 0.21) metal = mix(c0, c1, 0.08 + 0.18 * grain) * (1.08 + 0.3 * polish);
    metal = mix(metal, c2 * (0.4 + 0.52 * pits), scale);
    if (abs(y - 0.21) < 0.041) metal = c0 * (1.18 + 0.45 * polish + p_shine);
    if (sheet < 0.095) metal *= 0.42;
    if (x > front && sheet < 0.71) {
      vec2 cut = vec2(shift, sheet / 0.71);
      float rim = min(min(cut.x, 1.0-cut.x), min(cut.y, 1.0-cut.y));
      metal = mix(c0, c2, 0.3*scale) * (0.92 + p_shine);
      if (rim > 0.15) metal = c1 * (cut.y < 0.29 || cut.x > 0.72 ? 0.44 : 0.16);
    }
    return vec4(inked(metal, d * 2.1), fillw(d, 0.065));
  }`,
});
