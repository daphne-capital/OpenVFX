// Shapes for the mind shield hex dome effect: a faceted hexagonal brow-comb lattice that unfolds
// cell by cell across a curved brow visor and sinks cleanly away, plus its arched psychic crown rim.
import { defineShape } from '../core/define.ts';

// Shared crescent brow-arch SDF helper: outer dome ellipse intersected with an open downward brow parabola
// so there is never a closed lower loop or bottom quad clipping at any curvature or wave expansion.
const BROW_ARCH_GLSL = `
float browArchSdf(vec2 uv, float curve) {
  float rx = 0.82;
  float ry = 0.42 + 0.42 * curve;
  vec2 oe = (uv - vec2(0.0, -0.06)) / vec2(rx, ry);
  float dOuter = (length(oe) - 1.0) * 0.68;
  float xN = clamp(uv.x / rx, -1.6, 1.6);
  float browY = (-0.08 + 0.1 * curve) - (0.3 + 0.08 * curve) * xN * xN;
  float slope = -2.0 * (0.3 + 0.08 * curve) * xN / rx;
  float dInner = (browY - uv.y) / sqrt(1.0 + slope * slope);
  return max(dOuter, dInner);
}`;

/** Unfolding arched hexagonal brow comb: c0 bright hex outlines, c1 crystalline cell facets, c2 snap-lock tick flash. */
export const browComb = defineShape({
  name: 'brow-comb',
  about: 'A curved brow comb of hexagonal cells that unfold one by one with a bright lock tick, then sink cleanly away.',
  params: {
    /** Hexagon cells across the comb width. */
    cells: 5,
    /** Brow arch curvature 0.3 (flat visor) .. 1.0 (tall dome). */
    curve: 0.65,
    /** Sequential unfold progress 0..1 across the brow. */
    unfold: 1,
    /** Sinking contraction progress 0..1 at the end of the cast. */
    sink: 0,
    /** Richness of the crystalline facet fill inside each cell. */
    fillAmt: 0.75,
    /** Outline weight multiplier. */
    rim: 1,
    /** Theme chunk multiplier so hard-edged themes keep bold hex walls. */
    line: 1,
    /** 1 for opaque flat themes (no see-through paint), 0 for soft themes. */
    solid: 0,
    /** Subtle psychic shimmer sweep across locked cells (0 for calm). */
    shimmer: 1,
  },
  glsl: `${BROW_ARCH_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float cells = max(2.5, p_cells);
  // Pixel themes use chunkier cells so each hexagon displays a clear c1 facet core inside its c0 walls.
  float scale = cells * (PIXEL > 0.0 ? 0.7 : 1.15);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Exact pointy-top hexagon lattice coordinates.
  const vec2 hr = vec2(1.0, 1.7320508);
  vec2 hp = uv * scale;
  vec2 ha = mod(hp, hr) - hr * 0.5;
  vec2 hb = mod(hp - hr * 0.5, hr) - hr * 0.5;
  vec2 g = dot(ha, ha) < dot(hb, hb) ? ha : hb;
  vec2 cellUv = (hp - g) / scale;

  // Test the cell centre against the crescent brow arch so whole hex plates form the silhouette.
  float dArchCenter = browArchSdf(cellUv, p_curve);
  float inComb = step(dArchCenter, 0.015);

  // Per-cell deterministic unfold order: centre brow first, rippling out to temples with organic per-seed cell jitter.
  vec2 seedOff = vec2(fract(PLAY * 13.7) * 23.0, fract(PLAY * 7.1) * 23.0);
  vec2 cellKey = floor(cellUv * 18.0 + 0.5);
  float cellRand = hash21(mod(cellKey + seedOff, 64.0));
  float distOrder = clamp(abs(cellUv.x) * 0.94 + abs(cellUv.y - 0.16) * 0.28, 0.0, 1.0);
  float ord = clamp(distOrder * 0.68 + cellRand * 0.32 * smoothstep(0.05, 0.25, distOrder), 0.0, 1.0);

  // Sequential snap-open curve per cell.
  float uCell = clamp((p_unfold * 1.26 - ord * 0.92) / 0.26, 0.0, 1.0);
  float openSmooth = uCell * uCell * (3.0 - 2.0 * uCell);
  float snapKick = 0.1 * sin(uCell * 3.14159) * uCell;
  float openScale = clamp(openSmooth + snapKick, 0.0, 1.05);

  // Clean sinking contraction from temples back into the brow.
  float sCell = clamp((p_sink * 1.35 - (1.0 - ord) * 0.35) / 1.0, 0.0, 1.0);
  float cellScale = openScale * (1.0 - sCell * sCell);
  float alive = inComb * step(mix(0.05, 0.36, S), cellScale);

  // Bright per-cell tick of light right as this cell snaps locked.
  float lockWave = sin(clamp((uCell - 0.45) / 0.55, 0.0, 1.0) * 3.14159);
  float lockFlash = lockWave * lockWave * (1.0 - smoothstep(0.15, 0.55, p_sink));

  // Subtle psychic sheen sweeping horizontally across locked cells.
  float sheen = p_shimmer * (1.0 - smoothstep(0.05, 0.45, abs(cellUv.x - (-1.0 + 2.0 * U))));

  // Signed distance to this cell's scaled hexagonal wall, in uv units.
  vec2 q = abs(g);
  float hexMetric = max(dot(q, vec2(0.5, 0.8660254)), q.x);
  float wallPos = 0.465 * cellScale;
  float dCell = (hexMetric - wallPos) / scale;

  float lw = PIXEL > 0.0
    ? max((0.014 + 0.006 * p_rim) * p_line, 0.55 * PIXEL)
    : max((0.015 + 0.008 * p_rim) * p_line, 0.75 * px);
  float insideCell = fillw(dCell, max(0.05, wallPos / scale));
  float dRim = abs(dCell + lw * 0.5) - lw * 0.5;
  float wallSolid = fillw(dRim, max(lw, 0.04));
  float wallGlow = smoothstep(0.15, 0.3, EDGE) * 0.65 * halo(max(dRim, 0.0), lw * 2.4 + 0.018);

  // Facet interior in c1 (secondary), bright walls in c0 (primary), snap-lock ticks in c2 (core).
  float facetDepth = 0.72 + 0.34 * smoothstep(-0.3, 0.65, cellUv.y + 0.15 * cellRand);
  vec3 facetCol = c1 * facetDepth;
  facetCol = mix(facetCol, c0, clamp(0.18 + 0.22 * sheen, 0.0, 1.0));
  facetCol = mix(facetCol, c2, clamp(lockFlash * 0.82, 0.0, 1.0));

  vec3 wallCol = mix(c0, c2, clamp(0.28 + 0.65 * lockFlash + 0.25 * sheen, 0.0, 1.0));

  // Soft themes keep luminous translucent facets + bright outline; flat themes draw opaque inked facets + walls.
  float softFillA = clamp(0.32 + 0.42 * p_fillAmt, 0.18, 0.92) * (1.0 - 0.55 * sCell) + 0.35 * lockFlash;
  float facetA = insideCell * mix(clamp(softFillA, 0.0, 1.0), 1.0, S);
  float outlineA = max(wallSolid, (1.0 - S) * wallGlow);
  float edgeMask = 1.0 - smoothstep(0.9, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(facetA, outlineA) * alive * mix(edgeMask, 1.0, S);

  vec3 col = mix(facetCol, wallCol, clamp(wallSolid / max(max(facetA, wallSolid), 1e-4), 0.0, 1.0));
  float inkD = dCell * max(1.0, 0.08 / max(lw, 1e-4));
  vec3 outCol = mix(wallCol, inked(col, inkD), clamp(insideCell / max(a / max(alive, 1e-4), 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Sleek arched brow crown rim & temple anchor chevrons framing the comb (c0 accent, c1 core, c2 primary). */
export const browRim = defineShape({
  name: 'brow-rim',
  about: 'A curved crescent brow rim with glowing temple tips that traces open with the hex comb and thins cleanly away.',
  params: {
    /** Brow arch curvature matching browComb. */
    curve: 0.65,
    /** Half-width of the rim band in uv units; animate to 0 to thin cleanly away. */
    width: 0.045,
    /** Horizontal reveal progress 0..1 from centre brow out to the temples. */
    reveal: 1,
    /** Radial expansion offset for the lock-in confirmation ripple. */
    expand: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `${BROW_ARCH_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float revealFade = smoothstep(0.05, 0.18, p_reveal);
  float w = p_width * revealFade;
  float alive = step(mix(0.0025, max(0.75 * px, 0.8 * PIXEL), S), w);

  // Arch distance offset outward by p_expand for the confirmation ripple.
  float dArch = browArchSdf(uv, p_curve) - p_expand;
  float dBand = abs(dArch) - w * 0.5;

  // Trace symmetrically outward from centre brow (x = 0) to temples.
  float reachX = (0.88 + p_expand * 0.7) * clamp(p_reveal, 0.0, 1.0);
  float revealD = abs(uv.x) - reachX;
  float dTraced = max(dBand, revealD);

  // Crisp temple anchor diamond tips sitting right at the crescent wing ends.
  float tipX = 0.79 + p_expand * 0.65;
  float tipY = -0.34 - 0.06 * p_curve;
  vec2 templeP = vec2(abs(uv.x) - tipX, uv.y - tipY);
  float templeD = (abs(templeP.x) + abs(templeP.y) * 1.2) - w * 1.5;
  float templeOn = smoothstep(0.72, 0.96, p_reveal);
  float dCombined = mix(dTraced, min(dTraced, templeD), templeOn);

  float solidA = fillw(dCombined, max(w * 1.4, 0.045));
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.7 * halo(max(dCombined, 0.0), w * 2.3 + 0.036);
  float edgeMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float a = max(solidA, haloA * edgeMask) * alive * mix(edgeMask, 1.0, S);

  float hot = 1.0 - clamp(abs(dArch) / max(w * 0.5, 0.002), 0.0, 1.0);
  // Keep c0 (accent) rich and unwashed on flat themes; soft themes blend hot centre toward c1 (core).
  float hotMix = clamp(hot * 0.72 + 0.24 * (1.0 - smoothstep(0.0, w * 1.5, templeD)) * templeOn, 0.0, 1.0) * (1.0 - 0.72 * S);
  vec3 coreBand = mix(c0, c1, hotMix);
  float inkD = dCombined * max(1.0, 0.16 / max(w, 1e-4));
  vec3 outCol = mix(mix(c0, c2, 0.35), inked(coreBand, inkD), clamp(solidA / max(a / max(alive, 1e-4), 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});
