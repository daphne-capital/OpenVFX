// Shapes for a form field that refuses an entry: its rounded outline, and a bar for the text caret inside it.
// Both are measured in real units (not fractions of the quad), so a quad of any width and height draws the same line.
import { defineShape } from '../core/define.ts';

/** A rounded rectangle outline: the border of a text box. */
export const inputBox = defineShape({
  name: 'input-box',
  about: 'A rounded rectangle line, c0 on its inner edge to c1 on its outer edge. halfw, halfh, round and width are in units; the layer\'s size should be a little larger than halfw and halfh so the glow has room.',
  params: { halfw: 1.6, halfh: 0.45, round: 0.18, width: 0.07, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv * SIZE) - vec2(p_halfw, p_halfh) + vec2(p_round);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float w = p_width;
  float d = (abs(sd) - w * 0.5) / SIZE.y;
  float a = max(fill(d), EDGE * 0.55 * p_bloom * halo(max(d, 0.0), (w * 1.5 + 0.03) / SIZE.y));
  float inkD = d * max(1.0, 0.12 / max(w / SIZE.y, 1e-4));
  float side = clamp((sd + w * 0.5) / max(w, 0.001), 0.0, 1.0);
  return vec4(inked(mix(c0, c1, side), inkD), a);
}`,
});

/** A filled rounded bar: the blinking caret of a text box. */
export const caretBar = defineShape({
  name: 'caret-bar',
  about: 'A filled rounded bar, c0 with c1 at its top. halfw and halfh are in units.',
  params: { halfw: 0.05, halfh: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv * SIZE) - vec2(p_halfw, p_halfh) + vec2(p_halfw);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_halfw;
  float d = sd / SIZE.y;
  return vec4(inked(mix(c0, c1, clamp(uv.y * 0.5 + 0.5, 0.0, 1.0)), d), fill(d));
}`,
});
