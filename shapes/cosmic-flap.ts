// Shapes for cosmic.space-race: a row of split-flap plates that clack through digits and stop on zero, and the board
// behind them. Everything is measured in the layer's own units (SIZE is its half-width and half-height in units).
// Colour only through c0, c1, c2.
import { defineShape } from '../core/define.ts';

/** A rounded board: c0 the panel, c1 a thin rim just inside its edge. */
export const flapBoard = defineShape({
  name: 'flap-board',
  about: 'A rounded panel with a thin rim, that fills its box.',
  params: { round: 0.12, rim: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  float big = max(S.x, S.y);
  vec2 pos = uv * S;
  vec2 h = S - 0.01;
  float rr = min(p_round, min(h.x, h.y));
  vec2 e = abs(pos) - (h - rr);
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr;
  float line = stroke((d + p_rim * 1.8) / big, 0.5 * p_rim / big);
  vec3 col = mix(c0, c1, line);
  return vec4(inked(col, d / big), fill(d / big));
}`,
});

/**
 * A row of n split-flap plates. Each plate counts down through the digits from its own start and stops on zero:
 * plate c makes round(rate * (first + c * step)) flips, starting at t0 seconds into the layer, so the plates stop one
 * after another, left to right. part 0 draws the plates (c0) with their hinge line (the theme's ink) and the shade of
 * the flap in motion; part 1 draws only the digits (c0) with seven segments, folded by the same flap, so the two parts
 * can be coloured apart. bold is the segment weight (1 is a solid digit).
 */
export const flapRow = defineShape({
  name: 'flap-row',
  about: 'A row of split-flap plates that count down and stop on zero; part 0 the plates, part 1 the digits.',
  params: { n: 5, pw: 0.46, ph: 0.62, gap: 0.06, rate: 11, first: 0.9, step: 0.22, t0: 0.15, bold: 1, part: 0 },
  glsl: `const int SEG[10] = int[10](63, 6, 91, 79, 102, 109, 125, 7, 127, 111);
float segBar(vec2 p, vec2 c, vec2 half_, float ht) {
  return length(max(abs(p - c) - half_, 0.0)) - ht;
}
// Distance to the lit segments of digit dg, p in plate widths (the plate is 1 wide), 0 at its centre.
float digitD(vec2 p, int dg) {
  int m = SEG[dg];
  float ht = 0.05 * p_bold + 0.01;
  float best = 1.0;
  vec2 hz = vec2(0.15, 0.0);
  vec2 vt = vec2(0.0, 0.15);
  if ((m & 1) != 0) best = min(best, segBar(p, vec2(0.0, 0.36), hz, ht));
  if ((m & 2) != 0) best = min(best, segBar(p, vec2(0.22, 0.18), vt, ht));
  if ((m & 4) != 0) best = min(best, segBar(p, vec2(0.22, -0.18), vt, ht));
  if ((m & 8) != 0) best = min(best, segBar(p, vec2(0.0, -0.36), hz, ht));
  if ((m & 16) != 0) best = min(best, segBar(p, vec2(-0.22, -0.18), vt, ht));
  if ((m & 32) != 0) best = min(best, segBar(p, vec2(-0.22, 0.18), vt, ht));
  if ((m & 64) != 0) best = min(best, segBar(p, vec2(0.0, 0.0), hz, ht));
  return best;
}
vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  float big = max(S.x, S.y);
  vec2 pos = uv * S;
  float n = clamp(floor(p_n + 0.5), 1.0, 12.0);
  float pitch = p_pw + p_gap;
  float rowW = n * p_pw + (n - 1.0) * p_gap;
  float cell = clamp(floor((pos.x + rowW * 0.5) / pitch), 0.0, n - 1.0);
  vec2 lp = vec2(pos.x + rowW * 0.5 - cell * pitch - p_pw * 0.5, pos.y);
  vec2 hs = vec2(p_pw, p_ph) * 0.5;
  float rr = 0.09 * p_pw;
  vec2 e = abs(lp) - (hs - rr);
  float dPlate = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr) / big;
  float body = fillw(dPlate, 0.1);

  float m = max(2.0, floor(p_rate * (p_first + cell * p_step) + 0.5));
  float x = clamp((T - p_t0) * p_rate, 0.0, m);
  float f = floor(x);
  float ph = x >= m ? 0.0 : x - f;
  int a = int(mod(m - f, 10.0));
  int b = int(mod(m - f - 1.0 + 10.0, 10.0));
  bool top = lp.y > 0.0;
  int shown = a;
  float ys = lp.y;
  float dim = 0.0;
  if (top) {
    if (ph < 0.5) {
      float k = cos(3.14159265 * ph);
      if (lp.y < hs.y * k) { shown = a; ys = lp.y / max(k, 0.02); dim = 0.3 * (1.0 - k); }
      else { shown = b; }
    } else { shown = b; }
  } else {
    if (ph >= 0.5) {
      float k = -cos(3.14159265 * ph);
      if (-lp.y < hs.y * k) { shown = b; ys = lp.y / max(k, 0.02); dim = 0.3 * (1.0 - k); }
    }
  }
  if (p_part > 0.5) {
    vec2 dp = vec2(lp.x, ys) / p_pw;
    float dd = digitD(dp, shown) * p_pw / big;
    float cov = fillw(dd, 0.03) * body;
    // Lightened toward white so the digits stay lighter than the dark plates over a light backdrop too, where the core colour is deepest.
    return vec4(mix(mix(c0, vec3(1.0), 0.5), c1, dim * 0.8), cov);
  }
  float hinge = stroke(lp.y / big, 0.012 * p_pw / big);
  vec3 col = mix(c0, INK, 0.55 + dim * 0.4);
  col = mix(col, INK, 0.65 * hinge);
  return vec4(inked(col, dPlate), body);
}`,
});
