// Shapes for Concentric Sand Ripples (`earth.sand-ripples`):
// 1. `sandRippleField`: concentric sculpted sand-wave crests and shaded troughs travelling outward with granular speckle.
// 2. `sandCraterRim`: sunlit shallow sand dimple with crescent inner shadow and raised granular lip.
// 3. `sandWaveCrest`: leading outward sand-surge ridge with granular fringe and trailing echo crest.
import { defineShape } from '../core/define.ts';

/** Expanding concentric sand ripples with sunlit granular ridges and shaded leeward troughs. */
export const sandRippleField = defineShape({
  name: 'sand-ripple-field',
  about: 'Concentric circular ripples travelling outward through granular sand, with sunlit crests, shaded troughs and fine sand texture.',
  params: {
    /** Number of concentric ripples across the disturbed sand bed (3..8). */
    rings: 5,
    /** Outer wavefront radius in uv units (0.15..0.92). */
    front: 0.72,
    /** Inner settling radius in uv units behind which ripples flatten back into sand. */
    inner: 0.08,
    /** Outward phase offset in uv units driving ripple travel. */
    phase: 0.18,
    /** Crest and trough width multiplier (0.55..1.75). */
    thickness: 1.0,
    /** Organic irregularity along the ripple rings (0..1). */
    wobble: 0.35,
    /** Overall settle envelope (1 active -> 0 flat sand). */
    fade: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (r > 0.96 || p_fade < 0.06) return vec4(0.0);

  float ang = atan(uv.y, uv.x);
  float sA = fract(SEED * 17.31) * 6.2831853;
  float sB = fract(SEED * 43.17) * 6.2831853;
  float angWave = sin(ang * 3.0 + sA) * 0.48
                + sin(ang * 5.0 - sB) * 0.32
                + sin(ang * 8.0 + sA * 1.4) * 0.20;
  float wobbleScale = p_wobble * 0.046 * smoothstep(0.06, 0.30, r);
  float rWarp = r + wobbleScale * angWave;

  // Dual-scale granular sand texture so ridges visibly break into fine sand grit rather than glossy water.
  vec2 seedOff = vec2(fract(SEED * 11.7) * 19.0, fract(SEED * 29.3) * 19.0);
  float gCoarse = vnoise(uv * 18.0 + seedOff);
  float gFine = vnoise(uv * 42.0 - seedOff * 1.3);
  float grain = gCoarse * 0.55 + gFine * 0.45;
  float grit = (grain - 0.5) * (0.018 + 0.014 * p_wobble);

  // Active annular envelope between trailing settle radius and expanding outer wavefront.
  float outerEnv = 1.0 - smoothstep(p_front - 0.11, p_front + 0.04, rWarp);
  float innerEnv = smoothstep(p_inner - 0.05, p_inner + 0.13, rWarp);
  float rimGuard = 1.0 - smoothstep(0.86, 0.95, r);
  float env = outerEnv * innerEnv * rimGuard * p_fade;
  if (env < 0.07) return vec4(0.0);

  // Smooth shrink and granular dissolve as ripples settle so flat/pixel themes end organically with zero pop or wire ring.
  float envScale = smoothstep(0.07, 0.46, env);
  if (envScale < 0.08) return vec4(0.0);
  float dissolve = (1.0 - smoothstep(0.14, 0.48, envScale)) * (0.024 + 0.055 * gCoarse);

  // Sculpted concentric sand-wave pairs: broad sunlit ridge + full recessed trough cleanly centred in the valley.
  float nRings = clamp(p_rings, 2.5, 9.0);
  float spacing = 0.80 / nRings;
  float cell = (rWarp - p_phase) / spacing;
  float fracCrest = fract(cell) - 0.5;
  float fracTrough = fract(cell + 0.50) - 0.5;

  float thick = clamp(p_thickness, 0.45, 1.9);
  float pixFloor = PIXEL * 0.52 * smoothstep(0.18, 0.46, envScale);
  float ridgeHalf = spacing * clamp(0.15 + 0.095 * thick, 0.11, 0.28) * envScale;
  float troughHalf = spacing * clamp(0.16 + 0.095 * thick, 0.12, 0.28) * envScale;

  float dRidge = abs(fracCrest * spacing + grit) - max(ridgeHalf, pixFloor) + dissolve;
  float dTrough = abs(fracTrough * spacing - grit * 0.7) - max(troughHalf, pixFloor) + dissolve * 1.1;

  float ridgeA = fillw(dRidge, 0.14);
  float troughA = fillw(dTrough, 0.14) * (1.0 - ridgeA * 0.95);

  // Directional sunlit relief across concentric sand waves (sun from upper-left).
  vec2 radialDir = uv / max(r, 0.04);
  float sunSlope = clamp(dot(radialDir, vec2(-0.55, 0.83)) * 0.5 + 0.5, 0.0, 1.0);
  float crestPeak = 1.0 - smoothstep(0.0, max(ridgeHalf * 0.65, 0.004), abs(fracCrest * spacing));
  float sparkle = smoothstep(0.66, 0.92, gFine) * crestPeak;

  // Primary (c0) dominates the warm sunlit slope, accent (c2) highlights the sharp crest ridge, secondary (c1) shades the recessed trough.
  vec3 ridgeCol = mix(c0, c2, clamp(0.10 + 0.38 * crestPeak + 0.12 * sunSlope + 0.24 * sparkle, 0.0, 1.0));
  ridgeCol *= 0.88 + 0.22 * grain;
  vec3 troughCol = mix(c1, c0, 0.06 * sunSlope) * (0.90 + 0.20 * grain);

  float solidA = max(ridgeA, troughA);
  vec3 bandCol = mix(troughCol, ridgeCol, clamp(ridgeA / max(solidA, 0.0001), 0.0, 1.0));

  // Subtle connecting sandy wash in soft themes; crisp solid sculpted bands in flat themes.
  float bedA = EDGE * 0.22 * env * (0.72 + 0.42 * grain);
  vec3 bedCol = mix(c0, c1, 0.48);

  float bodyAlpha = mix(clamp(0.36 + 0.64 * env, 0.0, 1.0), 1.0, step(EDGE, 0.2));
  float bandCov = solidA * bodyAlpha;
  float cover = max(bandCov, bedA);

  // Keep ink outline crisp and thin on ridge borders without painting over the recessed secondary troughs in toon.
  float inkScale = max(1.0, 0.26 / max(ridgeHalf, 0.004));
  float inkD = mix(-1.0, dRidge * inkScale, smoothstep(0.22, 0.48, envScale));
  vec3 litBand = mix(bandCol, inked(bandCol, inkD), ridgeA);
  vec3 outCol = mix(bedCol, litBand, clamp(bandCov / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/** Sunlit shallow sand dimple with crescent inner shadow and raised granular rim. */
export const sandCraterRim = defineShape({
  name: 'sand-crater-rim',
  about: 'A shallow sand depression with a crescent inner shadow and raised granular sand rim that flattens smoothly.',
  params: {
    /** Dimple radius in uv units. */
    radius: 0.44,
    /** Raised rim thickness in uv units. */
    rim: 0.14,
    /** Crater depth contrast (0.25..1.8). */
    depth: 0.85,
    /** Organic perimeter wobble (0..1). */
    wobble: 0.35,
    /** Settle envelope (1 active -> 0 flat). */
    fade: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (r > 0.96 || p_fade < 0.10 || p_rim < 0.014 || p_radius < 0.13) return vec4(0.0);

  float ang = atan(uv.y, uv.x);
  float sA = fract(SEED * 23.71) * 6.2831853;
  float angVar = sin(ang * 4.0 + sA) * 0.55 + sin(ang * 7.0 - sA * 1.3) * 0.45;
  float rad = p_radius * (1.0 + p_wobble * 0.09 * angVar);

  vec2 sOff = vec2(fract(SEED * 37.1) * 15.0, fract(SEED * 51.9) * 15.0);
  float gCoarse = vnoise(uv * 22.0 + sOff);
  float grain = gCoarse * 0.6 + vnoise(uv * 48.0 - sOff) * 0.4;
  float env = smoothstep(0.10, 0.44, p_fade);
  if (env < 0.08) return vec4(0.0);

  float dissolve = (1.0 - smoothstep(0.16, 0.48, env)) * (0.02 + 0.045 * gCoarse);
  float pixFloor = PIXEL * 0.60 * smoothstep(0.20, 0.46, env);
  float rimW = max(p_rim * env, pixFloor);
  float dRim = abs(r - rad) - rimW * 0.5 + (grain - 0.5) * 0.016 + dissolve;

  // Offset crescent shadow tucked inside the upper-left wall of the dimple so it reads as a 3D depression.
  vec2 shadowCenter = vec2(-0.14, 0.16) * rad;
  float rInner = length(uv - shadowCenter);
  float basinR = max(rad - rimW * 0.32, 0.02);
  float dBasin = r - basinR;
  float dLightFloor = rInner - basinR * 0.74;
  float dCrescent = max(dBasin, -dLightFloor) + dissolve;

  float rimA = fillw(dRim, 0.16);
  float depthAmt = clamp(p_depth * 0.58, 0.25, 0.95) * env;
  float crescentA = fillw(dCrescent, 0.18) * (1.0 - rimA * 0.9) * mix(0.75 * depthAmt, step(0.24, depthAmt), step(EDGE, 0.2));

  // Sunlit side of the displaced rim catches bright c1 (core) over c2 (primary); recessed crescent uses c0 (secondary).
  vec2 radialDir = uv / max(r, 0.04);
  float rimSun = clamp(dot(radialDir, vec2(-0.55, 0.83)) * 0.5 + 0.5, 0.0, 1.0);
  float lipPos = clamp((r - (rad - rimW * 0.5)) / max(rimW, 0.001), 0.0, 1.0);
  vec3 rimCol = mix(c1, c2, clamp(0.22 + 0.60 * lipPos - 0.20 * rimSun, 0.0, 1.0)) * (0.88 + 0.22 * grain);
  vec3 basinCol = c0 * (0.86 + 0.22 * grain);

  float solidA = max(rimA, crescentA);
  vec3 col = mix(basinCol, rimCol, clamp(rimA / max(solidA, 0.0001), 0.0, 1.0));
  float bodyAlpha = mix(clamp(0.36 + 0.64 * p_fade, 0.0, 1.0), 1.0, step(EDGE, 0.2));
  float cover = solidA * bodyAlpha;

  float inkD = mix(-1.0, dRim * max(1.0, 0.20 / max(rimW, 0.004)), smoothstep(0.24, 0.50, env));
  vec3 outCol = inked(col, inkD);
  return vec4(outCol, cover);
}`,
});

/** Leading outward sand surge crest ring with granular fringe and close trailing echo. */
export const sandWaveCrest = defineShape({
  name: 'sand-wave-crest',
  about: 'A crisp leading sand-surge ridge with granular sand texture and a trailing secondary ripple crest.',
  params: {
    /** Leading crest radius in uv units. */
    radius: 0.52,
    /** Crest thickness in uv units. */
    width: 0.10,
    /** Organic angular wobble along the crest (0..1). */
    wobble: 0.35,
    /** Trailing secondary crest strength (0..1). */
    echo: 0.6,
    /** Soft halo weight in glowing themes. */
    bloom: 0.65,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (r > 0.96 || p_width < 0.009) return vec4(0.0);

  float ang = atan(uv.y, uv.x);
  float sA = fract(SEED * 17.31) * 6.2831853;
  float sB = fract(SEED * 43.17) * 6.2831853;
  float wobble = (sin(ang * 3.0 + sA) * 0.55 + sin(ang * 6.0 - sB) * 0.45) * p_wobble * 0.044;
  vec2 sOff = vec2(fract(SEED * 7.3) * 17.0, fract(SEED * 19.1) * 17.0);
  float gCoarse = vnoise(uv * 22.0 + sOff);
  float grain = gCoarse * 0.55 + vnoise(uv * 52.0 - sOff) * 0.45;
  float rW = r + wobble + (grain - 0.5) * 0.020;

  float w = max(p_width, 0.001);
  float wEnv = smoothstep(0.009, 0.036, w);
  float dissolve = (1.0 - wEnv) * (0.018 + 0.042 * gCoarse);
  float pixFloor = PIXEL * 0.55 * wEnv;

  float dMain = abs(rW - p_radius) - max(w * 0.5, pixFloor) + dissolve;
  float echoR = p_radius * 0.77;
  float echoW = max(w * 0.45, pixFloor * 0.85);
  float dEcho = p_echo > 0.10 ? abs(rW - echoR) - echoW * 0.5 + dissolve : 1.0;

  float mainA = fillw(dMain, 0.15);
  float echoA = fillw(dEcho, 0.15) * mix(clamp(p_echo, 0.0, 1.0), step(0.22, p_echo), step(EDGE, 0.2));
  float solidA = max(mainA, echoA);

  float ridgeCenter = 1.0 - clamp(abs(rW - p_radius) / max(w * 0.5, 0.001), 0.0, 1.0);
  vec3 mainCol = mix(c0, c1, 0.18 + 0.48 * ridgeCenter) * (0.88 + 0.22 * grain);
  vec3 echoCol = mix(c2, c0, 0.45) * (0.88 + 0.22 * grain);
  vec3 col = mix(echoCol, mainCol, clamp(mainA / max(solidA, 0.0001), 0.0, 1.0));

  float glowA = EDGE * p_bloom * 0.30 * wEnv * halo(max(dMain, 0.0), w * 1.35 + 0.022) * (1.0 - smoothstep(0.90, 0.97, r));
  float cover = max(solidA, glowA);

  float inkD = mix(-1.0, min(dMain, dEcho) * max(1.0, 0.20 / max(w, 0.004)), wEnv);
  vec3 litCol = inked(col, inkD);
  vec3 outCol = mix(c0, litCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
