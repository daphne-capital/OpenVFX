// Shapes for light inside rooms: a window's square of sun on a floor or a wall.
import { defineShape } from '../core/define.ts';

/**
 * A window's patch of sunlight: a parallelogram (`skew` leans it, as light on a floor is leaned) with a cross of
 * window bars across it, hot in the middle, with floorboard seams and plaster grain running across it. `soft` is
 * the width of the edge's penumbra, as a share of the quad: soft themes blur it, flat themes keep a hard edge.
 * c0 is the light, c1 its hot centre, c2 the seams and grain.
 */
export const windowPatch = defineShape({
  name: 'window-patch',
  about: 'A square of window light with bars, a soft or sharp edge, and the grain of the surface it falls on.',
  params: { soft: 0.3, skew: 0.4, bars: 0.1, boards: 4, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - p_skew * uv.y, uv.y);
  float d = max(abs(q.x) - 0.62, abs(q.y) - 0.62);
  float s = max(p_soft, 0.001);
  float smoothA = 1.0 - smoothstep(-s, s * 0.4, d);
  float a = mix(fill(d), smoothA, clamp(p_soft * 3.0, 0.0, 1.0) * EDGE);
  // The window's cross of bars and a thin frame at the rim, in the third colour.
  float bar = min(abs(q.x), abs(q.y)) - p_bars * 0.5;
  float barCover = fillw(bar, 0.2) * step(0.001, p_bars);
  float rim = 1.0 - smoothstep(0.0, 0.09, -d);
  // Boards run along the patch; their seams and a little wavering grain take the third colour.
  float board = abs(fract(q.y * p_boards * 0.5 + 0.5) - 0.5);
  float seam = (1.0 - smoothstep(0.0, 0.07, board)) * p_grain;
  float grain = vnoise(vec2(q.x * 7.0, q.y * p_boards * 3.0 + SEED * 9.0)) * 0.35 * p_grain;
  float hot = 1.0 - smoothstep(0.0, 0.9, length(q));
  vec3 rgb = mix(c0, c1, hot * 0.75);
  rgb = mix(rgb, c2, clamp(seam * 0.8 + grain * 0.5 + rim * 0.55 + barCover, 0.0, 0.95));
  return vec4(inked(rgb, d), a);
}`,
});
