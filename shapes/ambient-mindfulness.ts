// A row of knots tied along a hanging cord, for the knotted-cord tally. Units are real units, not quad shares, because
// the row is long and thin: the quad is `span` wide each way, and every knot sits on the same curve the cord's
// ribbons follow (y = bow x (x / span)^2, thumb at the origin).
import { defineShape } from '../core/define.ts';

/**
 * Knots at every `gap` along a cord that slides by `phase` gaps. The knot nearest the thumb (x = 0) is lit: it swells
 * and turns from c0 (the knot) to c1 (hot), and in soft themes gets a halo of c2. Knots near the two ends of the cord
 * shrink away, so the row has no hard end.
 */
export const knotRow = defineShape({
  name: 'knot-row',
  about: 'Knots along a hanging cord; the one at the thumb is lit. Slide it with phase (in gaps).',
  params: { gap: 0.7, phase: 0, r: 0.16, bow: 0.5, span: 3, cy: 0.25, warm: 1, reach: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * SIZE.x;
  float y = uv.y * SIZE.y + p_cy;
  float s = x / p_gap - p_phase;
  float k = floor(s + 0.5);
  float xc = (k + p_phase) * p_gap;
  float t = xc / p_span;
  float yc = p_bow * t * t;
  float ends = (1.0 - smoothstep(0.6, 0.94, abs(t))) * (1.0 - smoothstep(0.7, 0.98, abs(uv.x)));
  float near = xc / (p_gap * p_reach);
  float lit = exp(-near * near);
  float hot = clamp(lit * p_warm, 0.0, 1.0);
  float rk = max(p_r * ends * (1.0 + 0.5 * lit * p_warm), 0.0001);
  float vis = smoothstep(0.003, 0.018, p_r * ends);
  float sc = 0.45 / rk;
  vec2 q = vec2((x - xc) / 0.88, (y - yc) / 1.12);
  float d = (length(q) - rk) * sc;
  // A twist of the cord across the knot: a contrasting wrap, so a knot reads as tied and not as a bead.
  float band = abs((x - xc) * 0.9 + (y - yc) * 0.55) * sc - 0.08;
  float tie = fillw(band, 0.14) * fill(d + 0.1);
  vec3 body = mix(c0, c1, hot);
  body = mix(body, c2, tie * 0.65 * (1.0 - 0.6 * hot));
  vec3 col = mix(c2, body, fill(d));
  // The halo belongs to the knot at the thumb and spreads over its neighbours' cells, so it is measured from that knot.
  float kt = floor(-p_phase + 0.5);
  float xt = (kt + p_phase) * p_gap;
  float tt = xt / p_span;
  float yt = p_bow * tt * tt;
  float nt = xt / (p_gap * p_reach);
  float litT = exp(-nt * nt);
  float hotT = clamp(litT * p_warm, 0.0, 1.0);
  float rt = max(p_r * (1.0 - smoothstep(0.6, 0.94, abs(tt))) * (1.0 + 0.5 * litT * p_warm), 0.0001);
  float dt = (length(vec2(x - xt, y - yt)) - rt) * 0.45 / rt;
  float a = max(fill(d) * vis, EDGE * 0.6 * hotT * halo(max(dt, 0.0), 0.6) * smoothstep(0.003, 0.018, p_r));
  return vec4(inked(col, d), a);
}`,
});
