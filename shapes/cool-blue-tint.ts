import { defineShape } from '../core/define.ts';

export const coolTint = defineShape({
  name: 'cool-blue-tint',
  about: 'A full-frame tint that can move the strongest palette channel into blue.',
  params: { channel: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec3 tint = p_channel > 1.5 ? c0.rbg : (p_channel > 0.5 ? c0.bgr : c0);
  return vec4(tint, 1.0);
}`,
});
