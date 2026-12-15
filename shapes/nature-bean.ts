// A bean's shell half, for the seed that splits open. Draw it twice: the upper half as it is, the lower half turned
// half a circle (rot of PI), and move them apart by their own position.
import { defineShape } from '../core/define.ts';

/**
 * One half of a bean's shell, a dome standing on a flat seam edge near the bottom of its quad. c0 is the coat, c1 its
 * shade toward the seam and c2 the pale flesh seen along the seam. base is where the seam sits, in uv units (-1 the bottom).
 */
export const beanHalf = defineShape({
  name: 'bean-half',
  about: 'Half a bean shell: a dome on a flat seam edge with a pale rim of flesh along the seam. c0 coat, c1 shade near the seam, c2 flesh.',
  params: { base: -0.75, flesh: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / 0.88, (uv.y - p_base) / (0.8 - p_base));
  float e = (length(q) - 1.0) * 0.88;
  float d = max(e, p_base - uv.y);
  float spot = exp(-3.2 * length(uv - vec2(-0.32, 0.28)));
  float shade = 1.0 - smoothstep(0.0, 0.9, (uv.y - p_base) / (0.8 - p_base));
  vec3 col = mix(mix(c0, c1, 0.7 * shade), c0, 0.0);
  col = mix(col, c0, 0.5 * spot);
  col = mix(col, c2, step(uv.y - p_base, p_flesh));
  return vec4(inked(col, d), fill(d));
}`,
});
