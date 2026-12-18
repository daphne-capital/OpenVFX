import { defineShape } from '../core/define.ts';

/** A dew reflection with long vertical points and a compact prismatic centre. */
export const dewGlint = defineShape({
  name: 'dew-glint',
  about: 'A four-point glint with a coloured skirt and a bright centre.',
  params: { haze: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * 1.55;
  vec2 q = abs(local) * vec2(1.25, 1.0);
  float tip = max(q.x, q.y);
  float d = min(q.x, q.y) - max(0.52 * PIXEL, 0.34 * pow(max(0.0, 1.0 - tip), 2.2));
  d = max(d, tip - 0.72);
  float margin = 1.0 - smoothstep(0.72, 0.94, length(local));
  float body = fillw(d / 1.55, 0.14) * margin;
  float skirt = p_haze * halo(length(local), 0.84) * margin;
  vec3 tint = mix(c0, c1, 1.0 - smoothstep(0.07, 0.4, tip));
  return vec4(mix(c0, inked(tint, d), body), max(body, skirt));
}`,
});
