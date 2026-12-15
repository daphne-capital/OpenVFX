// Shapes for ambient.southern-african: a plastered wall panel and a hand-drawn grid of lines laid on it, stroke by
// stroke. Both work in the layer's own units (SIZE is its half-width and half-height in units), so the weight and the
// pitch of the lines are real sizes whatever shape the panel is. Colour only through c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * A rounded wall panel, c0 for the plaster and c1 for its mottling, c2 for the colour of its edge. grit is how strong
 * the mottling is. Soft themes get a smooth blotchy plaster, flat ones a panel with flecks and a painted band along its foot.
 */
export const plasterWall = defineShape({
  name: 'plaster-wall',
  about: 'A rounded rectangle of mottled plaster that fills its box.',
  params: { grit: 1, round: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  float big = max(S.x, S.y);
  vec2 pos = uv * S;
  vec2 h = S - 0.02;
  float rr = min(p_round, min(h.x, h.y));
  vec2 e = abs(pos) - (h - rr);
  float dU = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr) / big;
  float n = fbm(pos * 2.6 + PLAY * 11.0);
  float band = EDGE > 0.2 ? 0.0 : step(pos.y, -S.y * 0.4 + 0.15 * (n - 0.5) * S.y);
  float fleck = EDGE > 0.2 ? n : max(step(0.7, n), band);
  vec3 col = mix(c0, c1, clamp(fleck * 1.1 * p_grit, 0.0, 1.0));
  col = mix(col, c2, 0.5 * smoothstep(-0.12, 0.0, dU));
  return vec4(inked(col, dU), fill(dU));
}`,
});

/**
 * A grid of lines drawn on a panel, one line at a time. The lattice is laid out so a whole number of cells fits
 * inside the margin. mode 0 draws the inner lines, mode 1 the four border lines only, mode 2 all of them as thin
 * chalk (dashed in flat themes, dusty in soft ones). reveal 0 to 1 draws the lines in turn, each from alternate ends,
 * with a bright pen tip; reveal falling again takes them away, last line first. keep (0 to 1) wipes the grid away
 * from the left, the way a hand brushes chalk off. c0 is the line, c1 its hot pen tip. In modes 0 and 1 the line is
 * c0 darkened toward the theme's ink by dim, for black on plaster that still follows the effect's colours.
 */
export const gridLines = defineShape({
  name: 'grid-lines',
  about: 'A hand-drawn grid on a panel: lines drawn in turn with a pen tip, thick black or thin chalk.',
  params: { pitch: 0.45, weight: 0.06, reveal: 1, mode: 0, margin: 0.12, wobble: 0, keep: 1, dim: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  float big = max(S.x, S.y);
  vec2 pos = uv * S;
  vec2 W = max(2.0 * S - 2.0 * p_margin, vec2(0.2));
  vec2 q = pos + S - p_margin;
  float nx = max(1.0, floor(W.x / p_pitch + 0.5));
  float ny = max(1.0, floor(W.y / p_pitch + 0.5));
  vec2 pit = W / vec2(nx, ny);
  vec2 wv = p_wobble * 0.045 * (vec2(vnoise(q * 2.1 + PLAY * 7.0), vnoise(q.yx * 2.1 + PLAY * 3.0)) - 0.5) * 2.0;
  vec2 qq = q + wv;
  float i = clamp(floor(qq.x / pit.x + 0.5), 0.0, nx);
  float j = clamp(floor(qq.y / pit.y + 0.5), 0.0, ny);
  bool borderV = i < 0.5 || i > nx - 0.5;
  bool borderH = j < 0.5 || j > ny - 0.5;
  bool chalk = p_mode > 1.5;
  bool borderOnly = p_mode > 0.5 && !chalk;
  float kv, kh, K;
  if (borderOnly) {
    kv = i < 0.5 ? 0.0 : 2.0;
    kh = j < 0.5 ? 1.0 : 3.0;
    K = 4.0;
  } else {
    kv = 2.0 * i;
    kh = 2.0 * j + 1.0;
    K = 2.0 * max(nx, ny) + 2.0;
  }
  float sv = clamp((p_reveal * (K + 3.0) - kv) / 3.0, 0.0, 1.0);
  float sh = clamp((p_reveal * (K + 3.0) - kh) / 3.0, 0.0, 1.0);
  float vFrom = mod(i, 2.0) < 0.5 ? (W.y - qq.y) / W.y : qq.y / W.y;
  float hFrom = mod(j, 2.0) < 0.5 ? qq.x / W.x : (W.x - qq.x) / W.x;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * big;
  float w = max(p_weight, 1.6 * px) * 0.5;
  float dx = abs(qq.x - i * pit.x);
  float dy = abs(qq.y - j * pit.y);
  float skipV = (!chalk && ((p_mode < 0.5 && borderV) || (borderOnly && !borderV))) ? 1.0 : 0.0;
  float skipH = (!chalk && ((p_mode < 0.5 && borderH) || (borderOnly && !borderH))) ? 1.0 : 0.0;
  float outV = max(-qq.y, qq.y - W.y);
  float outH = max(-qq.x, qq.x - W.x);
  float dV = max(max(dx - w, (vFrom - sv) * W.y), outV) + skipV * 9.0 + (sv < 0.001 ? 9.0 : 0.0);
  float dH = max(max(dy - w, (hFrom - sh) * W.x), outH) + skipH * 9.0 + (sh < 0.001 ? 9.0 : 0.0);
  float useV = step(dV, dH);
  float d = min(dV, dH) / big;
  float prog = mix(sh, sv, useV);
  float along = mix(hFrom, vFrom, useV);
  float tip = prog < 0.999 ? 1.0 - smoothstep(0.0, 0.08, prog - along) : 0.0;
  float a = fillw(d, 0.05);
  vec3 col;
  if (chalk) {
    float lenAlong = mix(qq.x, qq.y, useV);
    float dash = EDGE > 0.2 ? 0.45 + 0.55 * vnoise(q * 18.0 + PLAY * 5.0) : step(fract(lenAlong / 0.16), 0.62);
    float gone = smoothstep(0.0, 0.12, q.x / W.x - ((1.0 - p_keep) * 1.3 - 0.15));
    a *= dash * gone * (EDGE > 0.2 ? 0.55 : 1.0);
    col = mix(c0, c1, tip * 0.5);
  } else {
    col = mix(mix(c0, INK, p_dim), c1, tip * 0.9);
  }
  return vec4(col, a);
}`,
});
