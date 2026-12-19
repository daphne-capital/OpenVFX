import { defineShape } from '../core/define.ts';

export const pavingStone = defineShape({
  name: 'burial-paving-stone',
  about: 'A cleft stone plate with clipped corners, a broken bevel and a stratified front face.',
  params: { cut: 0.2, depth: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= 0.19 * q.y;
  float chips = vnoise(q * 9.0 + SEED * 13.0) * 0.058;
  vec2 b = abs(q) - vec2(0.79, 0.84);
  float d = max(max(b.x, b.y), (b.x + b.y + p_cut) * 0.71) + chips;
  float lip = q.y + 0.84 - p_depth - max(0.0, abs(q.x) - 0.79 + p_cut) - chips;
  float grit = vnoise(q * vec2(6.0, 12.0) + SEED * 25.0);
  float fault = q.x + (SEED - 0.5) * 0.87 + 0.35 * abs(q.y - 0.32) + chips * 3.1;
  float fissure = fillw(abs(fault) - 0.025, 0.05) * smoothstep(-0.18, 0.46, q.y);
  vec3 stone = mix(c0, c1, 0.22 + 0.31 * grit);
  stone = mix(stone, c2, 0.46 * fillw(d + 0.14, 0.15) * step(0.74, grit));
  stone = mix(stone, c2, 0.72 * (1.0 - fillw(d + 0.105, 0.11)));
  stone = mix(stone, c0 * 0.44, fissure);
  vec3 face = c0 * (0.46 + 0.23 * grit + 0.17 * step(-0.66, q.y));
  vec3 col = mix(face, stone, fillw(-lip, 0.09));
  col = mix(col, c2, 0.53 * stroke(lip - 0.047, 0.065));
  return vec4(inked(col, d), fillw(d, 0.24));
}`,
});

export const sandDrift = defineShape({
  name: 'burial-sand-drift',
  about: 'A bank of settling grains with overlapping dune crests, slip faces and isolated flecks.',
  params: { load: 0.5, ridge: 0.08, grain: 40, peak: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float h = p_load;
  float base = -0.415 - 0.185 * h + 0.115 * x * x;
  float run = abs(x - p_peak * (1.0 - x*x));
  float drift = sin(9.0*x + PLAY * 4.0 + h*3.0) + 0.38*sin(19.0*x - h*5.0);
  float crest = -0.48 + h * 1.11 - 1.38 * pow(run, 1.98) + p_ridge * drift * h;
  vec2 site = uv * p_grain + PLAY * 12.0;
  float speck = hash21(floor(site));
  float sand = (speck - 0.5) * 0.025;
  float top = uv.y - crest + sand;
  float d = max(max(top * 0.7, base - uv.y + sand), abs(x) - 0.96);
  float dune = vnoise(uv * vec2(6.0, 15.0) + PLAY * 9.0);
  float slip = uv.y + 0.20 - h*0.28 + 0.52*x*x + 0.13*sin(5.8*x + h*2.3 + PLAY) + 0.048 * dune;
  float edge = uv.y + 0.41 - h*0.13 + 0.08*sin(7.0*x - h*2.7) + 0.08*x + 0.07 * dune;
  vec3 col = mix(c0, c1, 0.12 + 0.34*smoothstep(0.0, 0.52, x));
  col = mix(col, c0, 0.68 * fillw(slip, 0.2));
  col = mix(col, c1, 0.57 * fillw(edge, 0.18));
  col = mix(col, c2, 0.53 * stroke(slip + 0.029, 0.035) + 0.22 * stroke(edge + 0.02, 0.028));
  col = mix(col, c2, 0.70 * fillw(-top - 0.055, 0.09));
  float grain = fillw((length(fract(site)-0.5) - 0.38) / p_grain, 0.018);
  col = mix(col, mix(c1 * 0.64, c2, step(0.5, speck)), grain * step(0.31, abs(speck - 0.5)) * 0.9);
  return vec4(inked(col, d * 2.6), fillw(d, 0.085));
}`,
});
