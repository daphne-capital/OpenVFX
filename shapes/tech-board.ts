import { defineShape } from '../core/define.ts';

/**
 * A circuit board seen from above: a rounded frame dotted with a scatter of solder points (vias). `wide` and
 * `tall` are its half-sizes as shares of the quad's half-size. Colours: c0 the board, c1 the points.
 */
export const circuitBoard = defineShape({
  name: 'circuit-board',
  about: 'A hollow rounded board frame holding a scatter of small solder points; wide and tall are its half-sizes, dots the points across the quad.',
  params: { wide: 0.95, tall: 0.5, round: 0.12, dots: 9, edge: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 h = vec2(max(p_wide, 0.02), max(p_tall, 0.02));
  float rr = min(p_round, min(h.x, h.y) - 0.005);
  vec2 d2 = abs(uv) - (h - rr);
  float sd = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0) - rr;
  vec2 g = uv * p_dots;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float on = step(0.6, hash21(id + floor(SEED * 40.0)));
  float dd = length(f) / p_dots - 0.045 / p_dots * 3.0;
  float band = abs(sd + p_edge * 0.5) - p_edge * 0.5;
  float dots = fillw(dd, 0.04) * on * step(sd, -0.1);
  float a = max(fill(band), dots);
  return vec4(inked(mix(c0, c1, dots), band), a);
}`,
});
