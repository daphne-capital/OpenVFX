import { defineShape } from '../core/index.ts';

// Measure distances in cell widths, including when the caller changes the column count.
export const clearingRow = defineShape({
  name: 'clearing-row',
  about: 'A row of bevelled tiles eaten away in small squares from the middle out.',
  params: { cells: 10, gap: 0.05, cut: 0.1, front: -1, pulse: 0, overlay: 0, grain: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float unit = 1.92 / p_cells;
  vec2 board = uv / unit + vec2(p_cells * 0.5, 0.5);
  vec2 tile = floor(board);
  vec2 q = fract(board) - 0.5;
  float h = (1.0 - p_gap) * 0.5;
  float box = max(abs(q.x), abs(q.y)) - h;
  float edge = max(box, (abs(q.x) + abs(q.y) - 2.0 * h + p_cut) * 0.7071);
  float bound = max(abs(board.x - p_cells * 0.5) - p_cells * 0.5, abs(board.y - 0.5) - 0.5);
  edge = max(edge, bound);

  // Every fragment gets a stable break time. Neighbouring columns share a wave,
  // but each little square pinches shut on its own clock.
  vec2 bits = board * p_grain;
  float order = abs((floor(bits.x) + 0.5) / p_grain - p_cells * 0.5) * 2.0 / p_cells;
  float noise = hash21(floor(bits) + vec2(PLAY * 37.0, 13.0));
  float age = p_front - order - noise * 0.28;
  float loss = smoothstep(0.0, 0.29, age);
  vec2 sub = abs(fract(bits) - 0.5);
  float hole = (max(sub.x, sub.y) - 0.5 + 0.57 * loss) / p_grain;
  float d = max(edge, mix(-1.0, hole, smoothstep(0.0, 0.055, age)));
  float coverage = fillw(d * unit, unit * 0.35) * (1.0 - smoothstep(0.84, 1.0, loss));
  float hot = smoothstep(-0.14, 0.03, age) * (1.0 - smoothstep(0.07, 0.26, age));
  if (p_overlay > 0.5) {
    float band = abs(q.y - 0.22 * q.x);
    float shine = max(hot, p_pulse * (1.0 - smoothstep(0.15, 0.39, band)));
    if (EDGE < 0.2) shine = max(step(0.48, hot), step(band + 0.035, p_pulse * 0.41));
    return vec4(mix(c0, c1, hot), coverage * shine);
  }
  float group = mod(floor(tile.x * 0.5), 3.0);
  vec3 face = group < 0.5 ? c0 : (group < 1.5 ? c2 : c1);
  float lit = smoothstep(-0.04, 0.04, q.y - q.x);
  vec3 bevel = mix(c1 * 0.64, mix(c0, c2, 0.45), lit);
  vec3 rgb = mix(face, bevel, smoothstep(-0.115, -0.095, edge));
  rgb *= 0.84 + 0.16 * smoothstep(-0.2, 0.22, q.y - 0.24 * q.x);
  rgb = mix(rgb, c1 * 0.46, smoothstep(-0.04, -0.025, edge));
  return vec4(inked(rgb, d * 1.5), coverage);
}`,
});
