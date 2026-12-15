// A chat bubble: a rounded capsule with a pair of little thought dots trailing from its lower-left corner. Opaque in
// every theme, so flat themes draw it just as the soft ones do. Every length is given as a share of the quad's
// half-height, so the bubble scales as one picture when the layer grows in or shrinks away.
import { defineShape } from '../core/define.ts';

export const chatBubble = defineShape({
  name: 'chat-bubble',
  about:
    'A rounded speech bubble: c0 the body, c1 the lit rim along its top. asp is the quad half-width over its half-height; ' +
    'hw and hh are the bubble half-width and half-height as shares of the quad half-height (hh under about 0.65 leaves ' +
    'room for the tail dots below it); unit is the length 1 unit makes in those shares.',
  params: {
    asp: 1.5,
    hw: 1.1,
    hh: 0.5,
    unit: 0.4,
    /** Size of the tail dots, as a share of the usual size; 0 for none. */
    tail: 1,
    /** How lit the rim along the top is, 0..1. */
    rim: 0.6,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_asp, uv.y);
  float r = min(p_hh, p_hw) * 0.92;
  vec2 k = abs(q) - vec2(p_hw - r, p_hh - r);
  float body = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r;
  // The thought dots: one mid-sized, one small, trailing down and to the left of the bubble's lower-left corner.
  vec2 t1 = vec2(-p_hw + r * 0.55, -p_hh - 0.12 * p_tail * p_unit);
  vec2 t2 = vec2(-p_hw - 0.02 * p_tail * p_unit, -p_hh - 0.34 * p_tail * p_unit);
  float tail = min(length(q - t1) - 0.11 * p_tail * p_unit, length(q - t2) - 0.065 * p_tail * p_unit);
  float d = min(body, p_tail > 0.01 ? tail : 1e3);
  float lit = smoothstep(-0.2, 0.9, q.y / max(p_hh, 0.01)) * 0.55 + smoothstep(-0.12, 0.0, body) * 0.45;
  vec3 col = mix(c0, c1, clamp(lit * p_rim, 0.0, 1.0));
  return vec4(inked(col, d), fill(d));
}`,
});
