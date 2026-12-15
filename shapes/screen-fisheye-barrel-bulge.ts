// Custom shapes for screen.fisheye-barrel-bulge: a true radial barrel-bulge scene warp,
// a whole-screen bowed optical calibration grid, a curved fisheye dome rim collar, and a convex glass glint.
import { defineShape } from '../core/define.ts';

/** Scene warp: magnifies and bulges the picture behind the effect outward from the centre with smooth rim falloff. */
export const barrelWarp = defineShape({
  name: 'barrel-warp',
  about: 'Radial fisheye barrel bulge warp: magnifies the centre outward and eases flat toward the rim.',
  params: {
    /** Swell strength, 0..1.4 (0 is completely flat). */
    strength: 0.72,
    /** Radial reach of the bulge in screen-height units. */
    falloff: 1.05,
  },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  float reach = max(p_falloff, 0.25) * (0.72 + 0.07 * clamp(p_strength, 0.0, 1.4));
  float env = clamp(1.0 - r / max(reach, 0.12), 0.0, 1.0);
  float smoothEnv = env * env * (3.0 - 2.0 * env);
  // Look closer to the centre so the centre magnifies and pushes outward like a convex barrel lens.
  return -q * smoothEnv * p_strength * 0.27;
}`,
});

/** Whole-screen bowed optical barrel grid whose lines spread apart at the centre and curve inside the lens rim. */
export const barrelGrid = defineShape({
  name: 'barrel-grid',
  about: 'A bowed fisheye calibration grid: c0 bowed grid lines, c1 outer barrel shade, c2 bright central intersections.',
  params: {
    /** Swell bulge strength (0 is flat straight lines, >0 pushes centre lines apart and bows outer lines). */
    swell: 0.72,
    /** Radial reach of the barrel bulge and lens field. */
    falloff: 1.05,
    /** Grid divisions per half screen height. */
    density: 4.5,
    /** Line thickness in grid-cell units; 0 draws nothing. */
    width: 0.045,
    /** Art pixel size (fx.look.theme.pixel) for crisp hard-pixel stepping. */
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.002 || p_falloff <= 0.08) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  // Match the curved fisheye rim radius so bowed grid lines stay crisply seated inside the lens collar.
  float rimR = max(p_falloff, 0.12) * (0.71 + 0.07 * clamp(p_swell, 0.0, 1.4));
  float normR = r / max(rimR, 0.08);
  float mask = 1.0 - smoothstep(0.92, 1.01, normR);
  if (mask <= 0.002) return vec4(0.0);

  // Inverse barrel projection: shrinking sample coordinates near r=0 spreads drawn lines apart in the centre
  // and curves straight lines outward into classic rounded barrel arcs.
  float fall = clamp(1.0 - normR, 0.0, 1.0);
  float barrel = 1.0 - clamp(p_swell, 0.0, 1.5) * 0.50 * fall * fall;
  vec2 g = q * barrel * max(p_density, 1.0);

  vec2 cell = abs(fract(g + 0.5) - 0.5);
  float dGrid = min(cell.x, cell.y);
  float dNode = length(cell);

  // Derivative-aware minimum width so fine dense grids stay continuous and never break into dashed crosses.
  float hard = step(0.5, p_px);
  float aa = 0.85 * length(fwidth(g));
  float lw = max(max(p_width, aa), hard * 0.068);
  float lineSoft = 1.0 - smoothstep(max(lw * 0.45, lw - aa), lw + aa * 0.6, dGrid);
  float lineHard = step(dGrid, lw * 0.82);
  float lineA = mix(lineSoft, lineHard, hard);

  // Crisp bright intersection nodes inside the magnified central swell.
  float centerZone = 1.0 - smoothstep(0.16, 0.82, normR);
  float nodeSoft = 1.0 - smoothstep(lw * 1.05, lw * 2.1, dNode);
  float nodeHard = step(dNode, lw * 1.4);
  float nodeA = mix(nodeSoft, nodeHard, hard) * centerZone;

  // Faint optical barrel tint on soft themes only (flat themes stay pure crisp lines so no grey veil).
  float veil = (EDGE > 0.2) ? (0.14 * fall * clamp(p_swell, 0.0, 1.4) * mask) : 0.0;

  float strokeA = max(lineA, nodeA) * mix(mask, step(0.35, mask), hard);
  float a = clamp(max(strokeA * (0.74 + 0.26 * centerZone), veil), 0.0, 1.0);
  if (a <= 0.003) return vec4(0.0);

  // Colouring: c1 outer barrel rim shade -> c0 main bowed grid lines -> c2 bright central intersections.
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.62, strokeA) * (0.45 + 0.55 * centerZone));
  col = mix(col, c2, clamp(nodeA * 0.85, 0.0, 1.0));
  return vec4(col, a);
}`,
});

/** Curved fisheye barrel lens rim collar and glass meniscus arc framing the bulging screen centre. */
export const barrelRim = defineShape({
  name: 'barrel-rim',
  about: 'A curved fisheye dome rim collar: c0 outer barrel bevel, c1 bright lens ring, c2 curved glass specular arc.',
  params: {
    /** Swell pulse 0..1.4 expanding the barrel rim gently outward. */
    swell: 0.72,
    /** Radial reach of the fisheye rim. */
    falloff: 1.05,
    /** Rim thickness multiplier, 0..2 (0 draws nothing). */
    width: 1.0,
    /** Art pixel size (fx.look.theme.pixel). */
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.01 || p_falloff <= 0.08) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  float hard = step(0.5, p_px);

  // Rim expands slightly outward with the barrel swell and relaxes back inward as the screen flattens.
  float rimR = max(p_falloff, 0.12) * (0.71 + 0.07 * clamp(p_swell, 0.0, 1.4));
  float outerW = 0.088 * p_width;
  float innerW = 0.064 * p_width;

  // Outer deep bevel collar (c0 = secondary) + crisp inner luminous lens meniscus ring (c1 = accent).
  float dOuter = abs(r - (rimR + outerW * 0.48)) - outerW * 0.5;
  float dInner = abs(r - (rimR - innerW * 0.42)) - innerW * 0.5;

  // Curved glass specular crescent riding the upper-left curve of the convex dome (c2 = core).
  float ang = atan(q.y, q.x);
  float arcAng = abs(ang - 2.3561945);
  arcAng = min(arcAng, 6.2831853 - arcAng);
  float arcMask = 1.0 - smoothstep(0.42, 0.90, arcAng);
  float dCrescent = abs(r - (rimR - innerW * 1.35)) - innerW * 0.34;

  float outerA = mix(fillw(dOuter, 0.12), step(dOuter, 0.0), hard);
  float innerA = mix(max(fillw(dInner, 0.08), EDGE * 0.52 * halo(max(dInner, 0.0), innerW * 1.4 + 0.02)), step(dInner, 0.0), hard);
  float crescA = mix(fillw(dCrescent, 0.08), step(dCrescent, 0.0), hard) * mix(arcMask, step(0.4, arcMask), hard);

  float a = clamp(max(max(outerA * 0.85, innerA), crescA * 0.92), 0.0, 1.0);
  if (a <= 0.003) return vec4(0.0);

  // Ink only the outer barrel edge so flat themes keep the luminous inner c1 meniscus band vivid and un-blackened.
  vec3 outerCol = inked(c0, dOuter * max(1.0, 0.14 / max(outerW, 1e-4)));
  vec3 col = mix(outerCol, c1, clamp(innerA, 0.0, 1.0));
  col = mix(col, c2, clamp(crescA * 0.9, 0.0, 1.0));
  return vec4(col, a);
}`,
});

/** Central convex dome lens focus ring and spherical glass glint sitting over the swelling bulge. */
export const domeGlint = defineShape({
  name: 'dome-glint',
  about: 'A central convex lens focus ring and glass sheen: c0 outer focus ring, c1 inner dome rim, c2 glass glint.',
  params: {
    /** Ring radius in uv units. */
    radius: 0.62,
    /** Ring thickness in uv units. */
    width: 0.11,
    /** Specular crescent strength, 0..1. */
    sheen: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (p_width <= 0.004 || p_radius <= 0.04) return vec4(0.0);
  vec2 q = uv * 1.34;
  float r = length(q);
  float w = min(max(p_width, 1.15 * px), 0.16);
  float dRing = (abs(r - p_radius) - w * 0.5) / 1.34;

  // Curved glass dome reflection crescent tucked inside the upper-left quadrant.
  float ang = atan(q.y, q.x);
  float arcAng = abs(ang - 2.3561945);
  arcAng = min(arcAng, 6.2831853 - arcAng);
  float arcMask = 1.0 - smoothstep(0.38, 0.82, arcAng);
  float dSheen = (abs(r - p_radius * 0.72) - w * 0.36) / 1.34;

  float ringA = max(fill(dRing), EDGE * 0.45 * halo(max(dRing, 0.0), min(w * 0.85 + 0.015, 0.10)));
  float sheenA = fill(dSheen) * ((EDGE < 0.2) ? step(0.42, arcMask) : arcMask) * clamp(p_sheen, 0.0, 1.0);

  float a = clamp(max(ringA, sheenA), 0.0, 1.0);
  if (a <= 0.003) return vec4(0.0);

  vec3 col = mix(c0, c1, smoothstep(p_radius * 0.6, p_radius * 1.05, r));
  col = mix(col, c2, clamp(sheenA * 0.9, 0.0, 1.0));
  float inkD = min(dRing, dSheen) * max(1.0, 0.18 / max(w / 1.34, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
