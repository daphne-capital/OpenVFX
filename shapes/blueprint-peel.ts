import { defineShape } from '../core/define.ts';

export const planSheet = defineShape({
  name: 'plan-sheet',
  about: 'A drafting sheet that rolls up along an oblique crease.',
  params: { peel: 0, curl: 0.15, angle: 0.2, grid: 6, strata: 0, level: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_peel;
  float y = (uv.y - 0.14 * uv.x) / 0.72;
  float warp = 0.04 * sin(8.0 * uv.x + p_level) + 0.032 * sin(19.0 * uv.x);
  y -= p_strata * warp;
  float front = mix(1.18, -1.22, t) - p_angle * y;
  float radius = p_curl * smoothstep(0.0, 0.32, 0.79 - front);
  float lip = min(front, 0.79);
  float x = uv.x + 0.23 * y;
  float ridge = (x - lip) / max(0.001, radius);
  float bow = sqrt(max(0.0, 1.0 - ridge * ridge));
  y -= radius * (bow + smoothstep(-1.0, 0.9, ridge)) * 0.52;
  float d = max(max(-0.79 - x, x - lip - radius), abs(y) - 0.5);
  float roll = smoothstep(-1.02, -0.91, ridge) * smoothstep(0.0, 0.04, radius);
  vec2 q = vec2(x, y);
  vec2 frame = abs(q) - vec2(0.72, 0.43);
  float border = max(frame.x, frame.y);
  vec2 cell = abs(fract(q * p_grid + 0.5) - 0.5) / p_grid;
  float fine = 1.0 - smoothstep(0.003, 0.01, min(cell.x, cell.y));
  vec2 room = vec2(x + 0.075, y + 0.02);
  room.x *= 1.0 - 0.11 * p_level;
  float wall = abs(max(abs(room.x) - 0.47, abs(room.y) - 0.28));
  float part = max(abs(room.x + 0.12 - 0.08 * p_level), abs(y - 0.09) - 0.19);
  part = min(part, max(abs(room.x - 0.23), abs(y + 0.18) - 0.12));
  part = min(part, max(abs(y - 0.02), abs(room.x + 0.31) - 0.16));
  float stair = max(max(abs(x - 0.57) - 0.07, abs(y) - 0.24), abs(fract(y * 14.0) - 0.5) * 0.07);
  float marks = min(min(wall, part), min(abs(border), stair));
  float pen = 1.0 - smoothstep(0.009, 0.017, marks);
  float beds = y * p_grid + 0.17 * sin(13.0 * x + y * 7.0 + p_level * 1.6) + p_level * 0.34;
  float sand = smoothstep(0.56, 0.65, fract(beds)) * 0.48 + 0.25 * sin(4.0 * beds);
  float printWeight = mix(max(fine * 0.39 * step(border, 0.0), pen), sand, p_strata);
  vec3 sheet = mix(c1, c0, 0.23 + 0.18 * p_level + 0.13 * y) * (0.62 + 0.09 * p_level);
  sheet = mix(sheet, c2, clamp(printWeight, 0.0, 1.0));
  vec3 fold = mix(c1, c2, 0.15 + 0.82 * bow);
  fold = mix(fold, c0, 0.45 * smoothstep(0.0, 0.77, ridge));
  return vec4(inked(mix(sheet, fold, roll), d), fill(d * 3.0));
}`,
});
