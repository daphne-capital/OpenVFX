// A theatrical stage spotlight: a hard-edged falling cone of light with a slightly brighter rim,
// plus its crisp bright ellipse on the floor (space: 'ground').
import { defineShape } from '../core/define.ts';

/**
 * A hard-edged stage spotlight cone falling from a ceiling rig at (0, p_height) onto (p_baseX, 0).
 * Slightly brighter along its angled rims; narrows smoothly away via p_narrow on stop.
 */
export const spotlightCone = defineShape({
  name: 'spotlight-cone',
  about: 'A hard-edged cone of stage light falling from above onto the origin, slightly brighter along its rims.',
  params: {
    /** Half-width of the cone at its base on the floor, in effect units. */
    baseW: 1.25,
    /** Half-width of the cone at its top rig, in effect units. */
    topW: 0.3,
    /** Height of the cone above the origin, in effect units. */
    height: 3.8,
    /** Horizontal position of the beam base (animated from side to 0 during swing-in). */
    baseX: 0,
    /** Horizontal centre of the quad in effect units. */
    cx: 0,
    /** Vertical centre of the quad in effect units. */
    cy: 1.65,
    /** Width multiplier (1 standing, animated to 0 on stop so the cone narrows away). */
    narrow: 1,
    /** Rim highlight strength along the cone walls. */
    rim: 1,
    /** Interior fill opacity of the beam shaft. */
    fill: 0.48,
    /** Soft ceiling fade start height (as share of p_height). */
    topFade: 0.62,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = uv * SIZE + vec2(p_cx, p_cy);
  float narrow = clamp(p_narrow, 0.0, 1.2);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float invW = 1.0 / max(SIZE.x, 0.15);

  float v = pos.y / max(p_height, 0.1);
  float vc = clamp(v, 0.0, 1.0);
  // Beam pivots from ceiling rig (0, p_height) to floor spot (p_baseX, 0).
  float midX = p_baseX * (1.0 - vc);
  float halfW = mix(p_baseW, p_topW, vc) * narrow;

  // Crisp angled side walls of the cone, meeting the floor ellipse cleanly at pos.y = 0.
  float dSide = abs(pos.x - midX) - halfW;
  float dBot = -pos.y;
  float dTop = pos.y - p_height;
  float dCone = max(dSide, max(dBot, dTop));
  float dUv = dCone * invW;

  // Flat art shows the scene through two gaps between a central shaft and the lit side rails.
  // The fill control widens the shaft, leaving the rails visible even with a dim beam.
  if (EDGE <= 0.2) {
    float across = abs(pos.x - midX);
    float rail = max(halfW * (0.09 + 0.09 * p_rim), px * SIZE.x);
    float shaft = halfW * (0.18 + 0.7 * p_fill);
    float cuts = min(across - shaft, halfW - rail - across);
    float d = max(max(dCone, cuts), pos.y - p_height * 0.94);
    float body = fillw(d * invW, 0.12) * step(px, halfW * invW);
    float lit = step(halfW - rail, across);
    vec3 colour = mix(c0, c1, mix(0.08 + 0.24 * p_fill, 0.72, lit));
    return vec4(colour, body);
  }

  float cov = fillw(dUv, 0.12) * step(px * 1.4, halfW * invW);
  float soft = smoothstep(0.15, 0.5, EDGE);

  // Fade gently near the top rig before reaching the quad border (guarantees zero quad clipping).
  float topStart = mix(0.84, clamp(p_topFade, 0.35, 0.85), soft);
  float ceiling = 1.0 - smoothstep(topStart, 0.97, v);
  float quadGuard = (1.0 - smoothstep(0.91, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.91, 0.98, abs(uv.y)));

  // Brighter rim along both angled edges of the cone.
  float wallDist = max(0.0, -dSide);
  float rimW = max(halfW * 0.19, 0.025);
  float rimSoft = exp(-wallDist / rimW);
  float rimFlat = 1.0 - smoothstep(rimW * 0.65, rimW * 1.05, wallDist);
  float rimFactor = mix(rimFlat, rimSoft, soft) * smoothstep(-0.02, 0.06, v);

  // Subtle vertical intensity gradient: brightest near the floor where the light gathers.
  float gather = 0.58 + 0.42 * (1.0 - vc * 0.72);
  // Subtle periodic stage-lamp hum (exact period on U so loops have zero seam).
  float hum = 0.97 + 0.03 * sin(U * 6.2831853);

  float baseA = clamp(p_fill * gather, 0.12, 0.85);
  float rimBoost = rimFactor * 0.32 * clamp(p_rim, 0.0, 2.5);
  float botBlend = smoothstep(-0.02, 0.22, v);
  float a = clamp((baseA + rimBoost) * hum, 0.0, 0.94) * cov * ceiling * botBlend * quadGuard;

  // Colour: warm spotlight c0 body brightened toward hot c1 along the crisp rim and floor gather.
  float hotMix = clamp(0.14 + rimFactor * 0.50 * clamp(p_rim, 0.0, 2.5) + (1.0 - vc) * 0.14, 0.0, 0.74);
  vec3 col = mix(c0, c1, hotMix);
  return vec4(col, a);
}`,
});

/**
 * The bright floor pool at the spotlight's base (drawn with space: 'ground', forming an ellipse in side view).
 * Hard-edged with a crisply brightened outer rim matching the cone above it.
 */
export const spotlightPool = defineShape({
  name: 'spotlight-pool',
  about: 'A hard-edged spotlight pool on the floor with a slightly brighter outer rim. Use with space: "ground".',
  params: {
    /** Outer radius of the pool as a fraction of the quad half-size (keep <= 0.84 so quad edges stay clear). */
    radius: 0.8,
    /** Brightness of the crisp outer rim ring. */
    rim: 1,
    /** Fill opacity of the interior pool. */
    fill: 0.58,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float R = clamp(p_radius, 0.05, 0.84);
  float d = r - R;
  float soft = smoothstep(0.15, 0.5, EDGE);
  float quadGuard = 1.0 - smoothstep(0.88, 0.97, r);

  // Hard-edged circular pool (becomes an ellipse in 2D side-view via groundSquash).
  float cov = fillw(d, 0.14) * quadGuard;

  // The pool closes by shrinking. Two solid bands replace a transparent glow on flat backdrops.
  if (EDGE <= 0.2) {
    float border = step(R * (0.92 - 0.08 * p_rim), r);
    float centre = 1.0 - step(R * (0.2 + 0.55 * p_fill), r);
    vec3 colour = mix(c0, c1, 0.1 + 0.34 * centre + 0.68 * border);
    return vec4(colour, cov);
  }

  // Slightly brighter outer rim ring matching the spotlight cone's bright walls.
  float rimDist = max(0.0, -d);
  float rimW = R * 0.14;
  float rim = mix(1.0 - smoothstep(rimW * 0.7, rimW * 1.05, rimDist), exp(-rimDist / max(rimW, 0.02)), soft);
  // Warm centre lift so the character stands in bright light without blowing out pure white.
  float centerHot = pow(clamp(1.0 - r / max(R, 0.01), 0.0, 1.0), 1.7) * 0.22;
  float hum = 0.97 + 0.03 * sin(U * 6.2831853);

  float rimBoost = rim * 0.28 * clamp(p_rim, 0.0, 2.5);
  float poolBase = clamp(p_fill, 0.2, 0.85);
  float a = clamp((poolBase + rimBoost) * hum, 0.0, 0.94) * cov;
  // Soft outer floor spill only on glowing themes, strictly inside quadGuard.
  float spill = soft * 0.20 * halo(max(d, 0.0), 0.14) * quadGuard;
  float outA = max(a, spill);

  vec3 col = mix(c0, c1, clamp(0.18 + rim * 0.46 * clamp(p_rim, 0.0, 2.5) + centerHot, 0.0, 0.72));
  vec3 rgb = mix(c0, col, clamp(a / max(outA, 0.001), 0.0, 1.0));
  return vec4(rgb, outA);
}`,
});
