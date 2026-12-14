// Surface-hit shape: an organic pitted bullet crater and dark scorch spot that cools quickly and fades or shrinks out cleanly.
import { defineShape } from '../core/define.ts';

/**
 * A small pitted bullet crater and dark scorch mark: c2 deep dark hole and soot, c0 muted chipped collar,
 * c1 brief hot impact edge while `heat` > 0. Uses organic value noise rather than regular sine lobes so it reads
 * as pitted stone/wood/soot, and on flat themes (`solid: 1`) exits by shrinking cleanly.
 */
export const scorchMark = defineShape({
  name: 'surface-scorch',
  about:
    'An organic pitted bullet crater and dark scorch mark: c2 dark hole and soot, c0 muted chipped rim, c1 brief impact heat. ' +
    'Stays well inside its quad border.',
  params: {
    radius: 0.58,
    heat: 0,
    phase: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_radius < 0.05 || min(SIZE.x, SIZE.y) < 0.05) return vec4(0.0);

  float r = length(uv);
  vec2 seedOff = vec2(fract(p_phase * 13.7) * 8.0, fract(p_phase * 29.3) * 8.0);
  // Organic pitted noise for an irregular bullet crater and smoky scorch rim (no regular flower petals).
  float n1 = vnoise(uv * 4.8 + seedOff);
  float n2 = vnoise(uv * 10.5 - seedOff * 1.4);
  float grit = (n1 - 0.5) * 0.28 + (n2 - 0.5) * 0.14;

  float pitR = p_radius * (0.48 + grit * 0.75);
  float rimR = p_radius * (0.82 + grit);

  float dPit = r - pitR;
  float dRim = r - rimR;

  float pitA = fillw(dPit, 0.45);
  float rimA = fillw(dRim, 0.65);
  float edgeFade = 1.0 - smoothstep(0.74, 0.94, r);
  float sootA = (1.0 - S) * halo(max(dRim, 0.0), 0.24) * (0.45 + 0.3 * n1) * edgeFade;
  float cover = max(max(pitA, rimA * mix(0.76, 1.0, S)), sootA);

  // Deep charred crater pit (c2) ringed by a dark-tinted chipped collar (c2/c0), briefly hot (c1) at strike.
  vec3 rimCol = mix(c2, c0, mix(0.45, 0.38, S)) * (0.85 + 0.25 * n2);
  vec3 pitCol = c2 * (0.55 + 0.15 * n1);
  float hotBand = clamp(p_heat, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.20, abs(dPit)));
  vec3 fillRgb = mix(rimCol, pitCol, pitA);
  fillRgb = mix(fillRgb, c1, hotBand * 0.9);

  float inkD = dRim * max(1.25, 0.10 / max(p_radius, 0.08));
  vec3 rgb = mix(c2, inked(fillRgb, inkD), clamp(max(pitA, rimA) / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
