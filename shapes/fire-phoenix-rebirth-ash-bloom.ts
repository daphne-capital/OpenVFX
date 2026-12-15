// Shapes for fire.phoenix-rebirth-ash-bloom ("Cinder Heap Slow Glow"):
// 1. cinderMound: wide, grounded volcanic ash heap with organic branching ember veins brightening outward from the centre.
// 2. ashBloomHalo: grounded radiant ember aura hugging the ash mound slope and hot crown.
// 3. heatShimmerWave: symmetric rising thermal haze (soft themes) & crisp rising heat-shimmer arcs (flat themes).
import { defineShape } from '../core/define.ts';

/**
 * Wide, grounded volcanic ash heap with branching ember veins brightening from the centre outward.
 * Paint with color 'primary' (glowing veins), color2 'secondary' (ash slope crust), color3 'core' (incandescent fissure heart).
 * Stays cleanly inside |uv.x| <= 0.84, |uv.y| <= 0.84 so quad edges never clip.
 */
export const cinderMound = defineShape({
  name: 'cinder-mound',
  about: 'A grounded volcanic ash mound with organic branching glowing veins that brighten outward from the centre.',
  params: { spread: 1, depth: 1, veins: 7, pulse: 0, phase: 0, whole: 0, px: 0 },
  glsl: `float sq(float x) { return x * x; }

vec4 shape(vec2 uv) {
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float ph = fract(p_phase) * 10.0 + 6.0;

  // Wide, gently sloping volcanic ash heap: broad talus shoulders, organic uneven ridge, grounded base.
  float nx = uv.x;
  float slopeNoise = fbm(vec2(nx * 2.8 + ph, uv.y * 2.8 + 3.1));
  float fineGrit = fbm(vec2(nx * 6.5 + ph * 1.4, uv.y * 6.5 + 9.2));

  float peakH = 0.47 * exp(-sq((nx - 0.04) * 1.62))
              + 0.25 * exp(-sq((nx + 0.34) * 2.55))
              + 0.21 * exp(-sq((nx - 0.42) * 2.75))
              + (slopeNoise - 0.5) * 0.095;
  float baseY = -0.34 - 0.055 * cos(clamp(nx * 1.85, -3.14159, 3.14159));
  float ridgeY = baseY + peakH;

  float sideCut = abs(nx) - (0.81 - max(0.0, uv.y - baseY) * 0.34);
  float dTop = uv.y - ridgeY;
  float dBot = baseY - uv.y;
  float dMound = max(max(dTop, dBot), sideCut);
  float moundMask = fillw(dMound, 0.4);
  if (moundMask <= 0.002) return vec4(0.0);

  float hNorm = clamp((uv.y - baseY) / max(peakH, 0.08), 0.0, 1.0);

  // Branching volcanic ember veins radiating from the mound centre outward across the entire slope
  vec2 cUv = vec2((nx - 0.02) * 1.06, (uv.y - (baseY + 0.17)) * 1.52);
  float r = length(cUv);
  float ang = atan(cUv.y, cUv.x + 1e-5);
  float warp = (fbm(vec2(cUv.x * 3.6 + ph, cUv.y * 3.6 + 8.4)) - 0.5) * 1.15;
  float nVeins = clamp(floor(p_veins + 0.5), 3.0, 12.0);
  float spoke = abs(sin((ang + warp) * (nVeins * 0.5) + ph * 0.35));
  float branch = abs(sin((ang * 1.55 - warp * 1.45) * (nVeins * 0.5) + r * 5.2 + ph));
  float crackField = min(spoke, branch * 1.32);

  // Veins brighten from the centre outward as p_spread & p_depth rise
  float dVal = clamp(p_depth, 0.3, 2.0);
  float reach = clamp(p_spread, 0.04, 1.0) * (0.62 + 0.26 * dVal);
  float radEnv = 1.0 - smoothstep(reach * 0.25, max(reach, 0.16), r);
  float breath = 0.78 + 0.22 * p_pulse;
  float crackW = (0.15 + 0.1 * dVal) * (1.0 - 0.4 * clamp(r / 0.85, 0.0, 1.0)) * breath;
  float veinSoft = mix(0.14, 0.025, cel);
  float veinMask = (1.0 - smoothstep(crackW * 0.24, crackW + veinSoft, crackField)) * radEnv;
  // Organic fissure-shaped hot heart (follows the cracks rather than a flat round circle)
  float heart = exp(-sq(r / (0.19 * (0.65 + 0.35 * dVal)))) * clamp(p_spread, 0.0, 1.0) * breath;
  float fissureHeart = heart * (0.55 + 0.45 * (1.0 - smoothstep(0.0, 0.55, crackField)));
  float glowMask = clamp(max(veinMask, fissureHeart * 0.94), 0.0, 1.0);
  float hotCore = clamp(veinMask * 0.72 * (1.0 - smoothstep(0.0, 0.44, r)) + fissureHeart * 0.78, 0.0, 1.0);
  glowMask = mix(glowMask, step(0.32, glowMask), cel);
  hotCore = mix(hotCore, step(0.62, hotCore), cel);

  // Textured volcanic ash slope shading: darker soot near the base, lighter dusty ash ridges toward the crown
  float shade = clamp(0.28 + hNorm * 0.52 + (slopeNoise - 0.5) * 0.38 + (fineGrit - 0.5) * 0.18, 0.14, 1.0);
  float crustStep = mix(shade, 0.32 + 0.34 * step(0.46, shade) + 0.34 * step(0.72, shade), cel);

  // Ash crust painted from c1 (secondary): charcoal volcanic ash by default, 100% recolourable when recoloured!
  float l1 = dot(c1, VFX_LUMA);
  vec3 ashCol = p_whole > 0.5
    ? mix(c1 * 0.3, c1 * 0.88, crustStep)
    : mix(mix(vec3(l1 * 0.16 + 0.09), c1 * 0.34, 0.46), mix(vec3(l1 * 0.32 + 0.2), c1 * 0.62, 0.52), crustStep);

  // Glowing veins in c0 (primary) with hot c2 (core) fissure hearts
  vec3 emberCol = mix(c0, c2, hotCore * 0.76);
  vec3 col = mix(ashCol, emberCol, clamp(glowMask * (0.82 + 0.18 * dVal), 0.0, 1.0));
  col = inked(col, dMound);
  return vec4(col, moundMask);
}`,
});

/**
 * Grounded radiant ember-bloom aura hugging the ash mound slope and crown.
 * Paint with color 'accent', color2 'primary', color3 'core'.
 * Soft volumetric glow in soft themes; crisp solid scalloped ember-bloom crest in flat themes (zero semi-transparent haze).
 */
export const ashBloomHalo = defineShape({
  name: 'ash-bloom-halo',
  about: 'A grounded radiant ember-bloom aura hugging the volcanic ash mound and pulsing with its veins.',
  params: { depth: 1, pulse: 0, veins: 7, phase: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float ph = fract(p_phase) * 6.2831853;
  float yShift = uv.y + 0.14;
  float yScale = yShift < 0.0 ? 2.1 : 1.32;
  vec2 q = vec2(uv.x * 0.96, yShift * yScale);
  float r = length(q);
  if (r > 0.88) return vec4(0.0);

  float ang = atan(q.y, q.x + 1e-5);
  float nRays = clamp(floor(p_veins + 0.5), 3.0, 12.0);
  float petals = 0.5 + 0.5 * cos(ang * nRays + ph);
  float dVal = clamp(p_depth, 0.3, 2.0);
  float breath = 0.76 + 0.24 * p_pulse;

  // Soft themes (neon): warm volumetric ember glow blooming off the mound
  float reach = clamp(0.68 + 0.08 * dVal, 0.58, 0.84);
  float softGlow = halo(max(0.0, r - 0.14), reach - 0.14) * (0.68 + 0.32 * petals) * breath;
  float borderGuard = 1.0 - smoothstep(0.76, 0.86, max(abs(uv.x), abs(uv.y)));
  softGlow *= borderGuard * 0.82;

  // Flat themes (toon/pixel): 100% solid crisp scalloped rebirth aura hugging the mound crown & warm base rim
  // (no detached hoop, no soft alpha fade that triggers flat-fades!)
  float crownR = (0.64 + 0.085 * petals) * (0.93 + 0.07 * p_pulse);
  float dCrown = max(r - crownR, -0.26 - uv.y);
  float flatCrown = fillw(dCrown, 0.35);
  float a = mix(softGlow, flatCrown, cel);
  if (a <= 0.002) return vec4(0.0);

  float mid = clamp(1.0 - smoothstep(0.18, 0.62, r), 0.0, 1.0);
  float coreShare = clamp(1.0 - smoothstep(0.0, 0.26, r), 0.0, 1.0) * 0.42;
  vec3 col = mix(c0, c1, mid * 0.52);
  col = mix(col, c2, coreShare);
  if (cel > 0.5) {
    // Crisp two-tone cel bloom: accent outer scallops + primary inner warmth + ink outline
    col = mix(c0, c1, step(r, 0.52));
    col = inked(col, dCrown);
  }
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Symmetric organic rising thermal haze (soft themes) and crisp rising heat-shimmer arcs (flat themes).
 * Paint with color 'accent', color2 'primary', color3 'secondary'.
 * Seamless loop over U in 0..1. Stays cleanly inside |uv.x| <= 0.84, |uv.y| <= 0.86.
 */
export const heatShimmerWave = defineShape({
  name: 'heat-shimmer-wave',
  about: 'A thin rising haze of warm heat-shimmer and delicate undulating thermal wisps lifting off the ash surface.',
  params: { strength: 1, pulse: 0, phase: 0, calm: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.88) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float ph = fract(p_phase) * 6.2831853;
  float str = clamp(p_strength, 0.25, 2.0);
  float cyc = p_calm > 0.5 ? 0.0 : U * 6.2831853;

  // Normalized height from mound crown (0) to upper dissipation (1)
  float y01 = clamp((uv.y + 0.82) / 1.62, 0.0, 1.0);
  // Symmetric rising dome-hugging thermal plume: abs(uv.x) inside pow() avoids NaN on left half!
  float halfW = mix(0.66, 0.34, y01);
  float xEnv = exp(-pow(abs(uv.x) / max(halfW, 0.15), 2.2));
  float vEnv = smoothstep(0.0, 0.24, y01) * (1.0 - smoothstep(0.5, 0.96, y01));
  if (vEnv <= 0.002) return vec4(0.0);

  // ---- Soft themes (neon): organic drifting fbm thermal haze + subtle rising shimmer ripples ----
  float tA = p_calm > 0.5 ? 0.0 : fract(U);
  float tB = p_calm > 0.5 ? 0.0 : fract(U + 0.5);
  float wA = 1.0 - abs(2.0 * tA - 1.0);
  float wB = 1.0 - abs(2.0 * tB - 1.0);
  float xSeed = 10.0 + fract(p_phase) * 6.0;
  float hazeA = fbm(vec2(uv.x * 2.5 + xSeed, y01 * 3.1 - tA * 2.2 + 4.0));
  float hazeB = fbm(vec2(uv.x * 2.5 + xSeed + 7.3, y01 * 3.1 - tB * 2.2 + 9.0));
  float plume = (hazeA * wA + hazeB * wB) / max(wA + wB, 1e-4);

  float ripple = 0.5 + 0.5 * sin(y01 * 18.0 - cyc * 2.0 + sin(uv.x * 5.0 + ph) * 1.4);
  float borderGuard = (1.0 - smoothstep(0.68, 0.84, abs(uv.x))) * (1.0 - smoothstep(0.72, 0.86, abs(uv.y)));
  float softHaze = xEnv * vEnv * smoothstep(0.22, 0.78, plume + 0.18 * ripple) * (0.38 + 0.22 * str) * (0.82 + 0.18 * p_pulse) * borderGuard;

  // ---- Flat themes (toon/pixel): 100% solid crisp staggered rising thermal wavelets (zero semi-transparent smudge) ----
  float flatWisp = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float life = fract(fi * 0.2 + (p_calm > 0.5 ? 0.35 : U));
    float yPos = mix(-0.52, 0.58, life);
    float xBase = (fi - 2.0) * 0.22 + sin(life * 6.2831853 + ph + fi * 1.7) * (0.045 + 0.02 * str);
    vec2 wq = uv - vec2(xBase, yPos);
    float arch = 0.028 * sin(wq.x * 15.0 + fi * 1.5);
    float wLen = (0.12 + 0.032 * str) * (1.0 - 0.45 * life);
    float dx = max(0.0, abs(wq.x) - wLen);
    float dy = abs(wq.y - arch);
    float dSeg = length(vec2(dx, dy));
    float thick = max(0.022 * (1.0 - 0.5 * life), PIXEL * 0.75);
    float wLife = step(0.08, life) * step(life, 0.84);
    flatWisp = max(flatWisp, fillw(dSeg - thick, 0.25) * wLife);
  }

  float a = clamp(mix(softHaze, flatWisp, cel), 0.0, 1.0);
  if (a <= 0.002) return vec4(0.0);

  vec3 col = mix(c1, c0, clamp(y01 * 0.78 + ripple * 0.35, 0.0, 1.0));
  col = mix(col, c2, clamp((1.0 - xEnv) * 0.45, 0.0, 1.0));
  if (cel > 0.5) col = mix(c0, c1, step(y01, 0.38) * 0.6);
  return vec4(col, a);
}`,
});
