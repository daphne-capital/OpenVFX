import { defineShape } from '../core/index.ts';

// The same tile coordinates drive the cold substrate, the dye and its hot edge.
// PLAY, unlike a layer seed, keeps the firing temperature of each tile in sync.
export const thermalGlaze = defineShape({
  name: 'thermal-glaze',
  about: 'Bevelled ceramic squares in which a hot contour exposes bands of coloured glaze.',
  params: { cells: 7, grout: 0.1, corner: 0.18, travel: 0.45, band: 0.12, stage: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = uv * (p_cells / 1.84);
  vec2 cell = floor(grid + 0.5);
  vec2 q = (grid - cell) * 2.0;
  vec2 pos = cell * (2.0 / p_cells);
  float grain = hash21(cell + vec2(13.0 * PLAY, 6.5));
  float range = length(pos) * 0.78;
  float order = range + 0.065 * grain;
  float grow = smoothstep(0.0, 0.11, U - 0.045 * order);
  float leave = 1.0 - smoothstep(0.73, 0.955, U + 0.09 * order);
  float span = (1.0 - p_grout) * grow * leave;
  float unit = 0.92 / p_cells;
  if (max(abs(cell.x), abs(cell.y)) >= p_cells * 0.5 || span <= max(0.005, 0.65 * PIXEL / unit)) return vec4(0.0);
  float bevel = p_corner * span;
  vec2 side = abs(q) - span + bevel;
  float d = length(max(side, vec2(0.0))) + min(max(side.x, side.y), 0.0) - bevel;
  float top = smoothstep(0.48, 0.86, q.y - 0.36 * q.x);
  float shade = 0.72 + 0.13 * q.y - 0.07 * q.x + 0.08 * grain;
  float age = U - 0.095 - p_travel * order;
  // The centre blooms in place; its neighbours conduct heat from their inward edges.
  vec2 source = -pos / max(0.01, max(abs(pos.x), abs(pos.y)));
  float front = length(q - source) * (range < 0.01 ? 0.072 : 0.045) - age;
  if (p_stage < 0.5) {
    vec3 clay = mix(c0, c1, 0.14 + 0.12 * grain) * (0.26 + 0.16 * shade);
    clay += c2 * top * 0.16;
    return vec4(inked(clay, d * 0.38), fillw(d * unit, unit));
  }
  if (p_stage < 1.5) {
    float stripe = abs(pos.x) + abs(pos.y) + 0.2 * (grain - 0.5);
    float dye = 0.5 + 0.5 * cos(stripe * 5.6 + 0.6 * PLAY);
    vec3 hue = mix(c1, c0, smoothstep(0.05, 0.52, dye));
    hue = mix(hue, c2, smoothstep(0.51, 0.96, dye));
    float lip = smoothstep(-0.24, -0.11, d);
    vec3 glaze = hue * shade * (1.0 - 0.36 * lip) + top * (0.16 + 0.24 * lip) * c0;
    float edge = max(d + 0.065 * span, front * 13.0);
    return vec4(glaze, fillw(edge * unit, unit));
  }
  float hot = 1.0 - smoothstep(0.0, p_band * 0.32, abs(front));
  float edge = max(d + 0.08 * span, abs(front) * 15.0 - p_band * 3.5);
  vec3 fire = mix(c1, c0, 0.8 * hot * hot);
  return vec4(fire, fillw(edge * unit, unit));
}`,
});
