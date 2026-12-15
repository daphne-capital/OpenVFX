// A shell outline for an egg seen from the front: the line a worked egg's decoration is drawn on.
import { defineShape } from '../core/define.ts';

/** An egg-shaped line, a little narrower toward its top. */
export const eggShell = defineShape({
  name: 'egg-shell',
  about: 'An egg outline, c0 on its inner edge to c1 on its outer edge. halfw, halfh and width are in units; taper (0 to 0.25) narrows the top.',
  params: { halfw: 0.95, halfh: 1.25, width: 0.07, taper: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float sx = max(p_halfw * (1.0 - p_taper * q.y / p_halfh), 0.05);
  vec2 e = vec2(q.x / sx, q.y / p_halfh);
  float len = max(length(e), 1e-3);
  float g = max(length(vec2(e.x / sx, e.y / p_halfh)) / len, 1e-4);
  float sd = (len - 1.0) / g;
  float w = p_width;
  float d = (abs(sd) - w * 0.5) / SIZE.y;
  float inkD = d * max(1.0, 0.12 / max(w / SIZE.y, 1e-4));
  float side = clamp((sd + w * 0.5) / max(w, 0.001), 0.0, 1.0);
  return vec4(inked(mix(c0, c1, side), inkD), fill(d));
}`,
});
