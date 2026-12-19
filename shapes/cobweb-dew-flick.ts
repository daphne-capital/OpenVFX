import { defineShape } from '../core/define.ts';

/** The dark shoulder and the small inverted patch of sky sit on opposite sides of the lens. */
export const silkDew = defineShape({
  name: 'silk-dew',
  about: 'A bead of water hanging from a fine thread, with a bright lower crescent and a pin reflection.',
  params: { gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.83;
  float shoulder = smoothstep(-0.55, 0.56, uv.y + 0.24 * uv.x);
  vec3 glass = mix(c0, c1, shoulder);
  float rim = length(uv - vec2(-0.09, 0.27)) - 0.8;
  glass = mix(glass, c2, 0.69 * fillw(-rim, 0.2));
  float pin = length(uv - vec2(-0.28, 0.34)) - 0.21 * p_gleam;
  glass = mix(glass, c2, fillw(pin, 0.25));
  return vec4(inked(glass, d), fill(d));
}`,
});
