// Shapes for the goggle fog clearing effect: an iconic ski goggle frame with central nose-bridge notch,
// top airflow vents and mirrored lens glaze, plus an interior breath condensation veil that swells on exhale
// and wipes cleanly away from the top vents when cleared.
import { defineShape } from '../core/define.ts';

// Shared ski-goggle visor SDF: wide rounded alpine shield with a smooth central nose-bridge cutout at the bottom.
const GOGGLE_SDF_GLSL = `
float goggleVisorSdf(vec2 uv, float hw, float hh) {
  // Gently curved wide rounded shield.
  vec2 p = uv;
  // Subtle ergonomic brow arch: top rises slightly in the centre, temples droop slightly.
  p.y += 0.045 * (uv.x * uv.x) / max(hw * hw, 0.05);
  float corner = hh * 0.58;
  vec2 q = abs(p) - vec2(hw - corner, hh - corner);
  float dBox = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  // Classic rounded nose-bridge arch cut into the lower centre of the ski goggle.
  vec2 noseP = (uv - vec2(0.0, -hh * 1.05)) / vec2(hw * 0.25, hh * 0.62);
  float dNose = (1.0 - length(noseP)) * (hh * 0.45);
  return max(dBox, dNose);
}`;

/** Ski goggle frame & mirrored visor: c0 padded frame & seal, c1 mirrored lens rim & top vents, c2 alpine sun glare. */
export const skiGoggles = defineShape({
  name: 'ski-goggles',
  about: 'A ski goggle frame with nose-bridge cutout, upper vent ports, mirrored lens coating and diagonal alpine glare.',
  params: {
    /** Outer goggle half-width in uv units (leave >=0.22 margin for halos). */
    halfW: 0.74,
    /** Outer goggle half-height in uv units. */
    halfH: 0.44,
    /** Sweeping glare shift during vent-clear reveal (0 idle .. 1 bright clear sweep). */
    clearGleam: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play random glare offset. */
    phase: 0,
  },
  glsl: `${GOGGLE_SDF_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float hw = p_halfW;
  float hh = p_halfH;

  float dOuter = goggleVisorSdf(uv, hw, hh);
  float frameThick = 0.095;
  float dLens = goggleVisorSdf(uv, hw - frameThick, hh - frameThick * 0.92);
  float dRim = abs(dLens) - max(0.024, 0.7 * PIXEL);

  // Small row of top airflow vent slots cut along the upper goggle brow frame.
  float inVentBand = step(hh - frameThick * 0.9, uv.y) * step(uv.y, hh - 0.012) * step(abs(uv.x), hw * 0.56);
  float ventCell = abs(fract(uv.x * 7.5 + 0.5) - 0.5);
  float onVent = inVentBand * step(ventCell, 0.24);

  // Diagonal alpine sun-glare reflection across the mirrored ski lens (sweeps brightly when p_clearGleam > 0).
  float diag = uv.x * 0.72 + uv.y * 0.68;
  float sweepX = mix(-0.18 + 0.1 * sin(6.2831853 * (U + p_phase)), -0.95 + 1.9 * p_clearGleam, step(0.01, p_clearGleam));
  float glareW = mix(0.24, 0.22, step(0.01, p_clearGleam));
  float glareBand = 1.0 - smoothstep(0.03, glareW, abs(diag - sweepX));
  float glareSub = 1.0 - smoothstep(0.02, 0.08, abs(diag - (sweepX + 0.24)));

  float inFrame = fill(dOuter);
  float inLens = fillw(dLens, hh * 0.8);
  float onRim = fillw(dRim, 0.05);

  // Colour painting: rich c0 padded frame, luminous c1 mirrored lens & vents, crisp c2 alpine glare.
  float shade = 0.82 + 0.24 * smoothstep(-hh, hh, uv.y - uv.x * 0.25);
  vec3 frameCol = c0 * shade;
  frameCol = mix(frameCol, c1, onVent * 0.88);

  // Mirrored gradient inside the ski lens (rich non-blown-out mirrored tint with crisp alpine diagonal glare).
  float lensGrad = smoothstep(-hh, hh, uv.y * 0.85 - uv.x * 0.2);
  vec3 lensCol = mix(mix(c0 * 0.58, c1 * 0.82, 0.52), c1 * 0.92, clamp(0.28 + 0.72 * lensGrad, 0.0, 1.0));
  float gleamAmt = mix(0.32, 0.88, step(0.01, p_clearGleam));
  lensCol = mix(lensCol, c2, clamp(max(glareBand * gleamAmt, glareSub * 0.42) * (1.0 - 0.18 * S), 0.0, 0.88));

  vec3 col = mix(frameCol, lensCol, inLens);
  col = mix(col, c2, onRim * (0.55 - 0.25 * S));

  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.32 * halo(max(dOuter, 0.0), 0.13);
  float edgeMask = 1.0 - smoothstep(0.88, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(inFrame, haloA * edgeMask);
  vec3 outCol = mix(c1, inked(col, dOuter), clamp(inFrame / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Interior breath condensation veil spreading across the ski lens: c0 fog cloud, c1 frosted seal rim, c2 sunlit mist crest. */
export const breathVeil = defineShape({
  name: 'breath-veil',
  about: 'A warm-breath condensation fog veil blooming upward from the ski goggle nose bridge and wiping away from the top vents.',
  params: {
    /** Outer goggle half-width matching skiGoggles. */
    halfW: 0.74,
    /** Outer goggle half-height matching skiGoggles. */
    halfH: 0.44,
    /** Opacity/thickness of the condensation veil. */
    density: 1,
    /** Whole breathing exhale cycles per layer period (rounded so loops stay seamless). */
    cycles: 1,
    /** How far across the lens the breath veil spreads. */
    spread: 0.85,
    /** Strength of frosted condensation crystals hugging the inner lens seal. */
    frostEdge: 0.8,
    /** Opening bloom progress 0..1. */
    grow: 1,
    /** Top-down vent-clearing wipe progress 0 (fogged) .. 1 (fully clear). */
    clearWipe: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play noise seed offset. */
    phase: 0,
  },
  glsl: `${GOGGLE_SDF_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float hw = p_halfW;
  float hh = p_halfH;
  float frameThick = 0.1;
  float dLens = goggleVisorSdf(uv, hw - frameThick, hh - frameThick * 0.92);
  float insideLens = fillw(dLens, hh * 0.65);

  vec2 seedOff = vec2(fract(p_phase * 15.1) * 6.0, fract(p_phase * 8.3) * 6.0);
  float cyc = floor(p_cycles + 0.5);
  float breath = cyc < 0.5 ? 0.55 : 0.5 - 0.5 * cos(TURN * (cyc * U + p_phase * 0.15));

  // Two warm-breath condensation plumes rising from left and right of the nose bridge.
  float nCloud = fbm(uv * 3.8 + seedOff + vec2(0.0, -0.35 * breath));
  float nFine = vnoise(uv * 9.5 - seedOff * 0.8);
  vec2 lobeL = (uv - vec2(-hw * 0.3, -hh * 0.38)) / vec2(hw * 0.62, hh * 0.92);
  vec2 lobeR = (uv - vec2(hw * 0.3, -hh * 0.38)) / vec2(hw * 0.62, hh * 0.92);
  float dBreath = min(length(lobeL), length(lobeR));

  float reach = clamp(p_spread, 0.35, 1.45) * (0.58 + 0.46 * breath) * clamp(p_grow, 0.0, 1.0);
  float fogField = (reach - dBreath) + 0.34 * (nCloud - 0.45) + 0.12 * (nFine - 0.5);

  // Frosted condensation band creeping inward from the cold inner goggle seal.
  float sealDist = max(-dLens, 0.0);
  float frostBand = smoothstep(0.14 * clamp(p_frostEdge, 0.2, 1.6) + 0.05 * nFine, 0.0, sealDist) * clamp(p_grow, 0.0, 1.0);

  // Top-down fresh-air vent clearing wipe when stop() triggers (rolls cleanly from upper vents to nose bridge).
  float wipeLine = mix(hh + 0.25, -hh - 0.25, clamp(p_clearWipe, 0.0, 1.0));
  float wipeMask = smoothstep(wipeLine + 0.12, wipeLine - 0.08, uv.y + 0.08 * (nCloud - 0.5));
  float wipeFront = step(0.02, p_clearWipe) * (1.0 - smoothstep(0.02, 0.14, abs(uv.y - wipeLine)));

  float flatStep = step(0.5, S);
  float dens = clamp(p_density, 0.3, 1.8);
  float cloudMask = mix(smoothstep(-0.14, 0.36, fogField) * clamp(0.48 + 0.28 * dens, 0.35, 0.88), step(0.08 - 0.14 * (dens - 1.0), fogField), flatStep);
  float frostMask = mix(frostBand * 0.72, step(0.46, frostBand), flatStep);

  float cover = max(cloudMask, frostMask) * insideLens * wipeMask;
  // Keep crisp opaque patches on flat themes so toon/pixel never draw muddy alpha ghosts.
  float a = mix(clamp(cover, 0.0, 0.9), step(0.35, cover), flatStep);

  // Colour painting: rich c0 breath fog cloud, c1 frosted condensation rim, restrained c2 mist crest & vent-clear front.
  float crest = smoothstep(0.32, 0.84, nCloud * 0.7 + breath * 0.3);
  vec3 col = mix(c0 * 0.9, c1, clamp(frostMask * 0.75 * (1.0 - cloudMask * 0.4), 0.0, 1.0));
  col = mix(col, c2, clamp(crest * 0.24 + wipeFront * 0.78, 0.0, 0.85));

  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
