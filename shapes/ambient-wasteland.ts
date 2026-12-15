// A collapsed office tower seen from the front: a solid column with a broken, slanting top and a grid of windows,
// some lit. Opaque in every theme (no see-through paint), so flat themes draw it the same way.
import { defineShape } from '../core/define.ts';

export const brokenTower = defineShape({
  name: 'broken-tower',
  about:
    'A ruined office tower: c0 the body, c1 the lit windows. The body fills 0.8 of the quad half-width and the full height ' +
    'except a margin of 0.08 at the base; the top is broken and slanted, never above 0.9.',
  params: {
    /** Window columns and floors, rounded. */
    cols: 4,
    rows: 8,
    /** Share of the windows that are lit, 0..1. */
    lit: 0.35,
    /** How strongly the lit windows glow: 0 they match the body, 1 they are fully c1. */
    glow: 0.7,
    /** Height of the top's highest point, in quad half-heights. */
    top: 0.9,
    /** A window left dark (column, floor), -1 for none: the one the effect lights separately. */
    darkCol: -1,
    darkRow: -1,
    /** How much of c0 the body keeps: under 1 the body is a darker shade of it, so the windows stand out. */
    shade: 0.55,
  },
  glsl: `float towerTri(float x) { return abs(fract(x) - 0.5) * 2.0; }
vec4 shape(vec2 uv) {
  float top = p_top - 0.3 * towerTri(uv.x * 1.3 + 0.2) - 0.2 * smoothstep(-0.2, 0.8, uv.x);
  float d = max(max(abs(uv.x) - 0.8, (uv.y - top) * 0.8), -0.92 - uv.y);
  float cols = floor(p_cols + 0.5);
  float rows = floor(p_rows + 0.5);
  vec2 cell = vec2(1.6 / cols, 1.84 / rows);
  vec2 q = vec2(uv.x + 0.8, uv.y + 0.92) / cell;
  vec2 id = floor(q);
  vec2 f = (fract(q) - 0.5) * cell;
  float wd = max(abs(f.x) - 0.34 * cell.x, abs(f.y) - 0.3 * cell.y);
  wd = max(wd, uv.y - (top - 0.12));
  wd = max(wd, abs(uv.x) - 0.7);
  float lit = step(hash21(id + 3.7), p_lit);
  if (abs(id.x - p_darkCol) < 0.5 && abs(id.y - p_darkRow) < 0.5) lit = 0.0;
  vec3 body = c0 * p_shade;
  vec3 win = mix(body, c1, 0.22 + 0.78 * lit * p_glow);
  float w = fillw(wd, 0.06);
  vec3 col = mix(body, win, w);
  return vec4(inked(col, d), fill(d));
}`,
});
