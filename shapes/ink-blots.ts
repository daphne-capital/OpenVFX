// Screen shapes for transition.ink-blots: organic spreading ink blots, their wet capillary bleed rim, and flung
// splatter droplets. Written in WGSL-portable GLSL ES 3.00 with no break/continue; uv spans -1..1 across the screen.
import { defineShape } from '../core/define.ts';

/**
 * Shared signed-distance helpers for organic ink blots and their inward-drying reveal.
 * `blotCenter(idx)` places blots in well-separated screen regions jittered by PLAY so 3-5 blots visibly land
 * across the canvas before merging. `inkBlotD` uses domain-warped fbm + asymmetric branching tendrils + smooth
 * metaball merging; `inkDryD` recedes inward from all four borders with fibrous watercolour paper grain.
 */
const INK_COMMON = `vec2 blotCenter(int idx) {
  float fi = float(idx);
  float s = fract(PLAY * 7.13 + 0.17);
  float h0 = hash21(vec2(fi * 1.73 + 0.5, s * 19.3));
  float h1 = hash21(vec2(fi * 3.17 + 2.9, s * 31.7));
  vec2 base = vec2(0.0, 0.0);
  if (idx == 0) base = vec2(-0.52, 0.38);
  else if (idx == 1) base = vec2(0.54, -0.36);
  else if (idx == 2) base = vec2(0.44, 0.46);
  else if (idx == 3) base = vec2(-0.48, -0.46);
  else if (idx == 4) base = vec2(0.02, 0.04);
  else if (idx == 5) base = vec2(-0.74, -0.04);
  else base = vec2(0.74, 0.06);
  vec2 p = rot2(s * 6.283185) * base;
  p += vec2(h0 - 0.5, h1 - 0.5) * 0.26;
  p = clamp(p, vec2(-0.82), vec2(0.82));
  return p * vec2(ASPECT, 1.0);
}

float smin(float a, float b, float k) {
  if (k <= 0.0001) return min(a, b);
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float inkBlotD(vec2 q, float spread, float blots, float ragged) {
  if (spread <= 0.0005) return 10.0;
  float screenDiag = length(vec2(ASPECT, 1.0));
  // Calibrated reach so 3-5 blots visibly separate and merge over spread 0.1..0.85, then seal every corner by 1.0.
  float fewBoost = max(0.0, 4.0 - blots) * 0.24;
  float maxR = screenDiag * (1.16 + fewBoost);
  float s = fract(PLAY * 5.71 + 0.31);
  vec2 seedOff = vec2(s * 9.0, s * 5.3);
  vec2 warp = vec2(
    fbm(q * 2.1 + seedOff) - 0.5,
    fbm(q * 2.1 - seedOff + vec2(4.7, 2.3)) - 0.5
  );
  vec2 qw = q + warp * (0.3 * ragged);
  float paper = fbm(qw * 3.4 + seedOff) - 0.5;
  float fine = vnoise(qw * 8.2 - seedOff) - 0.5;
  float d = 10.0;
  float mergeK = 0.28 * smoothstep(0.0, 0.3, spread);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float t0 = min(0.32, fi * 0.075);
    float prog = clamp((spread - t0) / max(1.0 - t0, 0.2), 0.0, 1.0);
    if (fi < blots - 0.05 && prog > 0.0005) {
      vec2 c = blotCenter(i);
      vec2 v = q - c;
      float r = length(v);
      float a = r > 0.0001 ? atan(v.y, v.x) : 0.0;
      float h2 = hash21(vec2(fi + 1.7, s * 23.1));
      float h3 = hash21(vec2(fi + 4.3, s * 41.9));
      float asym = 0.16 * sin(a * 2.0 + h2 * 6.283) + 0.14 * sin(a * 3.0 - h3 * 6.283);
      float curl = (vnoise(v * 2.0 + vec2(fi * 3.7, s * 6.1)) - 0.5) * 2.9;
      float branchA = 0.5 + 0.5 * sin(a * 4.0 + h2 * 6.283 + curl);
      float branchB = 0.5 + 0.5 * sin(a * 7.0 - h3 * 6.283 + curl * 1.5);
      float tendrils = pow(max(branchA, 0.0), 2.5) * 0.26 + pow(max(branchB, 0.0), 3.3) * 0.15 - 0.10;
      float env = smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.76, 0.99, prog));
      float distort = ragged * env * (asym + tendrils + paper * 0.6 + fine * 0.18);
      // Distinct separate pools early, then brisk organic merge into full screen cover right at spread = 1.
      float grow = mix(pow(max(prog, 0.0), 1.48), prog, smoothstep(0.72, 1.0, prog));
      float baseR = grow * maxR * (0.84 + 0.24 * h3);
      float di = r - baseR * (1.0 + distort);
      d = smin(d, di, mergeK);
    }
  }
  return d;
}

float inkDryD(vec2 q, float recede, float ragged) {
  if (recede <= 0.0005) return -10.0;
  if (recede >= 0.9995) return 10.0;
  float s = fract(PLAY * 3.89 + 0.43);
  vec2 seedOff = vec2(s * 11.3, s * 7.1);
  vec2 e = q / vec2(max(ASPECT, 0.2), 1.0);
  vec2 w = vec2(fbm(q * 2.0 + seedOff) - 0.5, fbm(q * 2.0 - seedOff + vec2(3.1, 6.4)) - 0.5);
  float n1 = fbm((q + w * 0.26 * ragged) * 2.7 + seedOff) - 0.5;
  float n2 = fbm(q * 6.4 - seedOff) - 0.5;
  float env = smoothstep(0.0, 0.08, recede) * (1.0 - smoothstep(0.84, 0.99, recede));
  float warp = (0.36 + 0.64 * ragged) * env * (n1 * 0.72 + n2 * 0.24);
  vec2 c0p = blotCenter(0) / vec2(max(ASPECT, 0.2), 1.0);
  float field = mix(length(e), length(e - c0p * 0.26), 0.3) + warp;
  float dryR = (1.0 - recede) * 1.44;
  return field - dryR;
}

float inkCombinedD(vec2 q, float spread, float recede, float blots, float ragged) {
  float dCover = inkBlotD(q, spread, blots, ragged);
  if (recede <= 0.0005) return dCover;
  float dDry = inkDryD(q, recede, ragged);
  return max(dCover, dDry);
}
`;

/**
 * The ink blot body: spreading ragged blots that merge to cover the screen, then dry inward from the edges.
 * The default wash is dark pigment tinted toward secondary. A recolour marbles both pigments at full strength.
 */
export const inkCover = defineShape({
  name: 'ink-cover',
  about: 'Organic spreading ink blots that merge across the screen and recede inward as they dry.',
  params: { spread: 0, recede: 0, blots: 4, ragged: 0.75, drySoft: 1, tint: 0.28, px: 0, dyed: 0 },
  glsl: `${INK_COMMON}
vec4 shape(vec2 uv) {
  if (p_spread <= 0.0005 || p_recede >= 0.9995) return vec4(0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  float d = inkCombinedD(q, p_spread, p_recede, p_blots, p_ragged);
  float hard = step(0.5, p_px);
  float dryFeather = p_recede * smoothstep(0.0, 0.14, p_recede) * (1.0 - smoothstep(0.84, 1.0, p_recede)) * p_drySoft * 0.16;
  float aa = max(fwidth(d) * 0.75 + 0.001, mix(0.005, 0.022, EDGE) + dryFeather);
  float cover = mix(1.0 - smoothstep(-aa, aa, d), step(d, 0.0), hard);
  if (p_spread >= 0.999 && p_recede <= 0.0005) cover = 1.0;
  float s = fract(PLAY * 4.31 + 0.27);
  float marb = fbm(q * 2.5 + vec2(s * 7.0, s * 11.0));
  float pool = smoothstep(-0.34, 0.02, d);
  float shade = clamp(marb * 0.55 + pool * 0.35, 0.0, 1.0);
  // Pigment collects behind the wet rim and settles into softer pools in the interior.
  float pigment = smoothstep(0.36, 0.79, marb + pool * 0.21);
  vec3 col = p_dyed > 0.5
    ? mix(c0, c1, pigment)
    : mix(c0 * 0.035, c1, clamp(p_tint * (0.62 + 0.58 * shade), 0.0, 1.0));
  return vec4(col, cover);
}`,
});

/**
 * The wet capillary bleed & drying tide-line hugging the ragged perimeter of the ink blots.
 * `whole` is 1 when the play or rim is recoloured so the accent capillary rim shines at full saturation; in default
 * theme colours it stays a richer, painterly dark-ink wet bleed (avoiding harsh strobe luminance when stacked).
 */
export const inkBleed = defineShape({
  name: 'ink-bleed',
  about: 'Wet capillary pigment rim and drying watercolour tide-line along the ink blot boundary.',
  params: { spread: 0, recede: 0, blots: 4, ragged: 0.75, bleed: 0.075, drySoft: 1, px: 0, whole: 0 },
  glsl: `${INK_COMMON}
vec4 shape(vec2 uv) {
  if (p_spread <= 0.0005 || p_recede >= 0.9995) return vec4(0.0);
  if (p_spread >= 0.999 && p_recede <= 0.0005) return vec4(0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  float d = inkCombinedD(q, p_spread, p_recede, p_blots, p_ragged);
  float hard = step(0.5, p_px);
  float endTaper = smoothstep(0.0, 0.22, 1.0 - p_recede);
  float dryBoost = 1.0 + p_recede * 0.52 * clamp(p_drySoft, 0.2, 2.4);
  float w = p_bleed * dryBoost * mix(1.0, endTaper, step(0.001, p_recede));
  if (w <= 0.001) return vec4(0.0);
  float bandD = d + w * 0.32;
  float aa = max(fwidth(d) * 0.75 + 0.001, mix(0.006, 0.03, EDGE) + p_recede * p_drySoft * 0.045 * endTaper);
  float outerFade = 1.0 - smoothstep(w * 0.34 - aa, w * 0.68 + aa, bandD);
  float innerFade = smoothstep(-w * 1.48 - aa, -w * 0.2 + aa, bandD);
  float band = mix(outerFade * innerFade, step(abs(bandD + w * 0.14), max(w * 0.74, PIXEL * 1.15)), hard);
  float env = smoothstep(0.0, 0.08, p_spread) * (1.0 - smoothstep(0.9, 0.999, p_recede));
  if (p_recede <= 0.0005) env *= (1.0 - smoothstep(0.92, 0.999, p_spread));
  float a = band * env * mix(0.9, 0.84, EDGE);
  float rimPos = clamp((bandD + w) / max(w * 1.55, 0.001), 0.0, 1.0);
  vec3 vivid = mix(c1, c0, 0.72 + 0.28 * rimPos);
  // In default theme colours, keep the capillary rim painterly and low-glare (deep wet pigment sheen);
  // when recoloured by a game or variant, honour the game's full accent colour.
  vec3 moody = vivid * mix(0.68, 0.52, EDGE);
  vec3 col = mix(moody, vivid, step(0.5, p_whole));
  return vec4(col, a);
}`,
});

/**
 * Organic ink splatter droplets flung outward ahead of each blot as it lands, plus delicate flecks as the ink dries.
 * The drops carry a little of the secondary pigment inside their accent colour.
 */
export const inkSplatter = defineShape({
  name: 'ink-splatter',
  about: 'Flung ink splatter droplets and micro-flecks bursting around spreading ink blots.',
  params: { spread: 0, recede: 0, blots: 4, splatter: 0.85, px: 0, whole: 0 },
  glsl: `${INK_COMMON}
vec4 shape(vec2 uv) {
  if (p_splatter <= 0.001) return vec4(0.0);
  if (p_spread <= 0.0005 || p_recede >= 0.9995) return vec4(0.0);
  if (p_spread >= 0.999 && p_recede <= 0.0005) return vec4(0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  float s = fract(PLAY * 6.47 + 0.19);
  float hard = step(0.5, p_px);
  float dMin = 10.0;
  float tintPick = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    int bIdx = int(mod(fi, max(1.0, floor(p_blots + 0.5))));
    float fb = float(bIdx);
    float t0 = min(0.32, fb * 0.075);
    float prog = clamp((p_spread - t0) / max(1.0 - t0, 0.2), 0.0, 1.0);
    if (prog > 0.001) {
      vec2 c = blotCenter(bIdx);
      float h0 = hash21(vec2(fi * 2.13 + 0.7, s * 17.3));
      float h1 = hash21(vec2(fi * 3.71 + 2.3, s * 29.1));
      float h2 = hash21(vec2(fi * 5.09 + 4.1, s * 43.7));
      float ang = h0 * 6.283185 + fi * 0.7854;
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 perp = vec2(-dir.y, dir.x);
      float fly = p_recede <= 0.0005
        ? (0.14 + 0.68 * pow(max(prog, 0.0), 0.72)) * (0.65 + 0.72 * h1)
        : (0.26 + 0.62 * h1) * (1.0 - p_recede * 0.28);
      vec2 dp = c + dir * fly;
      float env = p_recede <= 0.0005
        ? smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.74, 0.96, prog))
        : smoothstep(0.06, 0.2, p_recede) * (1.0 - smoothstep(0.5, 0.84, p_recede));
      float rMain = (0.032 + 0.044 * h2) * p_splatter * env;
      if (rMain > 0.0005) {
        vec2 v = q - dp;
        vec2 local = vec2(dot(v, dir) * 0.74, dot(v, perp));
        float d1 = length(local) - rMain;
        vec2 sp = dp + dir * (rMain * 2.4 + 0.032) + perp * ((h2 - 0.5) * 0.08);
        float d2 = length(q - sp) - rMain * 0.5;
        vec2 sp2 = dp - dir * (rMain * 1.4) + perp * ((h0 - 0.5) * 0.14);
        float d3 = length(q - sp2) - rMain * 0.36;
        float di = min(d1, min(d2, d3));
        if (di < dMin) {
          dMin = di;
          tintPick = h1;
        }
      }
    }
  }
  float aa = max(fwidth(dMin) * 0.75 + 0.001, mix(0.004, 0.012, EDGE));
  float a = mix(1.0 - smoothstep(-aa, aa, dMin), step(dMin, 0.0), hard);
  vec3 vivid = mix(c0, c1, tintPick * 0.3);
  vec3 moody = vivid * mix(0.65, 0.54, EDGE);
  vec3 col = mix(moody, vivid, step(0.5, p_whole));
  // Keep the pigment visible even when a small drop fits entirely inside the toon outline.
  col = mix(inked(col, dMin), col, max(hard, 0.65 * p_whole));
  return vec4(col, a);
}`,
});
