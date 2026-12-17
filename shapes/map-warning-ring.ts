import { defineShape } from '../core/define.ts';

export const warningBand = defineShape({
  name: 'map-warning-band',
  about: 'A crisp map contour with a soft wake along its inside edge.',
  params: { radius: 0.7, width: 0.1, wake: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float offset = length(uv) - p_radius;
  float halfWidth = max(0.5 * p_width, 0.66 * PIXEL);
  float edge = abs(offset) - halfWidth;
  float body = fillw(edge, halfWidth);
  float haze = halo(max(edge, 0.0), halfWidth * (offset < 0.0 ? 3.0 : 1.3) + 0.005);
  float alive = PIXEL > 0.0 ? step(0.22 * PIXEL, p_width) : smoothstep(0.0, 0.003, p_width);
  return vec4(c0, max(body, EDGE * 0.45 * p_wake * haze) * alive);
}`,
});
