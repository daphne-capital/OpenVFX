// Shapes for the candle effect: a teardrop flame that bends toward +x and a stick of wax with a wick.
import { defineShape } from '../core/define.ts';

/**
 * A small flame. Its base stays upright and its upper part bends toward +x (the bend grows with the height, so a
 * strong lean is a hook, not a slant). Three nested flames give the bands: c0 the rim, c1 the body, c2 the hot heart.
 * All numbers are fractions of the quad's half-size; y is up and the base is at p_base.
 */
export const candleFlame = defineShape({
  name: 'candle-flame',
  about: 'A teardrop flame that bends toward +x. lean is the tip offset, wag the tip shiver, hot the size of the hot heart.',
  params: { base: -0.7, len: 0.85, wid: 0.2, lean: 0, wag: 0, hot: 1 },
  glsl: `float flameD(vec2 uv, float k, float kw) {
  float len = p_len * k;
  float lean = p_lean * pow(k, 1.3);
  float wag = p_wag * k * k;
  float t = (uv.y - p_base) / max(len, 0.001);
  float tc = clamp(t, 0.0, 1.0);
  float cx = lean * pow(tc, 1.3) + wag * tc * tc;
  float slope = (lean * 1.3 * pow(max(tc, 0.03), 0.3) + 2.0 * wag * tc) / max(len, 0.001);
  float w = p_wid * kw * pow(sin(3.14159265 * pow(tc, 0.72)), 0.85);
  float dx = (abs(uv.x - cx) - w) / sqrt(1.0 + slope * slope);
  float dy = max(-t, t - 1.0) * len;
  return length(vec2(max(dx, 0.0), max(dy, 0.0))) + min(max(dx, dy), 0.0);
}
vec4 shape(vec2 uv) {
  float dO = flameD(uv, 1.0, 1.0);
  float dM = flameD(uv, 0.74, 0.66);
  float dC = flameD(uv, 0.4 * p_hot, 0.38 * p_hot);
  vec3 col = mix(c0, c1, fill(dM + 0.012));
  col = mix(col, c2, fill(dC + 0.01));
  float a = max(fill(dO), EDGE * 0.35 * halo(max(dO, 0.0), 0.1));
  return vec4(inked(col, dO), a);
}`,
});

/**
 * A stick of wax seen from the side, with a melt pool at the top and a wick above it. The top of the wax is at
 * p_top (a fraction of the quad's half-height), its half-width is p_w. c0 the wax, c1 its shaded side, c2 the pool.
 */
export const candleWax = defineShape({
  name: 'candle-wax',
  about: 'A stick of wax with a melt pool and a wick. c0 wax, c1 the shaded side, c2 the pool and wick.',
  params: { top: 0.84, w: 0.5, drip: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  // A rounded box standing inside the quad: its foot at -0.94, its top at p_top.
  vec2 hb = vec2(p_w, (p_top + 0.94) * 0.5);
  vec2 qb = abs(vec2(uv.x, uv.y - (p_top - 0.94) * 0.5)) - hb + 0.1;
  float d = length(max(qb, 0.0)) + min(max(qb.x, qb.y), 0.0) - 0.1;
  float side = smoothstep(-0.2 * p_w, 0.9 * p_w, uv.x);
  vec3 col = mix(c0, c1, side * 0.9) * 0.82;
  // The melt pool: a flat ellipse at the top, with one drip running down the lit side.
  float pool = length(vec2(uv.x / max(p_w * 0.78, 0.01), (uv.y - p_top + 0.03) / 0.07)) - 1.0;
  col = mix(col, c2, fill(pool * 0.05) * 0.85);
  float dripY = p_top - 0.05 - p_drip;
  vec2 q = vec2(uv.x + p_w * 0.45, uv.y - clamp(uv.y, dripY, p_top - 0.05));
  float drip = length(q) - p_w * 0.16;
  col = mix(col, mix(c2, c0, 0.4), fill(drip) * step(0.01, p_drip));
  // The wick.
  float wick = max(abs(uv.x) - 0.022, max(uv.y - (p_top + 0.13), p_top - 0.02 - uv.y));
  col = mix(col, c2 * 0.35, fill(wick));
  float a = max(fill(d), fill(wick));
  return vec4(inked(col, min(d, wick)), a);
}`,
});
