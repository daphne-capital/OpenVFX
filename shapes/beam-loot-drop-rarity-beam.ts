// Shapes for beam.loot-drop-rarity-beam: a rising, thinning rarity light column and a faceted 4-point loot glint star.
import { defineShape } from '../core/define.ts';

/**
 * A vertical loot-drop rarity beam column anchored at its base (uv.y = -0.90) that climbs rapidly
 * and then thins smoothly to a fine glowing needle before vanishing.
 * Colours: c0 = main tier beam (primary), c1 = outer sheath & ascending tier stripes (secondary), c2 = central bright needle (core).
 */
export const rarityColumn = defineShape({
  name: 'rarity-column',
  about:
    'A tall vertical rarity light pillar anchored at the floor with ascending diagonal tier bands and a bright central needle. ' +
    'Animate rise from 0 to 1, then thin width smoothly to a fine line.',
  params: {
    /** Climb progress 0..1 from base to full column height. */
    rise: 1,
    /** Half-width of the column body in uv units; thin toward 0 to end as a fine line. */
    width: 0.36,
    /** Share of the column width occupied by the hot central needle, 0.15..0.6. */
    core: 0.34,
    /** Strength of the ascending twin diagonal tier stripes along the shaft, 0..1.5. */
    stripes: 0.9,
    /** Upward scroll phase of the ascending tier stripes. */
    scroll: 0,
    /** Overall intensity/reveal 0..1 for clean cutoffs. */
    open: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = EDGE < 0.2 ? max(0.038, 1.35 * px) : max(0.005, 0.45 * px);
  if (p_width < minW || p_rise < 0.04 || p_open < 0.05) return vec4(0.0);

  float yBot = -0.90;
  float colH = max(0.10, 1.80 * clamp(p_rise, 0.0, 1.0));
  float yTop = yBot + colH;
  float yNorm = clamp((uv.y - yBot) / colH, 0.0, 1.0);

  // Flared luminous pedestal at the item's floor spot, holding stately column width before tapering near the top.
  float footFlare = 1.0 + 0.42 * exp(-yNorm * 6.5);
  float tipTaper = 1.0 - 0.34 * pow(yNorm, 2.0);
  float rawW = p_width * footFlare * tipTaper;
  // In flat/pixel themes, cut cleanly where the tapering column gets narrower than a solid stroke.
  if (EDGE < 0.2 && rawW < minW * 0.85) return vec4(0.0);
  float halfW = max(rawW, PIXEL * 0.85);

  float ax = abs(uv.x);
  // Signed distance to the tapered vertical column, capped cleanly at bottom and top.
  float dSide = ax - halfW;
  float dVert = max(yBot - uv.y, uv.y - yTop);
  float d = max(dSide, dVert);

  // Soft vertical atmospheric fade near the top in soft themes; crisp tapered spire in flat themes.
  float topFade = mix(1.0 - smoothstep(0.88, 1.0, yNorm), 1.0 - smoothstep(0.66, 1.0, yNorm), EDGE);
  float botFade = smoothstep(-0.04, 0.05, (uv.y - yBot) / max(colH, 0.1));

  // Horizontal radial profile across the shaft (0 at center needle, 1 at outer flank).
  float xNorm = clamp(ax / max(halfW, 1e-4), 0.0, 1.0);

  // Bold ascending twin chevron tier stripes climbing the column in c1 (secondary).
  float chev = yNorm * 10.0 - p_scroll * 6.2831853 - xNorm * 2.6;
  float waveA = 0.5 + 0.5 * sin(chev);
  float waveB = 0.5 + 0.5 * sin(yNorm * 6.5 - p_scroll * 9.424778 + xNorm * 2.2);
  float stripePattern = clamp((waveA * 0.68 + waveB * 0.42) * clamp(p_stripes, 0.0, 1.5), 0.0, 1.0);
  float flankMask = smoothstep(0.22, 0.84, xNorm);
  float secMix = clamp(flankMask * 0.68 + stripePattern * 0.58 * (0.35 + 0.65 * flankMask), 0.0, 1.0);
  float secBand = mix(smoothstep(0.38, 0.60, secMix), secMix, EDGE);
  vec3 col = mix(c0, c1, secBand);

  // Hot white/tier central needle in c2 (core) that stays vivid as the column thins down to a fine line.
  float coreW = clamp(p_core, 0.12, 0.68);
  float coreMask = 1.0 - smoothstep(coreW * 0.35, coreW * 1.15, xNorm);
  float baseHot = exp(-yNorm * 5.0) * (1.0 - xNorm * 0.65);
  float coreAmt = clamp(max(coreMask, baseHot * 0.85), 0.0, 1.0);
  float coreBand = mix(smoothstep(0.45, 0.65, coreAmt), coreAmt, EDGE);
  col = mix(col, c2, coreBand * 0.90);

  // Coverage: crisp cel/pixel bands on flat themes, lush vertical light bloom on soft themes.
  float aFill = fillw(d, max(halfW * 1.45, 0.05)) * topFade * botFade;
  float edgeMask = (1.0 - smoothstep(0.84, 1.0, ax)) * (1.0 - smoothstep(0.88, 1.0, abs(uv.y)));
  float bloom = EDGE * 0.60 * halo(max(d, 0.0), halfW * 1.25 + 0.08) * topFade * edgeMask;
  float cover = clamp(max(aFill, bloom) * p_open, 0.0, 1.0);

  // Scale ink distance so thinning down to a fine line stays coloured rather than turning all black.
  float inkScale = max(1.0, 0.105 / max(halfW, 1e-4));
  vec3 fillCol = inked(col, d * inkScale);
  vec3 finalRgb = mix(mix(c0, c1, 0.35), fillCol, clamp(aFill / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Faceted 4-point ARPG loot-drop glint star with secondary diagonal sparkles at the item's floor spot.
 * Colours: c0 = main 4-point cross flare (accent), c1 = hot diamond center (core), c2 = diagonal facet points (secondary).
 */
export const lootGlintStar = defineShape({
  name: 'loot-glint-star',
  about:
    'A sharp four-point loot glint star with smaller diagonal facets at the touchdown point. ' +
    'Scale open to flash brightly on drop and twinkle out cleanly.',
  params: {
    /** Overall star radius in uv units, 0..0.95. */
    radius: 0.85,
    /** Sharpness/pinch of the 4 star arms, 0.14 (needle thin) to 0.36 (chunky diamond). */
    pinch: 0.22,
    /** Rotation angle in radians. */
    rot: 0,
    /** Strength of the 4 smaller diagonal facet spikes, 0..0.75. */
    facets: 0.48,
  },
  thin: 'radius',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minR = EDGE < 0.2 ? max(0.16, 2.4 * px) : max(0.04, px);
  if (p_radius < minR) return vec4(0.0);

  vec2 p = rot2(p_rot) * uv;
  float R = p_radius;
  float w = max(p_pinch, 0.12);

  // Main 4-point concave star: crisp horizontal and tall vertical flare spikes.
  vec2 ap = abs(p);
  float dH = (ap.x / R) + (ap.y / (R * w)) - 1.0;
  float dV = (ap.y / (R * 1.08)) + (ap.x / (R * w)) - 1.0;
  float dMain = min(dH, dV) * R * w * 0.72;

  // 4 smaller diagonal facet points rotated 45 degrees in c2 (secondary).
  vec2 dp = abs(rot2(0.78539816) * p);
  float Rf = R * max(0.05, p_facets);
  float wf = w * 1.15;
  float dF1 = (dp.x / Rf) + (dp.y / (Rf * wf)) - 1.0;
  float dF2 = (dp.y / Rf) + (dp.x / (Rf * wf)) - 1.0;
  float dFacet = min(dF1, dF2) * Rf * wf * 0.72;

  float dAll = min(dMain, dFacet);
  float aFill = fillw(dAll, max(R * w * 1.3, 0.05));
  float edgeMask = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float bloom = EDGE * 0.55 * halo(max(dAll, 0.0), 0.16) * edgeMask;
  float cover = max(aFill, bloom);

  // Blend secondary diagonal facets, accent main cross, and hot core center diamond.
  float isMain = 1.0 - smoothstep(-0.015, 0.015, dMain - dFacet);
  vec3 starRgb = mix(c2, c0, isMain);
  float centerHot = 1.0 - smoothstep(0.08 * R, 0.42 * R, length(p));
  float coreBand = mix(smoothstep(0.45, 0.65, centerHot), centerHot, EDGE);
  starRgb = mix(starRgb, c1, coreBand * 0.92);

  float inkScale = max(1.0, 0.09 / max(R * w, 1e-4));
  vec3 fillCol = inked(starRgb, dAll * inkScale);
  vec3 finalRgb = mix(mix(c0, c1, 0.4), fillCol, clamp(aFill / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
