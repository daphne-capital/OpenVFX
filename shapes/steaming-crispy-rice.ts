import { defineShape } from '../core/define.ts';

export const riceDish = defineShape({
  name: 'rice-dish',
  about: 'A shallow glazed dish with a rolled lip, a painted stripe and a small foot.',
  params: { depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.31) / p_depth);
  float lip = length(q * vec2(1.0, 2.55)) - 0.93;
  float bowl = length(vec2(q.x, (q.y - 0.06) * 1.57)) - 0.908;
  float foot = length(vec2(q.x, (q.y + 0.48) * 4.2)) - 0.45;
  float d = min(lip, min(foot, max(bowl, q.y)));
  vec3 glaze = mix(c1, c0, 0.21 + 0.55 * smoothstep(-0.8, 0.6, -q.x));
  glaze = mix(glaze, c1, fillw(foot, 0.18));
  glaze = mix(glaze, c2, fillw(abs(lip - 0.12) - 0.028, 0.055));
  glaze = mix(glaze, c2, fillw(lip, 0.3));
  glaze = mix(glaze, c0, fillw(lip + 0.045, 0.18));
  glaze = mix(glaze, c1, fillw(lip + 0.095, 0.19));
  glaze = mix(glaze, mix(c0, c2, 0.48), fillw(lip + 0.135, 0.22));
  glaze *= 0.62 + 0.32 * fillw(abs(lip + 0.07) - 0.06, 0.05);
  return vec4(inked(glaze, d * 1.8), fillw(d, 0.24));
}`,
});

export const crispyRice = defineShape({
  name: 'crispy-rice',
  about: 'Pressed rice with a caramelised edge and an irregular mosaic of plump grains.',
  params: { grain: 1, toast: 0.55, seed: 0, thickness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.19);
  vec2 grid = vec2(q.x * 6.3, q.y * 9.2) / p_grain;
  grid.x += floor(grid.y) * 0.47;
  vec2 cell = floor(grid);
  float h = hash21(cell + p_seed);
  float h2 = hash21(cell.yx + 7.0 + p_seed);
  vec2 local = fract(grid) - 0.5 + 0.14 * (vec2(h, h2) - 0.5);
  local = rot2((h - 0.5) * 1.65) * local;
  float kernel = length(vec2(max(abs(local.x) - 0.19, 0.0), local.y * 1.2)) - 0.255;
  float rough = 0.035 * (h - 0.5) + 0.038 * clamp(kernel, -0.2, 0.35);
  float rise = 0.36 * p_thickness;
  float top = length(vec2(q.x, (q.y - rise) * 2.23)) - 0.687;
  float d = length(vec2(q.x, (q.y - clamp(q.y, 0.0, rise)) * 2.23)) - 0.687 + rough;
  float crust = smoothstep(-0.07, 0.01, top + rough);
  float toast = smoothstep(0.32, 0.95, h2 * 0.56 + p_toast * 0.65 + crust * 0.12);
  vec3 grain = mix(c2, c0, 0.12 + toast * 0.88);
  grain *= 1.0 - toast * 0.26 - 0.08 * crust;
  vec3 bed = mix(c0, c1, 0.12 + 0.17 * crust) * (0.89 - 0.31 * crust);
  vec3 col = mix(bed, grain, fillw((kernel - 0.055) * 0.1, 0.043));
  col = mix(col, c2, 0.48 * fillw((kernel + 0.12) * 0.085, 0.024) * (1.0 - toast));
  col *= 1.0 - 0.21 * smoothstep(-0.38, 0.7, q.x) - 0.12 * smoothstep(-0.09, 0.0, d);
  return vec4(inked(col, d * 2.0), fillw(d, 0.11));
}`,
});
