// A stair of stone steps with ferns on it: `fernStairs` is the stone (treads in the sun, striped shadows from the
// fronds above, dark damp under them) and `fernFronds` is the ferns, each one a curled fiddlehead that unrolls into
// a long frond, holds, then draws back in. Both read the same layout and the same clock (U, a loop's period), so a
// frond's shadow and its damp patch keep time with it.
//
// Fronds start in turn, one for each step, `steps` of them in one period. A frond's life, as a share of the period
// from its own start, is: it appears, unrolls over `unfurl`, holds, and draws in again from 0.82 to 0.98. At 0 and 1
// it has no length, so the loop has no seam.
import { defineShape } from '../core/define.ts';

/** GLSL shared by both shapes: how far along its life frond k is (0 not there, 1 fully out). */
const LIFE = `
float fernLife(float k) {
  float ph = fract(U - k / p_steps);
  return smoothstep(0.0, 0.06, ph) * (1.0 - smoothstep(0.82, 0.98, ph));
}
float fernPhase(float k) { return fract(U - k / p_steps); }
`;

const LAYOUT = {
  /** Steps on the stair, up to 6. */
  steps: 4,
  /** Left edge and base height of the stair, and the width and height of one step, in quad half-sizes. */
  x0: -0.7, y0: -0.4, run: 0.35, rise: 0.17,
  /** Share of the period a frond takes to unroll. */
  unfurl: 0.35,
};

export const fernStairs = defineShape({
  name: 'fern-stairs',
  about:
    'A stair of stone steps climbing to the right: c0 the stone, c1 the sunlit tread. Striped shadows lie on a tread ' +
    'while its frond is out, and the stone below goes dark and damp. steps is how many; x0, y0, run and rise place it.',
  params: {
    ...LAYOUT,
    /** Thickness of the sunlit tread strip, in quad half-sizes. */
    tread: 0.06,
    /** How many stripes of shadow lie across one step. */
    stripes: 2,
    /** Slant of the stripes (the sun's angle), as a shear. */
    sun: 0.5,
    /** Strength of the stripes, 0 to 1. */
    shadow: 0.6,
    /** Strength of the damp dark patch, 0 to 1. */
    damp: 0.7,
    /** The stone's lowest edge. */
    ybot: -0.7,
    /** Size of the stair as a whole, 0 to 1 (a release shrinks it). */
    grow: 1,
  },
  glsl: `${LIFE}
vec4 shape(vec2 uv) {
  float fi = floor((uv.x - p_x0) / p_run);
  if (fi < 0.0 || fi >= p_steps) return vec4(0.0);
  float top = p_y0 + fi * p_rise;
  float left = p_x0 + fi * p_run;
  float lx = uv.x - left;
  float d = max(max(uv.y - top, p_ybot - uv.y), abs(lx - p_run * 0.5) - p_run * 0.5);
  float life = fernLife(fi);
  // The sunlit strip along the top of the step, with the frond's striped shadow lying across it.
  float depth = top - uv.y;
  vec3 col = c0;
  if (depth < p_tread) {
    float sx = (lx + depth * p_sun * 8.0) / p_run * p_stripes;
    float stripe = step(0.5, fract(sx));
    float reach = smoothstep(0.0, 0.5, life);
    col = c1 * (1.0 - 0.55 * p_shadow * stripe * reach);
  } else {
    // Damp: the stone goes dark round the foot of its frond, more as the frond grows.
    vec2 foot = vec2(left + 0.12 * p_run, top);
    float wet = smoothstep(p_run * 1.1, 0.0, length(uv - foot)) * life;
    col = c0 * 0.8 * (1.0 - 0.6 * p_damp * wet);
  }
  float inkD = d * max(1.0, 0.1 / p_run);
  return vec4(inked(col, inkD), fillw(d, p_run * 0.5) * step(0.001, p_grow));
}`,
});

export const fernFronds = defineShape({
  name: 'fern-fronds',
  about:
    'Ferns on the steps of a fern-stairs shape: c0 the blade, c1 its fresh pale tip, c2 the older blade. Each frond ' +
    'starts as a tight curl and unrolls; len is its length, curve how far it still bends when open, lean the ' +
    'angle it leaves the step at, width and leaves the blade and its notches.',
  params: {
    ...LAYOUT,
    len: 0.5,
    /** Bend of an open frond, radians. */
    curve: 1.1,
    /** Angle a frond leaves its step at, radians from the stair's horizontal. */
    lean: 1.15,
    /** Half-width of the blade. */
    width: 0.07,
    /** Notches along the blade. */
    leaves: 7,
    /** How much of its length every frond has, 0 to 1 (a release draws them in). */
    grow: 1,
  },
  glsl: `${LIFE}
vec4 shape(vec2 uv) {
  float best = 1e3;
  vec3 col = c0;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float on = step(k + 0.5, p_steps);
    float ph = fernPhase(k);
    float e = smoothstep(0.0, max(p_unfurl, 0.05), ph);
    float len = p_len * p_grow * mix(0.35, 1.0, e) * fernLife(k) * on;
    if (len > 0.01) {
      float turn = mix(5.0, p_curve, e);
      float rc = len / turn;
      float a0 = p_lean + (hash21(vec2(k, 3.0)) - 0.5) * 0.3;
      vec2 base = vec2(p_x0 + k * p_run + 0.12 * p_run, p_y0 + k * p_rise);
      vec2 q = rot2(a0) * (uv - base);
      vec2 rel = q - vec2(0.0, -rc);
      float phi = atan(rel.x, rel.y);
      if (phi < -0.4) phi += 6.2831853;
      float s = phi * rc;
      float t = clamp(s / len, 0.0, 1.0);
      float notch = 0.6 + 0.4 * abs(sin(t * p_leaves * 3.14159));
      float w = p_width * smoothstep(0.0, 0.1, t) * (1.0 - 0.85 * t) * notch * min(1.0, len / (p_len * 0.5));
      float dAcross = abs(length(rel) - rc) - w;
      float dCap = max(-s, s - len);
      float d = max(dAcross, dCap);
      if (d < best) {
        best = d;
        col = mix(c0, c1, smoothstep(0.55, 1.0, t) * (1.0 - e * 0.4));
        col = mix(col, c2, smoothstep(0.45, 0.8, ph));
      }
    }
  }
  if (best > 100.0) return vec4(0.0);
  float inkD = best * max(1.0, 0.1 / p_width);
  return vec4(inked(col, inkD), fillw(best, p_width));
}`,
});
