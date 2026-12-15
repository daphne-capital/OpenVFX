// Shapes for a ring with ropes: the apron and canvas floor. Distances are in uv units (the quad is 2 high).
import { defineShape } from '../core/define.ts';

/**
 * A rounded square slab: the canvas inside and the skirt of apron round it. c0 is the canvas, c1 the lip of the skirt,
 * c2 the circle painted at the centre. half is the slab's half-size as a fraction of the quad, lip the width of the
 * skirt's edge.
 */
export const ringApron = defineShape({
  name: 'ring-apron',
  about: 'A rounded square canvas with a coloured lip round its edge and a circle painted at the centre.',
  params: { half: 0.92, round: 0.14, lip: 0.1, mark: 0.4 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half - p_round);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  vec3 col = mix(c0 * 0.5, c1, step(-p_lip, d));
  float m = abs(length(uv) - p_mark * p_half) - 0.03;
  col = mix(col, c2, step(m, 0.0) * step(d, -p_lip));
  float a = max(fill(d), EDGE * 0.2 * halo(max(d, 0.0), 0.1));
  return vec4(inked(col, d), a);
}`,
});
