// Shapes for the hanging cocoons effect: overhead silk canopy & suspension threads, localized cluster halos,
// elongated silk-wrapped cocoons with a breathing pale heart, and matching oval pulse ripples.
import { defineShape } from '../core/define.ts';

/** Overhead canopy silk strand and all hanging suspension threads in one draw item. */
export const canopyThreads = defineShape({
  name: 'nature-hanging-cocoons-canopy-threads',
  about: 'An organic overhead silk canopy strand with swaying vertical suspension threads for up to six cocoons.',
  params: {
    count: 4,
    span: 2.6,
    hang: 1.75,
    podSize: 0.62,
    sway: 0.14,
    seed: 0.3,
    topY: 1.68,
    cy: 0.6,
    halfW: 2.2,
    halfH: 1.4,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 w = uv * vec2(p_halfW, p_halfH) + vec2(0.0, p_cy);
  float uvScale = 1.0 / max(p_halfW, p_halfH);
  float sAng = p_seed * 6.2831853;
  float cHalf = p_span * 0.5 + p_podSize * 0.62;

  // Overhead organic canopy silk strand.
  float cx = clamp(w.x, -cHalf, cHalf);
  float ct = cx / max(cHalf, 0.25);
  float cSway = p_sway * 0.07 * sin(6.2831853 * U) * sin((ct * 0.5 + 0.5) * 3.1415926);
  float canopyY = p_topY - 0.09 * (1.0 - ct * ct) + 0.05 * sin(ct * 3.1 + sAng) + cSway;
  float dCanopy = length(w - vec2(cx, canopyY));

  // Vertical swaying silk suspension threads hanging down to each cocoon's top calyx.
  float dThread = 1e4;
  float threadTint = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < p_count - 0.5) {
      float frac = (p_count <= 1.5) ? 0.5 : fi / (p_count - 1.0);
      float jx = sin(fi * 2.3 + sAng) * 0.5 * (p_span / max(p_count, 2.0)) * 0.24;
      float ax = (frac - 0.5) * p_span + jx;
      float isOdd = mod(fi, 2.0);
      float dropMul = mix(0.64, 1.12, isOdd) + 0.14 * sin(fi * 1.7 + sAng * 1.3);
      float scaleMul = 0.98 + 0.14 * cos(fi * 2.9 + sAng * 0.7);
      float swPh = fract(0.37 * fi + p_seed);
      float atT = ax / max(cHalf, 0.25);
      float topAY = p_topY - 0.09 * (1.0 - atT * atT) + 0.05 * sin(atT * 3.1 + sAng);
      float restY = topAY - p_hang * dropMul;
      float pQuadR = (p_podSize * scaleMul) / 0.56;
      float swAng = 6.2831853 * (U + swPh);
      vec2 top = vec2(ax, topAY);
      vec2 bot = vec2(ax + p_sway * sin(swAng), restY + 0.05 * p_sway * cos(swAng) + pQuadR * 0.58);
      vec2 ab = bot - top;
      float segT = clamp(dot(w - top, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      float dSeg = length(w - (top + ab * segT));
      if (dSeg < dThread) {
        dThread = dSeg;
        threadTint = segT;
      }
    }
  }

  float dCanUv = dCanopy * uvScale;
  float dThrUv = dThread * uvScale;
  float canW = max(0.015, 0.85 * PIXEL);
  float thrW = max(0.011, 0.70 * PIXEL);
  float canA = fillw(dCanUv - canW, 0.045);
  float thrA = fillw(dThrUv - thrW, 0.04);
  float bodyA = max(canA, thrA);
  float dMin = min(dCanUv - canW, dThrUv - thrW);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.28 * halo(max(dMin, 0.0), 0.045);
  float edgeMask = 1.0 - smoothstep(0.92, 0.998, max(abs(uv.x), abs(uv.y)));
  float a = clamp(max(bodyA, haloA) * edgeMask, 0.0, 1.0);

  vec3 canCol = mix(c0, c1, 0.35 + 0.3 * (1.0 - abs(ct)));
  vec3 thrCol = mix(c0, c1, smoothstep(0.35, 1.0, threadTint));
  vec3 col = (canA >= thrA) ? canCol : thrCol;
  return vec4(col, a);
}`,
});

/** Per-pod bioluminescent pale-light halo pools (soft themes) or crisp aura rings (flat themes) in one draw item. */
export const clusterHalo = defineShape({
  name: 'nature-hanging-cocoons-cluster-halo',
  about: 'Pulsing bioluminescent pale-light halos behind up to six hanging cocoons in one draw call.',
  params: {
    count: 4,
    span: 2.6,
    hang: 1.75,
    podSize: 0.62,
    pulses: 2,
    cascade: 0.45,
    sway: 0.14,
    seed: 0.3,
    topY: 1.68,
    cy: 0.0,
    halfW: 3.0,
    halfH: 2.6,
    calm: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float flatStep = step(0.5, S);
  vec2 w = uv * vec2(p_halfW, p_halfH) + vec2(0.0, p_cy);
  float sAng = p_seed * 6.2831853;
  float cHalf = p_span * 0.5 + p_podSize * 0.62;

  float softSum = 0.0;
  vec3 softColSum = vec3(0.0);
  float flatMax = 0.0;
  vec3 flatCol = c1;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < p_count - 0.5) {
      float frac = (p_count <= 1.5) ? 0.5 : fi / (p_count - 1.0);
      float jx = sin(fi * 2.3 + sAng) * 0.5 * (p_span / max(p_count, 2.0)) * 0.24;
      float ax = (frac - 0.5) * p_span + jx;
      float isOdd = mod(fi, 2.0);
      float dropMul = mix(0.64, 1.12, isOdd) + 0.14 * sin(fi * 1.7 + sAng * 1.3);
      float scaleMul = 0.98 + 0.14 * cos(fi * 2.9 + sAng * 0.7);
      float swPh = fract(0.37 * fi + p_seed);
      float atT = ax / max(cHalf, 0.25);
      float topAY = p_topY - 0.09 * (1.0 - atT * atT) + 0.05 * sin(atT * 3.1 + sAng);
      float restY = topAY - p_hang * dropMul;
      float pQuadR = (p_podSize * scaleMul) / 0.56;
      float swAng = 6.2831853 * (U + swPh);
      vec2 podCenter = vec2(ax + p_sway * sin(swAng), restY + 0.05 * p_sway * cos(swAng));

      float ph = fract(U * p_pulses - frac * p_cascade);
      float breath = 0.5 - 0.5 * cos(6.2831853 * ph);
      float pulse = mix(0.08 + 1.18 * breath * breath, 0.35 + 0.45 * breath, p_calm);

      vec2 dp = w - podCenter;
      vec2 rad = vec2(pQuadR * 0.92, pQuadR * 1.24);
      float r = length(dp / max(rad, vec2(0.1)));

      // Soft theme: localized pale glow pool around each pod.
      float g = pow(clamp(1.0 - r, 0.0, 1.0), 2.15) * (0.10 + 0.36 * min(1.0, pulse));
      vec3 podTint = mix(c0, c1, isOdd);
      vec3 gCol = mix(podTint, c2, clamp(1.0 - r * 1.15, 0.0, 1.0) * 0.65);
      softSum += g;
      softColSum += gCol * g;

      // Flat theme: compact crisp pulsing aura ring framing each pod with zero translucent haze.
      float fRad = 0.46 + 0.16 * min(1.0, pulse);
      float fW = max(0.048, 1.1 * PIXEL) * (0.65 + 0.35 * min(1.0, pulse));
      float dRing = abs(r - fRad) - fW * 0.5;
      float fA = fillw(dRing, 0.12) * step(0.32, pulse);
      if (fA > flatMax) {
        flatMax = fA;
        flatCol = mix(c1, c0, isOdd * 0.5);
      }
    }
  }

  float edgeMask = 1.0 - smoothstep(0.86, 0.995, max(abs(uv.x), abs(uv.y)));
  float softA = clamp(softSum, 0.0, 0.72) * edgeMask;
  vec3 softCol = softColSum / max(softSum, 1e-4);
  float a = mix(softA, flatMax * edgeMask, flatStep);
  vec3 col = mix(softCol, flatCol, flatStep);
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/** Hanging silk cocoon pod: c0 translucent silk shell, c1 woven silk bands & calyx ends, c2 pale pulsing heart. */
export const silkCocoon = defineShape({
  name: 'nature-hanging-cocoons-silk-cocoon',
  about: 'An elongated organic silk-wrapped hanging cocoon pod with crisscrossed silk bands and a pulsing pale heart.',
  params: {
    /** Pod half-width in uv units (narrow relative to ry for a clear cocoon/chrysalis silhouette). */
    rx: 0.29,
    /** Pod half-height in uv units. */
    ry: 0.64,
    /** Current bioluminescent pulse intensity 0 (dim rest) .. 1.35 (bright pale swell). */
    pulse: 0.5,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float flatStep = step(0.5, S);
  float rx = max(p_rx, 0.10);
  float ry = max(p_ry, 0.20);
  vec2 p = uv - vec2(0.0, -0.01);

  // Elongated organic cocoon silhouette: tapered silk neck at top, gently swelled mid-belly, pointed teardrop base.
  float ny = clamp(p.y / ry, -1.2, 1.2);
  float taper = 1.0 - 0.21 * ny - 0.20 * ny * ny + 0.048 * sin(ny * 10.5 + PLAY * 6.2831853);
  vec2 ep = vec2(p.x / max(rx * taper, 0.05), p.y / ry);
  float rEll = length(ep);
  float dPod = (rEll - 1.0) * min(rx, ry);

  // Tapered silk suspension calyx where the hanging thread binds into the top of the cocoon.
  vec2 neckP = p - vec2(0.0, ry * 0.92);
  float neckW = mix(rx * 0.38, rx * 0.14, clamp((neckP.y + 0.10) / 0.22, 0.0, 1.0));
  float dCap = max(abs(neckP.x) - neckW, abs(neckP.y) - 0.095) - 0.015;

  // Slender tapered silk tip at the bottom of the cocoon.
  vec2 tipP = p - vec2(0.0, -ry * 0.94);
  float tipW = mix(rx * 0.30, rx * 0.05, clamp((-tipP.y + 0.04) / 0.18, 0.0, 1.0));
  float dTip = max(abs(tipP.x) - tipW, abs(tipP.y) - 0.088) - 0.012;

  float dAll = min(dPod, min(dCap, dTip));

  // Crisscrossed diagonal silk wrap striations across the pod shell, kept bold enough to read at small sizes.
  float wrapA = abs(sin(p.y * 12.2 + p.x * 6.8 + PLAY * 6.2831853));
  float wrapB = abs(sin(p.y * 9.8 - p.x * 6.2 + PLAY * 3.1415926 + 1.2));
  float strandDist = min(wrapA, wrapB) * 0.078;
  float strandW = max(0.025, 0.82 * PIXEL);
  float onStrand = fillw(strandDist - strandW, 0.045) * fillw(dPod, rx * 0.8);

  // Pale bioluminescent pupa/chamber breathing inside the translucent silk casing.
  float pu = clamp(p_pulse, 0.0, 1.4);
  vec2 coreP = (p - vec2(0.0, -ry * 0.05)) / vec2(rx * (0.42 + 0.22 * pu), ry * (0.48 + 0.20 * pu));
  float coreR = length(coreP);
  float heart = mix(clamp(1.0 - smoothstep(0.0, 1.04, coreR), 0.0, 1.0), step(coreR, 0.40 + 0.26 * pu), flatStep);

  // Backlit silk shading: woven c1 bands stay legible even as the c2 pale heart swells inside the c0 silk shell.
  float rim = smoothstep(0.40, 1.0, rEll);
  vec3 shellCol = mix(c0 * (0.68 + 0.34 * pu), c1 * 0.74, rim * 0.64);
  shellCol = mix(shellCol, c1 * 0.64, onStrand * (0.88 - 0.14 * pu));
  shellCol = mix(shellCol, c2, clamp(heart * (0.14 + 0.74 * pu) * (1.0 - 0.08 * S) * (1.0 - 0.28 * onStrand), 0.0, 0.94));

  float onEnds = max(fillw(dCap, 0.06), fillw(dTip, 0.05));
  vec3 col = mix(shellCol, c1 * 0.78, onEnds);

  float bodyA = fill(dAll);
  // Tight pale-light rim bloom in soft themes when pulsing, preserving crisp cocoon silhouette on both dark and light.
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.04 + 0.24 * pu) * halo(max(dPod, 0.0), 0.12 + 0.09 * pu);
  float edgeMask = 1.0 - smoothstep(0.84, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 glowTint = mix(c0, c2, 0.56);
  vec3 outCol = mix(glowTint, inked(col, dAll), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Elongated pale-light pulse wave + compact breathing inner heart matching the cocoon silhouette. */
export const cocoonPulse = defineShape({
  name: 'nature-hanging-cocoons-pulse',
  about: 'An elongated oval pale-light pulse ripple and breathing bioluminescent heart around a hanging cocoon.',
  params: {
    /** Expanding pulse progress 0..1. */
    wave: 0.4,
    /** Current pulse strength 0 (dim) .. 1.35 (peak). */
    swell: 0.7,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float flatStep = step(0.5, S);
  float w = clamp(p_wave, 0.0, 1.0);
  float sw = clamp(p_swell, 0.0, 1.4);
  // Tall narrow cocoon-proportioned oval so adjacent pods radiate cleanly without tangling.
  vec2 oval = vec2(uv.x / 0.50, uv.y / 0.88);
  float r = length(oval);

  // Expanding elongated pale pulse wave radiating cleanly outward from the cocoon.
  float ringR = 0.40 + 0.48 * w;
  float ringEnv = sin(w * 3.1415926);
  float ringW = mix(0.088, 0.028, w) * clamp(sw, 0.0, 1.25) * ringEnv;
  float dRing = abs(r - ringR) - ringW * 0.5;
  float minFlatW = max(0.034, 0.95 * PIXEL);
  float flatRingA = fill(dRing) * step(minFlatW, ringW);
  float softRingA = max(fill(dRing), EDGE * 0.52 * halo(max(dRing, 0.0), 0.11)) * ringEnv * clamp(sw, 0.0, 1.15) * 0.72;
  float ringA = mix(softRingA, flatRingA, flatStep);

  // Compact breathing pale bioluminescent heart (clear glint over silk, vivid core when objects are off).
  float coreR = 0.09 + 0.10 * clamp(sw, 0.0, 1.25);
  float dCore = r - coreR;
  float flatCoreA = fill(dCore) * step(0.30, sw);
  float softCoreA = (0.10 + 0.48 * clamp(sw, 0.0, 1.25)) * halo(max(dCore, 0.0), 0.14 + 0.07 * sw);
  float coreA = mix(softCoreA, flatCoreA, flatStep);

  float edgeMask = 1.0 - smoothstep(0.84, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = clamp(max(ringA, coreA) * edgeMask, 0.0, 1.0);
  vec3 ringCol = mix(c0, c2, 0.35 * w);
  vec3 col = mix(ringCol, c1, clamp(coreA / max(coreA + ringA * 0.85, 1e-4), 0.0, 1.0));
  vec3 finalCol = mix(col, inked(col, min(dRing, dCore)), flatStep * 0.55);
  return vec4(finalCol, a);
}`,
});
