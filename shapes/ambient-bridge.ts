// One suspension bridge in a square quad, seen from the side, drawn one part at a time by `mode`: 0 the two towers,
// 1 the main cable and its back-stays, 2 the row of hangers, 3 the deck, 4 the convoy of trucks, 5 the lines of light on the water. Every mode works out
// the same geometry from the same parameters, so the parts always agree: the cable hangs in a parabola between the
// tower tops, the deck hangs from it and dips under each truck, and each hanger reaches from the deck to the cable.
//
// Everything animated reads U (the layer's time 0..1) a whole number of times per period, never T or SEED, so a
// looping layer shows no jump at its seam. Lengths are in quad coordinates (the quad is -1..1).
import { defineShape } from '../core/define.ts';

export const bridgeSpan = defineShape({
  name: 'bridge-span',
  about:
    'A suspension bridge seen from the side, one part per mode: 0 towers, 1 cable, 2 hangers, 3 deck, 4 trucks, 5 water lines. ' +
    'c0 the part, c1 its highlight (lamps, the glint on the cable, a stretched hanger, a cab). sag and dip are the ' +
    'cable and deck depths, lean how far the tower tops lean inward, all in quad coordinates.',
  params: {
    mode: 0,
    /** Half span between the tower feet. */
    sp: 0.76,
    /** Height of the tower tops, the tower feet and the deck at its ends. */
    ty: 0.35,
    by: -0.62,
    dy: -0.22,
    /** How far the cable and the deck hang below their ends at the middle. */
    sag: 0.26,
    dsag: 0.08,
    /** How far the tower tops lean toward the middle. */
    lean: 0,
    /** Hangers along the span. Rounded to a whole number. */
    n: 16,
    /** How far the deck dips under a truck, and so how far a hanger stretches. */
    dip: 0.04,
    /**
     * The convoy's place: it has crossed fract(U * rate + ph) of the span. A looping layer gives a whole number for
     * rate, so the loop closes; a layer that starts later gives the share already crossed as ph. Trucks in a convoy
     * are rounded to a whole number.
     */
    rate: 1,
    ph: 0,
    trucks: 3,
    /** Line weight, 1 usual. Pass the theme's chunk so hard-edged styles keep lines that read. */
    w: 1,
    /** Truck size, 1 usual. */
    tk: 1.6,
    /** Lines of light on the water under the bridge. Rounded to a whole number; 0 for none. */
    rows: 3,
  },
  glsl: `
float brBump(float x) {
  float n = floor(p_trucks + 0.5);
  float f = fract(U * p_rate + p_ph);
  float span = 1.15 * p_sp;
  float conv = max(n - 1.0, 0.0) * 0.2 * p_tk;
  float head = -span + (2.0 * span + conv) * f;
  float b = 0.0;
  for (int j = 0; j < 6; j++) {
    float on = step(float(j) + 0.5, n);
    float z = (x - (head - float(j) * 0.2 * p_tk)) / (0.14 * p_tk);
    b += on * exp(-z * z);
  }
  return min(b, 1.0);
}
float brPres() { return sin(3.14159265 * fract(U * p_rate + p_ph)); }
float brDeck(float x) {
  float a = x / p_sp;
  return p_dy - p_dsag * max(1.0 - a * a, 0.0) - p_dip * brBump(x);
}
float brCable(float x) {
  float a = x / (p_sp - p_lean);
  return p_ty - p_sag * (1.0 + 0.1 * brPres()) * max(1.0 - a * a, 0.0);
}
float brSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float brBox(vec2 p, vec2 c, vec2 h) {
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float m = floor(p_mode + 0.5);
  float xa = p_sp - p_lean;
  float ax = abs(uv.x);
  float px = PIXEL * 0.75;
  float e = 0.01;
  if (m < 0.5) {
    float tw = max(0.03 * p_w, px);
    vec2 q = vec2(ax, uv.y);
    float d = brSeg(q, vec2(p_sp, p_by), vec2(xa, p_ty)) - tw;
    float lamp = length(q - vec2(xa, p_ty + 0.06)) - max(0.03 * p_w, px);
    vec3 col = mix(c0, c1, step(lamp, 0.0));
    d = min(d, lamp);
    return vec4(inked(col, d), fillw(d, 0.05));
  }
  if (m < 1.5) {
    float cw = max(0.014 * p_w, px);
    float s = (brCable(uv.x + e) - brCable(uv.x - e)) / (2.0 * e);
    float d1 = max(abs(uv.y - brCable(uv.x)) * inversesqrt(1.0 + s * s) - cw, ax - xa);
    float d2 = brSeg(vec2(ax, uv.y), vec2(xa, p_ty), vec2(0.9, p_dy + 0.03)) - cw * 0.8;
    float d = min(d1, d2);
    float g = pow(0.5 + 0.5 * sin(6.2831853 * (uv.x * 1.5 - 2.0 * (U * p_rate + p_ph))), 8.0);
    return vec4(mix(c0, c1, g * 0.9), fillw(d, 0.03));
  }
  if (m < 2.5) {
    float n = max(floor(p_n + 0.5), 1.0);
    float i = clamp(floor((uv.x + xa) / (2.0 * xa) * n), 0.0, n - 1.0);
    float xh = -xa + (i + 0.5) * 2.0 * xa / n;
    float st = brBump(xh);
    float hw = max(0.007 * p_w * (1.0 + 0.9 * st), px);
    float top = brCable(xh);
    float bot = brDeck(xh);
    float d = max(max(abs(uv.x - xh) - hw, max(bot - uv.y, uv.y - top)), ax - xa);
    return vec4(mix(c0, c1, st), fillw(d, 0.03));
  }
  if (m < 3.5) {
    float dw = max(0.02 * p_w, px);
    float s = (brDeck(uv.x + e) - brDeck(uv.x - e)) / (2.0 * e);
    float rel = uv.y - brDeck(uv.x);
    float d = max(abs(rel) * inversesqrt(1.0 + s * s) - dw, ax - 0.9);
    float dash = step(0.5, fract(uv.x * 9.0)) * step(abs(rel), dw * 0.3);
    return vec4(inked(mix(c0, c1, dash), d), fillw(d, 0.05));
  }
  if (m > 4.5) {
    float lw = max(0.017 * p_w, px);
    float rows = floor(p_rows + 0.5);
    float dd = 1.0;
    for (int r = 0; r < 4; r++) {
      float on = step(float(r) + 0.5, rows);
      float yr = p_by - 0.06 - 0.075 * float(r);
      float len = p_sp * (1.18 - 0.2 * float(r));
      float dir = mod(float(r), 2.0) < 0.5 ? 1.0 : -1.0;
      float ph = fract(uv.x * (3.0 + float(r)) * 0.5 + dir * 2.0 * U + 0.31 * float(r));
      float wave = 0.012 * sin(6.2831853 * (uv.x * 1.2 + dir * U + 0.2 * float(r)));
      float dl = max(abs(uv.y - yr - wave) - lw, max(abs(uv.x) - len, (ph - 0.45) * 0.1));
      dd = min(dd, mix(dl, 1.0, 1.0 - on));
    }
    return vec4(mix(c0, c1, step(fract(uv.x * 1.7 - U), 0.2)), fillw(dd, 0.03));
  }
  float n = floor(p_trucks + 0.5);
  float f = fract(U * p_rate + p_ph);
  float span = 1.15 * p_sp;
  float conv = max(n - 1.0, 0.0) * 0.2 * p_tk;
  float head = -span + (2.0 * span + conv) * f;
  float dw = max(0.02 * p_w, px);
  float dBody = 1.0;
  float dCab = 1.0;
  float dWheel = 1.0;
  for (int j = 0; j < 6; j++) {
    float on = step(float(j) + 0.5, n);
    float xj = head - float(j) * 0.2 * p_tk;
    on *= step(abs(xj), p_sp * 1.0);
    float yc = brDeck(xj) + dw + 0.034 * p_tk;
    float big = 1.0 - on;
    dBody = min(dBody, mix(brBox(uv, vec2(xj, yc), vec2(0.06, 0.032) * p_tk), 1.0, big));
    dCab = min(dCab, mix(brBox(uv, vec2(xj + 0.072 * p_tk, yc - 0.008 * p_tk), vec2(0.024, 0.024) * p_tk), 1.0, big));
    float w1 = length(uv - vec2(xj - 0.035 * p_tk, yc - 0.03 * p_tk)) - 0.013 * p_tk;
    float w2 = length(uv - vec2(xj + 0.065 * p_tk, yc - 0.03 * p_tk)) - 0.013 * p_tk;
    dWheel = min(dWheel, mix(min(w1, w2), 1.0, big));
  }
  float d = min(dBody, min(dCab, dWheel));
  vec3 col = c0;
  col = mix(col, c1, step(dCab, 0.0));
  col = mix(col, INK, step(dWheel, 0.0) * 0.8);
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});
