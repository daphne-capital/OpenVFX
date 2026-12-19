import { defineShape } from '../core/define.ts';

export const cropBed = defineShape({
  name: 'crop-pass-furrows', about: 'Tilled earth with raised planting rows and a low bank at the edges.',
  params: { rows: 7, seed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - 0.13 * uv.y, uv.y);
  vec2 b = abs(q) - vec2(0.82, 0.61);
  float bed = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.055;
  float lane = (q.x / 1.7 + 0.5) * p_rows;
  float ridge = abs(fract(lane) - 0.5);
  float grain = hash21(floor(q * vec2(58.0, 82.0)) + p_seed);
  float light = 0.06 + 0.38 * (1.0 - smoothstep(0.14, 0.4, ridge)) + 0.08 * grain;
  vec3 soil = mix(c1, c0, light) * (0.54 + 0.23 * light);
  soil = mix(soil, c2 * 0.72, 0.55 * (1.0 - smoothstep(0.016, 0.074, abs(ridge - 0.31))));
  soil *= 1.0 - 0.35 * smoothstep(-0.046, -0.018, bed);
  return vec4(inked(soil, bed * 2.7), fillw(bed, 0.14));
}`,
});

export const cropCanopy = defineShape({
  name: 'crop-pass-canopy', about: 'Paired pointed leaves bearing either an ear of grain or an open flower.',
  params: { rows: 7, seed: 1, growth: 1, bloom: 0, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - 0.13 * uv.y, uv.y);
  vec2 grid = vec2(p_rows, floor(0.74 * p_rows + 0.5));
  vec2 cell = (q / vec2(1.7, 1.26) + 0.5) * grid;
  vec2 id = floor(cell);
  float h = hash21(id + p_seed);
  vec2 v = (fract(cell) - 0.5) / (p_growth * (0.9 + 0.1 * h));
  v.x += (h - 0.5) * 0.11 + p_sway * (v.y + 0.24) * 0.07 * sin(6.283 * U + 4.0 * uv.x + h);
  v.y += 0.08 * (hash21(id + 3.1) - 0.5);
  float stem = max(abs(v.x) - 0.025, abs(v.y + 0.11) - 0.25);
  vec2 leaf = vec2(abs(v.x), v.y + 0.21 - 0.045 * sign(v.x));
  float arc = leaf.y - 1.24 * leaf.x + 1.7 * leaf.x * leaf.x;
  float blade = max(abs(arc) - 0.157 * sin(8.4 * leaf.x), leaf.x - 0.37);
  vec2 top = vec2(abs(v.x + 0.014), v.y - 0.015);
  float flag = max(abs(top.y - 0.89 * top.x) - 0.082 * sin(10.5 * top.x), top.x - 0.3);
  float foliage = min(stem, min(blade, flag));
  vec3 leaves = mix(c1, c0, 0.48 + 0.36 * smoothstep(-0.1, 0.03, arc) + 0.15 * h);
  vec2 bud = v - vec2(0.0, 0.145);
  float ear = length(bud * vec2(1.63, 1.0)) - 0.222 + 0.023 * sin(72.0 * bud.y + sign(bud.x));
  float petals = length(bud) - p_bloom * (0.216 + 0.047 * cos(5.0 * atan(bud.y, bud.x) + 4.0 * h));
  float head = min(ear + 0.16 * p_bloom, petals);
  float d = min(foliage, head) * 1.7 / p_rows;
  vec3 grain = mix(c2, c0, 0.18 * h) * (0.83 + 0.17 * smoothstep(-0.08, 0.04, bud.x));
  grain = mix(grain, c2 * 1.35, 1.0 - smoothstep(0.045, 0.083, length(bud) / max(0.01, p_bloom)));
  vec3 col = mix(leaves, grain, 1.0 - smoothstep(-0.02, 0.0, head));
  float border = max(abs(q.x) - 0.85, abs(q.y) - 0.63);
  return vec4(inked(col, d * 9.0), fillw(max(d, border), 0.064));
}`,
});

export const cropProjection = defineShape({
  name: 'crop-pass-circle', about: 'One continuous round pool with a feathered edge crossing the planting bed.',
  params: { x: 0, y: 0, radius: 0.35, softness: 0.2, tint: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv - vec2(p_x, p_y)) / max(p_radius, 0.001);
  float edge = smoothstep(1.0 - p_softness, 1.0, r);
  float d = (r - 1.0) * p_radius;
  vec3 shade = mix(mix(c1, c0, smoothstep(0.36, 0.97, r)), c2, 0.25 * (1.0 - r));
  float alpha = mix(0.82, 0.43, p_tint) * (1.0 - edge);
  if (EDGE < 0.2) alpha = 0.68 * step(r, 1.0 - 0.4 * p_softness);
  if (PIXEL > 0.0) {
    alpha = 1.0;
    shade *= 1.0 + (1.0 - p_tint) * 2.2 * step(1.0 - p_softness * 0.65, r);
  }
  return vec4(shade * p_tint, alpha * fillw(d, 0.08) * step(0.001, p_radius));
}`,
});
