import { defineShape } from '../core/define.ts';

// A squat batard seen slightly from above. The cuts follow the curve of the crown.
export const scoredLoaf = defineShape({
  name: 'scored-loaf',
  about: 'A blistered loaf with three curling ears of crust over the exposed crumb.',
  params: { scoring: 1, toast: 1, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  vec2 seed = vec2(p_grain, 2.0 * p_grain);
  float rough = vnoise(q * 13.0 + seed) - 0.5;
  float crumb = vnoise(q * 49.0 + seed.yx);
  float pores = smoothstep(0.73, 0.86, crumb);
  float arch = sqrt(max(0.0, 1.0 - q.x * q.x));
  float bottom = -0.36 - 0.15 * arch + 0.12 * q.x * q.x;
  float dome = length(vec2(q.x / 0.91, (q.y + 0.06) / 0.64)) - 1.0;
  float baseDist = q.y - bottom;
  float join = max(0.0, 0.22 - abs(dome + baseDist));
  float d = max(dome, -baseDist) + join * join / 0.88 + rough * 0.023;
  float lightness = 0.86 + 0.23 * q.y - 0.12 * q.x + 0.14 * rough + 0.09 * crumb;
  float band = smoothstep(0.06, 0.09, baseDist + rough * 0.04);
  float roast = smoothstep(0.35, 0.96, length(vec2(q.x, 1.55 * (q.y - 0.16))));
  vec3 crust = mix(c0, c1 * 0.48, clamp(0.57 * roast * p_toast + 0.22 * pores, 0.0, 0.86));
  crust *= lightness * mix(0.65, 1.0, band);
  float cut = 2.0;
  float lip = 2.0;
  for (int i = -1; i <= 1; i++) {
    float k = float(i);
    float y = (q.y - 0.16 + 0.055 * k * k) / (0.32 - 0.056 * k * k);
    float x = q.x - 0.407 * k - 0.115 * y - 0.066 * (1.0 - y * y) + rough * 0.022;
    float gap = 0.105 * p_scoring * (1.0 - y * y);
    cut = min(cut, abs(x) - gap);
    lip = min(lip, abs(x - 0.03) - gap * 0.78);
  }
  vec3 toasted = mix(crust, mix(c1, c0, 0.3) * 0.43, fillw(cut, 0.12));
  vec3 meal = mix(c0, c2, 0.3);
  vec3 inside = meal * (1.08 + 0.29 * crumb - pores * 0.26);
  toasted = mix(toasted, inside, fillw(max(lip, cut - 0.012), 0.1));
  toasted = mix(toasted, meal * 1.36, stroke(lip + 0.008, 0.016) * fillw(cut, 0.1));
  return vec4(inked(toasted, d), fillw(d, 0.4));
}`,
});
