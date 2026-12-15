// Shapes for the sweeping-kick sand yard dust fan effect: a rolling ground-hugging dust wave crest and a floor scour fan.
import { defineShape } from '../core/define.ts';

/**
 * A rolling wave of dust seen from the side/three-quarter view as it sweeps outward along +x: anchored flush on the
 * packed sand floor with a tapered trailing tail, rising through layered billowing cloud lobes into a forward-curling
 * breaking crest with a carved front undercut, then flattening cleanly back into the sand.
 * Colours: c0 mid-wave dust body, c1 shaded ground trough & swirl folds, c2 sunlit upper breaking crest.
 */
export const dustWaveCrest = defineShape({
  name: 'dust-wave-crest',
  about: 'A rolling, forward-curling ground dust wave with billowing cloud lobes and a curling undercut that swells and flattens into the sand.',
  params: { height: 0.78, curl: 0.65, thick: 0.7, roll: 0, billow: 0.28, bloom: 0.65 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float h = max(p_height, 0.0);
  float flatCut = mix(0.036, 0.008, smoothstep(0.0, 0.25, EDGE));
  if (h < flatCut) return vec4(0.0);

  // Ground line sits safely inside the quad so ink outlines and soft halos never clip the bottom edge.
  float y0 = -0.68;
  float hy = uv.y - y0;
  float full = 0.34 + 0.66 * clamp(p_thick, 0.15, 1.5);
  float peakH = h * (0.68 + 0.42 * full);

  // Rolling internal billow turbulence scrolling forward along +x as the wave tumbles.
  float n1 = vnoise(vec2(uv.x * 3.1 - p_roll * 1.65 + SEED * 7.1, hy * 3.0 - p_roll * 0.7));
  float n2 = vnoise(vec2(uv.x * 6.4 - p_roll * 2.55 + SEED * 13.7, hy * 5.6 + p_roll * 0.45));
  float turb = ((n1 - 0.5) * 0.68 + (n2 - 0.5) * 0.38) * p_billow;

  // Tapered swept wake ramp: pinches cleanly to zero at the trailing tail (-0.82) so there is no boxy corner.
  float lean = p_curl * 0.32 * max(hy, 0.0);
  vec2 q = vec2(uv.x - lean, hy);
  float xBack = -0.82;
  float xFront = 0.46;
  float s = clamp((q.x - xBack) / (xFront - xBack), 0.0, 1.0);
  float envelope = pow(max(s, 0.0001), 0.92) * pow(max(1.0 - s, 0.0001), 0.3) * 1.98;
  float rampH = peakH * envelope;
  float dRamp = max(max(xBack - q.x, q.x - xFront), max(-q.y, q.y - max(0.0, rampH + turb * peakH * 0.52 * smoothstep(0.05, 0.35, s))));

  // Layered rolling cloud billows rising from the wake up into the curling breaking crest.
  float cShift = p_curl * 0.16 * peakH;
  vec2 pTail = vec2(-0.46, y0 + 0.16 * peakH);
  float rTail = (0.12 + 0.09 * full) * (0.32 + 0.68 * h);
  float dTail = length((uv - pTail) * vec2(0.62, 1.22)) - rTail - turb * 0.12 * peakH;

  vec2 pBack = vec2(-0.14 + cShift * 0.4, y0 + 0.34 * peakH);
  float rBack = (0.19 + 0.14 * full) * (0.35 + 0.65 * h);
  float dBack = length((uv - pBack) * vec2(0.84, 1.08)) - rBack - turb * 0.2 * peakH;

  vec2 pCrest = vec2(0.2 + cShift * 0.9, y0 + 0.54 * peakH);
  float rCrest = (0.24 + 0.16 * full) * (0.35 + 0.65 * h);
  float dCrest = length((uv - pCrest) * vec2(0.92, 1.0)) - rCrest - turb * 0.24 * peakH;

  // Forward-curling overhang lip jutting out ahead of the main roller.
  vec2 pLip = vec2(0.46 + cShift * 1.45, y0 + 0.46 * peakH);
  float rLip = (0.14 + 0.1 * full) * (0.3 + 0.7 * h);
  float dLip = length((uv - pLip) * vec2(0.88, 1.24)) - rLip - turb * 0.18 * peakH;

  // Smooth union of the ramp and rolling cloud billows.
  float k = max(0.11 * peakH, 0.018);
  float b1 = clamp(0.5 + 0.5 * (dTail - dRamp) / k, 0.0, 1.0);
  float d = mix(dTail, dRamp, b1) - k * b1 * (1.0 - b1);

  float b2 = clamp(0.5 + 0.5 * (dBack - d) / k, 0.0, 1.0);
  d = mix(dBack, d, b2) - k * b2 * (1.0 - b2);

  float b3 = clamp(0.5 + 0.5 * (dCrest - d) / k, 0.0, 1.0);
  d = mix(dCrest, d, b3) - k * b3 * (1.0 - b3);

  float b4 = clamp(0.5 + 0.5 * (dLip - d) / k, 0.0, 1.0);
  d = mix(dLip, d, b4) - k * b4 * (1.0 - b4);

  // Carved concave scoop beneath the overhanging curling lip so the front reads as a rolling wave breaker.
  vec2 pScoop = vec2(0.56 + cShift * 1.15, y0 + 0.17 * peakH);
  float rScoop = (0.13 + 0.12 * p_curl) * (0.25 + 0.75 * h);
  float dScoop = length((uv - pScoop) * vec2(0.9, 1.2)) - rScoop;
  float ks = max(0.06 * peakH, 0.015);
  float bs = clamp(0.5 - 0.5 * (-dScoop - d) / ks, 0.0, 1.0);
  d = mix(-dScoop, d, bs) + ks * bs * (1.0 - bs);

  // Anchor bottom cleanly onto the packed sand yard floor with gentle rounded taper at the far ends.
  float floorCut = y0 - uv.y;
  float kf = 0.025;
  float bf = clamp(0.5 - 0.5 * (floorCut - d) / kf, 0.0, 1.0);
  d = mix(floorCut, d, bf) + kf * bf * (1.0 - bf);

  // Strict UV margin mask keeps soft halos and fills safely inside the quad border.
  float borderMask = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float bodyA = fill(d) * borderMask;
  float haloA = EDGE * p_bloom * 0.36 * halo(max(d, 0.0), 0.1 * full + 0.025) * borderMask;
  float alpha = max(bodyA, haloA);

  // Internal rolling curl folds and three-band sunlit dust shading (c1 trough, c0 pale body, c2 sunlit crest).
  float hf = clamp(hy / max(peakH * 0.92, 0.05), 0.0, 1.0);
  float eddy = sin(uv.x * 7.5 - p_roll * 3.0 + hy * 4.5) * 0.09 * smoothstep(0.08, 0.6, h);
  float shade = clamp(hf * 0.8 + (n1 - 0.5) * 0.34 + smoothstep(-0.25, 0.55, uv.x) * 0.18 + eddy, 0.0, 1.0);
  float bandLow = mix(step(0.36, shade), smoothstep(0.16, 0.54, shade), smoothstep(0.0, 0.35, EDGE));
  float bandHigh = mix(step(0.68, shade), smoothstep(0.54, 0.86, shade), smoothstep(0.0, 0.35, EDGE));
  vec3 dustCol = mix(mix(c1, c0, bandLow), c2, bandHigh);

  float inkD = d * max(1.0, 0.13 / max(peakH, 0.04));
  vec3 solidRgb = inked(dustCol, inkD);
  vec3 rgb = mix(mix(c0, c2, bandHigh * 0.65), solidRgb, clamp(bodyA / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * A low, perspective-foreshortened ground-plane sand scour wake carved flush along the yard floor beneath the sweeping
 * kick: horizontal fanned drag grooves and a low leading ground sand lip opening along +x. Use with space: 'ground'.
 * Colours: c0 swept floor trough, c1 leading sand lip, c2 fanned ground drag streaks.
 */
export const sandFanScour = defineShape({
  name: 'sand-fan-scour',
  about: 'A flat ground-plane sand scour wake with fanned drag streaks and a low leading sand lip lying flush along the yard floor.',
  params: { reach: 1.28, inner: 0.12, spread: 0.55, width: 0.16, streaks: 5, fill: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.012);
  if (w < px * 0.9) return vec4(0.0);

  // Measure fan geometry in flat perspective-foreshortened floor space so it lies smoothly along the ground line.
  vec2 q = vec2(uv.x + 0.72, uv.y * 1.15);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float aNorm = abs(ang) / max(p_spread, 0.08);
  float dAng = (abs(ang) - p_spread) * max(r, 0.06);

  float tipTaper = clamp(1.0 - aNorm * aNorm * 0.9, 0.0, 1.0);
  float rimW = w * (0.22 + 0.78 * tipTaper);
  float dFan = max(max(r - p_reach, p_inner - r), dAng);
  float dArc = max(abs(r - p_reach) - rimW * 0.5, dAng);

  // Low swept drag grooves fanning outward along the packed sand surface.
  float rayPeriod = max((2.0 * p_spread) / max(p_streaks, 2.0), 0.14);
  float rayDist = abs(mod(ang + p_spread, rayPeriod) - rayPeriod * 0.5) * max(r, 0.08);
  float streakW = w * 0.28 * smoothstep(p_inner, p_reach * 0.85, r) * (1.0 - smoothstep(p_reach * 0.88, p_reach, r));
  float dStreaks = max(rayDist - streakW, max(dFan + 0.03, p_inner + 0.06 - r));

  // Strict border mask keeps the ground scour safely inside its quad margins.
  float borderMask = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float rimA = fillw(dArc, max(rimW * 2.0, 0.12)) * borderMask;
  float streakA = fillw(dStreaks, max(w * 1.6, 0.1)) * borderMask;
  float bedA = EDGE * p_fill * fill(dFan) * smoothstep(p_inner, p_reach, r) * (1.0 - aNorm * 0.7) * borderMask;

  float dSolid = min(dArc, dStreaks);
  float solidA = max(rimA, streakA);
  float alpha = max(solidA, bedA);

  float isRim = 1.0 - smoothstep(-0.01, 0.01, dArc - dStreaks);
  vec3 markCol = mix(c2, mix(c0, c1, smoothstep(p_reach - rimW * 0.5, p_reach + rimW * 0.35, r)), isRim);
  float inkD = dSolid * max(1.0, 0.1 / max(w, 0.014));
  vec3 solidRgb = inked(markCol, inkD);
  vec3 rgb = mix(c0, solidRgb, clamp(solidA / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
