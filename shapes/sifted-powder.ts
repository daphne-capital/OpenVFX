import { defineShape } from '../core/define.ts';

/** A sifted deposit: scattered grains outside a more densely packed centre. */
export const siftedPowder = defineShape({
  name: 'sifted-powder',
  about: 'A dusting of powder with loose, individually lit grains at its margins.',
  params: { cover: 1, grain: 1, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, (uv.y - uv.x * 0.34) / p_breadth);
  vec2 q = uv + PLAY * vec2(4.7, 9.1);
  float drift = vnoise(q * 4.6);
  float tufts = vnoise(q * 14.0);
  float edge = length(p * vec2(1.22, 1.95)) + (drift - 0.5) * 0.35 + (tufts - 0.5) * 0.22;
  vec2 grid = q * vec2(42.0, 29.0) / p_grain;
  grid += 0.85 * vec2(vnoise(q * 17.0), vnoise(q * 21.0 + 1.2));
  vec2 cell = floor(grid);
  float grit = hash21(cell);
  vec2 grain = fract(grid) - 0.5 + (vec2(grit, hash21(cell + 3.0)) - 0.5) * 0.38;
  float bead = length(grain) - (0.17 + 0.19 * grit);
  float dust = max(bead * p_grain / 34.0, (edge + 0.45 * grit - 1.16 * p_cover) * 0.3);
  float mound = edge + 0.16 * grit - 0.94 * p_cover;
  float d = max(min(mound, dust), max(abs(uv.x), abs(uv.y)) - 0.99);
  float lightness = clamp(0.26 + 0.4 * drift + 0.15 * tufts - 0.32 * edge + 0.25 * grit, 0.0, 1.0);
  vec3 base = mix(c1, c0, lightness);
  vec3 fleck = mix(c2, c0, smoothstep(-0.25, 0.22, grain.y));
  vec3 tint = mix(base, fleck, 0.64 * (1.0 - smoothstep(-0.1, 0.08, bead)));
  return vec4(inked(tint, d * 18.0), fillw(d, 0.012));
}`,
});
