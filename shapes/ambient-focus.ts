// A focus frame: a rounded box (the focused control) with a band drawn round it, a halo that can darken what lies
// behind the band, and a glint that runs round it. Distances are in effect units, so a thin line keeps its weight at
// any quad size. The quad must be square (pass one size, not a pair).
import { defineShape } from '../core/define.ts';

export const focusFrame = defineShape({
  name: 'focus-frame',
  about:
    'A band round a rounded box: c0 the band, c1 its hot centre line and glint, c2 its outer edge. hw and hh are the ' +
    'box half-sizes in units, off how far the band centre lies outside the box edge, width the band in units.',
  params: {
    /** Box half-width and half-height, units. */
    hw: 1,
    hh: 0.45,
    /** Corner radius, units. */
    r: 0.3,
    /** Distance of the band centre from the box edge, units (negative is inside the box). */
    off: 0.2,
    /** Band width, units. 0 draws no band. */
    width: 0.15,
    /** Light round the band on soft themes, units; 0 for none. */
    soft: 0.3,
    /** Strength of the hot line down the band's centre, 0..1. */
    hot: 0.5,
    /** Strength of the glint that runs round the band, 0..1. */
    glint: 0,
    /** Turns of the glint's position, 0..1 over a period. */
    turn: 0,
    /** Above 0 the shape is a dim plate instead of a band: coverage fades from the box edge outward over this many units. */
    plate: 0,
    /** How far c0 is darkened toward black, 0..1: a dark halo that still follows a recolour. */
    shade: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float Q = SIZE.x;
  vec2 q = uv * Q;
  vec2 hb = vec2(p_hw, p_hh);
  float rr = min(p_r, min(hb.x, hb.y));
  vec2 k = abs(q) - hb + rr;
  float db = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - rr;   // signed distance to the box, units
  float dc = (db - p_off) / Q;                                      // to the band's centre line, uv units
  float w = p_width * 0.5 / Q;
  if (p_plate > 0.0) {
    float x = clamp(1.0 - max(db, 0.0) / p_plate, 0.0, 1.0);
    // outside the box: strongest next to the band, fading out; flat themes cut it hard
    float cut = EDGE < 0.2 ? step(0.18, x) : x * x * (3.0 - 2.0 * x);
    float hole = smoothstep(0.0, 0.14, db);   // nothing over the box itself
    return vec4(c0 * (1.0 - p_shade), cut * hole * step(0.0, p_plate));
  }
  float line = stroke(dc, w) * step(1e-4, p_width);
  float glowA = EDGE * 0.6 * halo(max(abs(dc) - w, 0.0), max(p_soft, 1e-3) / Q) * step(1e-3, p_soft) * step(1e-4, p_width);
  float centre = 1.0 - smoothstep(0.0, max(w, 1e-4), abs(dc));
  float ang = atan(q.y, q.x);
  float g = pow(max(0.0, cos(ang - 6.2831853 * p_turn)), 10.0) * p_glint;
  vec3 col = mix(c0, c1, clamp(centre * p_hot + g, 0.0, 1.0));
  col = mix(col, c2, smoothstep(-0.2 * w, -w, dc) * 0.8);
  col *= 1.0 - p_shade;
  float a = max(line, glowA);
  float inkD = (abs(dc) - w) * max(1.0, 0.22 / max(w * 2.0, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
