// Custom shapes for debuff.cracked-mirror-echo-hex: ornate cracked silver hand mirror and suspended mirror shards ring.
import { defineShape } from '../core/define.ts';

/**
 * Ornate oval antique hand mirror with scalloped frame, flared handle & pommel loop, crazed with radial spider-cracks
 * that glow along every broken edge and inner bevel.
 * c0 = reflective silvered glass (primary), c1 = ornate frame & handle (secondary), c2 = eerie crack & bevel glow (accent).
 */
export const crackedHandMirror = defineShape({
  name: 'cracked-hand-mirror',
  about:
    'An ornate oval antique hand mirror crazed with branching glowing cracks, shifted reflective glass facets, and a luminous inner bevel.',
  params: {
    /** Number of major radial spider-web cracks (3..8). */
    cracks: 5,
    /** Strength and width of the eerie glow along cracks and bevel rim (0.3..1.8). */
    edgeGlow: 1,
    /** Breathing curse-light phase in radians (0..TAU). */
    phase: 0,
    /** 0 = solid primary mirror, 1 = slightly thinner spectral lagging echo mirror. */
    ghost: 0,
    /** Soft outer glow on soft themes (0..1). */
    bloom: 0.85,
  },
  glsl: `float sdCapsM(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sminM(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
  return min(a, b) - h * h * k * 0.25;
}

vec4 shape(vec2 uv) {
  float nCracks = clamp(floor(p_cracks + 0.5), 3.0, 8.0);
  float eG = clamp(p_edgeGlow, 0.25, 1.85);
  float isGhost = step(0.5, p_ghost);

  // Subtle tilt so the hand mirror feels poised and alive in the air.
  float tilt = isGhost > 0.5 ? -0.14 : 0.08;
  float cs = cos(tilt);
  float sn = sin(tilt);
  vec2 p = vec2(cs * uv.x - sn * uv.y, sn * uv.x + cs * uv.y);

  // Oval antique mirror head centred at (0, 0.16) + top crest finial + tapered handle & pommel ring below.
  vec2 headP = p - vec2(0.0, 0.17);
  float elOuter = length(vec2(headP.x / 0.48, headP.y / 0.56)) - 1.0;
  float dHead = elOuter * 0.46;
  float elInner = length(vec2(headP.x / 0.37, headP.y / 0.45)) - 1.0;
  float dGlass = elInner * 0.38;

  // Decorative crest finial at top of mirror frame.
  float dCrest = length(headP - vec2(0.0, 0.58)) - 0.095;
  // Flared collar, slim handle, and antique pommel loop below the oval.
  float dCollar = sdCapsM(p, vec2(0.0, -0.37), vec2(0.0, -0.45), 0.088);
  float dHandle = sdCapsM(p, vec2(0.0, -0.44), vec2(0.0, -0.80), 0.056);
  float dPommel = abs(length(p - vec2(0.0, -0.84)) - 0.072) - 0.028;

  float dFrame = sminM(min(dHead, dCrest), sminM(dCollar, dHandle, 0.04), 0.045);
  dFrame = min(dFrame, dPommel);

  float cover = fillw(dFrame, max(0.14, PIXEL * 1.35));
  float glassMask = fillw(dGlass, max(0.12, PIXEL * 1.3));
  float frameMask = clamp(cover - glassMask, 0.0, 1.0);

  // Branching spider-web cracks radiating from an off-centre impact point inside the mirror glass.
  vec2 impact = headP - vec2(0.07, 0.08);
  float ir = length(impact);
  float iAng = atan(impact.y, impact.x);
  float minCrack = 1.0;
  float sectorId = 0.0;

  // Bounded 8-step loop (WGSL-portable & within <=8 step rule).
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < nCracks) {
      float targetA = -3.14159 + (fi + 0.35) * (6.2831853 / max(nCracks, 1.0)) + sin(fi * 2.7) * 0.16;
      float da = abs(atan(sin(iAng - targetA), cos(iAng - targetA)));
      // Jagged kink along each fracture ray.
      float jag = sin(ir * 22.0 + fi * 3.1) * 0.012;
      float dRay = abs(da * max(ir, 0.05) + jag);
      minCrack = min(minCrack, dRay);
      if (iAng > targetA) sectorId += 1.0;
    }
  }
  // Concentric fractured stress ring around the impact point.
  float ringJag = sin(iAng * 6.0 + 1.1) * 0.025;
  float dStress = abs(ir - (0.20 + ringJag)) * step(0.12, ir);
  minCrack = min(minCrack, dStress);

  // Keep individual spider-cracks razor-sharp even at high crackCount & edgeGlow without merging at the impact point.
  float centerPinch = 0.62 + 0.38 * smoothstep(0.02, 0.16, ir);
  float crackW = max((0.010 + 0.0055 * eG) * centerPinch, PIXEL * 0.55);
  float crackLine = (1.0 - smoothstep(crackW * 0.40, crackW * 1.32, minCrack)) * glassMask;

  // Eerie glowing inner bevel rim framing the cracked glass.
  float bevelDist = abs(dGlass);
  float bevelW = max(0.020 + 0.012 * eG, PIXEL * 0.75);
  float bevelGlow = (1.0 - smoothstep(bevelW * 0.4, bevelW * 1.4, bevelDist)) * cover;

  // Faceted reflective glass sheen: each fractured wedge shifts its diagonal specular highlight slightly!
  float wedgeShift = fract(sin(sectorId * 12.9898) * 43758.5453) * 0.28 - 0.14;
  float diag = headP.x * 0.85 + headP.y * 0.55 + wedgeShift;
  float sheen1 = 1.0 - smoothstep(0.02, 0.13, abs(diag - 0.12));
  float sheen2 = 1.0 - smoothstep(0.015, 0.08, abs(diag + 0.20));
  float glint = clamp(sheen1 * 0.75 + sheen2 * 0.45, 0.0, 1.0);

  // Breathing curse-light pulse along the cracks and bevel.
  float breath = 0.72 + 0.28 * sin(p_phase);
  float hexBoost = clamp((0.58 + 0.42 * eG) * breath, 0.28, 1.0);

  // Compose colours cleanly: frame in c1 (secondary), faceted silver glass in c0 (primary), glowing breaks in c2 (accent).
  vec3 frameCol = mix(c1 * 0.82, c1 * 1.12, smoothstep(-0.35, 0.35, headP.y));
  vec3 glassBase = mix(c0 * 0.80, mix(c0, vec3(1.0), 0.28), glint);
  glassBase *= 0.86 + 0.24 * fract(sectorId * 0.37);

  vec3 col = mix(frameCol, glassBase, glassMask);
  col = mix(col, c2, clamp(crackLine * (0.82 + 0.18 * hexBoost) + bevelGlow * (0.66 + 0.30 * hexBoost), 0.0, 0.98));

  // Spectral lagging echo mirror uses darkened echo-scan bands and bright luminous rim/cracks so it clearly reads as a ghost reflection even in flat themes.
  if (isGhost > 0.5) {
    float echoBand = 0.5 + 0.5 * sin(headP.y * 34.0 - p_phase * 2.0);
    vec3 ghostBody = mix(c1 * 0.55, c0 * 0.70, echoBand * 0.65);
    col = mix(ghostBody, c2, clamp(bevelGlow * 0.85 + crackLine * 0.75, 0.0, 0.95));
  }

  vec3 inkedCol = inked(col, dFrame);
  float haloA = EDGE * p_bloom * (0.24 + 0.18 * eG * breath) * halo(max(dFrame, 0.0), 0.14) * (1.0 - smoothstep(0.84, 1.0, length(uv)));
  float a = max(cover, haloA);
  vec3 outRgb = mix(c2, inkedCol, clamp(cover / max(a, 1e-4), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});

/**
 * Five sharp silver mirror splinters hanging mid-fall around the cursed looking glass, each edged with an eerie glow.
 * c0 = glowing broken rim (accent), c1 = silver mirror glass facet (primary), c2 = shadowed back bevel (secondary).
 */
export const mirrorShardsRing = defineShape({
  name: 'mirror-shards-ring',
  about:
    'Five faceted triangular mirror splinters hovering mid-fall around the cracked mirror with glowing broken edges.',
  params: {
    /** Orbit/hover phase in radians (0..TAU). */
    phase: 0,
    /** Eerie edge-glow strength on each broken splinter (0.3..1.8). */
    edgeGlow: 1,
    /** Soft outer glow on soft themes (0..1). */
    bloom: 0.85,
  },
  glsl: `float sdTriShard(vec2 p, float w, float h) {
  // Sharp asymmetric crystal-glass splinter polygon.
  float d1 = abs(p.x) * h + p.y * w - w * h * 0.55;
  float d2 = -p.y - h * 0.45;
  return max(d1 / max(length(vec2(h, w)), 1e-4), d2);
}

vec4 shape(vec2 uv) {
  float eG = clamp(p_edgeGlow, 0.25, 1.85);
  float totalCov = 0.0;
  float totalHalo = 0.0;
  vec3 accCol = vec3(0.0);
  float accW = 0.0;

  // Bounded 5-step loop (WGSL-portable).
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float baseAng = fi * 1.256637 + 0.45;
    float bob = sin(p_phase + fi * 1.7) * 0.05;
    float rad = 0.76 + 0.05 * cos(fi * 2.3);
    vec2 cen = vec2(cos(baseAng) * rad, sin(baseAng) * rad * 0.86 + bob);

    vec2 q = uv - cen;
    float spin = baseAng + 0.65 + sin(p_phase + fi * 1.3) * 0.28;
    float cs = cos(spin);
    float sn = sin(spin);
    vec2 r = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);

    float sw = 0.095 + 0.022 * mod(fi, 2.0);
    float sh = 0.195 + 0.03 * cos(fi * 1.9);
    float dS = sdTriShard(r, sw, sh);

    float cov = fillw(dS, max(0.14, PIXEL * 1.35));
    float rim = (1.0 - smoothstep(0.0, max(0.028 + 0.010 * eG, PIXEL * 0.75), abs(dS))) * cov;
    float sheen = smoothstep(-0.04, 0.05, r.x + r.y * 0.4);

    vec3 sCol = mix(c2, c1, 0.45 + 0.55 * sheen);
    sCol = mix(sCol, c0, clamp(rim * (0.7 + 0.25 * eG), 0.0, 0.96));
    vec3 inkedS = inked(sCol, dS);

    float h = EDGE * p_bloom * 0.34 * halo(max(dS, 0.0), 0.09) * (1.0 - smoothstep(0.84, 1.0, length(uv)));
    float w = max(cov, h * 0.6);
    accCol += mix(c0, inkedS, clamp(cov / max(w, 1e-4), 0.0, 1.0)) * w;
    accW += w;
    totalCov = max(totalCov, cov);
    totalHalo = max(totalHalo, h);
  }

  float a = max(totalCov, totalHalo);
  vec3 outRgb = accW > 1e-4 ? (accCol / accW) : c1;
  return vec4(outRgb, a);
}`,
});
