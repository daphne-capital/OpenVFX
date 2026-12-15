// A wall of glazed tiles that a travelling light lights one by one. Each tile is drawn only while it is lit: it grows
// as the light reaches it, glows warm, and shrinks away as the glaze dulls, so nothing of the wall is left behind.
import { defineShape } from '../core/define.ts';

/**
 * A wall of rounded tiles in rows and columns over the whole quad. `wave` is the front of the light across the wall (0
 * at the left edge, 1 at the right); a tile is lit for `hold`, then dulls over `tail` (both in the same wall-widths).
 * c0 is the rim of the tile, c1 the warm light on it and c2 the glare and the sheen of the glaze. The wall fills 94% of the quad, so edges are never cut.
 */
export const tileWall = defineShape({
  name: 'tile-wall',
  about: 'Rows of rounded tiles lit in turn by a front (wave) travelling left to right: c0 tile, c1 lit warm, c2 glaze sheen.',
  params: { cols: 9, rows: 5, wave: 0, hold: 0.15, tail: 0.35, gap: 0.14, glaze: 1, slant: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 wall = SIZE * 0.94;
  vec2 cell = vec2(2.0 * wall.x / max(p_cols, 1.0), 2.0 * wall.y / max(p_rows, 1.0));
  vec2 g = (q + wall) / cell;
  float onWall = step(0.0, g.x) * step(g.x, p_cols) * step(0.0, g.y) * step(g.y, p_rows);
  vec2 id = clamp(floor(g), vec2(0.0), vec2(max(p_cols, 1.0) - 1.0, max(p_rows, 1.0) - 1.0));
  vec2 pc = (g - id - 0.5) * cell;
  float xc = (id.x + 0.5) / max(p_cols, 1.0) + p_slant * id.y / max(p_rows - 1.0, 1.0) + 0.03 * (hash21(id + 3.0) - 0.5);
  float age = p_wave - xc;
  float rise = smoothstep(0.0, 0.06, age);
  float dull = 1.0 - smoothstep(p_hold, p_hold + p_tail, age);
  float lit = rise * dull;
  float warm = rise * (1.0 - smoothstep(p_hold * 0.6, p_hold + p_tail * 0.8, age));
  float soft = step(0.2, EDGE);
  vec2 hf = cell * 0.5 * (1.0 - p_gap) * mix(lit, mix(0.7, 1.0, lit), soft);
  float rd = 0.2 * min(cell.x, cell.y);
  vec2 a = abs(pc) - hf + vec2(rd);
  float d = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - rd;
  float cov = fillw(d / min(cell.x, cell.y), 0.25) * step(0.02, lit) * onWall;
  cov *= mix(1.0, smoothstep(0.0, 0.35, lit), soft);
  vec3 rgb = mix(c0, c1, warm);
  float diag = dot(pc / cell, vec2(0.7, 0.7)) + 0.5;
  float sweep = clamp(age / max(p_hold * 0.9, 0.001), 0.0, 1.4);
  float band = 1.0 - smoothstep(0.0, 0.2, abs(diag - (-0.3 + 1.6 * sweep)));
  float sheen = band * clamp(p_glaze, 0.0, 1.0) * rise * (1.0 - smoothstep(1.0, 1.4, sweep));
  // The glaze: a rim of the tile's own tone, a glare in one corner while it is lit and the sheen sliding across it.
  float depth = -d / min(cell.x, cell.y);
  rgb = mix(rgb, c0, 0.9 * (1.0 - smoothstep(0.06, 0.3, depth)));
  float glare = 0.6 * clamp(p_glaze, 0.0, 1.0) * warm * (1.0 - smoothstep(0.0, 0.42, length(pc / cell - vec2(-0.2, 0.2))));
  rgb = mix(rgb, c2, clamp(max(sheen * 0.9, glare), 0.0, 1.0));
  return vec4(inked(rgb, d / SIZE.x), cov);
}`,
});
