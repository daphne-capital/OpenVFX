// Shapes for a row of glass tubes with lit digits: the glass, the digits (and the ghost of the old ones) and the pool
// of warm light under them. One quad holds the whole row; `tubes` and `pitch` lay the tubes out in effect units.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 over(vec4 t, vec4 b) {
  float a = t.a + b.a * (1.0 - t.a);
  return vec4((t.rgb * t.a + b.rgb * b.a * (1.0 - t.a)) / max(a, 1e-4), a);
}
float softness() { return clamp((EDGE - 0.2) * 1.5, 0.0, 1.0); }
`;

/** A row of glass tubes: rim, faint body, a base cap each and a glint down one side. c0 rim, c1 caps, c2 glint. */
export const digitTubeGlass = defineShape({
  name: 'digit-tube-glass',
  about: 'A row of upright glass tubes with base caps and a glint, laid out by tubes and pitch in effect units.',
  params: { tubes: 4, pitch: 0.9, w: 0.34, h: 0.95, glass: 1, hw: 1.9, hh: 1.1 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 pu = uv * vec2(p_hw, p_hh);
  float n = p_tubes;
  float i = clamp(floor(pu.x / p_pitch + n * 0.5), 0.0, n - 1.0);
  vec2 q = vec2(pu.x - (i + 0.5 - n * 0.5) * p_pitch, pu.y);
  float k = 1.0 / p_hh;
  float soft = softness();
  float body = sdBox(q - vec2(0.0, 0.06), vec2(p_w, p_h), p_w * 0.95) * k;
  float capD = sdBox(q - vec2(0.0, -p_h + 0.13), vec2(p_w * 1.04, 0.15), 0.05) * k;
  float ow = max(0.035 * p_glass, 0.02) * k;
  vec4 col = vec4(c0, fill(body) * 0.2 * soft * p_glass);
  col = over(vec4(c0, stroke(body + ow, ow) * mix(1.0, 0.7, soft)), col);
  col = over(vec4(inked(c1, capD), fill(capD)), col);
  float gl = stroke(sdSeg(q, vec2(-p_w * 0.58, -p_h * 0.35), vec2(-p_w * 0.58, p_h * 0.62)) * k, 0.045 * k);
  col = over(vec4(c2, gl * mix(0.95, 0.4, soft) * step(body, -0.02 * k)), col);
  return col;
}`,
});

/**
 * Lit seven-segment digits inside each tube. The count runs down by one every tick (a whole number of ticks to the
 * layer's cycle); the tube whose digit just changed shows the new digit in stuttering pulses, and the ghost layer
 * (mode 1) shows the old digit fading out. c0 is the digit, c1 its hot centre line.
 */
export const digitTubeDigits = defineShape({
  name: 'digit-tube-digits',
  about: 'Seven-segment digits for a row of tubes, counting down; mode 0 draws the new digits, mode 1 the ghost of the old ones.',
  params: {
    tubes: 4, pitch: 0.9, start: 4321, ticks: 3, tickSec: 1, flick: 0.45, mode: 0, lit: 1, thick: 1, dh: 0.5, dw: 0.2,
    unlit: 0.12, ghost: 0.8, bloom: 1, hw: 1.9, hh: 1.1,
  },
  glsl: `${HELPERS}
int maskOf(int d) {
  return d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
}
// Distance (units, negative inside) to the segments of a digit that are on; allD gets the distance to all seven.
float digitDist(vec2 z, int mask, float th, out float allD) {
  float gap = 0.045;
  float hx = p_dw - th, hy = p_dh - th;
  float on = 1e3, all = 1e3;
  for (int s = 0; s < 7; s++) {
    vec2 a, b;
    if (s == 0) { a = vec2(-hx + gap, hy); b = vec2(hx - gap, hy); }
    else if (s == 1) { a = vec2(hx, hy - gap); b = vec2(hx, gap); }
    else if (s == 2) { a = vec2(hx, -gap); b = vec2(hx, -hy + gap); }
    else if (s == 3) { a = vec2(-hx + gap, -hy); b = vec2(hx - gap, -hy); }
    else if (s == 4) { a = vec2(-hx, -gap); b = vec2(-hx, -hy + gap); }
    else if (s == 5) { a = vec2(-hx, hy - gap); b = vec2(-hx, gap); }
    else { a = vec2(-hx + gap, 0.0); b = vec2(hx - gap, 0.0); }
    float d = sdSeg(z, a, b);
    all = min(all, d);
    if (((mask >> s) & 1) != 0) on = min(on, d);
  }
  allD = all - th;
  return on - th;
}
vec4 shape(vec2 uv) {
  vec2 pu = uv * vec2(p_hw, p_hh);
  float n = p_tubes;
  float i = clamp(floor(pu.x / p_pitch + n * 0.5), 0.0, n - 1.0);
  vec2 q = vec2(pu.x - (i + 0.5 - n * 0.5) * p_pitch, pu.y - 0.05);
  float k = 1.0 / p_hh;
  float soft = softness();
  float lit = clamp(p_lit, 0.0, 1.0);
  // Which digit this tube shows now and which it showed one tick ago (the last tick of the cycle before the first).
  float ft = min(U * p_ticks, p_ticks - 0.0001);
  float kk = floor(ft);
  float tp = clamp(fract(ft) * p_tickSec / max(p_flick, 0.01), 0.0, 1.0);
  float M = pow(10.0, n);
  float prevK = kk < 0.5 ? p_ticks - 1.0 : kk - 1.0;
  float vNow = mod(p_start - kk + M, M);
  float vOld = mod(p_start - prevK + M, M);
  float p10 = pow(10.0, n - 1.0 - i);
  int dNow = int(mod(floor(vNow / p10), 10.0));
  int dOld = int(mod(floor(vOld / p10), 10.0));
  bool changed = dNow != dOld && tp < 1.0;
  // The new digit stutters in: more pulses on as it settles. The old one shows through the gaps and dies away.
  float step8 = floor(tp * 9.0);
  float h1 = hash21(vec2(step8 + 3.0 * kk, i + 11.0));
  float h2 = hash21(vec2(step8 + 5.0 * kk, i + 29.0));
  bool newOn = !changed || (tp > 0.12 && h1 < 0.25 + 0.75 * tp);
  bool oldOn = changed && h2 < 0.85 - 0.6 * tp;
  float shown = p_mode < 0.5 ? (newOn ? 1.0 : 0.0) : (oldOn ? 1.0 : 0.0);
  int digit = p_mode < 0.5 ? dNow : dOld;
  vec2 z = q;
  if (p_mode > 0.5) z.x += (h2 - 0.5) * 0.05 * (1.0 - tp);
  float th = 0.062 * p_thick * mix(1.55, 1.0, soft);
  // Flat styles have no see-through paint, so closing thins the segments; soft ones dim them.
  th *= mix(max(lit, 0.0), 1.0, soft);
  float allD;
  float on = digitDist(z, maskOf(digit), th, allD) * k;
  allD *= k;
  float ink = th * k;
  vec4 col = vec4(0.0);
  if (p_mode < 0.5) {
    // Unlit segments of the tube: the digit's wiring, faint where the glass is soft and absent where it is flat.
    col = vec4(c0, stroke(allD + ink * 0.45, ink * 0.45) * p_unlit * soft * lit);
  }
  float depth = clamp(-on / max(ink, 1e-4), 0.0, 1.0);
  vec3 body = soft > 0.5 ? mix(c0, c1, depth * depth * 0.85) : mix(c0, c1, step(0.55, depth) * 0.9);
  float fa = fillw(on, 0.2) * shown;
  float halo1 = soft * 0.4 * p_bloom * halo(max(on, 0.0), 0.2) * shown;
  float ga = p_mode < 0.5 ? 1.0 : p_ghost * (0.35 + 0.65 * (1.0 - tp));
  if (soft < 0.5 && lit < 0.12) { fa = 0.0; halo1 = 0.0; }
  vec3 inkd = inked(body, on);
  float a = max(fa, halo1) * ga * mix(1.0, lit, soft);
  col = over(vec4(mix(c0, inkd, step(0.001, fa)), a), col);
  return col;
}`,
});

/** The warm light the tubes throw: a soft pool behind them, and in flat styles a solid pool on the surface below. */
export const digitTubeGlow = defineShape({
  name: 'digit-tube-glow',
  about: 'A warm pool of light round a row of tubes: soft glow in soft styles, a solid pool under the tubes in flat ones.',
  params: { power: 1, pulse: 1, pool: 0.7 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  float soft = softness();
  vec2 c = vec2(0.0, -0.05);
  float x = clamp(1.0 - length((uv - c) / vec2(1.0, 0.95)), 0.0, 1.0);
  float body = pow(x, 1.7) * 0.55 * p_power * p_pulse;
  // The pool on the surface under the tubes: the flat styles' whole glow.
  vec2 pc = vec2(0.0, -p_pool);
  float pd = (length((uv - pc) / vec2(0.86, 0.075 + 0.04 * p_power)) - 1.0) * 0.075;
  float pa = fill(pd);
  vec3 poolRgb = inked(mix(c0, c1, step(0.0, -pd - 0.012)), pd);
  vec4 col = vec4(mix(c0, c1, x * x), body * soft);
  col = over(vec4(poolRgb, pa * mix(1.0, 0.55 * p_pulse, soft)), col);
  return col;
}`,
});
