// Precision weak-point shapes: a starburst collapsing to a horizontal glint, concentric locking target rings,
// and a small lingering pinpoint mark.
import { defineShape } from '../core/define.ts';

/** Tight optical starburst that narrows vertically into a razor-thin horizontal line. */
export const weakPointFlash = defineShape({
  name: 'weak-point-flash',
  about: 'A tight 4-point starburst with diagonal glints that collapses vertically into a thin horizontal flash line.',
  params: { span: 0.86, height: 0.56, diag: 0.36, thick: 0.08, coreR: 0.14, bloom: 1, altMix: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_thick, 0.0);
  float vis = step(0.45 * px, w);
  float hx = abs(uv.x);
  float hy = abs(uv.y);
  float r = length(uv);

  float hw = w * clamp(1.0 - hx / max(p_span, 0.001), 0.0, 1.0);
  float dh = max(hy - hw, hx - p_span);

  float vw = w * clamp(1.0 - hy / max(p_height, 0.001), 0.0, 1.0);
  float dv = p_height > 0.003 ? max(hx - vw, hy - p_height) : 1.0;

  vec2 q = abs(rot2(0.78539816) * uv);
  float dw1 = w * 0.72 * clamp(1.0 - q.x / max(p_diag, 0.001), 0.0, 1.0);
  float dw2 = w * 0.72 * clamp(1.0 - q.y / max(p_diag, 0.001), 0.0, 1.0);
  float dd1 = p_diag > 0.003 ? max(q.y - dw1, q.x - p_diag) : 1.0;
  float dd2 = p_diag > 0.003 ? max(q.x - dw2, q.y - p_diag) : 1.0;

  float dc = (hx + hy) * 0.70710678 - p_coreR;
  float d = min(min(dh, dv), min(min(dd1, dd2), dc));

  float edgeFade = clamp((0.98 - r) * 6.0, 0.0, 1.0);
  float cov = fillw(d, 0.22) * vis;
  float hal = EDGE * 0.6 * p_bloom * halo(max(d, 0.0), 0.12) * edgeFade * vis;
  float inkD = d * max(1.0, 0.1 / max(w, 0.001));
  vec3 outer = mix(c0, c2, p_altMix * smoothstep(0.12, 0.72, r));
  vec3 col = mix(c1, outer, smoothstep(0.06, 0.36, r));
  vec3 shaded = mix(col, inked(col, inkD), smoothstep(0.04, 0.095, w));
  return vec4(shaded, max(cov, hal));
}`,
});

/** Concentric surgical target ring with four cardinal alignment ticks, snapping inward cleanly. */
export const weakPointRing = defineShape({
  name: 'weak-point-ring',
  about: 'A precision target ring with four cardinal ticks that snaps inward cleanly in both soft and flat themes.',
  params: { radius: 0.7, width: 0.09, ticks: 0.14, bloom: 0.7, mixC2: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = max(p_width * 0.5, 0.0);
  float vis = step(0.6 * px, hw);
  float r = length(uv);
  float dRing = abs(r - p_radius) - hw;

  vec2 a = abs(uv);
  vec2 m = vec2(max(a.x, a.y), min(a.x, a.y));
  float tickMid = p_radius - p_ticks * 0.15;
  float dTick = p_ticks > 0.003 ? max(abs(m.x - tickMid) - p_ticks * 0.5, m.y - hw * 0.85) : 1.0;

  float d = min(dRing, dTick);
  float edgeFade = clamp((0.98 - r) * 7.0, 0.0, 1.0);
  float cov = max(fillw(d, 0.2), stroke(r - p_radius, max(hw, 0.75 * PIXEL))) * vis;
  float hal = EDGE * 0.5 * p_bloom * halo(max(d, 0.0), p_width * 1.4 + 0.02) * edgeFade * vis;
  float inkD = d * max(1.0, 0.12 / max(hw, 0.001));
  vec3 base = mix(c0, c2, p_mixC2);
  vec3 col = mix(base, c1, clamp(1.0 - abs(r - p_radius) / max(hw, 0.001), 0.0, 1.0) * 0.35);
  return vec4(inked(col, inkD), max(cov, hal));
}`,
});

/** Small lingering weak-point pinpoint reticle mark: tight centre diamond plus four crisp ticks and inner ring. */
export const weakPointMark = defineShape({
  name: 'weak-point-mark',
  about: 'A small precision weak-point reticle: pinpoint diamond, delicate inner ring and four crosshair ticks.',
  params: { radius: 0.44, width: 0.06, dot: 0.13, bloom: 0.5, altTick: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = max(p_width * 0.5, 0.0);
  float vis = step(0.45 * px, hw);
  float effHw = max(hw, 0.65 * PIXEL);
  float r = length(uv);

  float dRing = abs(r - p_radius) - effHw * 0.85;
  vec2 a = abs(uv);
  vec2 m = vec2(max(a.x, a.y), min(a.x, a.y));
  float tickLen = p_radius * 0.48;
  float tickMid = p_radius + tickLen * 0.42;
  float dTick = max(abs(m.x - tickMid) - tickLen * 0.5, m.y - effHw * 0.9);
  float dDot = (a.x + a.y) * 0.70710678 - max(p_dot, 0.9 * PIXEL);

  float d = min(min(dRing, dTick), dDot);
  float edgeFade = clamp((0.98 - r) * 6.0, 0.0, 1.0);
  float cov = fillw(d, 0.22) * vis;
  float hal = EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.1) * edgeFade * vis;
  float inkD = d * max(1.0, 0.12 / max(hw, 0.001));

  float isTick = step(dTick, min(dRing, dDot) + 0.002);
  float isDot = step(dDot, min(dRing, dTick) + 0.002);
  vec3 col = mix(c0, c2, isTick * p_altTick);
  col = mix(col, c1, isDot * 0.72);
  return vec4(inked(col, inkD), max(cov, hal));
}`,
});
