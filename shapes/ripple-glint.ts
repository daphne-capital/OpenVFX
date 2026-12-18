import { defineShape } from '../core/define.ts';

/** Fixed axes keep a glint from turning abruptly when the water loop wraps. */
export const rippleGlint = defineShape({
  name: 'ripple-glint',
  about: 'A concentrated point of light with four tapering rays at a water fold.',
  params: { waist: 0.27 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float ray = max(a.x, a.y);
    float reach = max(0.0, 1.0 - ray);
    float d = max(ray - 0.96, min(a.x, a.y) - p_waist * reach * reach);
    float coverage = fillw(d, 0.17);
    vec3 col = mix(c1, c0, smoothstep(0.22, 0.85, ray));
    return vec4(col, coverage);
  }`,
});
