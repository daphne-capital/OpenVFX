import { defineShape } from '../core/index.ts';

export const timberBoards = defineShape({
  name: 'timber-boards',
  about: 'Staggered sawn planks with a bevel, flowing grain and a knot in each board.',
  params: { depth: 0.46, grain: 6, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.085) / p_depth);
  q.x -= q.y * 0.095;
  float row = floor(q.y * 2.5 + 0.5);
  float y = q.y * 2.5 - row;
  float seed = hash21(vec2(row + 3.0, PLAY));
  float edge = 0.82 - 0.03 * abs(row) + 0.055 * seed;
  float x = q.x + 0.072 * (seed - 0.5);
  float cut = abs(x) - edge + 0.012 * vnoise(vec2(22.0 * q.y, row));
  float top = (abs(y) - 0.491) * p_depth / 2.5;
  float d = max(max(cut, top), (abs(q.y) - 0.997) * p_depth);
  float kx = x - 1.15 * (seed - 0.5);
  float ky = y + 0.12 * sin(row * 3.7 + PLAY * 6.28);
  float knot = length(vec2(kx * 5.0, ky * 1.9));
  float grain = y + 0.075 * sin(x * 7.0 + row) + 0.105 * vnoise(vec2(4.0 * x + seed, y + row));
  grain += 0.16 * ky / (0.12 + knot * knot);
  float fibre = sin(grain * p_grain * 6.28 + 1.3 * sin(x * 4.0 + row));
  float streak = smoothstep(0.55, 0.97, fibre) * (0.22 + 0.78 * vnoise(vec2(x * 8.0, floor(grain * p_grain) + row)));
  float eye = 1.0 - smoothstep(0.15, 0.21, knot);
  float ridge = 1.0 - smoothstep(0.016, 0.061, abs(knot - 0.32));
  float wood = 0.43 + seed * 0.19 - 0.18 * streak - 0.28 * eye - 0.17 * ridge;
  wood += 0.19 * smoothstep(0.35, 0.45, y) - 0.16 * (1.0 - smoothstep(-0.44, -0.3, y));
  float heartwood = smoothstep(-0.31, 0.08, -y + 0.08 * sin(6.0 * x + row));
  vec3 base = mix(c0, c1, (0.12 + 0.54 * heartwood + 0.26 * streak) * p_tint);
  base = mix(base, c2, p_tint * (0.24 + 0.22 * seed));
  vec3 col = base * mix(wood * wood, wood * 1.46, p_tint);
  return vec4(inked(col, d * 3.2), fillw(d, 0.055));
}`,
});

export const timberSmoke = defineShape({
  name: 'timber-smoke',
  about: 'A low scalloped smoke bank with paired rolling eddies and a fraying perimeter.',
  params: { spread: 0.8, height: 0.3, roll: 1, phase: 0, band: 0, thin: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float z = p_band;
  vec2 q = vec2(uv.x / max(0.01, p_spread), (uv.y - 0.08 + z * 0.125) / p_height);
  q.x += 0.06 * sin(PLAY * 6.28 + 2.4 * z + p_phase);
  q.y += 0.13 * sin(q.x * 4.0 + z * 2.5 + PLAY * 6.28);
  vec2 drift = vec2(PLAY * 9.0 + z * 4.7, p_phase);
  vec2 cell = vec2(q.x * 3.4, q.y * 1.5);
  vec2 eddy = cell - vec2(sign(cell.x) * 1.85, 0.1);
  float turn = p_roll * exp(-dot(eddy, eddy) * 0.72) * sin(1.7 * p_phase + 0.8) * 2.8;
  cell += rot2(turn) * eddy - eddy;
  float broad = fbm(cell + drift);
  float fine = fbm(cell * 2.35 + vec2(4.0 * broad, -p_phase) + drift.x);
  float cloud = 0.64 * broad + 0.36 * fine;
  float d = length(q) - 0.98 + (0.5 - cloud) * 0.96 + p_thin * (1.36 - cloud);
  float light = smoothstep(0.17, 0.8, cloud + 0.27 * q.y + 0.14 * sin(7.0 * broad + fine * 3.0));
  float rim = smoothstep(-0.36, 0.03, d);
  if (EDGE < 0.2) {
    light = floor(light * 3.99) / 3.0;
    rim = step(0.72, rim);
  }
  vec3 dye = mix(c0, c1, light);
  dye = mix(dye, c2, 0.15 + 0.66 * rim);
  float grey = (dye.r + dye.g + dye.b) / 3.0;
  vec3 ash = mix(vec3(grey), dye, 0.18) * (0.085 + 0.44 * light + 0.28 * rim);
  vec3 col = mix(ash, dye * (0.62 + 0.38 * light), p_tint);
  float a = EDGE < 0.2 ? fill(d * 0.46) : 1.0 - smoothstep(-0.52, 0.13, d);
  return vec4(inked(col, d * 0.48), a);
}`,
});
