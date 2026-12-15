// A flat panel for a pop-pattern scene: a rounded square of colour with a half-drop grid of dots and a border line.
// Its dots can swell (dot), so a landing can make the pattern jump. Nothing here reads T or SEED: the panel holds
// still, and only the layer's own curves move it.
import { defineShape } from '../core/define.ts';

export const memphisField = defineShape({
  name: 'memphis-field',
  about:
    'A rounded square panel: c0 the ground colour, c1 a half-drop grid of dots, c2 the border line. radius is the ' +
    'corner, dots the cells across (rounded), dot the dot radius as a share of a cell.',
  params: {
    /** Half-size of the panel in the quad, 0..1. */
    half: 0.92,
    /** Corner radius, in quad coordinates. */
    round: 0.16,
    /** Cells across the panel. Rounded to a whole number. */
    dots: 7,
    /** Dot radius as a share of one cell; 0 draws none. */
    dot: 0.16,
    /** Border width, in quad coordinates; 0 for none. */
    border: 0.03,
  },
  thin: 'border',
  glsl: `
vec4 shape(vec2 uv) {
  vec2 dd = abs(uv) - vec2(p_half - p_round);
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - p_round;
  float body = fill(d);
  float n = max(floor(p_dots + 0.5), 1.0);
  vec2 g = (uv * 0.5 + 0.5) * n;
  float row = floor(g.y);
  vec2 f = vec2(fract(g.x + 0.5 * mod(row, 2.0)) - 0.5, fract(g.y) - 0.5);
  float cell = 2.0 / n;
  float dr = length(f) * cell - p_dot * cell;
  float inner = step(0.0, -(d + 0.07));
  float dots = fillw(dr, 0.04) * inner * step(0.001, p_dot);
  vec3 col = mix(c0, c1, dots);
  float line = stroke(d + p_border * 1.2, p_border * 0.5) * step(0.001, p_border);
  col = mix(col, c2, line);
  return vec4(inked(col, d), body);
}`,
});
