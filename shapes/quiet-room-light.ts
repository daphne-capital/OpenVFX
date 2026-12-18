import { defineShape } from '../core/index.ts';

// Three exposures of the same window: the ambient bounce, shade and direct spill.
export const quietRoomLight = defineShape({
  name: 'quiet-room-light',
  about: 'Soft light from a divided window, with a diffuse return from the opposite wall.',
  params: { layer: 0, chill: 0, centre: 0.4, slope: 0.28, spread: 0.6, softness: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x - p_centre - uv.y * p_slope) / p_spread;
  float y = uv.y - 0.20 + 0.12 * uv.x;
  float spill = exp(-0.69 * x * x - 0.75 * y * y);
  float cool = smoothstep(-0.20, 1.0, p_chill + 0.22 * spill - 0.09 * y);
  if (p_layer < 0.5) {
    vec3 paint = mix(c0, mix(c1, c2, 0.34 - 0.22 * uv.y), cool);
    return vec4(paint, 0.66 + 0.26 * spill);
  }
  if (p_layer < 1.5) {
    float shade = 0.24 + 0.52 * smoothstep(0.10, 1.85, dot(uv, uv)) + 0.22 * (1.0 - spill);
    return vec4(mix(c0, c1, cool), shade);
  }
  vec2 pane = abs(vec2(x, y)) - vec2(0.52, 0.39);
  vec2 edge = abs(pane) - vec2(0.45, 0.335);
  vec2 blur = vec2(p_softness, 0.74 * p_softness);
  vec2 glass = 1.0 - smoothstep(-blur, blur, edge);
  float beam = 0.37 * spill + 0.62 * glass.x * glass.y * (0.72 + 0.27 * uv.y);
  return vec4(mix(c0, c1, cool), beam);
}`,
});
