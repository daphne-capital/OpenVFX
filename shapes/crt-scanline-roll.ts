import { defineShape } from '../core/define.ts';

/** A glass raster, the charge left in its rows, and the narrow beam that writes them. */
export const crtScanlineRoll = defineShape({
  name: 'crt-scanline-roll',
  about: 'A curved phosphor raster with a rolling refresh line and a one-sided decay trail.',
  params: { layer: 0, rows: 54, bend: 0.055, phase: 0, width: 0.012, persistence: 0.21, grain: 0.22, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float xx = uv.x * uv.x;
  // Ease the bow to zero at the frame boundary so only one beam wraps there.
  float y = 0.5 + 0.5 * uv.y * (1.0 + 1.6 * p_bend * xx * (1.0 - uv.y * uv.y));
  float roll = fract(p_phase - y + 0.35) - 0.35;
  float rim = 1.0 - 0.38 * xx - 0.15 * uv.y * uv.y;
  float rows = min(p_rows, 0.82 / max(PIXEL, 0.001));
  float scan = y * rows + p_offset;
  float row = 0.5 + 0.5 * cos(6.2831853 * scan);
  float cell = hash21(vec2(floor((uv.x + 1.0) * 42.0 * ASPECT), floor(scan + 0.5) + p_offset));
  float energy = rim * (1.0 - p_grain * cell);
  if (p_layer < 0.5) {
    return vec4(mix(c0, c1, 0.24 * row), energy * (0.14 + 0.86 * row));
  }
  if (p_layer < 1.5) {
    float charge = max(0.0, 1.0 - max(roll, 0.0) / p_persistence);
    float ahead = halo(max(-roll, 0.0), p_width * 1.8);
    float light = charge * (0.42 + 0.58 * charge) * ahead * (0.32 + 0.68 * row);
    return vec4(mix(c0, c1, 0.32 + charge * 0.57), light * energy);
  }
  float w = max(p_width, 0.56 * PIXEL);
  float line = fillw(abs(roll) - 0.5 * w, w);
  float fringe = halo(abs(roll), w * 1.32);
  float hot = fillw(abs(roll) - 0.21 * w, 0.42 * w);
  vec3 beam = mix(c0, c1, 0.84 * hot * rim * rim);
  return vec4(beam, max(line, 0.62 * fringe) * (0.4 + 0.6 * energy));
}`,
});
