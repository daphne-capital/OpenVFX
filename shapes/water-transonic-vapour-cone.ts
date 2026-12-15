// Shapes for water.transonic-vapour-cone (transonic-salt-lakebed-mirror):
// 1. saltMirrorSheet: wide flat sheet water on a dry salt lakebed mirroring the pale sky with subtle submerged hex salt crust.
// 2. saltCrustRim: dry hexagonal-crusted salt shoreline framing the wide rainwater mirror basin.
// 3. reflectedCourseLine: straight salt-flat timing course line and mile ticks lifted and blurred by horizontal shallow ripples.
// 4. lakebedRipples: slender horizontal sunlit ripple bands gliding across the mirror sheet as the sun climbs.
import { defineShape } from '../core/define.ts';

const LAKE_SHARED = `
vec4 slOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Hexagonal salt-crust crack distance (0 on polygon seam, 0.5 at cell centre).
float slHex(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 a = mod(p, r) - r * 0.5;
  vec2 b = mod(p - r * 0.5, r) - r * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  return 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x);
}
// Wide flat salt-lakebed rainwater basin outline elongated along the speed-run course axis (x).
float slBasinSdf(vec2 uv, float R) {
  vec2 q = uv / vec2(1.16, 0.62);
  float len = length(q);
  float ang = atan(q.y, q.x);
  float edge = R * (1.0 + 0.05 * sin(ang * 3.0 + PLAY * 6.2831) + 0.03 * cos(ang * 5.0 - PLAY * 4.1));
  return (len - edge) * 0.72;
}
`;

export const saltMirrorSheet = defineShape({
  name: 'salt-mirror-sheet',
  about:
    'Wide flat sheet water lying on a dry salt lakebed after rain, mirroring the pale sky with faint submerged hex crust seams: ' +
    'c0 mirrored sky tint, c1 bright pale sky horizon glare, c2 deeper shallow-edge brine.',
  params: {
    /** Sheet water radius in uv units (default 0.78). */
    radius: 0.78,
    /** Sky sheen reflection brightness (0.35..1.85). */
    sheen: 1,
    /** Visibility of submerged hexagonal salt crust seams (0.3..1.8). */
    crust: 1,
    /** Integer wave drift cycles per period (1..4). */
    waves: 2,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${LAKE_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  float d = slBasinSdf(uv, R);
  float mask = fillw(d, 0.28);
  if (mask <= 0.001) return vec4(c0, 0.0);

  float sh = clamp(p_sheen, 0.25, 2.0);
  float yNorm = clamp(uv.y / max(R * 0.62, 0.1) * 0.5 + 0.5, 0.0, 1.0);

  // Flat sky mirror reflection: pale bright upper-sky reflection grading smoothly into the lakebed horizon.
  float skyGrad = smoothstep(0.18, 0.92, yNorm);
  float horizonGlare = 1.0 - smoothstep(0.0, 0.34, abs(yNorm - 0.62));
  float breath = p_calm > 0.5 ? 0.5 : 0.5 + 0.5 * cos(U * floor(p_waves + 0.5) * TURN);
  float sheenLvl = clamp((0.20 + 0.36 * skyGrad + 0.28 * horizonGlare) * clamp(0.55 + 0.45 * sh, 0.4, 1.35) * (0.9 + 0.1 * breath), 0.0, 1.0);

  // Subtle submerged hexagonal salt-crust polygons peeking through the thin edge water.
  float hD = slHex(uv * 5.8 + vec2(PLAY * 3.0, PLAY * 2.0)) / 5.8;
  float hexW = max(0.007 * clamp(p_crust, 0.25, 2.0), 0.75 * PIXEL);
  float shore = smoothstep(-R * 0.24, 0.0, d);
  float hexLine = stroke(hD, hexW) * mix(0.28 * clamp(p_crust, 0.2, 1.6), 0.65, S) * (0.25 + 0.75 * shore);

  vec3 waterRgb = mix(c0, c2, S > 0.5 ? step(0.72, shore) * 0.65 : shore * 0.48);
  waterRgb = mix(waterRgb, c1, S > 0.5 ? step(0.62, sheenLvl) * 0.68 : sheenLvl * 0.72);
  waterRgb = mix(waterRgb, c2, clamp(hexLine, 0.0, 1.0));

  float a = clamp(max(mask * mix(0.76 + 0.16 * min(sh, 1.4), 1.0, S), (1.0 - S) * EDGE * 0.35 * halo(max(d, 0.0), 0.065)), 0.0, 1.0);
  float inkD = d * max(1.0, 0.11 / max(R * 0.32, 1e-4));
  return vec4(inked(waterRgb, inkD), a);
}`,
});

export const saltCrustRim = defineShape({
  name: 'salt-crust-rim',
  about:
    'Dry crystalline hexagonal salt-flat shoreline framing the wide rainwater mirror basin: ' +
    'c0 dry salt crust shore, c1 crisp sunlit crystal rim, c2 outer polygonal salt shelf.',
  params: {
    radius: 0.78,
    /** Thickness and prominence of the salt crust shoreline (0.3..1.8). */
    crust: 1,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${LAKE_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  float d = slBasinSdf(uv, R);
  float bandW = max(0.028 * clamp(p_crust, 0.25, 2.0), 0.9 * PIXEL);

  float hD = slHex(uv * 7.0 + vec2(PLAY * 4.0, 1.5)) / 7.0;
  float jag = (0.5 - clamp(hD * 7.0, 0.0, 0.5)) * bandW * 0.7;
  float dRim = abs(d - bandW * 0.25 + jag) - bandW * 0.62;

  float rimA = max(fillw(dRim, 0.22), (1.0 - S) * EDGE * 0.42 * halo(max(dRim, 0.0), bandW * 1.5));
  float innerSalt = stroke(d, max(bandW * 0.32, 0.8 * PIXEL));
  float outerCrack = stroke(hD, max(0.007, 0.75 * PIXEL)) * fillw(dRim, 0.18);

  vec3 rgb = mix(c0, c2, clamp(outerCrack * 0.75, 0.0, 1.0));
  rgb = mix(rgb, c1, clamp(innerSalt * 0.85, 0.0, 1.0));

  float a = clamp(rimA * mix(0.88, 1.0, S), 0.0, 1.0);
  float inkD = dRim * max(1.0, 0.085 / max(bandW, 1e-4));
  return vec4(inked(rgb, inkD), a);
}`,
});

export const reflectedCourseLine = defineShape({
  name: 'reflected-course-line',
  about:
    'Reflected straight speed-run course line and mile-marker gate ticks on the lakebed mirror: ' +
    'starts razor-straight on flat water, then lifts and blurs as horizontal shallow ripples break across the sheet: ' +
    'c0 course line, c1 bright reflection core, c2 mile-marker ticks.',
  params: {
    radius: 0.78,
    /** Number of shallow horizontal ripple bands breaking the reflection (2..9). */
    ripples: 5,
    /** Distortion & blur intensity lifting the reflected line (0..1.9). */
    blur: 1,
    /** Course line width multiplier (0.45..1.85). */
    lineW: 1,
    /** Integer drift cycles per period (1..4). */
    waves: 2,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${LAKE_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  float dBasin = slBasinSdf(uv, R * 0.96);
  float basinMask = fillw(dBasin, 0.2);
  if (basinMask <= 0.001) return vec4(c0, 0.0);

  float nRip = max(2.0, floor(p_ripples + 0.5));
  float waves = max(1.0, floor(p_waves + 0.5));
  float bl = clamp(p_blur, 0.0, 2.2);

  // Horizontal shallow ripples roll across the flat lakebed (drifting along y/x) and lift/blur slices of the course line!
  float phase = p_calm > 0.5 ? 0.0 : U * waves * TURN;
  float ripArg = uv.y * nRip * 7.5 - phase + sin(uv.x * 3.8 + PLAY * TURN) * 1.4;
  float ripWave = sin(ripArg);
  float ripCrest = 0.5 + 0.5 * cos(ripArg);

  // Vertical lift & lateral shimmer wobble where shallow ripples break the mirror reflection.
  float liftY = (0.042 * bl) * sin(uv.x * (nRip * 2.4 + 2.0) - phase) * (0.55 + 0.45 * ripWave);
  vec2 p = uv + vec2(0.0, liftY);

  float isPix = step(0.001, PIXEL);
  float baseW = max((0.026 + 0.008 * isPix) * clamp(p_lineW, 0.35, 2.0), 1.05 * PIXEL);
  // Line blurs wider and softens where the climbing-sun ripples lift it.
  float blurSpread = baseW * (1.0 + 1.05 * bl * ripCrest);
  float dCenter = abs(p.y) - blurSpread;

  // Repeating mile-marker gate posts reflected downward across the course line.
  float tickCell = abs(fract(uv.x * 3.2 + 0.5) - 0.5) / 3.2;
  float dTicks = max(tickCell - max(baseW * 0.52, 0.9 * PIXEL), abs(p.y) - R * 0.25);

  // Twin slender outer timing lane lines framing the central run.
  float dRails = abs(abs(p.y) - R * 0.21) - max(baseW * 0.48, 0.9 * PIXEL);

  float centerA = S > 0.5
    ? fillw(dCenter, 0.16)
    : max(1.0 - smoothstep(-blurSpread * 0.3, blurSpread * (0.8 + 0.95 * bl * ripCrest) + 0.012, dCenter), EDGE * 0.55 * halo(max(dCenter, 0.0), blurSpread * 2.2));
  // Subtle shimmering break slices where strong ripples lift the reflection.
  float shimmerCut = S > 0.5 ? step(0.16 * min(bl, 1.4), 1.0 - ripCrest * 0.35) : 1.0 - 0.28 * min(bl, 1.4) * ripCrest;
  centerA *= shimmerCut;

  float tickA = max(fillw(dTicks, 0.18), (1.0 - S) * EDGE * 0.45 * halo(max(dTicks, 0.0), baseW * 1.5)) * mix(0.88, 1.0, S);
  float railA = max(fillw(dRails, 0.18), (1.0 - S) * EDGE * 0.42 * halo(max(dRails, 0.0), baseW * 1.4)) * mix(0.75, 1.0, S);
  float coreStrip = stroke(p.y, max(baseW * 0.34, 0.7 * PIXEL)) * shimmerCut;

  vec4 col = vec4(mix(c0, c2, 0.35), clamp(max(tickA, railA * 0.9), 0.0, 1.0));
  col = slOver(vec4(mix(c0, c1, clamp(coreStrip * 0.72, 0.0, 1.0)), clamp(centerA, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a * basinMask, 0.0, 1.0));
}`,
});

export const lakebedRipples = defineShape({
  name: 'lakebed-ripples',
  about:
    'Slender horizontal sunlit water ripples gliding across the flat salt lakebed mirror: ' +
    'c0 bright sunlit ripple crests, c1 primary water glint, c2 cool horizontal trough shimmer.',
  params: {
    radius: 0.78,
    /** Number of shallow horizontal ripple bands across the sheet (2..9). */
    ripples: 5,
    /** Sunlit sheen brightness (0.35..1.85). */
    sheen: 1,
    /** Ripple visibility ramp 0..1 (calm glassy at 0, shimmering ripples at 1). */
    amount: 1,
    /** Integer drift cycles per period (1..4). */
    waves: 2,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${LAKE_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float amt = clamp(p_amount, 0.0, 1.0);
  if (amt <= 0.01) return vec4(c0, 0.0);

  float R = max(p_radius, 0.1);
  float dBasin = slBasinSdf(uv, R * 0.92);
  float basinMask = fillw(dBasin, 0.2);
  if (basinMask <= 0.001) return vec4(c0, 0.0);

  float nRip = max(2.0, floor(p_ripples + 0.5));
  float waves = max(1.0, floor(p_waves + 0.5));
  float sh = clamp(p_sheen, 0.25, 2.0);

  // Slender HORIZONTAL water ripples parallel to the horizon, gently undulating across x!
  float phase = p_calm > 0.5 ? 0.0 : U * waves * TURN;
  float bend = 0.032 * sin(uv.x * 4.2 + PLAY * TURN) + 0.018 * cos(uv.x * 7.1 - phase * 0.5);
  float wCoord = (uv.y + bend) * (nRip * 1.45) - phase / TURN;
  float bandIdx = floor(wCoord);
  float distToCrest = abs(fract(wCoord) - 0.5) / max(nRip * 1.45, 1.0);

  // Horizontal dashed sunlit water glints along each ripple band so the surface sparkles organically!
  float dash = 0.5 + 0.5 * sin(uv.x * 5.6 + bandIdx * 2.7 + PLAY * TURN + phase * 0.5);
  float bandW = max((0.009 + 0.009 * min(sh, 1.6)) * (0.45 + 0.55 * dash) * mix(1.0, amt, S), 0.85 * PIXEL);
  float dCrest = distToCrest - bandW;

  float isPix = step(0.001, PIXEL);
  float crestA = S > 0.5
    ? fillw(dCrest, 0.14) * step(mix(0.46, 0.64, isPix), dash) * step(0.18, amt)
    : max(fillw(dCrest, 0.2), EDGE * 0.72 * min(sh, 1.5) * halo(max(dCrest, 0.0), bandW * 2.6 + 0.018)) * (0.25 + 0.75 * dash) * amt;

  // Delicate companion shimmer offset slightly below each sunlit ripple crest (c2 accent; omitted in pixel art to stay crisp).
  float dSub = abs(distToCrest - bandW * 2.2) - max(bandW * 0.42, 0.75 * PIXEL);
  float subA = (S > 0.5 ? fillw(dSub, 0.14) * step(0.68, dash) * step(0.25, amt) : fillw(dSub, 0.2) * 0.42 * dash * amt) * (1.0 - isPix);

  vec4 col = vec4(c2, clamp(subA * mix(0.65, 1.0, S), 0.0, 1.0));
  vec3 crestRgb = mix(c1, c0, clamp(0.45 + 0.5 * min(sh, 1.4) * dash, 0.0, 1.0));
  col = slOver(vec4(crestRgb, clamp(crestA * mix(0.58 + 0.34 * min(sh, 1.4), 1.0, S), 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a * basinMask, 0.0, 1.0));
}`,
});
