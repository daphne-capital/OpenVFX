// A shape for a projected hologram panel: a bust drawn in scanlines, a faint raster behind it, and a bar that rolls
// down it pushing the lines out of line.
import { defineShape } from '../core/define.ts';

/**
 * A scanlined projected portrait. uv is the panel, -1..1; `bar` is where the middle of the rolling bar is (in uv, so
 * above 1 + band it is off the top and below -1 - band off the bottom). Inside the bar the lines are thin and sparse
 * (a dark bar) and the bust splits into two offset copies by `warp`; below it the lines wobble a little by `wob` until
 * it has passed. c0 is the bust at the top, c1 lower down, c2 the raster, the frame and the edges of the bar.
 */
export const hologramPanel = defineShape({
  name: 'hologram-panel',
  about: 'A scanlined bust in a panel with a rolling dark bar: lines thin inside the bar, the bust splits in two there, and the lines wobble below it.',
  params: { bar: 2, band: 0.18, lines: 22, warp: 0.1, wob: 0.5, grid: 0.3, frame: 1 },
  glsl: `float boxd(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float bustd(vec2 p) {
  float head = length((p - vec2(0.0, 0.3)) * vec2(1.0, 0.92)) - 0.28;
  float neck = boxd(p - vec2(0.0, -0.04), vec2(0.13, 0.2), 0.03);
  float sh = boxd(p - vec2(0.0, -0.5), vec2(0.52, 0.26), 0.22);
  return min(min(head, neck), sh) / 0.92;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float db = uv.y - p_bar;
  // 1 in the middle of the bar, 0 outside it.
  float w = 1.0 - smoothstep(p_band * 0.55, p_band, abs(db));
  // The lines below the bar, not yet passed, wobble a little; above it they are steady.
  float ww = smoothstep(p_band * 0.5, p_band * 2.0, -db);
  float off = p_warp * w * (0.6 * sin(uv.y * 38.0 + T * 9.0) + 0.4 * sin(uv.y * 91.0 - T * 13.0) + 1.2);
  float shake = 0.022 * p_wob * ww * sin(uv.y * 47.0 + T * 11.0);
  vec2 bq = (q - vec2(0.0, 0.0)) * 0.92;
  float d1 = bustd(bq - vec2(off + shake, 0.0));
  float d2 = bustd(bq + vec2(off * 1.6 - shake, 0.0));
  float d = mix(d1, min(d1, d2), step(0.001, w));
  // Scanlines over the panel's height; they ripple sideways in the bar and are drawn at least one art pixel thick.
  float rows = (uv.y * 0.5 + 0.5) * p_lines + w * 0.45 * sin(uv.x * 9.0 + T * 6.0) + 0.1 * p_wob * ww * sin(uv.x * 5.0 + T * 8.0);
  float f = abs(fract(rows) - 0.5);
  float px = PIXEL * p_lines * 0.5;
  float hw = max(mix(0.34, 0.12, w), 0.55 * px);
  float dl = (f - hw) * (2.0 / p_lines);
  float sil = fillw(max(d, dl), 0.035);
  vec3 body = mix(c1, c0, smoothstep(-0.75, 0.55, uv.y));
  float edge = 1.0 - smoothstep(0.0, 0.05, abs(abs(db) - p_band));
  body = mix(body, c2, 0.7 * edge);
  // The raster behind the bust, inside a rounded panel, with a thin frame.
  float rect = boxd(q, vec2(ASPECT * 0.88, 0.88), 0.08);
  float gl = (f - max(0.1, 0.55 * px)) * (2.0 / p_lines);
  float gridA = p_grid * fillw(max(gl, rect), 0.03);
  float frameA = p_frame * stroke(rect, max(0.018, PIXEL));
  float a = max(sil, max(gridA, frameA));
  vec3 col = mix(c2, body, clamp(sil / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, a);
}`,
});
