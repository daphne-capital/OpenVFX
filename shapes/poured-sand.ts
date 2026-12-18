import { defineShape } from '../core/define.ts';

export const pouredSand = defineShape({
  name: 'poured-sand',
  about: 'A heap with a round footprint, streaks down its sunlit face and grains embedded in the slope.',
  params: { grain: 0.04, facet: 0.2, flow: 0, relief: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / 0.9, (uv.y + 0.60) / 1.45);
  float x = abs(q.x);
  float foot = -0.18 * sqrt(max(0.0, 1.0 - x*x));
  float ridge = 1.0 - sqrt(x*x + 0.0016) + 0.016;
  vec2 world = (uv + vec2(0.0, 0.60)) * SIZE;
  vec2 cells = world / p_grain + PLAY * 23.0;
  float grit = hash21(floor(cells));
  float rough = (vnoise(cells * 0.72) - 0.5) * 0.032;
  float d = max(max(q.y - ridge, foot - q.y), x - 1.0) + rough;
  float down = max(0.055, 1.0 - q.y);
  float ray = q.x / down;
  float flutes = vnoise(vec2(ray * 9.0 + PLAY, down * 3.0 - p_flow));
  float bank = smoothstep(p_facet - 0.56, p_facet + 0.42, ray + (flutes - 0.5) * 0.34);
  float rim = smoothstep(0.69, 1.0, -ray);
  float layers = sin(33.0 * (q.y - foot) + 2.0 * flutes + PLAY * 6.0);
  float deposits = smoothstep(0.36, 0.92, layers) * (1.0 - smoothstep(0.08, 0.52, q.y - foot));
  float shade = 0.88 - 0.26 * bank + 0.18 * flutes + 0.09 * deposits - 0.16 * (1.0 - smoothstep(foot, foot + 0.12, q.y));
  vec3 sand = mix(c0, c1, bank * p_relief);
  sand = mix(sand, c2, (rim * 0.65 + 0.15 * flutes) * p_relief);
  vec2 seed = fract(cells) - vec2(0.29 + 0.38 * grit, 0.5);
  float dotMask = 1.0 - smoothstep(0.14, 0.32, length(seed));
  float speck = dotMask * smoothstep(0.52, 0.92, abs(grit - 0.5) * 2.0);
  sand = mix(sand * shade, grit > 0.5 ? c2 : c1 * 0.48, speck * 0.88);
  return vec4(inked(sand, d * 1.55), fillw(d, 0.12));
}`,
});
