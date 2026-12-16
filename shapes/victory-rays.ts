// Sunburst light rays for celebration and reward reveals: broad radial beams rotating smoothly from a central hub.
// Adapts to the theme: soft volumetric shafts on glowing themes (EDGE > 0.2), crisp graphic inked wedges on cartoon
// themes, and snapped hard-edged beams on pixel themes. Always fades cleanly before the quad border.
import { defineShape } from '../core/define.ts';

export const victoryRays = defineShape({
  name: 'victory-rays',
  about:
    'A turning wheel of broad light rays from a central hub: c0 primary rays, c1 alternate rays. ' +
    'Animate reach and width to grow open and retract cleanly in every art style.',
  params: {
    /** Outer reach of the longest rays, as a fraction of the quad half-size (keep <= 0.9 so the quad never clips). */
    reach: 0.88,
    /** Number of rays around the circle; rounded to a whole number. */
    rays: 12,
    /** Share of each angular cell filled by a ray, 0..0.82. */
    width: 0.56,
    /** Current rotation angle of the wheel, in radians. */
    angle: 0,
    /** Radius of the central hub where rays meet, as a share of reach. */
    hub: 0.24,
    /** How much shorter alternate rays are on even counts (0 uniform, 0.22 layered sunburst). */
    alt: 0.18,
    /** Gentle shimmer along rays while holding, 0..1. */
    shimmer: 0.6,
  },
  glsl: `float vrSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float r = length(uv);
  float reach = clamp(p_reach, 0.0, 0.90);
  float w = clamp(p_width, 0.0, 0.82);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (reach <= px * 2.5 || w <= 0.02) return vec4(c0, 0.0);

  float count = max(3.0, floor(p_rays + 0.5));
  float cell = 6.2831853 / count;
  float ang = atan(uv.y, uv.x) - p_angle;
  float shifted = ang + 0.5 * cell;
  float idx = floor(shifted / cell);
  float k = mod(idx, count);
  float local = abs(mod(shifted, cell) - 0.5 * cell);

  // Alternate primary and slightly shorter secondary rays on even counts for depth.
  float isEven = 1.0 - step(0.5, mod(count, 2.0));
  float primary = 1.0 - step(0.5, mod(k, 2.0));
  float altScale = mix(1.0, mix(1.0 - clamp(p_alt, 0.0, 0.45), 1.0, primary), isEven);
  float rayR = reach * altScale;

  // Exact SDF of a circular sector (wedge) in the folded cell frame.
  float widthScale = mix(0.88, 1.0, mix(1.0, primary, isEven));
  float halfA = 0.5 * cell * w * widthScale;
  vec2 q = vec2(r * cos(local), r * sin(local));
  vec2 cs = vec2(cos(halfA), sin(halfA));
  float dArc = r - rayR;
  float proj = clamp(dot(q, cs), 0.0, rayR);
  float dSeg = length(q - cs * proj);
  float side = dSeg * sign(q.y * cs.x - q.x * cs.y);
  float dWedge = max(dArc, side);

  // Smoothly join the rays into a central hub so flat themes show one continuous sunburst without pinched necks.
  float hubR = reach * clamp(p_hub, 0.08, 0.45);
  float d = vrSmin(dWedge, r - hubR, hubR * 0.3 + 0.01);

  // Guarantee zero brightness at the quad border so quad-clipped never fires.
  float quadGuard = 1.0 - smoothstep(0.84, 0.96, r);
  float soft = smoothstep(0.15, 0.5, EDGE);

  // Soft themes: broad volumetric light shafts (plateau across each wedge, softly feathered edges and tips).
  float angBroad = 1.0 - smoothstep(halfA * 0.42, halfA * 1.12, local);
  float angRidge = 1.0 - smoothstep(0.0, halfA * 0.85, local);
  float radFade = 1.0 - smoothstep(rayR * 0.30, rayR * 1.02, r);
  float hubGlow = pow(clamp(1.0 - r / max(reach * 0.42, 0.01), 0.0, 1.0), 1.9);
  float wave = 1.0 - clamp(p_shimmer, 0.0, 1.0) * 0.14 * (0.5 - 0.5 * cos(k * 6.2831853 * 2.0 / count + T * 2.4));
  float beamStrength = mix(0.84, 1.0, mix(1.0, primary, isEven));
  float softA = clamp(((angBroad * 0.78 + angRidge * 0.14) * radFade * beamStrength * wave + hubGlow * 0.58) * quadGuard, 0.0, 1.0);

  // Flat themes: crisp solid sunburst wedges, cleanly cutting off before shrinking into a sub-pixel speck.
  float flatA = fill(d) * quadGuard * smoothstep(px * 2.5, px * 4.5, reach);
  float a = mix(flatA, softA, soft);

  // Colour: alternate primary rays (c0) and secondary rays (c1) on even counts, or blend radially on odd counts.
  float inRays = smoothstep(hubR * 0.55, hubR * 1.15, r);
  float altMix = (1.0 - primary) * inRays;
  float oddMix = smoothstep(hubR * 0.5, max(reach * 0.85, 0.01), r) * 0.82;
  float c1Weight = mix(oddMix, altMix, isEven);
  float hubBlend = (1.0 - inRays) * 0.25;
  vec3 col = mix(c0, c1, clamp(c1Weight + hubBlend, 0.0, 1.0));
  // Subtle tonal depth between primary and secondary rays in flat themes, keeping the central hub unified.
  col *= mix(1.0, mix(0.87, 1.0, primary), isEven * inRays * (1.0 - soft * 0.65));

  // Keep comic ink outlines crisp and slender along every ray edge without pinching narrow bases shut.
  float neckW = hubR * sin(halfA);
  float inkScale = max(2.2, 0.095 / max(neckW, 0.012));
  vec3 rgb = mix(inked(col, d * inkScale), col, soft);

  return vec4(rgb, a);
}`,
});
