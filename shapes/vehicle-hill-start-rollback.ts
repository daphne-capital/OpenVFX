// Shapes for vehicle.hill-start-rollback: a vertical clutch pedal travel guide column with graduated ticks and a
// rising amber bite-point band, plus the ribbed clutch pedal pad and lever arm lifting smoothly into the bite zone.
import { defineShape } from '../core/define.ts';

/**
 * Clutch pedal travel track: vertical mechanical guide rail with floor/top end-stops, graduated travel ticks,
 * filled travel gauge behind the lifting pedal, and a glowing horizontal bite-point band that starts as a faint
 * line, widens into a steady luminous band at bite, and cools to nothing as the engine takes the load.
 * Painted in c0 (primary) glowing bite band & active travel fill, c1 (core) hot bite crest, c2 (secondary)
 * machined housing rail & recessed slot.
 */
export const clutchTravelTrack = defineShape({
  name: 'clutch-travel-track',
  about:
    'A vertical clutch pedal travel rail with graduated ticks and a horizontal bite-point band that brightens as the pedal lifts into engagement.',
  params: {
    /** Normalized bite-point height along the travel column (0.2..0.8). */
    biteHeight: 0.5,
    /** Normalized pedal travel position from floor (0) to released top (1). */
    travel: 0.5,
    /** Intensity of the glowing bite-point band (0..1.3). */
    bandGlow: 1.0,
    /** Warmth and glow spread multiplier (0.35..2.0). */
    warmth: 1.0,
    /** Overall entry/exit scale (0..1.15). */
    scale: 1.0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `float sdRoundBoxClutch(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float biteH = clamp(p_biteHeight, 0.2, 0.8);
  float trav = clamp(p_travel, 0.0, 1.0);
  float glowAmt = clamp(p_bandGlow, 0.0, 1.3);
  float warm = clamp(p_warmth, 0.35, 2.0);

  // Vertical travel coordinates: floor at y = -0.60, released top at y = +0.60.
  float yBot = -0.60;
  float yTop = 0.60;
  float biteY = mix(yBot + 0.12, yTop - 0.12, biteH);
  float pedalY = mix(yBot + 0.05, yTop - 0.05, trav);

  // Bold machined pedal travel guide column & recessed vertical channel slot.
  float dRail = sdRoundBoxClutch(p, vec2(0.35, 0.75), 0.09);
  float dSlot = sdRoundBoxClutch(p, vec2(0.19, 0.62), 0.05);

  // Side bite-point bracket lugs jutting left & right at biteY to anchor the bite zone.
  float dTabL = sdRoundBoxClutch(p - vec2(-0.42, biteY), vec2(0.105, 0.062), 0.024);
  float dTabR = sdRoundBoxClutch(p - vec2(0.42, biteY), vec2(0.105, 0.062), 0.024);
  float dBody = min(dRail, min(dTabL, dTabR));

  // Horizontal bite-point band: starts as a slim hairline while lifting, swells into a wide steady band on bite.
  float bandStrength = clamp(glowAmt, 0.0, 1.0);
  float bandHalfH = mix(0.012, 0.082, smoothstep(0.15, 0.92, bandStrength));
  float bandHalfW = mix(0.44, 0.62, smoothstep(0.15, 0.92, bandStrength));
  float dBand = sdRoundBoxClutch(p - vec2(0.0, biteY), vec2(bandHalfW, bandHalfH), bandHalfH * 0.65);

  // Graduated horizontal tick notches along left and right rails (5 evenly spaced stops).
  float yStep = clamp(floor((p.y - yBot) / 0.30 + 0.5), 0.0, 4.0);
  float tickY = yBot + yStep * 0.30;
  float dTickL = sdRoundBoxClutch(p - vec2(-0.27, tickY), vec2(0.048, 0.016), 0.006);
  float dTickR = sdRoundBoxClutch(p - vec2(0.27, tickY), vec2(0.048, 0.016), 0.006);
  float dTicks = min(dTickL, dTickR);

  // Lit lower travel fill below the lifting pedal inside the channel slot.
  float fillMask = step(p.y, pedalY) * (1.0 - smoothstep(-0.01, 0.02, dSlot));
  // Proximity to the bite band warms the rail and bracket lugs when biting.
  float nearBite = exp(-abs(p.y - biteY) * 5.8) * smoothstep(0.25, 0.95, bandStrength);

  vec3 railCol = c2 * mix(0.54, 0.76, smoothstep(-0.75, 0.75, p.y));
  vec3 slotCol = c2 * 0.34;

  if (p_solid > 0.5) {
    float bandOn = step(0.06, glowAmt);
    float dAll = min(dBody, bandOn > 0.5 ? dBand : 10.0);
    float cov = fillw(dAll, 0.26);
    if (cov < 0.002) return vec4(0.0);

    float inSlot = fillw(dSlot, 0.22);
    float inTick = fillw(dTicks, 0.20);
    float inBand = bandOn * fillw(dBand, 0.20);

    vec3 slotFill = mix(slotCol, mix(c2, c0, 0.72), fillMask);
    vec3 col = mix(railCol, slotFill, inSlot);
    col = mix(col, c0, inTick * (0.48 + 0.45 * nearBite));
    // Bite band transitions from subtle warm line to vivid c0 primary with hot c1 core center strip.
    float bandCore = fillw(abs(p.y - biteY) - bandHalfH * 0.38, 0.18) * step(abs(p.x), bandHalfW - 0.06) * step(0.52, glowAmt);
    vec3 bandCol = mix(mix(c2, c0, clamp(0.45 + 0.55 * bandStrength, 0.0, 1.0)), c1, bandCore * 0.68);
    col = mix(col, bandCol, inBand);
    float dInk = min(dBody, min(abs(dSlot) + 0.006, bandOn > 0.5 ? dBand : 10.0));
    return vec4(inked(col, dInk), cov);
  }

  float bodyCov = fillw(dBody, 0.22);
  float slotCov = fillw(dSlot, 0.20);
  float tickCov = fillw(dTicks, 0.18);
  float bandOn = step(0.04, glowAmt);
  float bandCov = bandOn * fillw(dBand, 0.18);
  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));

  float bandHalo = EDGE * (0.28 + 0.28 * warm) * smoothstep(0.08, 1.05, glowAmt) * halo(max(dBand, 0.0), 0.20 * (0.7 + 0.28 * warm)) * quadGuard;
  float bandA = bandCov * clamp(0.18 + 0.88 * smoothstep(0.05, 0.95, glowAmt), 0.0, 1.0);
  float solidA = max(bodyCov * 0.95, bandA);
  float alpha = clamp(max(solidA, bandHalo), 0.0, 1.0);

  vec3 slotFill = mix(slotCol, mix(c2, c0, 0.76), fillMask);
  vec3 railLit = mix(railCol, c0, nearBite * 0.40);
  vec3 baseCol = mix(railLit, slotFill, slotCov);
  baseCol = mix(baseCol, mix(c0, c1, 0.3 * (1.0 - step(0.5, p_onLight))), tickCov * (0.48 + 0.48 * nearBite));

  float hiAmt = mix(0.76, 0.26, step(0.5, p_onLight));
  float bandCenter = 1.0 - smoothstep(0.0, max(bandHalfH, 0.008), abs(p.y - biteY));
  vec3 bandCol = mix(c0, c1, clamp(bandCenter * smoothstep(0.25, 1.05, glowAmt) * hiAmt, 0.0, 0.90));
  baseCol = mix(baseCol, bandCol, bandA);

  vec3 haloCol = mix(c0, c1, 0.28 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(haloCol, baseCol, clamp(solidA / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * Ribbed clutch pedal pad, pivoting lever arm, and crisp side alignment chevrons riding vertically
 * up the travel column as the driver lifts the foot off the floor into the clutch bite point.
 * Painted in c0 (accent) pedal tread plate & bite chevrons, c1 (core) hot bite contact highlight,
 * c2 (secondary) recessed tread grooves & forged steel arm.
 */
export const clutchPedalPad = defineShape({
  name: 'clutch-pedal-pad',
  about:
    'A ribbed clutch pedal pad with bold side alignment chevrons and lever arm that lifts up the travel slot and illuminates at the bite point.',
  params: {
    /** Normalized pedal travel 0 (depressed floor) to 1 (released top). */
    travel: 0.5,
    /** Bite engagement intensity 0..1.25 (brightens contact chevrons and tread rim). */
    bite: 1.0,
    /** Overall entry/exit scale 0..1.25. */
    scale: 1.0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `float sdBoxPedal(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

// Exact SDF of a right-pointing isosceles wedge with base at x = 0, y in [-w, +w], and tip at (h, 0).
float sdWedgeRight(vec2 p, float h, float w) {
  vec2 q = vec2(p.x, abs(p.y));
  vec2 a = vec2(h, 0.0);
  vec2 b = vec2(0.0, w);
  vec2 e1 = b - a;
  vec2 pa1 = q - a;
  float d1 = length(pa1 - e1 * clamp(dot(pa1, e1) / max(dot(e1, e1), 1e-5), 0.0, 1.0));
  float d2 = length(vec2(q.x, max(q.y - w, 0.0)));
  float d = min(d1, d2);
  float s = max(-q.x, (q.x * w + q.y * h - w * h) / max(length(vec2(w, h)), 1e-5));
  return s < 0.0 ? -d : d;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.25);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float trav = clamp(p_travel, 0.0, 1.0);
  float bite = clamp(p_bite, 0.0, 1.25);
  float pedalY = mix(-0.55, 0.55, trav);

  // Local coordinates relative to the rising clutch pedal pad.
  vec2 q = p - vec2(0.0, pedalY);

  // Pivoting forged steel lever arm extending upward from behind the pedal pad.
  float armH = max(0.08, 0.69 - pedalY) * 0.5;
  float armMidY = pedalY + armH;
  float dArm = sdBoxPedal(p - vec2(0.0, armMidY), vec2(0.062, armH), 0.020);

  // Bold rectangular ribbed clutch pedal pad.
  float dPad = sdBoxPedal(q, vec2(0.285, 0.155), 0.040);

  // Bold left & right inward-pointing alignment wedges hugging the pedal edges.
  float dChevL = sdWedgeRight(vec2(q.x + 0.49, q.y), 0.145, 0.088);
  float dChevR = sdWedgeRight(vec2(-q.x + 0.49, q.y), 0.145, 0.088);
  float dChevs = min(dChevL, dChevR);

  // Four horizontal rubber grip tread ribs carved across the face of the pedal pad.
  float ribY = clamp(floor(q.y / 0.060 + 0.5), -2.0, 2.0) * 0.060;
  float dGroove = sdBoxPedal(vec2(q.x, q.y - ribY), vec2(0.22, 0.014), 0.005);

  float dAll = min(min(dPad, dArm), dChevs);
  if (dAll > 0.35) return vec4(0.0);

  if (p_solid > 0.5) {
    float cov = fillw(dAll, 0.22);
    if (cov < 0.002) return vec4(0.0);
    float inPad = fillw(dPad, 0.20);
    float inChev = fillw(dChevs, 0.18);
    float inGroove = fillw(dGroove, 0.18) * inPad;
    vec3 armCol = c2 * 0.66;
    vec3 padCol = mix(c0, c1, clamp(bite * 0.32, 0.0, 0.45));
    padCol = mix(padCol, c2 * 0.42, inGroove * 0.85);
    vec3 chevCol = mix(c0, c1, clamp(bite * 0.52, 0.0, 0.65));
    vec3 col = mix(armCol, padCol, inPad);
    col = mix(col, chevCol, inChev);
    return vec4(inked(col, dAll), cov);
  }

  float bodyCov = fillw(dAll, 0.18);
  float padCov = fillw(dPad, 0.18);
  float chevCov = fillw(dChevs, 0.16);
  float grooveCov = fillw(dGroove, 0.18) * padCov;
  float rimMask = fillw(dPad - 0.024, 0.22) * (1.0 - padCov);

  float glowA = EDGE * (0.40 + 0.44 * bite) * halo(max(min(dPad, dChevs), 0.0), 0.105);
  float solidA = max(bodyCov, rimMask * 0.68);
  float alpha = clamp(max(solidA, glowA), 0.0, 1.0);

  float hiAmt = mix(0.62, 0.22, step(0.5, p_onLight));
  vec3 armCol = c2 * 0.55;
  vec3 padCol = mix(c0, c1, clamp(bite * 0.38 * hiAmt, 0.0, 0.72));
  padCol = mix(padCol, c2 * 0.36, grooveCov * 0.82);
  vec3 chevCol = mix(c0, c1, clamp(bite * 0.62 * hiAmt, 0.0, 0.85));

  vec3 fgCol = mix(armCol, padCol, padCov);
  fgCol = mix(fgCol, chevCol, chevCov);
  fgCol = mix(c2 * 0.36, fgCol, clamp(bodyCov / max(solidA, 0.001), 0.0, 1.0));

  vec3 glowCol = mix(c0, c1, 0.3 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(glowCol, fgCol, clamp(solidA / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
