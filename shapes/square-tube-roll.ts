import { defineShape } from '../core/define.ts';

// Invert the projection of a bent sheet. Each scanline meets the cylinder twice;
// the back half is painted first so it shows through the mouth and the grout.
export const tiledRoll = defineShape({
  name: 'tiled-roll',
  about: 'Square mosaic on the inside or outside of an open cylindrical arc.',
  params: { arc: 3.14, radius: 0.38, depth: 0.5, length: 0.66, rows: 10, columns: 6, gap: 0.06, pattern: 0, inside: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = clamp(uv.y / p_radius, -1.0, 1.0);
  float face = sqrt(max(0.0, 1.0 - y*y));
  float angle = asin(y);
  if (p_inside > 0.5) {
    angle = 3.141593 - angle;
    face = -face;
  }
  float phase = mod(angle - p_turn + 3.141593, 6.283186) - 3.141593;
  float center = 0.5 * (1.0 + cos(p_arc));
  float x = uv.x - p_depth * p_radius * (face - center);
  vec2 grid = 0.5 * (vec2(x / p_length, phase / p_arc) + 1.0) * vec2(p_columns, p_rows);
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;
  vec2 tile = vec2(2.0 * p_length / p_columns, 2.0 * p_arc * p_radius / p_rows);
  vec2 inset = max(vec2(p_gap), min(vec2(0.105), 0.32 * PIXEL / tile));
  vec2 border = (abs(local) - (vec2(0.5) - inset)) * tile;
  float edge = max(abs(x) - p_length, abs(uv.y) - p_radius);
  // At closure the angular cut is no longer an outside edge.
  if (p_arc < 3.1415) edge = max(edge, (abs(phase) - p_arc) * p_radius);
  float d = max(border.x, border.y * max(0.16, abs(face)));
  float pick = mod(cell.x + cell.y + floor(p_pattern) + floor(cell.y * 0.5), 3.0);
  vec3 paint = pick < 1.0 ? c0 : (pick < 2.0 ? c1 : c2);
  float bevel = smoothstep(0.31, 0.48, max(-local.x, local.y));
  float ridge = pow(max(0.0, 0.88 * face + 0.475 * y), 7.0);
  float shade = p_inside > 0.5 ? 0.24 + 0.3 * pow(clamp(-x / p_length, 0.0, 1.0), 5.0) : 0.58 + 0.35 * face;
  vec3 rgb = paint * (shade + 0.18 * bevel + 0.25 * ridge);
  vec3 grout = (c0 + c1 + c2) * (0.085 * shade);
  return vec4(inked(mix(grout, rgb, fillw(d, 0.028)), edge * 5.0), fillw(edge, 0.05));
}`,
});
