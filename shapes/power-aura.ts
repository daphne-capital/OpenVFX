// Shapes for blazing upright power auras: a roaring multi-tongued flame teardrop (`powerFlames`) and a blazing
// floor ring at the feet (`powerRing`).
//
// Both shapes animate strictly from U (0..1 per layer period) with whole-number flow and surge cycles, never T or
// SEED, so sustained and looping auras repeat seamlessly with zero jump at the seam.
import { defineShape } from '../core/define.ts';

// Tiled periodic 2D value noise and 2-octave fbm. Wrapping lattice coordinates by `per` means scrolling by an integer
// multiple of `per.y` over U in 0..1 loops bit-for-bit seamlessly while keeping hash inputs small.
const PERIODIC_NOISE_GLSL = `
float pnoise(vec2 p, vec2 per) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(mod(i, per));
  float b = hash21(mod(i + vec2(1.0, 0.0), per));
  float c = hash21(mod(i + vec2(0.0, 1.0), per));
  float d = hash21(mod(i + vec2(1.0, 1.0), per));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float pfbm(vec2 p, vec2 per) {
  return 0.62 * pnoise(p, per) + 0.38 * pnoise(p * 2.0 + vec2(3.1, 1.7), per * 2.0);
}`;

export const powerFlames = defineShape({
  name: 'power-flames',
  about:
    'A tall engulfing teardrop of upward-licking flame tongues anchored near the bottom of its quad (uv.y = -0.88): ' +
    'c2 outer flame rim, c0 blazing body and c1 hot inner streaks, surging a whole number of times per period. Set ' +
    'coreMix to 1 for the tight hot core hugging the body.',
  params: {
    /** Teardrop base half-width in uv units. */
    width: 0.6,
    /** Teardrop half-height in uv units; anchored at y0 = -0.88 so the base spans [-0.88, -0.88 + 2 * height]. */
    height: 0.7,
    /** Depth and sharpness of the flame-shaped tongues peeling off the sides and crown. */
    tongues: 1,
    /** Strength of the upward-traveling surge pulse. */
    surge: 1,
    /** Surges per layer period. Rounded to a whole number for seamless looping; 0 holds steady. */
    surges: 3,
    /** Upward noise scroll cycles per period. Rounded to a whole number; 0 holds the flames still (reduced motion). */
    flow: 2,
    /** 0 is outer blazing flame tongues (c2/c0/c1), 1 is the tight hot core hugging the body (c0/c1). */
    coreMix: 0,
    /** How sculpted and translucent the middle of the outer sheath is on soft themes (0 solid, 0.65 fiery veil). */
    hollow: 0.56,
    /** Constant per-play random offset, 0..1. */
    phase: 0,
    /** 1 draws opaque cel-shaded flame bands with no see-through paint (flat themes); 0 draws glowing soft flame. */
    solid: 0,
    /** 1 is the flame's own colours; toward 0 every colour flashes hot toward c1. */
    tone: 1,
    opening: 0.2,
    startTone: 0.64,
  },
  glsl: `${PERIODIC_NOISE_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  // Grow the same tongue field through ignition and the looping surge.
  float t0 = clamp(T / p_opening, 0.0, 1.0) - 1.0;
  float rise = t0 * t0 * (2.70158 * t0 + 1.70158);
  float H = p_height * (1.0 + 0.76 * t0 * t0 * t0);
  float W = p_width * (1.0 + 0.5 * rise);
  if (H <= 0.015 || W <= 0.015) return vec4(0.0);

  // Anchor the base near the bottom of the quad so the feet stay pinned as height flares up and drops away.
  float y0 = -0.88;
  float yc = y0 + H;
  float ny = (uv.y - yc) / H;                      // -1 at feet, +1 at nominal flame tip
  float s = clamp(ny * 0.5 + 0.5, 0.0, 1.0);       // 0 at feet, 1 at tip

  // Upward-traveling surge wave: whole number of beats per period so U=0 and U=1 match exactly.
  float surges = floor(p_surges + 0.5);
  float surgeWave = surges > 0.5 ? pow(0.5 - 0.5 * cos(TURN * (U * surges - s * 0.45)), 1.7) : 0.0;
  float surgeAmp = p_surge * surgeWave;

  // Periodic upward-scrolling flame fields: integer multiples of per.y = 4.0 guarantee exact seamless looping.
  float cycles = floor(p_flow + 0.5);
  float vOff = U * 4.0 * cycles;
  float ph = fract(p_phase) * 8.0;

  // Sharp ridged noise produces distinct pointed upward flame tongues instead of soft rounded blobs.
  float raw1 = pnoise(vec2(uv.x * 4.2 + ph, ny * 1.55 - vOff), vec2(8.0, 4.0));
  float ridge1 = pow(1.0 - abs(raw1 * 2.0 - 1.0), 1.45);
  float raw2 = pnoise(vec2(uv.x * 7.8 - ph * 1.3 + 2.1, ny * 2.4 - vOff * 2.0), vec2(16.0, 8.0));
  float ridge2 = pow(1.0 - abs(raw2 * 2.0 - 1.0), 1.65);
  float nFlow = pfbm(vec2(uv.x * 3.2 + ph * 0.6, ny * 1.6 - vOff), vec2(8.0, 4.0));
  float nRibs = pfbm(vec2(uv.x * 8.5 + ph * 0.4, ny * 0.95 - vOff), vec2(8.0, 4.0));

  // Distinct multi-column flame tongues: centre crown + twin shoulder/flank tongues climbing up both sides.
  float colWave = 0.5 + 0.5 * cos(uv.x * 11.0 + (nFlow - 0.5) * 3.0 + ph);
  float tongueRidge = clamp(0.55 * ridge1 + 0.3 * ridge2 + 0.28 * colWave - 0.22, 0.0, 1.0);

  // Subtle whipping sway toward the crown.
  float sway = (pnoise(vec2(ph + 1.9, ny * 1.05 - vOff), vec2(8.0, 4.0)) - 0.5) * 0.14 * p_tongues * s * s;
  float x = uv.x - sway;

  // Upward lick displacement: positive ridges pull ny downward, stretching sharp pointed tongues upward!
  float lickAmt = min(0.28, (0.24 * tongueRidge + 0.12 * (nFlow - 0.4)) * p_tongues) * smoothstep(0.06, 0.85, s);
  float nyL = ny - lickAmt;
  float sL = clamp(nyL * 0.5 + 0.5, 0.0, 1.0);

  // Broad seated teardrop envelope: flares wide right out of the floor ring around legs/torso, then tapers sharply
  // into a licking flame crown above the head. Flank tongues flare outward along the sides.
  float baseSeat = mix(1.26, 0.14, pow(sL, 1.38));
  float flankLick = (0.34 * ridge1 + 0.24 * ridge2 - 0.16) * p_tongues * smoothstep(0.04, 0.42, sL) * (1.0 - 0.22 * sL);
  float localW = max(0.035, W * (baseSeat * (1.0 + 0.15 * surgeAmp) + flankLick));
  float localY = nyL / (1.0 + 0.07 * min(surgeAmp, 2.2));

  // Broaden the bottom curve slightly so the blaze seats firmly into the floor ring rather than pinching above it.
  float yShaped = localY < 0.0 ? -pow(-localY, 1.25) : localY;
  float rTear = length(vec2(x / localW, yShaped));
  float d = (rTear - 1.0) * min(localW, H * 0.62);

  // Smoothly clamp before quad border so extreme tongues or stop flares never show a hard rectangular clip.
  float borderX = 1.0 - smoothstep(0.88, 0.99, abs(uv.x));
  float borderY = 1.0 - smoothstep(0.88, 0.99, abs(uv.y));
  float border = borderX * borderY;

  float heatFlash = clamp(1.0 - p_tone * mix(1.0, p_startTone, t0 * t0), 0.0, 1.0);
  float inward = clamp(-d / max(W * 0.52, 0.05), 0.0, 1.0);
  // Upward flame channels inside the silhouette give roaring vertical energy texture.
  float channels = clamp(0.55 * nRibs + 0.45 * ridge2 + 0.22 * surgeAmp + 0.3 * heatFlash, 0.0, 1.0);

  // Soft-theme coverage: luminous roaring rim and tongues with a sculpted hollow sheath over the torso so the
  // hot inner core and racing vertical streaks read clearly through it.
  float bodySoft = fill(d) * border;
  float edgeEnergy = 1.0 - p_hollow * smoothstep(0.2, 0.78, inward) * (1.0 - 0.55 * s) * (0.85 - 0.52 * channels);
  float haloA = EDGE * (0.52 + 0.2 * surgeAmp + 0.2 * heatFlash) * halo(max(d, 0.0), 0.14 + 0.04 * surgeAmp) * border;
  float aSoft = max(bodySoft * edgeEnergy, haloA);

  // Flat-theme coverage: crisp opaque flame silhouette, zero alpha dithering.
  float aSolid = fill(d) * step(0.02, border);
  float a = mix(aSoft, aSolid, S);

  // Outer flame palette: rich c2 outer licking tips -> vivid c0 body -> c1 only on hot rising channels and surge crests.
  vec3 outerSoft = mix(c2, c0, smoothstep(0.0, 0.32, inward + 0.16 * (channels - 0.4)));
  outerSoft = mix(outerSoft, c1, smoothstep(0.62, 1.02, inward * 0.55 + channels * 0.58 + 0.28 * heatFlash) * 0.78);

  // Three crisp cel-shaded flame bands for toon and pixel themes.
  float band1 = step(0.16, inward + 0.15 * (channels - 0.48));
  float band2 = step(0.6, inward * 0.65 + channels * 0.5 + 0.2 * heatFlash);
  vec3 outerSolid = mix(c2, c0, band1);
  outerSolid = mix(outerSolid, c1, band2 * 0.72);
  vec3 outerCol = mix(outerSoft, outerSolid, S);

  // Inner hot core hugging the body: c0 rim transitioning into a bright c1 heart.
  vec3 coreSoft = mix(c0, c1, smoothstep(0.12, 0.78, inward + 0.22 * channels + 0.3 * heatFlash));
  vec3 coreSolid = mix(c0, c1, step(0.26, inward + 0.18 * (channels - 0.45) + 0.25 * heatFlash));
  vec3 coreCol = mix(coreSoft, coreSolid, S);

  vec3 rgb = mix(outerCol, coreCol, clamp(p_coreMix, 0.0, 1.0));
  rgb = mix(rgb, c1, clamp(heatFlash * (0.48 - 0.14 * S), 0.0, 0.65));

  // Ink outline on the outer roaring flames in outlined themes, scaled down on narrow flame tips so thin tongues
  // keep a crisp hairline edge instead of turning solid ink; keep the inner core bright and un-inked.
  float inkD = d * max(1.0, 0.34 / max(localW, 0.05));
  vec3 finalRgb = mix(inked(rgb, inkD), rgb, clamp(p_coreMix, 0.0, 1.0));
  return vec4(finalRgb, clamp(a, 0.0, 1.0));
}`,
});

export const powerRing = defineShape({
  name: 'power-ring',
  about:
    'A blazing energy ring for the floor under a powering-up fighter: fiery rim with outward-licking heat teeth ' +
    'and inner energy flare, surging a whole number of times per period. Use with space: "ground".',
  params: {
    /** Ring radius in uv units. */
    radius: 0.7,
    /** Ring band thickness in uv units. */
    width: 0.11,
    /** Strength of the outward fiery teeth around the rim. */
    teeth: 1,
    /** Strength of the rhythmic surge. */
    surge: 1,
    /** Surges per layer period (whole number for seamless looping). */
    surges: 3,
    /** Flicker cycles per period (whole number; 0 in reduced motion). */
    flow: 2,
    /** Constant per-play angle offset, 0..1. */
    phase: 0,
    /** 1 for flat themes (opaque rim, no dithered pool); 0 for soft glowing themes. */
    solid: 0,
    /** 1 is normal ring colours; toward 0 flashes hot toward c1. */
    tone: 1,
    opening: 0.2,
    startTone: 0.64,
  },
  glsl: `${PERIODIC_NOISE_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_radius <= 0.015 || p_width <= 0.008) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float surges = floor(p_surges + 0.5);
  float surgeWave = surges > 0.5 ? pow(0.5 - 0.5 * cos(TURN * U * surges), 1.5) : 0.0;
  float surgeAmp = p_surge * surgeWave;

  // Periodic fiery teeth flickering around the outer rim: 12 tongues around the circle, looping cleanly.
  float cycles = floor(p_flow + 0.5);
  float uAng = (ang / TURN + 0.5) * 12.0;
  float nT = pnoise(vec2(uAng + fract(p_phase) * 12.0, U * 4.0 * cycles), vec2(12.0, 4.0));
  float ridgeT = pow(1.0 - abs(nT * 2.0 - 1.0), 1.5);
  float outerTooth = (ridgeT - 0.28) * 0.14 * p_teeth * (1.0 + 0.32 * surgeAmp);

  float t0 = clamp(T / p_opening, 0.0, 1.0) - 1.0;
  float rise = t0 * t0 * (2.70158 * t0 + 1.70158);
  float rad = (p_radius + 0.4 * rise) * (1.0 + 0.04 * surgeAmp);
  float halfW = p_width * 0.5 * (1.0 + 0.2 * surgeAmp);
  float dOuter = r - (rad + halfW + max(0.0, outerTooth));
  float dInner = (rad - halfW) - r;
  float d = max(dOuter, dInner);

  float border = 1.0 - smoothstep(0.88, 0.99, r);
  float ringFill = fill(d);
  float haloA = (1.0 - S) * EDGE * (0.55 + 0.22 * surgeAmp) * halo(max(d, 0.0), p_width * 1.8 + 0.05) * border;
  float poolA = (1.0 - S) * EDGE * (0.28 + 0.15 * surgeAmp) * fill(r - rad) * (0.25 + 0.75 * smoothstep(0.0, rad, r));
  float a = max(ringFill, max(haloA, poolA));

  // Colour: c2 fiery outer rim, c0 blazing ring, c1 hot centre track.
  float heatFlash = clamp(1.0 - p_tone * mix(1.0, p_startTone, t0 * t0), 0.0, 1.0);
  float coreBand = 1.0 - clamp(abs(r - rad) / max(halfW * 0.7, 0.01), 0.0, 1.0);
  vec3 col = mix(c2, c0, smoothstep(-0.02, 0.04, -dOuter));
  col = mix(col, c1, clamp(coreBand * (0.58 + 0.24 * surgeAmp) + heatFlash * 0.45, 0.0, 1.0));
  vec3 solidCol = mix(c2, c0, step(0.018, -dOuter));
  solidCol = mix(solidCol, c1, step(0.58, coreBand + heatFlash * 0.35));
  vec3 rgb = mix(col, solidCol, S);

  // Keep ink outline proportional as the ring thins.
  float inkD = d * max(1.0, 0.06 / max(halfW, 1e-4));
  return vec4(inked(rgb, inkD), clamp(a, 0.0, 1.0));
}`,
});
