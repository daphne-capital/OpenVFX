// Shapes for water.electrolysis-sparkle-pools: a sealed sci-fi colony pool basin, its pale overhead
// skin sheen bent by slow traveling ripples into moving rows of pale arcs, calm sweeping surface
// ripples, and symmetric perimeter electrode emitters. All motion is driven by U (0..1 per period)
// with whole-cycle frequencies so loops close seamlessly without reading T or SEED.
import { defineShape } from '../core/define.ts';

// Shared elongated chamfered-octagon colony pool basin SDF in isotropic uv space (-1..1).
// Distinct architectural bevelled corners so it reads as a sealed colony basin rather than a generic circle or box.
const BASIN_GLSL = `
float espSmax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
  return max(a, b) + h * h * k * 0.25;
}
float espBasinSdf(vec2 uv, float rx, float ry) {
  vec2 b = vec2(rx, ry);
  vec2 q = abs(uv) - b;
  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  // Crisp 45-degree chamfer on all four corners for an octagonal colony pool basin.
  float chamferCut = (abs(uv.x) + abs(uv.y)) * 0.70710678 - (rx + ry - 0.28) * 0.70710678;
  return espSmax(boxD, chamferCut, 0.07);
}
vec4 espOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/** The sealed colony pool water basin: luminous meniscus rim shading into deep recessed water. */
export const electrolysisBasin = defineShape({
  name: 'electrolysis-basin',
  about:
    'An architectural chamfered colony pool basin shading from c0 shallow water and luminous meniscus ' +
    'rim into c1 deep basin water, with subtle submerged tile seams and a c2 meniscus crest.',
  thin: '',
  params: {
    rx: 0.88,
    ry: 0.62,
    /** 0.1 shallow bright water .. 1.0 deep rich basin. */
    depth: 0.55,
    /** 0..1 calm factor: lower values add more subtle floor caustic shimmer. */
    calm: 0.45,
    /** Per-play phase 0..1. */
    phase: 0,
  },
  glsl: `${BASIN_GLSL}
vec4 shape(vec2 uv) {
  float d = espBasinSdf(uv, p_rx, p_ry);
  float inside = fill(d);
  float ang = 6.2831853 * (U + p_phase);
  vec2 drift = vec2(cos(ang), sin(ang)) * 0.32;

  // Normalised depth inward from the basin wall (0 at rim, 1 in deep interior).
  float inner = clamp(-d / max(p_ry * 0.78, 0.05), 0.0, 1.0);
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);

  // Subtle submerged colony floor tile seams + periodic gentle caustic shimmer.
  vec2 gridUv = uv * 4.2;
  vec2 cell = abs(fract(gridUv) - 0.5);
  float seamDist = min(0.5 - cell.x, 0.5 - cell.y);
  float tileLine = (1.0 - smoothstep(0.012, 0.05, seamDist)) * smoothstep(0.12, 0.38, inner) * (1.0 - 0.52 * p_depth);
  float causticN = vnoise(uv * 3.6 + drift) * 0.6 + vnoise(uv * 6.2 - drift * 1.1) * 0.4;
  float shimmer = smoothstep(0.48, 0.86, causticN) * (0.22 + 0.34 * (1.0 - p_calm));

  // Depth blend: shallow shelf in c0 (primary), deepening smoothly (or cleanly stepped in flat themes) into c1 (secondary).
  float depthCurve = smoothstep(0.06, 0.88, pow(inner, mix(1.5, 0.48, p_depth)));
  float steppedDepth = mix(depthCurve, floor(depthCurve * 2.99 + 0.12) / 2.0, flatMode * 0.8);
  vec3 water = mix(c0, c1, clamp(steppedDepth * (0.32 + 0.68 * p_depth), 0.0, 1.0));

  // Gently darken the central trough by scaling the role colour (keeps every recolour intact).
  water *= 1.0 - (0.06 + 0.36 * p_depth) * inner * inner;

  // Floor tile grid and gentle soft caustics.
  water = mix(water, c0, clamp(tileLine * 0.22 + shimmer * (1.0 - flatMode) * 0.2, 0.0, 0.42));

  // Inner stepped bevel shelf just inside the rim for crisp sci-fi architectural framing.
  float bevelD = abs(d + 0.095) - 0.012;
  float bevelMask = fillw(bevelD, 0.14) * inside;
  water = mix(water, c0, bevelMask * mix(0.32, 0.45, flatMode));

  // Luminous meniscus rim tracing the basin wall.
  float rimW = mix(0.036, 0.048, flatMode);
  float dRim = abs(d + rimW * 0.85) - rimW * 0.5;
  float rimMask = fillw(dRim, 0.16) * inside;
  vec3 rimCol = mix(c0, c2, 0.45 + 0.12 * sin(ang));
  water = mix(water, rimCol, rimMask * mix(0.68, 0.88, flatMode));

  // Soft outer pool-hall ambient halo on soft themes only.
  float outerHalo = EDGE * 0.4 * halo(max(d, 0.0), 0.15) * smoothstep(-0.02, 0.01, d);
  float alpha = max(inside, outerHalo);
  vec3 col = mix(c0, inked(water, d), clamp(inside * 1.2, 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * The overhead pale sheen band lying across the still pool skin, catching overhead light in an
 * even glossy band that each slow ripple bends into a moving row of pale curved arcs that settle back flat.
 */
export const poolSkinSheen = defineShape({
  name: 'pool-skin-sheen',
  about:
    'A glossy overhead sheen band of c0 and c1 lying across the still pool surface, bent by slow ' +
    'ripples into a moving row of curved pale c2 and c0 arcs that settle back flat.',
  thin: '',
  params: {
    rx: 0.88,
    ry: 0.62,
    /** Width of the overhead light sheen band in uv units. */
    width: 0.34,
    /** Tilt angle of the overhead sheen band in radians. */
    angle: 0.32,
    /** 0 lively bending ripple arcs .. 1 glassy flat even sheen. */
    calm: 0.45,
    /** Whole number of ripple waves bending the sheen band at once. */
    bands: 3,
    /** Whole wave cycles per period (0 for reduced motion). */
    cycles: 1,
    /** Per-play phase 0..1. */
    phase: 0,
  },
  glsl: `${BASIN_GLSL}
vec4 shape(vec2 uv) {
  float dBasin = espBasinSdf(uv, p_rx, p_ry);
  float innerClip = fill(dBasin + 0.048);
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Sheen coordinates: sx runs along the overhead light panel reflection, sy across its width.
  vec2 suv = rot2(p_angle) * uv;
  float bands = max(1.0, floor(p_bands + 0.5));
  float cycles = floor(p_cycles + 0.5);

  // At calm=1 the sheen lies glassy flat; at calm=0 slow ripples bend it into a moving row of curved arcs.
  float act = 1.0 - 0.86 * p_calm;

  // Gentle long-wave undulation so the overhead band bows smoothly without zig-zagging.
  float travel = cycles * U + p_phase;
  float longWave = 6.2831853 * (suv.x * (0.48 + 0.14 * bands) - travel);
  float sy = suv.y - act * 0.036 * sin(longWave);

  // Traveling slow ripple phase arching softly across the band (parabolic bow along sy).
  float arcFreq = 0.72 + bands * 0.34;
  float wavePos = (suv.x + 0.3 * sy * sy) * arcFreq - travel;
  float waveAng = wavePos * 6.2831853;
  float crest = 0.5 + 0.5 * cos(waveAng);

  // Band width stays strictly within halfW, pinching gently in troughs and swelling smoothly on curved crests.
  float halfW = max(p_width * 0.5, 0.045);
  float localHalf = halfW * (0.7 + 0.3 * mix(crest, 1.0, p_calm));
  float dBand = abs(sy) - localHalf;

  // Inner pale curved arc ribbon: bows smoothly along each ripple crest and flattens back as calm approaches 1.
  float syCrest = sy - act * 0.052 * sin(waveAng);
  float dCoreArc = abs(syCrest) - max(localHalf * (0.34 + 0.22 * crest), 0.02);

  // Parallel refracted edge highlight tracing the curved sheen rim.
  float dRimBand = abs(abs(sy) - localHalf * 0.8) - max(halfW * 0.14, 0.9 * px);

  // Soft themes: silky even overhead light band + luminous refracted curved sheen crests.
  float softBase = (1.0 - smoothstep(0.0, halfW * 0.62 + 0.05, max(dBand, 0.0))) * (0.48 + 0.32 * p_calm + 0.24 * crest);
  float softCore = (1.0 - smoothstep(0.0, 0.048, max(dCoreArc, 0.0))) * (0.45 + 0.55 * mix(pow(crest, 1.15), 1.0, p_calm));
  float softRim = (1.0 - smoothstep(0.0, 0.04, max(dRimBand, 0.0))) * (0.35 + 0.65 * (1.0 - crest));
  float softA = clamp(max(softBase * 0.7, max(softCore * 0.86, softRim * 0.65)), 0.0, 1.0);

  // Flat themes (toon & pixel): crisp zero-dither cel sheen band that curves and separates cleanly into pale arcs.
  float flatBase = fillw(dBand, 0.2);
  float flatCore = fillw(dCoreArc, 0.16) * step(0.28 * act, crest);
  float flatRim = fillw(dRimBand, 0.16);
  // When active ripples pass, subtle gaps open between curved arcs; at higher calm they join into an even strip.
  float flatA = flatBase * step(0.16 * act, crest + 0.22 * p_calm);
  flatA = clamp(max(flatA, flatCore), 0.0, 1.0);

  float a = mix(softA, flatA, flatMode) * innerClip;

  // Colour layers: c1 (primary) silky outer reflection, c2 (accent) refracted arc rim, c0 (core) bright specular crest.
  vec3 softCol = mix(c1, c2, clamp(softRim * 0.85 + 0.25 * (1.0 - crest), 0.0, 1.0));
  softCol = mix(softCol, c0, clamp(softCore * 0.78, 0.0, 1.0));

  vec3 flatCol = mix(c1, c2, clamp(flatRim + 0.38 * (1.0 - flatCore), 0.0, 1.0));
  flatCol = mix(flatCol, c0, flatCore);

  vec3 col = mix(softCol, flatCol, flatMode);
  return vec4(col, a);
}`,
});

/**
 * Calm, sweeping surface ripple arcs gliding across the colony pool skin in sync with the sheen.
 * Clean crescent wavefronts rather than busy overlapping circles so the water reads calm and glassy.
 */
export const poolRippleArcs = defineShape({
  name: 'pool-ripple-arcs',
  about:
    'Sweeping curved water ripple arcs of c0 and c1 gliding slowly across the pool skin and thinning cleanly before the basin wall.',
  thin: '',
  params: {
    rx: 0.88,
    ry: 0.62,
    /** 0 prominent lively ripple arcs .. 1 quiet slender whisper-arcs. */
    calm: 0.45,
    /** Number of ripple wavefronts across the pool. */
    bands: 3,
    /** Tilt angle aligned with or gently oblique to the sheen. */
    angle: 0.32,
    /** Whole wave cycles per period (0 for reduced motion). */
    cycles: 1,
    /** Per-play phase 0..1. */
    phase: 0,
  },
  glsl: `${BASIN_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float dBasin = espBasinSdf(uv, p_rx, p_ry);
  float innerClip = fill(dBasin + 0.055);
  float wallFade = smoothstep(0.05, 0.24, -dBasin);
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);

  float bands = max(1.0, floor(p_bands + 0.5));
  float cycles = floor(p_cycles + 0.5);
  float travel = cycles * U + p_phase;
  float act = 1.0 - 0.64 * p_calm;

  // Gently arched parallel wavefronts gliding along the pool, bowing smoothly like real still-water ripples.
  vec2 ruv = rot2(p_angle) * uv;
  float freq = 0.85 + bands * 0.52;
  // Subtle parabolic bow across ruv.y turns straight waves into graceful curved water arcs.
  float bow = 0.22 * ruv.y * ruv.y + 0.06 * sin(ruv.y * 5.0);
  float waveCoord = (ruv.x + bow) * freq - travel;
  float cell = fract(waveCoord);
  float dWave = abs(cell - 0.5) / freq;

  // Break each wavefront softly toward the pool edges and vary intensity in calm clusters.
  float arcEnvelope = smoothstep(0.02, 0.3, 0.55 - abs(ruv.y) * 0.65) * (0.55 + 0.45 * cos(ruv.y * 4.2 + floor(waveCoord) * 1.7));

  // Secondary faint counter-ripple from the basin corner for realistic water refraction depth.
  float rCorner = length((uv - vec2(-0.36, -0.14)) * vec2(0.85, 1.15));
  float freq2 = 0.95 + bands * 0.42;
  float w2 = fract(rCorner * freq2 - travel + 0.35);
  float dCorner = abs(w2 - 0.5) / freq2;
  float cornerEnv = smoothstep(0.08, 0.26, rCorner) * (1.0 - smoothstep(0.55, 0.95, rCorner));

  // Width: broader when lively, slender when calm, always thick enough to read cleanly in pixel themes.
  float baseW = max((0.024 + 0.024 * act) * mix(1.0, 1.25, flatMode), 0.95 * px);
  float w1 = baseW * arcEnvelope;
  float w2m = baseW * 0.72 * cornerEnv;

  // Soft-theme glowing ripple arcs.
  float soft1 = max(stroke(dWave, w1), EDGE * 0.5 * halo(max(dWave - w1 * 0.5, 0.0), w1 * 2.2 + 0.018)) * wallFade * (0.52 + 0.48 * act);
  float soft2 = max(stroke(dCorner, w2m), EDGE * 0.42 * halo(max(dCorner - w2m * 0.5, 0.0), w2m * 2.0 + 0.015)) * wallFade * (0.35 + 0.4 * act);
  float softA = clamp(max(soft1, soft2), 0.0, 1.0);

  // Flat-theme crisp solid ripple lines (zero dither).
  float fw1 = w1 * wallFade;
  float fw2 = w2m * wallFade;
  float flat1 = stroke(dWave, max(fw1, 0.8 * PIXEL)) * step(0.75 * px, fw1);
  float flat2 = stroke(dCorner, max(fw2, 0.8 * PIXEL)) * step(0.75 * px, fw2);
  float flatA = clamp(max(flat1, flat2), 0.0, 1.0);

  float a = mix(softA, flatA, flatMode) * innerClip;

  // Colour: c0 (accent) primary ripple arc, brightening toward c1 (core) on crossing crests, c2 (primary) subtle body.
  float crossHit = clamp(min(soft1, soft2) * 2.4 + 0.32 * arcEnvelope, 0.0, 1.0);
  vec3 col = mix(c0, c1, crossHit * 0.48);
  col = mix(col, c2, 0.16 * (1.0 - crossHit));
  return vec4(col, a);
}`,
});

/**
 * Symmetric pale colony electrode emitters inset cleanly along the top and bottom pool rails,
 * pulsing softly in turn. Loop strictly capped at 8 iterations.
 */
export const poolElectrodes = defineShape({
  name: 'pool-electrodes',
  about:
    'Up to 8 symmetric electrode emitters inset along the colony pool rails, glowing with c0 and c2 and pulsing to c1 in sequence.',
  thin: '',
  params: {
    rx: 0.88,
    ry: 0.62,
    /** Number of electrodes (1..8). */
    count: 6,
    /** Pulse wave cycles per loop (0 for reduced motion). */
    cycles: 1,
    /** Per-play phase 0..1. */
    phase: 0,
  },
  glsl: `${BASIN_GLSL}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float cycles = floor(p_cycles + 0.5);
  float flatMode = 1.0 - smoothstep(0.15, 0.3, EDGE);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec4 outCol = vec4(0.0);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < n) {
      // Arrange electrodes symmetrically along the north (+1) and south (-1) rails inside the basin wall.
      float side = mod(fi, 2.0) * 2.0 - 1.0;
      float pairIdx = floor(fi * 0.5);
      float perSide = floor((n + (side < 0.0 ? 1.0 : 0.0)) * 0.5);
      float fracX = (pairIdx + 0.5) / max(perSide, 1.0) - 0.5;
      vec2 pos = vec2(fracX * p_rx * 1.24, side * p_ry * 0.76);

      // Gentle sequential pulse traveling around the array.
      float beat = 0.5 + 0.5 * cos(6.2831853 * (cycles * U - fi / n + p_phase));
      float rTip = max(mix(0.052, 0.064, flatMode) * (0.86 + 0.24 * beat), 1.3 * px);

      // Symmetric inward-pointing electrode prong + glowing round cap (points toward pool centre on both rails).
      vec2 q = uv - pos;
      float inwardY = q.y * (-side);
      float dCap = length(q) - rTip;
      float dProng = length(vec2(q.x, inwardY - clamp(inwardY, 0.0, rTip * 1.15))) - rTip * 0.44;
      float d = min(dCap, dProng);

      // Scale ink distance on small nodes so toon outlines stay delicate and crisp instead of heavy black blobs.
      float inkD = d * max(1.0, 0.14 / max(rTip, 1e-4));
      float bodyA = fillw(d, 0.12);
      float haloA = EDGE * (0.55 + 0.45 * beat) * halo(max(dCap, 0.0), rTip * 2.5 + 0.028);
      float a = clamp(max(bodyA, haloA), 0.0, 1.0);

      // Colour: c0 (primary) housing, c2 (accent) energized rim, c1 (core) hot glowing tip centre.
      float coreMask = fillw(length(q) - rTip * 0.5, 0.1);
      vec3 nodeCol = mix(c0, c2, 0.42 + 0.42 * beat);
      nodeCol = mix(nodeCol, c1, clamp(coreMask * (0.68 + 0.32 * beat), 0.0, 1.0));
      nodeCol = mix(nodeCol, inked(nodeCol, inkD), bodyA);

      outCol = espOver(vec4(nodeCol, a), outCol);
    }
  }
  return outCol;
}`,
});
