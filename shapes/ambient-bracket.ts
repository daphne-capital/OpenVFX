// Shapes for ambient.interaction: a pair of corner brackets, and a rounded frame outline.
import { defineShape } from '../core/define.ts';

/**
 * Two corner brackets that face each other across the quad's middle row: one at the top, one at the bottom, both on
 * the quad's centre column, their arms running to the `side` the shape is told to open toward. Everything is a
 * fraction of the quad's half-size. c0 is the arm, c1 the hot corner, c2 the bead at each arm's tip. `heat` pushes
 * the whole bracket toward c1. A line is never thinner than a pixel and a half, and once `width` thins to nothing in
 * a flat theme it is gone.
 */
export const cornerPair = defineShape({
  name: 'corner-pair',
  about: 'Two L-shaped corner brackets, top and bottom, opening toward the side given: c0 arm, c1 hot corner, c2 arm tip.',
  params: { arm: 0.5, y: 0.6, width: 0.1, side: 1, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = vec2(-sign(p_side) * uv.x, p_y - abs(uv.y));
  float a = max(p_arm, 0.001);
  float w = max(p_width * 0.5, 0.75 * px);
  float dh = length(vec2(q.x - clamp(q.x, 0.0, a), q.y));
  float dv = length(vec2(q.x, q.y - clamp(q.y, 0.0, a)));
  float d = min(dh, dv) - w;
  float t = dh < dv ? clamp(q.x, 0.0, a) / a : clamp(q.y, 0.0, a) / a;
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.3, t));
  col = mix(col, c2, smoothstep(0.72, 1.0, t));
  col = mix(col, c1, clamp(p_heat, 0.0, 1.0) * 0.75);
  float a0 = max(fill(d), EDGE * 0.4 * halo(max(d, 0.0), w * 1.6 + 0.02));
  float live = step(0.0005, p_width);
  // The ink outline is a fixed share of the quad: scale the distance so a thin bracket keeps a sliver of ink.
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(col, inkD), a0 * live);
}`,
});

/** A rounded rectangle line, for the settle pulse that goes round a button as the corners land. */
export const frameLine = defineShape({
  name: 'frame-line',
  about: 'A rounded rectangle outline: halfW and halfH are fractions of the quad half-size, c0 outer half, c1 inner half.',
  params: { halfW: 0.7, halfH: 0.4, round: 0.12, width: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rr = min(p_round, min(p_halfW, p_halfH));
  vec2 b = vec2(p_halfW, p_halfH) - rr;
  vec2 e = abs(uv) - b;
  float s = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr;
  float w = max(p_width * 0.5, 0.75 * px);
  float d = abs(s) - w;
  float a0 = max(fill(d), EDGE * 0.4 * halo(max(d, 0.0), w * 1.6 + 0.02));
  float live = step(0.0005, p_width);
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(mix(c1, c0, step(0.0, s)), inkD), a0 * live);
}`,
});
