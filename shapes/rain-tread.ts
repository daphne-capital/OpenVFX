import { defineShape } from '../core/define.ts';

/** A separated heel and forefoot, pressed into the water from back to front. */
export const rainTread = defineShape({
  name: 'rain-tread',
  about: 'A wet boot impression with a scalloped arch and chevron grooves.',
  params: { press: 1, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x + 0.10 * y;
  float arch = 1.0 - smoothstep(0.0, 0.44, abs(y + 0.10));
  vec2 toe = vec2((x + 0.17 * arch) / (0.76 - 0.22 * arch), (y - 0.36) / 0.55);
  vec2 heel = max(abs(vec2(x - 0.045, (y + 0.59) * 2.25)) - vec2(0.32, 0.31), 0.0);
  float front = max((length(toe) - 1.0) * 0.61, -0.105 - y);
  float back = (length(heel) - 0.30) * 0.52;
  float outline = min(front, back);
  float cut = abs(fract((y + 0.115 * abs(x)) * 4.1 + 0.19) - 0.5) / 4.1;
  float groove = min(0.032 - cut, 0.53 - abs(x));
  float d = max(max(outline, groove), y + 0.94 - 2.0 * p_press) + 0.145 * p_wear;
  vec3 paint = mix(c0, c1, smoothstep(-0.16, -0.018, outline));
  paint = mix(paint, c2, 1.0 - smoothstep(0.0, 0.065, abs(y + 1.02 - 2.0 * p_press)));
  return vec4(inked(paint, d * 2.1), fillw(d, 0.18));
}`,
});
