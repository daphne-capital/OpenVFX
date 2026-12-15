// Shapes for a hologram teacup pinned on a real table: the cup itself, the tea in it, the tracking marks round its
// base, a window's light sliding over the wood and the cup's long shadow that slips off the far edge.
//
// The table is a box in the ground shapes' own coordinates (uv, -1..1): x from -tx to tx, y from -ny (near) to fy
// (far). Light and shadow are cut off at its edges, so they are drawn only where there is wood to fall on.
// Every animated term reads U and repeats a whole number of times per layer period, never T or SEED, so a looping
// layer shows no jump at its seam.
import { defineShape } from '../core/define.ts';

const ELL = `float ell(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
`;
const TABLE = `
float tableD(vec2 p) {
  vec2 b0 = vec2(-p_tx, -p_ny);
  vec2 b1 = vec2(p_tx, p_fy);
  vec2 c = (b0 + b1) * 0.5;
  vec2 h = (b1 - b0) * 0.5 - 0.06;
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06;
}
${ELL}`;

/** The hologram teacup, upright: saucer, foot, bowl, rim and handle, with scanlines and a slice that glitches. */
export const holoCup = defineShape({
  name: 'holo-cup',
  about:
    'A hologram teacup seen a little from above: c0 body, c1 bright edge and rim, c2 scanlines and inner wall. The ' +
    'saucer sits at uv y -0.72, so place the quad half a cup higher than its base.',
  params: {
    /** 0..1: how much of the cup has been drawn, bottom up, with a bright scan line at the cut. 1 is all of it. */
    reveal: 1,
    /** Scanlines across the cup, as a count over its height. */
    scan: 14,
    /** Flicker and the slice that slides sideways, 0..1. */
    flick: 0.5,
    /** 1 draws with no see-through paint, for flat styles. */
    solid: 0,
  },
  glsl: `${ELL}
vec4 shape(vec2 uv) {
  uv *= 1.3;
  float pass = floor(U * 3.0);
  float yb = fract(U * 3.0) * 2.4 - 1.2;
  float slice = step(abs(uv.y - yb), 0.05) * p_flick;
  uv.x += slice * 0.07 * (mod(pass, 2.0) * 2.0 - 1.0);

  float sauc = ell(uv - vec2(0.0, -0.72), vec2(0.84, 0.14));
  float foot = length(max(abs(uv - vec2(0.0, -0.62)) - vec2(0.2, 0.05), 0.0)) - 0.02;
  float t = clamp((0.38 - uv.y) / 0.94, 0.0, 1.0);
  float hw = 0.62 * sqrt(max(1.0 - pow(t, 2.2), 0.0));
  float bowl = max((abs(uv.x) - hw) * 0.85, max(uv.y - 0.38, -0.56 - uv.y));
  float rimE = ell(uv - vec2(0.0, 0.38), vec2(0.63, 0.11));
  float hd = abs(length(uv - vec2(0.74, 0.12)) - 0.2) - 0.04;
  float handle = max(hd, 0.56 - uv.x);
  float d = min(min(bowl, rimE), min(min(sauc, foot), handle));

  float cutY = mix(-0.95, 0.52, clamp(p_reveal, 0.0, 1.0));
  float building = step(p_reveal, 0.999);
  d = max(d, mix(-1.0, uv.y - cutY, building));
  float band = building * (1.0 - smoothstep(0.0, 0.08, abs(uv.y - cutY)));

  float lines = p_scan * mix(1.0, 0.42, p_solid);
  float s = 0.5 + 0.5 * sin((uv.y * lines * 0.5 - U * 3.0) * 6.2831853);
  float stripe = mix(smoothstep(0.35, 0.65, s), step(0.5, s), p_solid);
  vec3 col = mix(c0, c2, stripe * mix(0.65, 1.0, p_solid));
  col = mix(col, c1, (1.0 - smoothstep(0.0, 0.16, -d)) * 0.85);
  col = mix(col, c2 * 0.6, fillw(rimE, 0.3) * 0.7);
  col = mix(col, c1, stroke(rimE, 0.02));
  col = mix(col, c1, band);

  float bright = 1.0 - (1.0 - p_solid) * p_flick * 0.2 * (0.5 + 0.5 * sin(U * 6.2831853 * 7.0));
  float body = fillw(d, 0.3) * mix((0.62 + 0.3 * (1.0 - stripe)) * bright, 1.0, p_solid);
  float glowA = EDGE * 0.32 * halo(max(d, 0.0), 0.22);
  return vec4(inked(col, d), max(body, glowA));
}`,
});

/** The tea: an oval surface with a ripple that widens and a glint, drawn over the cup's rim. */
export const holoTea = defineShape({
  name: 'holo-tea',
  about: 'The surface of the tea in a cup of the same quad: c0 the tea, c1 the ripple and glint.',
  params: {
    /** Ripples per period, a whole number. */
    ripples: 3,
    /** 1 for flat styles. */
    solid: 0,
  },
  glsl: `${ELL}
vec4 shape(vec2 uv) {
  uv *= 1.3;
  vec2 q = uv - vec2(0.0, 0.35);
  vec2 r = vec2(0.5, 0.075);
  float d = ell(q, r);
  float rr = fract(U * floor(p_ripples + 0.5));
  float dr = (length(q / r) - rr * 0.95) * r.y;
  float ripple = stroke(dr, 0.012) * (1.0 - rr) * step(d, 0.0);
  float glint = fillw(ell(q - vec2(-0.2, 0.015), vec2(0.12, 0.025)), 0.2);
  vec3 col = mix(c0, c1, max(ripple, glint * 0.9));
  float a = fillw(d, 0.3) * mix(0.85, 1.0, p_solid);
  return vec4(inked(col, d), a);
}`,
});

/** Tracking marks on the table: a turning dashed ring round the cup, corner brackets and a dashed far edge. */
export const tableAnchor = defineShape({
  name: 'table-anchor',
  about:
    'What an AR view draws on a table it has found: c0 the dashed ring round the pinned object, c1 the corner ' +
    'brackets and far edge, c2 a faint inner ring. Ground shape; the table box is tx, ny, fy in uv.',
  params: {
    /** Radius of the ring round the object, in uv. */
    ring: 0.3,
    /** Turns of the dashes per period, a whole number. */
    turns: 1,
    tx: 0.9,
    ny: 0.7,
    fy: 0.55,
    /** 0..1: how much of the marks show. */
    amt: 1,
    solid: 0,
  },
  glsl: `${TABLE}
vec4 shape(vec2 uv) {
  float fade = mix(p_amt, smoothstep(0.0, 0.3, p_amt), p_solid);
  float w = max(0.012, 1.0 * PIXEL) * mix(1.0, p_amt, p_solid);
  float rad = length(uv);
  float ang = atan(uv.y, uv.x) / 6.2831853 + U * floor(p_turns + 0.5);
  float dash = step(0.5, fract(ang * 14.0));
  float dRing = abs(rad - p_ring) - w * 1.2;
  float inner = abs(rad - p_ring * 0.72) - w * 0.7;
  // Corner brackets.
  vec2 b0 = vec2(-p_tx, -p_ny);
  vec2 b1 = vec2(p_tx, p_fy);
  vec2 q = abs(uv - (b0 + b1) * 0.5) - ((b1 - b0) * 0.5 - 0.06);
  float dt = tableD(uv);
  float brackets = max(abs(dt) - w, max(-q.x, -q.y) - 0.2);
  // Far edge: a dashed line along the table's back.
  float farDash = step(0.5, fract(uv.x * 9.0));
  float farLine = max(abs(uv.y - p_fy) - w * 0.7, abs(uv.x) - p_tx + 0.1);
  float aRing = fill(dRing) * dash * fade;
  float aIn = fill(inner) * 0.55 * fade;
  float aBr = max(fill(brackets), fill(farLine) * farDash) * fade;
  vec3 col = c0;
  float a = max(aRing, aIn);
  col = mix(col, c2, step(aRing, aIn) * step(0.001, aIn));
  col = mix(col, c1, step(a, aBr) * step(0.001, aBr));
  a = max(a, aBr);
  return vec4(col, a);
}`,
});

/** The sliding window light: four panes with grain streaks across them, cut off at the table's edges. */
export const windowLight = defineShape({
  name: 'window-light',
  about:
    'A window\'s light lying on a table, ground shape: c0 the light, c1 the grain streaks of the wood showing in it, ' +
    'c2 its soft edge. The patch is four panes centred at (cx, 0), leaning by `lean`, cut off at the table box.',
  params: {
    cx: 0,
    lean: 0.4,
    hw: 0.42,
    hh: 0.34,
    /** Gap between panes, in uv. */
    gap: 0.04,
    /** Strength of the grain streaks, 0..1.5. */
    grain: 1,
    tx: 0.9,
    ny: 0.7,
    fy: 0.55,
    /** 0..1: how much light. Flat styles shrink the patch instead of fading it. */
    amt: 1,
    solid: 0,
  },
  glsl: `${TABLE}
vec4 shape(vec2 uv) {
  float shrink = (1.0 - p_amt) * p_solid;
  vec2 p = vec2(uv.x - p_lean * uv.y - p_cx, uv.y);
  vec2 q = abs(p) - vec2(p_hw, p_hh) * 0.5;
  vec2 hs = vec2(p_hw, p_hh) * 0.5 - p_gap;
  vec2 e = abs(q) - hs;
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
  d += shrink * 0.4;
  float dt = tableD(uv);
  // Grain: streaks along x, wavering with a slow noise, laid over the light.
  float gy = uv.y * 16.0 + 1.6 * vnoise(vec2(uv.x * 2.2, uv.y * 5.0));
  float gd = (abs(fract(gy) - 0.5) - 0.16 * min(p_grain, 1.5) * (0.3 + vnoise(vec2(uv.x * 3.0, floor(gy) * 1.7)))) / 16.0;
  float streak = fillw(gd, 0.04) * step(d, 0.0) * min(p_grain, 1.0);
  float lit = max(fillw(d, 0.25), EDGE * 0.35 * halo(max(d, 0.0), 0.16));
  float a = lit * fillw(dt, 0.25) * mix(0.5 * p_amt, 1.0, p_solid);
  vec3 col = mix(c0, c1, streak * 0.8);
  col = mix(col, c2, (1.0 - smoothstep(0.0, 0.1, -d)) * 0.35 * step(d, 0.0));
  return vec4(col, a);
}`,
});

/** The cup's shadow: a stretched cup silhouette along the light, with the wood grain showing through. */
export const cupShadow = defineShape({
  name: 'cup-shadow',
  about:
    'The cup\'s shadow on the table, ground shape: c0 the shadow (darkened inside), c1 grain streaks of the wood, c2 ' +
    'a thin edge line. It starts at the origin, points along `ang` (radians from +x), is `len` long in uv and is cut ' +
    'off at the table box, so it slips off the far edge.',
  params: {
    ang: 1.08,
    len: 0.8,
    /** Radius of the cup's foot print, in uv. */
    rb: 0.16,
    /** Strength of the grain streaks, 0..1.5. */
    grain: 1,
    tx: 0.9,
    ny: 0.7,
    fy: 0.55,
    /** 0..1: how dark. Flat styles shrink the shadow instead of fading it. */
    amt: 1,
    solid: 0,
  },
  glsl: `${TABLE}
vec4 shape(vec2 uv) {
  vec2 dir = vec2(cos(p_ang), sin(p_ang));
  vec2 perp = vec2(-dir.y, dir.x);
  float L = max(p_len, 0.05);
  float h = clamp(dot(uv, dir) / L, 0.0, 1.0);
  vec2 q = uv - dir * h * L;
  float prof = 0.55 + 0.75 * smoothstep(0.0, 0.35, h) - 0.25 * smoothstep(0.6, 1.0, h);
  float r = p_rb * prof * mix(1.0, 0.38, h);
  float d = length(q) - r;
  d = min(d, length(uv) - p_rb * 0.85);
  d = min(d, length(uv - (dir * L * 0.45 + perp * r * 1.15)) - r * 0.4);
  d += (1.0 - p_amt) * p_solid * p_rb * 1.3;
  float dt = tableD(uv);
  d = max(d, dt);
  float gy = uv.y * 16.0 + 1.6 * vnoise(vec2(uv.x * 2.2, uv.y * 5.0));
  float gd = (abs(fract(gy) - 0.5) - 0.16 * min(p_grain, 1.5) * (0.3 + vnoise(vec2(uv.x * 3.0, floor(gy) * 1.7)))) / 16.0;
  float streak = fillw(gd, 0.04) * min(p_grain, 1.0);
  float edge = stroke(d + 0.012, 0.012);
  vec3 col = mix(c0 * 0.4, c1, streak * 0.55);
  col = mix(col, c2, edge * 0.8);
  float a = fillw(d, 0.25) * mix(0.72 * p_amt * mix(1.0, 0.55, h), 1.0, p_solid);
  return vec4(col, a);
}`,
});
