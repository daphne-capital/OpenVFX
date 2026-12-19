import { defineShape } from '../core/define.ts';

/** A thin bank of wind-rippled sand, cut away in irregular patches at the edges. */
export const strandSand = defineShape({
  name: 'strand-sand',
  about: 'A low sand bank with broken lee slopes and grains caught in the light.',
  params: { cover: 1, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(5.0, 1.0);
  vec2 q = p + vec2(19.0, 7.0) * PLAY;
  float drift = vnoise(q * vec2(1.4, 0.7));
  float ripple = p.y + 0.22 * drift + 0.07 * sin(p.x * 2.1);
  float ridge = fract(2.2 * ripple + 0.29 * q.x);
  vec2 cell = q * (12.0 / p_grain);
  float h = hash21(floor(cell));
  float bank = length(vec2(uv.x, uv.y * 1.07)) - 0.57 - 0.22 * drift - 0.14 * h;
  float d = bank + (1.0 - p_cover) * 1.05;
  float shade = 0.11 + 0.21 * drift + 0.42 * ridge + 0.14 * h;
  vec3 sand = mix(c1, c0, shade);
  sand = mix(sand, c2, 0.24 * smoothstep(0.78, 1.0, ridge) * drift);
  float spot = length(fract(cell) - 0.5) - 0.31;
  float fleck = fillw(spot * p_grain / 12.0, 0.04);
  sand = mix(sand, mix(c1, c2, step(0.62, h)), fleck * step(0.42, h));
  return vec4(inked(sand, d * 2.5), fillw(d, 0.12));
}`,
});
