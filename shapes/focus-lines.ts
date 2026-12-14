// Screen shapes for screen.focus-lines: comic-book concentration wedges, fine accent needles,
// outer serrated framing border, and a broken inner focus ring. All coordinates work in
// round, effect-centred screen space q = (uv - ANCHOR) * vec2(ASPECT, 1.0) where the screen is 2 high.
import { defineShape } from '../core/define.ts';

/**
 * Shared 3-neighbour Euclidean radial wedge evaluator.
 * Evaluates sectors k = -1, 0, 1 around the fragment's angle so jittered or thick wedges never clip at
 * sector walls and never suffer an atan(-PI/+PI) branch-cut discontinuity in derivatives.
 * Returns vec3(signedDist, radialT, localHalfWidth).
 */
const WEDGE_EVAL = `vec3 evalWedges(
  vec2 q, float reach, float lines, float clearR, float prog,
  float baseHalf, float jagged, float stepIdx, float phaseOff, float seedSalt, float minPixHalf
) {
  float n = max(6.0, floor(lines + 0.5));
  float sec = 6.2831853 / n;
  float ang = atan(q.y, q.x + 1e-6);
  float baseRot = PLAY * 6.2831853 + phaseOff * sec;
  float turn = fract((ang - baseRot) / 6.2831853);
  float idx = floor(turn * n);
  float bestD = 1e4;
  float bestT = 0.0;
  float bestW = 0.001;
  float salt = mod(stepIdx * 13.37 + floor(PLAY * 83.0) + seedSalt, 97.0);
  float rStart = mix(reach + 0.14, clearR, prog);
  for (int k = -1; k <= 1; k++) {
    float j = mod(idx + float(k) + n, n);
    float hA = hash21(vec2(j + 1.0, salt));
    float hL = hash21(vec2(j + 37.0, salt + 11.0));
    float hW = hash21(vec2(j + 73.0, salt + 29.0));
    float rayAng = baseRot + (j + 0.5 + (hA - 0.5) * 0.56) * sec;
    vec2 dir = vec2(cos(rayAng), sin(rayAng));
    float along = dot(q, dir);
    float perp = abs(q.x * (-dir.y) + q.y * dir.x);
    float tipSpan = mix(0.06, 0.34, jagged);
    float rTip = max(0.05, rStart + (hL - 0.38) * tipSpan * prog);
    float span = max(reach - rTip, 0.08);
    float rt = clamp((along - rTip) / span, 0.0, 1.0);
    // Dramatic comic line-weight hierarchy: mix of bold hero wedges and sleek mid strokes.
    float wScale = 0.42 + 0.96 * hW * hW;
    float rawHw = baseHalf * wScale * pow(rt, 1.28);
    // In pixel themes, keep active needle tips at least half an art-pixel wide so wedges reach clearR cleanly.
    float hw = max(rawHw, minPixHalf * step(0.06, rt));
    float dSide = perp - hw;
    float dTip = rTip - along;
    float d = max(dSide, dTip);
    if (d < bestD) {
      bestD = d;
      bestT = rt;
      bestW = hw;
    }
  }
  return vec3(bestD, bestT, bestW);
}
`;

/**
 * Main thick-to-thin concentration wedges converging from the screen edges toward the clear circle.
 * c0: primary shaft, c1: secondary outer base, c2: core sharp inner tip.
 */
export const focusWedges = defineShape({
  name: 'focus-wedges',
  about: 'Comic-book tapered wedge lines rushing in from the screen edges to frame a clear circle around the origin.',
  params: {
    lines: 36, clear: 0.42, prog: 1, weight: 1, jagged: 0.42,
    step: 0, pinch: 1, px: 0, solid: 0, units: 4.32, glowAmt: 1, onLight: 0,
  },
  glsl: `${WEDGE_EVAL}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float px = max(PIXEL, 0.7071 * length(fwidth(q)));
  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.72, 2.2) : 1.0;
  float n = max(6.0, floor(p_lines + 0.5));
  float sec = 6.2831853 / n;
  float baseHalf = reach * sec * 0.22 * p_weight * p_pinch * sc;
  if (baseHalf <= 0.0005 || p_prog <= 0.001) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float isSolid = step(0.01, p_solid);
  // In pixel themes, clamp thin needle tips to ~0.52 art-pixel half-width while baseHalf is visible.
  float minPixHalf = hard * 0.52 * px * step(px * 0.45, baseHalf);
  vec3 res = evalWedges(q, reach, p_lines, p_clear, p_prog, baseHalf, p_jagged, p_step, 0.0, 3.0, minPixHalf);
  float d = res.x;
  float rt = res.y;
  float hw = res.z;
  float aa = max(px * 0.85, 0.0014);
  float body = mix(1.0 - smoothstep(-aa, aa, d), step(d, 0.0), hard);
  float softHalo = (1.0 - isSolid) * EDGE * 0.46 * p_glowAmt * halo(max(d, 0.0), 0.016 + 0.02 * EDGE);
  float cov = max(body, softHalo);
  if (cov <= 0.002) return vec4(c0, 0.0);
  // 3-stop shading: hot core tip -> primary shaft -> rich secondary outer root.
  // Over light backdrops, pull the tip blend tighter so needle tips keep crisp contrast.
  float tipEnd = mix(0.32, 0.18, p_onLight);
  vec3 tipToMid = mix(c2, c0, smoothstep(0.0, tipEnd, rt));
  vec3 col = mix(tipToMid, c1, smoothstep(0.34, 0.90, rt));
  // Comic ink outline on thick outer wedge edges in toon themes; tips stay pure vibrant colour.
  float rimW = clamp(hw * 0.26, 0.003, 0.013);
  float inkD = d * (0.035 / rimW);
  vec3 inkedCol = mix(col, inked(col, inkD), smoothstep(0.010, 0.024, hw));
  vec3 finalCol = mix(col, inkedCol, isSolid * (1.0 - hard));
  float alpha = mix(cov, step(0.5, body), hard);
  alpha = mix(alpha, body, isSolid * (1.0 - hard));
  return vec4(finalCol, alpha);
}`,
});

/**
 * Fine, high-contrast razor speed-needles interleaved between the main wedges.
 * c0: accent main body, c1: core bright needle tip, c2: primary far outer root.
 */
export const focusNeedles = defineShape({
  name: 'focus-needles',
  about: 'Fine razor accent needles interleaved between the main focus wedges, stabbing slightly closer to the subject.',
  params: {
    lines: 22, clear: 0.37, prog: 1, weight: 1, jagged: 0.48,
    step: 0, pinch: 1, px: 0, solid: 0, units: 4.32, glowAmt: 1, onLight: 0,
  },
  glsl: `${WEDGE_EVAL}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float px = max(PIXEL, 0.7071 * length(fwidth(q)));
  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.72, 2.2) : 1.0;
  float n = max(6.0, floor(p_lines + 0.5));
  float sec = 6.2831853 / n;
  float baseHalf = reach * sec * 0.135 * p_weight * p_pinch * sc;
  if (baseHalf <= 0.0005 || p_prog <= 0.001) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float isSolid = step(0.01, p_solid);
  float minPixHalf = hard * 0.50 * px * step(px * 0.38, baseHalf);
  vec3 res = evalWedges(q, reach, p_lines, p_clear, p_prog, baseHalf, p_jagged, p_step, 0.5, 41.0, minPixHalf);
  float d = res.x;
  float rt = res.y;
  float aa = max(px * 0.85, 0.0012);
  float body = mix(1.0 - smoothstep(-aa, aa, d), step(d, 0.0), hard);
  float softHalo = (1.0 - isSolid) * EDGE * 0.52 * p_glowAmt * halo(max(d, 0.0), 0.013 + 0.018 * EDGE);
  float cov = max(body, softHalo);
  if (cov <= 0.002) return vec4(c0, 0.0);
  // Predominantly vibrant accent (c0) with hot core tip (c1) and subtle primary root (c2).
  float tipEnd = mix(0.24, 0.12, p_onLight);
  vec3 tipToMid = mix(c1, c0, smoothstep(0.0, tipEnd, rt));
  vec3 col = mix(tipToMid, c2, smoothstep(0.68, 1.0, rt) * 0.30);
  float alpha = mix(cov, step(0.5, body), hard);
  alpha = mix(alpha, body, isSolid * (1.0 - hard));
  return vec4(col, alpha);
}`,
});

/**
 * Outer dramatic comic border framing the screen corners and edges behind the wedges.
 * Soft themes get a sleek radial corner vignette with serrated comic edge teeth; flat themes get
 * 100% solid serrated comic teeth and perimeter rim so there is zero semi-transparent ghosting.
 * c0: secondary outer frame, c1: primary inner rim stripe, c2: accent corner notches.
 */
export const focusBorder = defineShape({
  name: 'focus-border',
  about: 'Outer serrated comic perimeter border and corner framing around the edges of the screen.',
  params: {
    teeth: 28, prog: 1, strength: 1, step: 0, px: 0, solid: 0, units: 4.32,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float px = max(PIXEL, 0.7071 * length(fwidth(q)));
  if (p_prog <= 0.001 || p_strength <= 0.001) return vec4(c0, 0.0);
  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.72, 2.0) : 1.0;
  float n = max(8.0, floor(p_teeth + 0.5));
  float ang = atan(q.y, q.x + 1e-6);
  float turn = fract(ang / 6.2831853 + PLAY + p_step * 0.037);
  float cell = floor(turn * n);
  float f = abs(fract(turn * n) - 0.5) * 2.0;
  float h = hash21(vec2(cell + 5.0, mod(p_step * 7.0 + floor(PLAY * 61.0), 79.0)));
  float depth = (0.10 + 0.095 * p_strength) * sc * p_prog;
  // Crisp triangular comic spikes pointing inward from the corners (no rounded petal arches at high border strength).
  float tooth = (0.35 + 0.65 * h) * max(0.0, 1.0 - pow(f, 0.72)) * depth * 0.95;
  float edgeR = reach - depth * 0.42 - tooth;
  float d = edgeR - r;
  float hard = step(0.5, p_px);
  float isSolid = step(0.01, p_solid);
  float aa = max(px * 0.9, 0.002);
  float teethCov = mix(1.0 - smoothstep(-aa, aa, d), step(d, 0.0), hard);
  // Soft themes also get a subtle deep corner vignette behind the teeth; flat themes stay 100% crisp solid.
  float vig = (1.0 - isSolid) * smoothstep(reach * 0.54, reach * 1.02, r) * 0.36 * p_prog * min(1.35, p_strength);
  float cov = max(teethCov, vig);
  if (cov <= 0.002) return vec4(c0, 0.0);
  float rimBand = 1.0 - smoothstep(0.0, 0.042 * sc, abs(d));
  float accentTick = step(0.65, h) * (1.0 - smoothstep(0.0, 0.08 * sc, max(-d, 0.0)));
  vec3 col = mix(c0, c1, rimBand * 0.85);
  col = mix(col, c2, accentTick * 0.72 * teethCov);
  vec3 inkedCol = inked(col, d * 1.3);
  vec3 finalCol = mix(col, inkedCol, isSolid * (1.0 - hard));
  float alpha = mix(cov, step(0.5, teethCov), hard);
  alpha = mix(alpha, teethCov, isSolid * (1.0 - hard));
  return vec4(finalCol, alpha);
}`,
});

/**
 * Taut broken comic-book focus ring hugging the clear circle boundary around the subject.
 * c0: accent arc body, c1: core bright inner edge, c2: primary outer accent ticks.
 */
export const focusRing = defineShape({
  name: 'focus-ring',
  about: 'A broken comic-book focus ring of crisp radial arc dashes framing the clear circle around the subject.',
  params: {
    radius: 0.42, width: 0.024, dashes: 10, duty: 0.58, step: 0, px: 0, solid: 0, units: 4.32, glowAmt: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  float px = max(PIXEL, 0.7071 * length(fwidth(q)));
  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.72, 2.2) : 1.0;
  float hw = p_width * 0.5 * sc;
  if (hw <= 0.0005 || p_radius <= 0.02) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float isSolid = step(0.01, p_solid);
  // Drop cleanly once width tapers near zero; in pixel themes keep active dashes at least ~0.78 art-pixels half-width.
  if (isSolid > 0.5 && p_width < 0.005) return vec4(c0, 0.0);
  if (isSolid > 0.5 && hard < 0.5 && hw < px * 0.95) return vec4(c0, 0.0);
  hw = mix(hw, max(hw, px * 0.78), hard);
  float n = max(4.0, floor(p_dashes + 0.5));
  float ang = atan(q.y, q.x + 1e-6);
  float spin = PLAY * 6.2831853 + p_step * 0.24;
  float turn = fract((ang - spin) / 6.2831853);
  float idx = floor(turn * n);
  float h = hash21(vec2(idx + 17.0, mod(p_step * 5.0 + floor(PLAY * 53.0), 67.0)));
  float local = abs(fract(turn * n) - 0.5) * 2.0;
  float dashHalf = clamp(p_duty * (0.65 + 0.55 * h), 0.20, 0.88);
  // Convert angular dash distance into Euclidean units along the ring circumference for uniform anti-aliasing.
  float arcLen = (local - dashHalf) * (3.14159265 * p_radius / n);
  float radD = abs(r - p_radius) - hw;
  float d = max(radD, arcLen);
  float aa = max(px * 0.85, 0.0012);
  float body = mix(1.0 - smoothstep(-aa, aa, d), step(d, 0.0), hard);
  float softHalo = (1.0 - isSolid) * EDGE * 0.55 * p_glowAmt * halo(max(d, 0.0), hw * 2.4 + 0.016);
  float cov = max(body, softHalo);
  if (cov <= 0.002) return vec4(c0, 0.0);
  float inner = clamp(0.5 - (r - p_radius) / max(hw * 2.0, 0.002), 0.0, 1.0);
  vec3 col = mix(c0, c1, smoothstep(0.52, 0.96, inner) * 0.62);
  col = mix(col, c2, step(0.62, h) * 0.52);
  float ringInkW = clamp(hw * 0.28, 0.0025, 0.008);
  vec3 inkedCol = mix(col, inked(col, d * (0.035 / ringInkW)), smoothstep(0.008, 0.015, hw));
  vec3 finalCol = mix(col, inkedCol, isSolid * (1.0 - hard));
  float alpha = mix(cov, step(0.5, body), hard);
  alpha = mix(alpha, body, isSolid * (1.0 - hard));
  return vec4(finalCol, alpha);
}`,
});
