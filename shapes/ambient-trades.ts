// A canvas blanket laid on the workshop floor, seen from a little above: a woven cloth with a wavy near edge.
import { defineShape } from '../core/define.ts';

export const canvasBlanket = defineShape({
  name: 'canvas-blanket',
  about:
    'A woven canvas cloth filling a wide quad, its top edge gently wavy: c0 the cloth, c1 the threads, c2 the creases ' +
    'and the dark underside. cell is the size of one weave square in units.',
  params: { cell: 0.2, fold: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  // Weave squares: never under about three art pixels, so the pattern holds in pixel themes.
  float cell = max(p_cell, 3.0 * PIXEL * SIZE.y);
  vec2 g = q / cell;
  vec2 f = fract(g);
  float over = mod(floor(g.x) + floor(g.y), 2.0);
  // Each square shows the thread that runs over it: a rounded ridge across it.
  float ridge = over > 0.5 ? sin(3.14159 * f.x) : sin(3.14159 * f.y);
  // Slow folds: a few darker creases running across the cloth, and a wavy top edge.
  float crease = 0.5 + 0.5 * sin(q.x * 2.1 + 1.3 * sin(q.y * 1.7)) ;
  float top = SIZE.y - 0.15 - 0.05 * p_fold * sin(q.x * 1.9 + 0.6) - 0.03 * p_fold * sin(q.x * 4.3);
  float dTop = q.y - top;
  float dSide = abs(q.x) - (SIZE.x - 0.15);
  float dBot = -q.y - (SIZE.y - 0.15);
  float d = max(max(dTop, dSide), dBot) / SIZE.y;
  vec3 col = mix(c0, c1, 0.5 * ridge * (0.6 + 0.4 * (1.0 - over)));
  col = mix(col, c2, 0.28 * pow(crease, 3.0));
  col *= 0.62 + 0.18 * (0.5 + 0.5 * (q.y / SIZE.y));
  return vec4(inked(col, d), fill(d));
}`,
});
