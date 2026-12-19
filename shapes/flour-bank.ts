import { defineShape } from '../core/define.ts';

export const flourBank = defineShape({
  name: 'flour-bank',
  about: 'A heaped powder profile with a rounded foot, shifting furrows and a dusting of fine grains.',
  params: { drift: 0, peak: 0, loose: 0, flour: 1, grit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float r = abs(x);
  float seed = 17.0 * SEED;
  float q = x - p_peak * (1.0 - r);
  float slope = sqrt(q*q + 0.026) - 0.061 * (1.0 - r);
  float t = max(0.0, 1.0 - slope * 1.08);
  float slide = p_drift + seed;
  float folds = vnoise(vec2(q * 9.0, slide + y * 1.3)) - 0.5;
  float rough = vnoise(vec2(x * 28.0, slide * 2.0)) - 0.5;
  float top = -0.41 + 1.46 * t * t * (1.56 - 0.56 * t);
  top += (folds * 0.18 + rough * 0.075) * (1.0 + p_loose);
  float base = -0.64 + 0.24 * x*x + 0.06 * rough;
  float d = max(max((y - top) * 0.68, base - y), (r - 0.9) * 1.8 - 0.07 * folds);
  vec2 dust = vec2(x * 82.0, y * 49.0) / p_grit;
  dust += vec2(slide * 6.0, seed);
  float grain = hash21(floor(dust));
  float flourEdge = d + (grain - 0.5) * (0.066 + 0.12 * p_loose);
  float face = smoothstep(-0.28, 0.48, q + folds * 0.26 - 0.11 * y);
  float lip = 1.0 - smoothstep(0.02, 0.26, y - base - 0.11 * folds);
  float ridge = smoothstep(0.13, 0.43, folds + rough * 0.16);
  float shade = clamp(0.10 + face * 0.54 + lip * 0.46 - ridge * 0.21 + (grain - 0.5) * 0.24, 0.0, 1.0);
  vec3 tone = mix(mix(c0, c1, smoothstep(0.0, 0.63, shade)), c2, smoothstep(0.54, 1.0, shade));
  vec3 meal = (tone.rgb + tone.gbr + tone.brg) / 3.0;
  tone = mix(tone, mix(meal, c0, 0.28), p_flour * 0.84);
  float speck = step(0.87, grain) * (1.0 - smoothstep(0.11, 0.27, length(fract(dust)-0.5)));
  tone = mix(tone, c0, speck * 0.8);
  return vec4(inked(tone, flourEdge * 2.6), fillw(flourEdge, 0.24));
}`,
});
