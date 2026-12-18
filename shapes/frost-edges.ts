// Frozen screen shapes (fx.post): cold edge wash, branching feathery ice crystals, travelling frost glint,
// and small melt drips running down the lens when stopped. uv spans -1..1 across the screen.
import { defineShape } from '../core/define.ts';

/**
 * Shared GLSL helper computing a seamless, branching feathery frost crystal field inward from all four corners and
 * edges. Uses continuous unfolded uv for noise so there is never a seam at x = 0 or y = 0.
 */
const FROST_FIELD = `
float frostBranch(vec2 uv, float cov, float grow, float detail, float softMelt, float px) {
  vec2 q = abs(uv);
  vec2 fc = vec2(1.0) - q;
  float hard = step(0.5, px);
  // Corner-weighted inward distance: frost reaches furthest from the four corners and hugs the four edges more lightly.
  float cornerD = length(fc * vec2(ASPECT * 0.72, 1.0));
  float edgeD = min(fc.x * ASPECT * 0.85, fc.y);
  float baseD = min(cornerD * 0.72, edgeD * 1.38 + 0.10);

  // Continuous unfolded noise across the whole screen: all 4 corners are unique with zero seam at x = 0 or y = 0.
  float effDetail = mix(detail, min(detail, 0.88), hard);
  vec2 pUv = uv * vec2(ASPECT, 1.0);
  vec2 nUv = pUv * (2.3 + 1.15 * effDetail) + vec2(PLAY * 7.3, PLAY * 4.1);
  float n1 = fbm(nUv);
  float n2 = vnoise(nUv * 2.6 + vec2(3.7, 5.2));
  float n3 = vnoise(pUv * (9.5 * effDetail) + vec2(PLAY * 11.1, 2.3));
  float fineNoise = mix(n3, n2, hard * 0.75);

  float reach = cov * grow * (0.48 + 0.72 * n1);
  float front = reach - baseD;
  if (front <= -0.14) return 0.0;

  // Per-quadrant angle and length jitter: masked smoothly to zero along x = 0 and y = 0 so there is never a seam,
  // while breaking four-corner symmetry and giving every seed a visibly distinct branching layout.
  float cornerMask = smoothstep(0.0, 0.28, q.x) * smoothstep(0.0, 0.28, q.y);
  vec2 qid = step(vec2(0.0), uv);
  float hA = hash21(qid * 13.7 + vec2(PLAY * 23.1, 1.7));
  float hB = hash21(qid * 19.3 + vec2(PLAY * 31.7, 4.3));
  float hC = hash21(qid * 29.1 + vec2(PLAY * 17.9, 8.9));

  float ang1 = 0.7854 + (hA - 0.5) * 0.32;
  float ang2 = 0.30 + (hB - 0.5) * 0.24;
  float ang3 = 1.27 + (hC - 0.5) * 0.24;
  vec2 dir1 = vec2(cos(ang1), sin(ang1));
  vec2 dir2 = vec2(cos(ang2), sin(ang2));
  vec2 dir3 = vec2(cos(ang3), sin(ang3));

  float freq = mix(6.8 * effDetail, 4.6 * effDetail, hard);
  float featherW = 0.36 + 0.22 * softMelt + 0.16 * hard;

  float a1 = dot(fc, dir1);
  float cr1 = abs(dot(fc, vec2(-dir1.y, dir1.x)) + (n1 - 0.5) * 0.09 * a1);
  float fern1 = (1.0 - smoothstep(0.0, featherW, abs(fract((a1 * 1.24 - cr1 * 0.90) * freq + n2 * 0.52 + hA) - 0.5) * 2.0)) * exp(-cr1 * mix(3.5, 2.8, hard));
  float fine1 = (1.0 - smoothstep(0.0, featherW * 1.05, abs(fract((a1 * 2.15 - cr1 * 1.55) * freq + fineNoise * 0.38) - 0.5) * 2.0)) * exp(-cr1 * 4.6) * (1.0 - hard * 0.65);
  float spine1 = exp(-cr1 * (mix(8.2, 5.8, hard) + 2.6 * effDetail));

  float a2 = dot(fc, dir2);
  float cr2 = abs(dot(fc, vec2(-dir2.y, dir2.x)) + (n2 - 0.5) * 0.08 * a2);
  float fern2 = (1.0 - smoothstep(0.0, featherW, abs(fract((a2 * 1.28 - cr2 * 0.92) * freq + n1 * 0.52 + 0.31 + hB) - 0.5) * 2.0)) * exp(-cr2 * mix(4.3, 3.3, hard));
  float spine2 = exp(-cr2 * (mix(9.0, 6.4, hard) + 2.6 * effDetail));

  float a3 = dot(fc, dir3);
  float cr3 = abs(dot(fc, vec2(-dir3.y, dir3.x)) + (n2 - 0.5) * 0.08 * a3);
  float fern3 = (1.0 - smoothstep(0.0, featherW, abs(fract((a3 * 1.28 - cr3 * 0.92) * freq + n1 * 0.52 + 0.67 + hC) - 0.5) * 2.0)) * exp(-cr3 * mix(4.3, 3.3, hard));
  float spine3 = exp(-cr3 * (mix(9.0, 6.4, hard) + 2.6 * effDetail));

  float b1 = (spine1 * 0.94 + fern1 * 0.76 + fine1 * 0.34) * (0.86 + 0.24 * hA);
  float b2 = (spine2 * 0.84 + fern2 * 0.72) * (0.82 + 0.28 * hB);
  float b3 = (spine3 * 0.84 + fern3 * 0.72) * (0.82 + 0.28 * hC);
  float cornerVeins = max(max(b1, b2), b3) * cornerMask;

  // Continuous unfolded edge rime feathers growing inward along all four borders, carrying the mid-edges seamlessly.
  float topBot = 1.0 - smoothstep(0.0, featherW + 0.08, abs(fract((fc.y * 1.45 - abs(sin(uv.x * 6.8 + n2 * 2.2 + PLAY * 6.283)) * 0.24) * freq) - 0.5) * 2.0);
  float leftRight = 1.0 - smoothstep(0.0, featherW + 0.08, abs(fract((fc.x * 1.45 - abs(sin(uv.y * 6.8 + n2 * 2.2 + PLAY * 6.283)) * 0.24) * freq) - 0.5) * 2.0);
  float edgeVeins = mix(topBot, leftRight, smoothstep(-0.08, 0.08, fc.y - fc.x)) * (0.64 + 0.36 * fineNoise);

  float veins = max(cornerVeins, edgeVeins * 0.80);
  // Lacy translucent crust tucked tight in the outer corners so branching ice needles dominate the silhouette.
  float crust = smoothstep(0.12, 0.40, front) * (0.50 + 0.40 * n2);
  float tips = smoothstep(-0.02, 0.16, front) * clamp(veins * (0.64 + 0.52 * n2), 0.0, 1.0);
  // Keep the screen centre strictly clear even at maximum coverage.
  float clearCenter = smoothstep(0.28, 0.66, length(q * vec2(0.88, 1.0)));
  return clamp(max(crust * mix(0.58, 0.72, hard), tips) * clearCenter, 0.0, 1.0);
}
`;

/** Cold edge wash tint around the four corners and screen borders, leaving the centre clear. */
export const frostTint = defineShape({
  name: 'frost-tint',
  about: 'A cold edge wash tint strongest in the four corners, leaving the screen centre clear.',
  params: { coverage: 0.52, grow: 1, strength: 0.48, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_strength <= 0.002 || p_grow <= 0.002) return vec4(0.0);
  vec2 q = abs(uv);
  float edge = max(q.x, q.y);
  float corner = length(max(q - vec2(0.18), 0.0)) * 0.94;
  float field = mix(edge, corner, 0.58);
  float n = vnoise(uv * vec2(ASPECT, 1.0) * 3.0 + PLAY * 7.1);
  float inner = clamp(1.04 - p_coverage * p_grow * 0.86, 0.36, 1.02);
  float mask = smoothstep(inner, 1.18, field + (n - 0.5) * 0.14);
  mask *= smoothstep(0.30, 0.68, length(q * vec2(0.9, 1.0)));
  if (p_px > 0.5) mask = floor(mask * 4.0 + 0.5) / 4.0;
  vec3 rgb = mix(c0, c1, smoothstep(0.78, 1.2, field));
  return vec4(rgb, mask * p_strength * smoothstep(0.0, 0.12, p_grow));
}`,
});

/** Branching, feathery pale ice crystals creeping inward from all four corners and screen edges. */
export const frostCrystals = defineShape({
  name: 'frost-crystals',
  about: 'Feathery branching ice crystals growing inward from the four screen corners and edges.',
  params: { coverage: 0.52, grow: 1, detail: 1, melt: 0, px: 0 },
  glsl: `${FROST_FIELD}
vec4 shape(vec2 uv) {
  if (p_grow <= 0.002) return vec4(0.0);
  float f = frostBranch(uv, p_coverage, p_grow, p_detail, p_melt, p_px);
  if (f <= 0.01) return vec4(0.0);

  // Snap cleanly in pixel themes and keep crisp stylized two-tone ice fronds in toon.
  float hard = step(0.5, p_px);
  float cov = mix(smoothstep(0.18, 0.82, f), step(0.42, f), hard);
  if (EDGE < 0.1 && hard < 0.5) cov = smoothstep(0.32, 0.52, f);

  // Richer deep corner ice (c2) transitioning into icy crystal body (c0) and pale feathery spines (c1),
  // leaving brightness headroom for the travelling glint.
  vec2 q = abs(uv);
  float deepCorner = smoothstep(0.42, 0.94, max(q.x, q.y)) * (1.0 - smoothstep(0.45, 0.86, f));
  float ridge = mix(smoothstep(0.46, 0.88, f), step(0.64, f), hard);
  if (EDGE < 0.1 && hard < 0.5) ridge = smoothstep(0.48, 0.60, f);
  vec3 body = mix(c0, c2, deepCorner * 0.58);
  vec3 rgb = mix(body, c1, 0.16 + 0.42 * ridge);
  float a = cov * mix(0.80, 0.92, 1.0 - EDGE) * smoothstep(0.0, 0.08, p_grow);
  return vec4(rgb, a);
}`,
});

/** Subtle icy glint travelling smoothly along the frosted crystal spines around the perimeter. */
export const frostGlint = defineShape({
  name: 'frost-glint',
  about: 'A crystalline glint and fine ice-ridge sparkles sweeping smoothly along the frosted edges of the screen.',
  params: { coverage: 0.52, grow: 1, detail: 1, strength: 0.75, sweeps: 1, px: 0 },
  glsl: `${FROST_FIELD}
vec4 shape(vec2 uv) {
  if (p_strength <= 0.002 || p_grow <= 0.002) return vec4(0.0);
  float f = frostBranch(uv, p_coverage, p_grow, p_detail, 0.0, p_px);
  if (f <= 0.22) return vec4(0.0);

  float hard = step(0.5, p_px);
  // Focused specular sheen wave gliding smoothly round the four corners (integer sweeps per period -> seamless).
  float ang = atan(uv.y, uv.x);
  float phase = U * 6.2831853 * p_sweeps + PLAY * 6.2831853;
  float moving = step(0.5, abs(p_sweeps));
  float wave = pow(max(0.0, 0.5 + 0.5 * cos(ang - phase)), 6.0);
  float trail = pow(max(0.0, 0.5 + 0.5 * cos(ang - phase + 0.85)), 12.0) * 0.45;
  float band = mix(0.32, max(wave, trail), moving);

  // Specular highlight locked to the crystal ridges so the glint rides along the branching frost spines.
  vec2 pUv = uv * vec2(ASPECT, 1.0);
  float facet = smoothstep(0.28, 0.84, vnoise(pUv * (16.0 + 8.0 * p_detail) + vec2(PLAY * 13.7, 5.1)));
  float ridge = smoothstep(0.38, 0.84, f);
  float sheen = ridge * band * (0.55 + 0.65 * facet);

  // Eight tiny four-point diamond ice sparkles perched along the frosted rim, waking briefly as the sheen passes.
  float starMax = 0.0;
  float starRad = mix(0.055, 0.085, hard);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float sAng = (fi + 0.35 + 0.30 * hash21(vec2(fi * 3.17, PLAY * 53.0))) * 0.78539816 - 3.14159265;
    float rBias = hash21(vec2(fi * 5.71 + 1.1, PLAY * 29.0));
    vec2 sDir = vec2(cos(sAng), sin(sAng));
    // Place each sparkle near the frosted inner perimeter (especially the four corners).
    float edgeBox = max(abs(sDir.x), abs(sDir.y));
    vec2 rimPt = (sDir / max(0.001, edgeBox)) * mix(0.84, 0.96 - p_coverage * 0.16, rBias);
    float wake = pow(max(0.0, 0.5 + 0.5 * cos(sAng - phase)), 10.0) * moving;
    if (wake > 0.04) {
      vec2 d = (uv - rimPt) * vec2(ASPECT, 1.0);
      float ax = abs(d.x);
      float ay = abs(d.y);
      float r = starRad * (0.72 + 0.45 * wake);
      float cross = exp(-ax * 38.0) * smoothstep(r, 0.0, ay) + exp(-ay * 38.0) * smoothstep(r, 0.0, ax);
      float core = 1.0 - smoothstep(0.0, r * 0.34, length(d));
      starMax = max(starMax, clamp(cross * 0.75 + core, 0.0, 1.0) * wake);
    }
  }
  float starOnIce = starMax * smoothstep(0.24, 0.58, f);

  float shine = clamp(sheen * 0.95 + starOnIce * 1.15, 0.0, 1.0);
  if (hard > 0.5) shine = step(0.26, shine) * 0.92;
  if (shine <= 0.01) return vec4(0.0);

  vec3 rgb = mix(c1, c0, 0.55 + 0.45 * clamp(starOnIce + facet * 0.5, 0.0, 1.0));
  return vec4(rgb, clamp(shine * p_strength * 0.95, 0.0, 0.96) * smoothstep(0.0, 0.15, p_grow));
}`,
});

/** Small melt drips forming along the retreating corner frost and sliding down the glass on stop. */
export const frostDrips = defineShape({
  name: 'frost-drips',
  about: 'Small water droplets beading off the melting frost corners and sliding down the screen edges on stop.',
  params: { coverage: 0.52, strength: 1, grav: 1, wind: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_strength <= 0.002) return vec4(0.0);
  // Fade out completely before U = 0.90 so the last frame in every theme is empty.
  float env = smoothstep(0.0, 0.10, U) * (1.0 - smoothstep(0.70, 0.90, U));
  if (env <= 0.002) return vec4(0.0);

  float hard = step(0.5, p_px);
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float best = 0.0;
  float bestCore = 0.0;
  float dropScale = mix(0.019, 0.026, hard) + 0.011 * clamp(p_strength, 0.0, 2.0);

  // Eight seeded droplets hugging the melting upper-left/upper-right frosted corners and side rims, never a flat line.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r0 = hash21(vec2(fi * 2.17 + 0.5, PLAY * 47.0));
    float r1 = hash21(vec2(fi * 3.41 + 1.3, PLAY * 83.0));
    float r2 = hash21(vec2(fi * 5.29 + 2.7, PLAY * 29.0));
    float side = mod(fi, 2.0) < 0.5 ? -1.0 : 1.0;
    float isSide = step(5.5, fi);
    // Pair index within each upper corner (0, 1, 2): outer corner, mid corner frond, inner frond tip.
    float slot = floor(fi * 0.5);
    float span = clamp(0.32 + p_coverage * 0.34, 0.36, 0.62);
    float cornerFrac = clamp((slot + 0.18 + 0.64 * r0) / 3.0, 0.04, 0.96);
    float xCorner = side * ASPECT * mix(0.95, 0.96 - span, cornerFrac);
    // Follow the diagonal curve of the corner frost so inner drops bead higher near the top edge and outer drops lower.
    float yCorner = mix(0.88 - p_coverage * 0.30, 0.95 - p_coverage * 0.06, cornerFrac) + (r1 - 0.5) * 0.10;
    float xSide = side * ASPECT * mix(0.86, 0.96, r0);
    float ySide = mix(0.14, 0.58, r1);
    float x0 = mix(xCorner, xSide, isSide);
    float y0 = clamp(mix(yCorner, ySide, isSide), -0.7, 0.96);

    float delay = 0.03 + r2 * 0.28;
    float lt = clamp((U - delay) / max(0.05, 0.86 - delay), 0.0, 1.0);
    if (lt > 0.0 && lt < 1.0) {
      float fall = lt * lt * (0.34 + 0.30 * p_coverage) * (0.72 + 0.56 * r0) * clamp(p_grav, -2.0, 2.5);
      float drift = lt * lt * clamp(p_wind, -6.0, 6.0) * 0.04;
      vec2 pos = vec2(x0 + drift, y0 - fall);
      vec2 d = p - pos;
      // Teardrop silhouette: glossy water bead at bottom with a slender tapered wet streak trailing upward.
      float lifeShape = sin(lt * 3.14159265);
      float rBead = dropScale * (0.62 + 0.58 * r1) * pow(max(0.0, lifeShape), 0.72);
      if (hard > 0.5) rBead = max(rBead, PIXEL * 1.15 * step(0.16, lifeShape));
      float bead = 1.0 - smoothstep(rBead * 0.38, max(0.001, rBead), length(vec2(d.x, d.y * 0.78)));
      float tailLen = rBead * (3.2 + 2.4 * lt);
      float tailMask = step(0.0, d.y) * smoothstep(max(0.002, tailLen), 0.0, d.y);
      float tail = tailMask * (1.0 - smoothstep(rBead * 0.10, max(0.001, rBead * 0.38), abs(d.x))) * 0.48;
      float drop = max(bead, tail);
      best = max(best, drop);
      bestCore = max(bestCore, (1.0 - smoothstep(0.0, max(0.001, rBead * 0.48), length(d + vec2(rBead * 0.16, -rBead * 0.16)))) * bead);
    }
  }

  if (hard > 0.5) best = step(0.32, best);
  if (best <= 0.01) return vec4(0.0);
  vec3 rgb = mix(c0, c1, 0.32 + 0.58 * bestCore);
  return vec4(rgb, clamp(best * env * min(1.0, p_strength * 0.82), 0.0, 0.86));
}`,
});
