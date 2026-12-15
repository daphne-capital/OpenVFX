// Cauldron surface shape: a simmering liquid pool with slow convection swirls, subsurface glow and a glossy meniscus.
import { defineShape } from '../core/define.ts';

/**
 * The glowing, gently swirling liquid surface of a cauldron, swamp or vat (use with space: 'ground').
 * Reads only `U` (0..1 per loop period) and `PLAY`, never `T` or `SEED`, and rounds `swirl` to whole turns per period
 * so the loop closes seamlessly. Shrink `size` via `close` on stop so flat themes never ghost.
 */
export const cauldronSurface = defineShape({
  name: 'cauldron-surface',
  about: 'A simmering liquid surface with a slow turning swirl, subsurface underglow and a subtle rim meniscus.',
  params: {
    /** Pool radius as a share of the quad half-size. Keep <= 0.78 so soft glow fades before the quad edge. */
    radius: 0.76,
    /** Whole turns the swirl makes per loop period (rounded to an integer so the loop is seamless). */
    swirl: 1,
    /** Strength of the subsurface glow rising from below the liquid centre. */
    underglow: 1,
    /** Soft glow halo outside the liquid rim on soft-edged themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float len = length(uv);
  float r = len / max(p_radius, 0.001);
  float d = len - p_radius;

  float turns = floor(p_swirl + 0.5);
  float rot = 6.2831853 * (turns * U + fract(PLAY * 7.31));
  float ang = atan(uv.y, uv.x);

  // Slow marbled convection eddies turning with the liquid; attenuated at r = 0 so there is never a centre pinch.
  vec2 rotUv = rot2(-rot) * uv;
  float seedOff = fract(PLAY * 13.37) * 8.0;
  float n1 = fbm(rotUv * 2.8 + seedOff);
  float n2 = vnoise(rotUv * 5.0 + seedOff + 3.1);
  float swirlWave = 0.5 + 0.5 * sin(2.0 * (ang - rot) + 3.6 * r + 2.6 * n1);
  float eddy = mix(n1, swirlWave, smoothstep(0.05, 0.45, r));

  // Gentle periodic subsurface convection pulse (100% periodic across U = 0..1).
  float simmer = 0.5 + 0.5 * sin(6.2831853 * U + r * 3.0 + n2 * 2.4);
  float coreGlow = clamp((1.0 - smoothstep(0.0, 0.95, r)) * (0.38 + 0.38 * eddy + 0.24 * simmer) * p_underglow, 0.0, 1.0);

  // Rich secondary depths swirling into main primary brew, leaving plenty of contrast for bright bubbles on top.
  vec3 brew = mix(c2, c0, clamp(0.18 + 0.58 * eddy * (1.0 - 0.22 * r) + 0.2 * n1, 0.0, 1.0));
  brew = mix(brew, c1, coreGlow * 0.34);

  // Subtle glossy liquid meniscus highlight hugging just inside the rim.
  float dMeniscus = abs(len - p_radius * 0.9) - 0.024;
  float meniscus = fillw(dMeniscus, 0.25) * (0.4 + 0.6 * smoothstep(-0.3, 0.7, sin(ang - 0.8)));
  brew = mix(brew, c1, meniscus * 0.45);

  float bodyA = fill(d);
  // Soft outer rim glow (soft themes only; attenuated smoothly before the quad border so it never clips).
  float softEdge = smoothstep(0.08, 0.45, EDGE);
  float quadFade = 1.0 - smoothstep(0.84, 0.97, len);
  float haloA = softEdge * p_bloom * 0.45 * clamp(p_underglow, 0.3, 1.8) * halo(max(d, 0.0), 0.19) * quadFade;

  vec3 bodyRgb = inked(brew, d);
  float finalA = max(bodyA, haloA);
  vec3 rgb = mix(c0, bodyRgb, clamp(bodyA / max(finalA, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(finalA, 0.0, 1.0));
}`,
});
