// Shape for reward.rare-reveal: crisp rotating sunburst light rays radiating from a radiant hub.
import { defineShape } from '../core/define.ts';

/**
 * Alternating long and short radiant sunburst wedges turning around a central hub.
 * Broad enough to read as bold comic/pixel sunbeams on flat themes and sleek luminous god-rays on soft themes.
 * Animate `reach` and `width` to 0 to close cleanly in flat/pixel themes without fading.
 * c0 = primary ray colour, c1 = alternating companion rays, c2 = bright central hub and hot inner ray core.
 */
export const sunburstRays = defineShape({
  name: 'sunburst-rays',
  about: 'Alternating long and short sunburst rays turning around a radiant hub; shrinks cleanly by reach and width.',
  params: {
    /** Number of rays around the circle (4..18); rounded to an even count for clean long/short alternation. */
    rays: 10,
    /** Rotation angle in radians. */
    spin: 0,
    /** Outer reach of the longest rays, kept <= 0.88 inside the quad. */
    reach: 0.86,
    /** Angular width factor of each ray (0..1); 0 draws no rays. */
    width: 0.55,
    /** Radius of the central hub disc (0..0.4); 0 leaves rays alone. */
    core: 0.14,
    /** Length ratio of alternating shorter rays (0.25..1). */
    alt: 0.68,
    /** Inner hollow cutout ratio (0..0.45) so slow reveal rays frame an item cleanly behind it. */
    hollow: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float nRays = clamp(floor(p_rays * 0.5 + 0.5) * 2.0, 4.0, 18.0);
  float ang = atan(uv.y, uv.x) - p_spin;
  float turn = fract(ang / 6.2831853);
  float sector = floor(turn * nRays);
  float isLong = mod(sector, 2.0);
  float sectorAng = 6.2831853 / nRays;
  float da = abs(fract(turn * nRays) - 0.5) * sectorAng;

  // Radiant light spear: bold crisp beams on flat themes, sleek volumetric god-rays fading softly at tips on soft themes.
  float rayLen = p_reach * mix(p_alt, 1.0, isLong);
  float frac = clamp(r / max(rayLen, 0.005), 0.0, 1.0);
  float flatBoost = mix(1.95, 1.0, EDGE);
  float maxHalfAng = sectorAng * 0.4 * p_width * flatBoost * mix(0.78, 1.0, isLong);
  float tipTaper = (1.0 - frac) * (1.0 - 0.55 * frac);
  float halfW = max(r * sin(min(maxHalfAng * tipTaper, 1.2)), p_width * 0.028 * flatBoost * (1.0 - frac) * (1.0 - frac));
  float perp = r * sin(min(da, 1.570796));
  float dRay = max(perp - halfW, r - rayLen);
  float hollowR = p_hollow * smoothstep(0.18, 0.45, p_reach);
  float dRayCut = max(dRay, hollowR - r);
  float rayVis = step(0.02, p_width) * step(0.06, rayLen) * step(0.45 * px, p_width * 0.14 * flatBoost);
  float softTip = mix(1.0, smoothstep(rayLen, rayLen * 0.22, r), EDGE);
  float rayFill = fillw(dRayCut, mix(0.24, 0.14, EDGE)) * rayVis * softTip;

  // Central hub orb.
  float coreVis = step(0.015, p_core) * step(0.5 * px, p_core);
  float dCore = r - p_core;
  float coreFill = fill(dCore) * coreVis;

  // Combined SDF for crisp outline on flat themes and smooth volumetric god-ray halo on soft themes.
  float dMin = min(mix(1.0, dRayCut, rayVis), mix(1.0, dCore, coreVis));
  float solidA = max(rayFill, coreFill);
  float haloA = EDGE * 0.44 * halo(max(dMin, 0.0), 0.12) * max(softTip * rayVis, coreVis);
  float a = max(solidA, haloA);

  // Colouring: long rays in c0, alternating shorter rays in c1, hot core gradient toward c2 near the hub.
  vec3 rayCol = mix(c1, c0, isLong);
  float hot = smoothstep(rayLen * 0.52, 0.0, r);
  vec3 col = mix(rayCol, c2, clamp(hot * 0.5 + coreFill * 0.6, 0.0, 1.0));
  // Scale ink outline thickness on thin beam tips so rays stay brightly coloured in toon themes.
  float inkD = dMin * max(1.0, 0.075 / max(halfW + coreFill * p_core, 0.014));
  return vec4(inked(col, inkD), a);
}`,
});
