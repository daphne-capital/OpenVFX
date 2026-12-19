import { defineShape } from '../core/define.ts';

/** Suspended powder: coarse billows break into stipple rather than a smooth smoke edge. */
export const suspendedPowder = defineShape({
  name: 'suspended-powder',
  about: 'A ragged bank of granular dust with a grazing light on its raised edges.',
  params: { phase: 0, density: 1, grain: 1, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 drift = vec2(cos(p_phase), sin(p_phase));
  vec2 q = uv * vec2(1.0, 1.13) + 0.06 * drift;
  vec2 pos = q * 2.7 + vec2(p_seed * 13.0, 3.0);
  float bank = fbm(pos + 0.24 * drift);
  float fold = vnoise(pos * 2.9 - 0.36 * drift);
  float d = length(q) - 0.56 + 0.78 * (bank - 0.5) + 0.21 * (fold - 0.5);
  vec2 cell = floor((q + 0.035 * drift) * (36.0 / p_grain));
  float grit = hash21(cell + vec2(p_seed, 2.0));
  float edge = d + (grit - 0.38) * 0.34 + 0.16 * (1.0 - p_density);
  float light = smoothstep(0.29, 0.75, bank * 0.68 + 0.32 * fold + q.y * 0.16);
  vec3 col = mix(c0, c1, light);
  col = mix(col, c2, smoothstep(0.73, 1.0, grit) * (0.4 + 0.55 * light));
  float cover = fillw(edge, 0.26);
  if (EDGE > 0.2) {
    cover = mix(cover, halo(max(0.0, d + 0.24), 0.29), 0.38);
    cover *= clamp((0.42 + 0.44 * grit) * p_density, 0.0, 0.95);
  }
  return vec4(col, cover * (1.0 - smoothstep(0.89, 0.99, length(uv))));
}`,
});
