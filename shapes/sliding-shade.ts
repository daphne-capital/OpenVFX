import { defineShape } from '../core/define.ts';

export const slidingShade = defineShape({
  name: 'sliding-shade',
  about: 'A curved plank surface and the two edges of a slanted cast shadow.',
  params: {
    pass: 0, curve: 1, boards: 5, bands: 1, angle: 0.3, coverage: 0.7,
    softness: 0.12, tone: 1, reveal: 1, offset: 0, drop: 0, descent: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
    if (p_reveal <= 0.0) return vec4(c0, 0.0);
    float x = uv.x;
    float bow = p_curve * x * x;
    float top = 0.48 + bow * (0.22 + 0.09 * x);
    float bottom = -0.68 + bow * (0.63 + 0.22 * x);
    float y = (uv.y - bottom) / (top - bottom);
    float board = y * p_boards;
    float seam = abs(fract(board + 0.5) - 0.5);
    float rail = 0.93 - p_curve * 0.16 * (1.0 - y);
    float edge = max(abs(x) - rail * p_reveal, max(bottom - uv.y, uv.y - top));
    edge = max(edge, abs(uv.y) - 0.94 * p_reveal);
    float gap = (0.055 - seam) * (top - bottom) / p_boards;
    vec3 wood = mix(c1, c0, 0.35 + 0.65 * y);
    wood = mix(wood, c2, 0.82 * fillw(0.8 - y, 0.2));
    wood *= 0.82 + 0.18 * fract(board);
    wood *= 1.0 - 0.63 * fillw(-gap, 0.09);
    float port = length(vec2(fract(x * 3.0 + 0.5) - 0.5, (y - 0.69) * 2.1));
    float rim = min(1.0, p_curve * 2.0);
    wood = mix(wood, c2, rim * fillw(port - 0.19, 0.12));
    wood = mix(wood, 0.23 * c1, rim * fillw(port - 0.135, 0.09));
    if (p_pass < 0.5) {
      return vec4(inked(wood, edge * 2.5), fillw(edge, 0.24));
    }
    float pitch = 1.9 / p_bands;
    float local = x - p_angle * uv.y - 0.13 * bow - mix(-0.4, 2.15 - 1.72 * p_descent, p_offset);
    float i = clamp(floor(local / pitch + 0.5 * p_bands), 0.0, p_bands - 1.0);
    float center = (i + 0.5 - 0.5 * p_bands) * pitch;
    float stripe = abs(local - center) - 0.5 * pitch * p_coverage * (1.0 - p_drop * p_drop);
    float height = mix(0.94, 0.48, p_descent);
    float band = max(stripe, abs(uv.y - 0.24 * p_descent + 0.63 * p_drop) - height * (1.0 - p_drop * p_drop));
    float blur = p_softness * min(1.0, pitch) * (1.0 - p_drop);
    float dist = max(edge, band - (p_pass < 1.5 ? blur : 0.0));
    vec3 shade = mix(c1, wood, 0.65) * p_tone;
    if (p_pass < 1.5) shade = mix(shade, c2 * p_tone, 0.64) * 1.7;
    return vec4(inked(shade, dist * 3.0), fillw(dist, 0.4));
  }`,
});
