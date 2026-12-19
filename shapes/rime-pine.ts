import { defineShape } from '../core/define.ts';

/** Both passes trace the same sloping branch tips, so the crust fits the crown exactly. */
export const rimePine = defineShape({
  name: 'rime-pine',
  about: 'Tiered pine boughs or the shell of ice gathering along their upper edges.',
  params: { coat: 0, front: 2, depth: 0.22, seed: 0.5, melt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - 0.07 * (p_seed - 0.5) * (y + 0.9);
  float a = abs(x);
  float bark = max(a - (0.075 - 0.03 * y), abs(y + 0.65) - 0.29);
  float wood = bark;
  float ice = 2.0;
  float shine = 2.0;
  float facet = 0.0;
  for (int i = 0; i < 4; i++) {
    float j = float(i);
    float apex = 0.94 - 0.34 * j;
    float reach = 0.38 + 0.155 * j;
    float s = a / reach;
    float tooth = fract(3.5 * s + p_seed + 0.21 * j);
    float ridge = apex - 0.54 * s - 0.035 * tooth * smoothstep(0.06, 0.4, s);
    float fringe = apex - 0.46 - 0.19 * s + 0.05 * tooth;
    float bough = max(max(y - ridge, fringe - y), a - reach);
    wood = min(wood, bough);
    float cover = ridge - y;
    float crust = max(bough - 0.025, cover - p_depth * (0.93 + 0.28 * tooth));
    float drop = abs(fract(4.0 * s + p_seed + j * 0.31) - 0.5);
    float point = max(drop * 0.19 + 0.19 * cover - 0.066, -cover);
    point = max(point, max(0.51 - s, s - 0.98));
    ice = min(ice, min(crust, point));
    shine = min(shine, max(abs(cover - 0.018) - 0.034, a - reach));
    if (bough < 0.0) facet = (1.0 - s) * 0.34 + 0.12 * tooth;
  }
  float trim = max(x - p_front + 0.16 * y, y - 1.08 + 2.24 * p_melt + 0.075 * sin(x * 19.0));
  float d = max(mix(wood, ice, p_coat), trim);
  vec3 pine = mix(c0, c1, facet + 0.18 * step(x, 0.0));
  vec3 glaze = mix(c0, c1, 0.24 + 0.52 * step(0.0, x));
  float glint = max(fillw(shine, 0.06), 1.0 - smoothstep(0.0, 0.16, abs(x - p_front + 0.16 * y)));
  glaze = mix(glaze, c2, glint * 0.88);
  return vec4(inked(mix(pine, glaze, p_coat), d * 2.2), fillw(d, 0.1));
}`,
});
