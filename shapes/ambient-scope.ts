// A small signal screen: a dark panel with a frame, a faint grid, a centre line and one status lamp.
import { defineShape } from '../core/define.ts';

/**
 * A scope panel. Lay it on a quad whose half-width and half-height are the panel's own, in units (`size: [w, h]`);
 * the shape measures in those units, so the frame, grid lines and lamp keep one width at any panel shape. c0 is the
 * frame, c1 and c0 the body of the panel (taken down to a deep shade of itself), c2 the grid, the centre line and the lamp. Everything is solid:
 * flat themes have no see-through paint, so the grid is a blend of the panel and c2, not a fade.
 */
export const scopePanel = defineShape({
  name: 'scope-panel',
  about: 'A dark signal panel with a frame in c0, a grid and centre line in c2 and a lamp that is c2 too. width is the frame in units, cols and rows count grid cells, lit turns the lamp on.',
  params: { width: 0.05, cols: 8, rows: 4, lit: 0, gloom: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float h = SIZE.y;
  // Distance to the panel's edge (negative inside), in units, then scaled to the quad's height so fill() and stroke()
  // see what they expect.
  vec2 e = abs(q) - SIZE * 0.9 + 0.05;
  float box = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.05) / h;
  float body = fill(box);
  float frame = stroke(box + p_width * 0.5 / h, p_width / h);
  // Grid: the distance to the nearest line, in units.
  vec2 cell = SIZE * 1.94 / vec2(p_cols, p_rows);
  vec2 g = abs(fract((q + SIZE * 0.9) / cell + 0.5) - 0.5) * cell;
  float gd = min(g.x, g.y) / h;
  float grid = stroke(gd, p_width * 0.45 / h) * step(abs(q.x), SIZE.x * 0.88) * step(abs(q.y), SIZE.y * 0.88);
  float mid = stroke(abs(q.y) / h, p_width * 0.8 / h) * step(abs(q.x), SIZE.x * 0.88);
  vec3 back = (c1 + c0) * 0.5 * p_gloom + c2 * 0.07;
  vec3 col = mix(back, mix(back, c2, 0.55), grid);
  col = mix(col, mix(back, c2, 0.75), mid);
  col = mix(col, c0, frame);
  // The lamp, in the top right corner: dim until it is lit.
  vec2 lamp = vec2(SIZE.x * 0.8, SIZE.y * 0.74);
  float ld = (length(q - lamp) - 0.07) / h;
  float lampOn = fill(ld);
  col = mix(col, mix(c2 * 0.3, c2, p_lit), lampOn);
  return vec4(col, max(body, frame));
}`,
});
