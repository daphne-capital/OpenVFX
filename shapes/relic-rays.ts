// Key item pickup shapes: a slowly turning overhead fan of light rays that opens and folds cleanly in,
// and a soft golden halo disc that swells, pulses once, and shrinks back into the player.
import { defineShape } from '../core/define.ts';

export const relicRays = defineShape({
  name: 'relic-rays',
  about:
    'A turning fan of alternating long and medium light rays: volumetric outward-fanning shafts in soft themes and ' +
    'crisp straight-edged sunburst rays in flat themes. c0 main gold, c1 hot core, c2 outer tint.',
  params: {
    /** Number of rays around the wheel. Rounded to a whole number. */
    rays: 8,
    /** Radial extension 0..1: animates open on rise and folds back to 0 on close. */
    open: 1,
    /** Angular fullness 0..1: narrows to 0 as the rays fold in. */
    fold: 1,
    /** Base share of each sector filled by a ray (0.2..0.8). */
    rayWidth: 0.48,
    /** Current rotation angle in radians. */
    spin: 0,
    /** Single mid-hold radiant pulse 0..1. */
    pulse: 0,
    /** 1 for flat themes (fx.look.solid > 0): opaque cel/pixel sunbeams with no translucent ghosting. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float fl = clamp(p_fold, 0.0, 1.0);
  if (op <= 0.02 || fl <= 0.02) return vec4(0.0);

  vec2 p = rot2(-p_spin) * uv;
  float r = length(p);
  float n = max(3.0, floor(p_rays + 0.5));
  float sector = 6.2831853 / n;
  float ang = atan(p.y, p.x);
  float idx = floor(ang / sector + 0.5);
  float localA = ang - idx * sector;

  // Alternate major and medium rays for a crafted ceremonial light-fan silhouette.
  float odd = mod(abs(idx), 2.0);
  float rayReach = (0.95 - 0.19 * odd) * op * (1.0 + 0.05 * p_pulse);
  float innerR = 0.08 * op;
  float t = clamp((r - innerR) / max(rayReach - innerR, 0.01), 0.0, 1.0);
  float baseHalf = sector * 0.5 * clamp(p_rayWidth, 0.15, 0.85) * fl;

  // Soft themes: true volumetric light shafts fanning straight outward (constant angular width), fading smoothly
  // along r to 0 well before the quad edge so they read as glowing God-rays rather than petals.
  float softNormA = abs(localA) / max(baseHalf * 1.15, 1e-4);
  float softAng = pow(clamp(1.0 - softNormA, 0.0, 1.0), 1.45);
  float softRad = pow(clamp(1.0 - t, 0.0, 1.0), 1.25) * smoothstep(0.0, 0.12, r) * (1.0 - smoothstep(0.84, 1.0, r));
  float softA = clamp(softAng * softRad * (0.92 + 0.25 * p_pulse), 0.0, 1.0);
  vec3 softCol = mix(c0, c1, clamp((1.0 - t) * 0.55 + softAng * 0.3 + p_pulse * 0.22, 0.0, 0.82));

  // Flat themes: crisp straight-sided sunburst wedges tapering cleanly from the disc hub to razor points (no knee/bulge).
  float flatHalf = baseHalf * (1.0 - 0.92 * t);
  float dAng = (abs(localA) - flatHalf) * max(r, 0.16);
  float dRad = max(innerR - r, r - rayReach);
  float d = max(dAng, dRad);
  float rayOn = step(0.65 * px, flatHalf * max(r, 0.16));
  float flatA = fill(d) * rayOn;
  float centerLine = 1.0 - clamp(abs(localA) / max(flatHalf, 1e-4), 0.0, 1.0);
  vec3 flatCol = mix(c0, c1, clamp((1.0 - t) * 0.45 + centerLine * 0.25 + p_pulse * 0.25, 0.0, 0.78));
  flatCol = inked(flatCol, d * max(1.0, 0.15 / max(flatHalf * max(r, 0.18), 0.03)));

  return vec4(mix(softCol, flatCol, S), mix(softA, flatA, S));
}`,
});

export const relicDisc = defineShape({
  name: 'relic-disc',
  about:
    'A soft golden halo disc that swells behind an overhead item, pulses once with a bright rim, and shrinks cleanly ' +
    'away: c0 main gold colour, c1 hot inner core, c2 warm outer edge.',
  params: {
    /** Outer radius of the disc in uv units (0..0.92). 0 draws nothing. */
    radius: 0.72,
    /** Single mid-hold pulse strength 0..1. */
    pulse: 0,
    /** 1 for flat themes (fx.look.solid > 0): opaque inked disc with bright inner ring. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_radius, 0.0, 0.94);
  if (R <= max(0.012, S * 0.9 * px)) return vec4(0.0);

  float r = length(uv);
  float d = r - R;
  float normR = clamp(r / max(R, 1e-4), 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);

  // Soft themes: luminous warm golden orb-disc with bright heart, crisp pulse rim, and soft bloom.
  float coreSoft = pow(clamp(1.0 - normR, 0.0, 1.0), 1.35);
  float rimSoft = halo(abs(r - R * 0.85), 0.14) * (0.35 + 0.55 * p_pulse);
  float bodySoft = max(fill(d) * (0.58 + 0.42 * coreSoft), rimSoft * fill(d - 0.08));
  float haloSoft = EDGE * (0.58 + 0.3 * p_pulse) * halo(max(d, 0.0), 0.32) * edgeFade;
  float softA = clamp(max(bodySoft, haloSoft) * 0.94, 0.0, 1.0);
  vec3 softCol = mix(mix(c2, c0, 0.5 + 0.5 * (1.0 - normR)), c1, clamp(coreSoft * 0.65 + rimSoft * 0.42 + p_pulse * 0.22, 0.0, 0.84));

  // Flat themes: crisp opaque golden halo medallion with an inner highlight crest ring.
  float flatA = fill(d);
  float innerRing = stroke(r - R * 0.72, max(R * (0.08 + 0.04 * p_pulse), 0.75 * PIXEL));
  float centerDot = fill(r - R * (0.38 + 0.1 * p_pulse));
  vec3 flatCol = mix(c0, c1, clamp(max(innerRing * 0.85, centerDot * (0.55 + 0.3 * p_pulse)), 0.0, 0.9));
  flatCol = inked(flatCol, d * max(1.0, 0.15 / max(R, 0.05)));

  return vec4(mix(softCol, flatCol, S), mix(softA, flatA, S));
}`,
});
