// Use fx.post with anchored: true for a hit away from screen centre. Each warp reads the original
// scene, not the other layers. Draw the narrowest distortion last so it only replaces its own band.
import { defineShape } from '../core/define.ts';

/** Strength is the fraction of the distance back to the anchor sampled at the start. */
export const radialBlur = defineShape({
  name: 'radial-blur',
  about: 'Zoom streaks flying out of the anchor and easing to rest. Fallback: none beside a burst of sparks.',
  params: { strength: 0.095, decay: 2 },
  warp: true, taps: 12,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float fade = pow(max(0.0, 1.0 - U), max(0.01, p_decay));
  return -0.5 * q * p_strength * fade;
}`,
});

/** Strength is the displacement of either outer channel at one half-height from the anchor. */
export const fringe = defineShape({
  name: 'fringe',
  about: 'Separate red and blue towards the edges, leaving the centre sharp. Fallback: a thin tinted ring.',
  params: { strength: 0.006, falloff: 1.5 },
  warp: true, channels: [-1, 0, 1],
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = max(length(q), 0.0001);
  return (q / r) * pow(r, max(0.01, p_falloff)) * p_strength * (1.0 - U);
}`,
});

/** Radius travels from start to end over the layer; all distances are effect units. */
export const shockLens = defineShape({
  name: 'shock-lens',
  about: 'A travelling pressure crest bends the scene and splits its edges. Fallback: an expanding ring.',
  params: { start: 0.15, end: 3.5, width: 0.48, strength: 0.16 },
  warp: true, channels: [1.4, 1, 0.6],
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float radius = mix(p_start, p_end, U * (1.6 - 0.6 * U));
  float crest = 1.0 - smoothstep(0.0, max(0.001, p_width), abs(r - radius));
  return -(q / max(r, 0.0001)) * crest * p_strength * UNIT * 0.5 * (1.0 - U * U);
}`,
});

/** Rising air above the anchor. Size, grain and strength in effect units; rise in units/second. */
export const heatBlur = defineShape({
  name: 'heat-blur',
  about: 'Soft rising currents blur and bend the air above the anchor. Fallback: a faint warm glow.',
  params: { width: 1.3, height: 1.8, grain: 0.38, rise: 1.7, strength: 0.12 },
  warp: true, taps: 7,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  vec2 oval = q / max(vec2(p_width, p_height), vec2(0.001)) - vec2(0.0, 0.6);
  float veil = 1.0 - smoothstep(0.25, 1.0, length(oval));
  vec2 cell = (q - vec2(0.0, T * p_rise)) / max(0.001, p_grain) + PLAY * 29.0;
  vec2 flow = vec2(vnoise(cell) * 2.0 - 1.0, -0.25 - 0.4 * vnoise(cell + 8.4));
  return flow * p_strength * veil * UNIT * 0.5;
}`,
});

/** The sharp disc and feather are in effect units. Strength is a fraction of screen height. */
export const focusPull = defineShape({
  name: 'focus-pull',
  about: 'A short soft-focus pulse outside a sharp disc. Fallback: a halo around the subject.',
  params: { radius: 0.8, feather: 0.9, strength: 0.014 },
  warp: true, taps: 11, symmetric: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q) / max(UNIT, 0.00001);
  float soft = smoothstep(p_radius, p_radius + max(0.001, p_feather), r);
  return vec2(0.8, 0.6) * soft * p_strength * (4.0 * U * (1.0 - U));
}`,
});

/** Use color: 'core', color2: 'secondary', dur: 0.14 for a two-frame flare and a longer recovery. */
export const exposure = defineShape({
  name: 'exposure',
  about: 'Flash to a bright tint of c0, dip into shadow tinted by c1, then recover. Always flash-limited.',
  params: { peak: 0.55, dip: 0.18, split: 0.24 },
  flash: true,
  glsl: `vec4 shape(vec2 uv) {
  float cut = clamp(p_split, 0.01, 0.99);
  float flare = 1.0 - smoothstep(0.0, cut, U);
  float shade = smoothstep(cut, cut + (1.0 - cut) * 0.2, U) * (1.0 - smoothstep(cut, 1.0, U));
  vec3 light = 1.0 - (1.0 - c0) * 0.28;
  return vec4(U < cut ? light : c1 * 0.08, p_peak * flare + p_dip * shade);
}`,
});
