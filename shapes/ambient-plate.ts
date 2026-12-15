// A flat plate for on-screen graphics: a bar with a slanted right end, drawn between two places along its own length.
import { defineShape } from '../core/define.ts';

/**
 * A bar, in the quad's own units (the layer's `size` is its half-width and half-height, so x and y here are effect
 * units from the quad's centre). It runs from `x0` to `x1` along x, `h` either side of the middle, and its right end leans
 * by `slant`: the top edge reaches `slant` further right than `x1`, the bottom edge as much further left. `grad` blends
 * from c1 at the left end to c0 at the right; 0 is plain c0. `block` paints the first that many units of the bar in c1. Wiping a bar in is animating `x1`; folding it back is
 * `x1` again, and `h` thins it away. A bar with `x1` at or before `x0`, or no `h`, draws nothing.
 */
export const plate = defineShape({
  name: 'ambient-plate',
  about: 'A bar with a slanted right end, between x0 and x1, in effect units from the middle of the quad. c0 body, c1 its left end when grad or block is above 0.',
  params: { x0: -1, x1: 1, h: 0.4, slant: 0.15, grad: 0, block: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float h = max(p_h, 0.0);
  float lean = p_slant * clamp(q.y / max(h, 1e-4), -1.0, 1.0);
  float dx = max(q.x - (p_x1 + lean), p_x0 - q.x);
  float d = max(dx, abs(q.y) - h) / max(SIZE.y, 1e-3);
  float on = step(1e-4, h) * step(p_x0 + 1e-3, p_x1 + abs(p_slant));
  float k = clamp((q.x - p_x0) / max(p_x1 - p_x0, 1e-3), 0.0, 1.0);
  vec3 rgb = mix(c0, mix(c1, c0, k), p_grad);
  if (q.x < p_x0 + p_block) rgb = c1;
  return vec4(inked(rgb, d), fill(d) * on);
}`,
});
