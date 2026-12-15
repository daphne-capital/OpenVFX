// Whole-screen shapes for Defeat Screen Fade Out: an inward-soaking wet-print wash,
// an advancing watercolor soak-tide edge, and a lingering warm centre tint.
import { defineShape } from '../core/define.ts';

/**
 * Inward-soaking colour drain veil: sweeps from the four edges toward the centre like paint soaking out
 * of a wet print. When whole == 0 (theme default), mutes the theme's secondary/primary into a calm
 * desaturated slate-charcoal wash; when whole == 1 (recoloured), paints directly with c0 -> c1 -> c2.
 */
export const drainWash = defineShape({
  name: 'screen-defeat-screen-fade-out-drain-wash',
  about: 'A full-screen wet-print wash that soaks inward from the frame edges toward the centre.',
  params: {
    progress: 0.5,
    bleed: 1,
    depth: 0.82,
    whole: 0,
    px: 0,
    grain: 0.09,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_progress <= 0.002 || p_depth <= 0.002) return vec4(0.0);

  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float dist = length(q);

  // Organic wet-paper soak irregularity along the inward frontier.
  float seed = fract(SEED * 9.7 + PLAY * 6.3) * 19.0;
  float n1 = fbm(q * 2.1 + vec2(seed, -seed * 0.7));
  float n2 = vnoise(q * 5.8 - vec2(seed * 0.5, mod(T * 0.28, 32.0)));
  float organic = (n1 - 0.5) * 0.38 * p_bleed + (n2 - 0.5) * 0.14 * p_bleed;

  // Radius of the still-unsoaked central clear area shrinks from beyond corners (reach) down to 0.
  float openR = (1.0 - p_progress) * (reach + 0.35);
  float softBand = mix(0.18 + 0.24 * p_bleed, 0.045, step(0.5, p_px));
  float soaked = dist + organic * (1.0 - smoothstep(0.84, 1.0, p_progress)) - openR;
  float mask = smoothstep(-softBand, softBand, soaked);
  if (p_progress >= 0.995) mask = 1.0;

  // Fine archival print paper tooth (two rotated high-frequency noise octaves, no chunky grid).
  vec2 rq = rot2(0.73) * q;
  float paper = (vnoise(q * 36.0 + vec2(seed, seed * 1.3)) * 0.55 + vnoise(rq * 74.0 - vec2(seed * 1.7, seed)) * 0.45 - 0.5) * p_grain;

  // Organic wet-paper vignette deepening smoothly toward the outer corners (no stark mechanical circles).
  float vignette = smoothstep(0.18, reach * 1.02, dist + organic * 0.45);
  float rimBand = (1.0 - smoothstep(0.0, 0.34 + 0.16 * p_bleed, abs(soaked))) * smoothstep(0.02, 0.22, p_progress) * (1.0 - smoothstep(0.84, 1.0, p_progress));

  // Muted wet-print slate in default theme (keeping subtle hue so tone controls work cleanly); full given palette when recoloured.
  vec3 c0Mute = mix(vec3(dot(c0, VFX_LUMA)), c0, 0.52) * 0.58;
  vec3 c1Mute = mix(vec3(dot(c1, VFX_LUMA)), c1, 0.52) * 0.38;
  vec3 c2Mute = mix(vec3(dot(c2, VFX_LUMA)), c2, 0.62) * 0.74;
  vec3 baseCol = mix(c0Mute, c1Mute, 0.76 * vignette);
  baseCol = mix(baseCol, c2Mute, rimBand * 0.42);

  vec3 recCol = mix(c0, c1, 0.78 * vignette);
  recCol = mix(recCol, c2, rimBand * 0.55);

  vec3 col = clamp(mix(baseCol, recCol, step(0.5, p_whole)) + paper, 0.0, 1.0);
  float a = mask * p_depth * mix(0.74, 1.0, vignette * 0.62 + p_progress * 0.38);
  return vec4(col, clamp(a, 0.0, 0.96));
}`,
});

/**
 * The advancing wet-print soak frontier edge sweeping inward from the frame edges as saturation drains.
 * Uses UNIT * p_units so play scale and part size scale its thickness cleanly.
 */
export const drainTide = defineShape({
  name: 'drain-tide',
  about: 'A feathery wet-print soak edge sweeping inward across the frame as colour drains.',
  params: {
    progress: 0.5,
    bleed: 1,
    width: 0.06,
    units: 4,
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_progress <= 0.01 || p_progress >= 0.99 || p_width <= 0.002) return vec4(0.0);

  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float dist = length(q);

  float seed = fract(SEED * 9.7 + PLAY * 6.3) * 19.0;
  float n1 = fbm(q * 2.1 + vec2(seed, -seed * 0.7));
  float n2 = vnoise(q * 5.8 - vec2(seed * 0.5, mod(T * 0.28, 32.0)));
  float organic = (n1 - 0.5) * 0.38 * p_bleed + (n2 - 0.5) * 0.14 * p_bleed;

  float openR = (1.0 - p_progress) * (reach + 0.35);
  float signedD = dist + organic * (1.0 - smoothstep(0.84, 1.0, p_progress)) - openR;

  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.35, 2.6) : 1.0;
  float w = p_width * sc;
  float hard = step(0.5, p_px);

  // Asymmetric watercolor soak mark: crisp inner leading edge, softer feathery bleed trailing outward.
  float lead = 1.0 - smoothstep(0.0, w * 0.85, max(-signedD, 0.0));
  float trail = 1.0 - smoothstep(0.0, w * 2.2, max(signedD, 0.0));
  float band = mix(lead * trail, step(abs(signedD), w * 0.65), hard);

  float env = smoothstep(0.02, 0.16, p_progress) * (1.0 - smoothstep(0.76, 0.98, p_progress));
  float shade = clamp(signedD / max(w * 2.0, 0.01) + 0.35, 0.0, 1.0);
  vec3 col = mix(c1, mix(c0, c2, 0.4), shade * 0.42);
  return vec4(col, band * env * 0.74);
}`,
});

/**
 * The lingering warm tint glowing softly in the centre of the frame after the grey has settled.
 * Uses organic wet-print edges and UNIT * p_units so play scale and part size scale its reach cleanly.
 */
export const centreTint = defineShape({
  name: 'centre-tint',
  about: 'A soft lingering warm tint at the centre of the frame after the outer colour has drained.',
  params: {
    radius: 0.64,
    strength: 0.54,
    units: 4,
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_strength <= 0.005 || p_radius <= 0.01) return vec4(0.0);

  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float sc = UNIT > 0.0 ? clamp(UNIT * p_units, 0.35, 2.5) : 1.0;
  float r = p_radius * sc;

  float seed = fract(SEED * 5.3 + PLAY * 8.1) * 13.0;
  float breathe = 0.95 + 0.05 * sin(T * 2.8 + seed);
  float n = fbm(q * 2.6 + vec2(seed, -seed * 0.6));
  float dist = (length(q) / max(r * breathe, 0.01)) + (n - 0.5) * 0.22;
  float x = clamp(1.0 - dist, 0.0, 1.0);

  // Soft watercolor warmth blooming smoothly at the centre without hard bull's-eye circles.
  float mask = x * x * (3.0 - 2.0 * x);
  vec3 col = mix(c0, c1, smoothstep(0.45, 0.95, x) * 0.42);
  return vec4(col, clamp(mask * p_strength, 0.0, 0.84));
}`,
});
