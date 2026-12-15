// A slanted shaft of light, for sun through dust. The quad is the box that holds it: the shaft runs from `bx` at
// the bottom to `tx` at the top (both in uv, -1 to 1 across the quad) and is `w` units wide, so a stretched or scaled
// play keeps its true proportions, as every shape does.
import { defineShape } from '../core/define.ts';

export const shaft = defineShape({
  name: 'shaft',
  about: 'A slanted band of light that fades in at the bottom and out at the top: c0 at its edges, c1 along its middle.',
  params: { bx: -0.8, tx: 0.8, w: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.y + 1.0) * 0.5;
  float cl = mix(p_bx, p_tx, t);
  float dx = (uv.x - cl) * SIZE.x;
  float hw = p_w * 0.5;
  float norm = max(SIZE.x, SIZE.y);
  float cov = fill((abs(dx) - hw) / norm);
  bool hard = EDGE < 0.2;
  float along = hard ? step(0.04, t) * step(t, 0.96) : smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.6, 1.0, t));
  vec3 col = mix(c0, c1, 1.0 - smoothstep(0.0, hw, abs(dx)));
  return vec4(col, cov * along);
}`,
});
