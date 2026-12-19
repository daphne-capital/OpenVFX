import { defineShape } from '../core/define.ts';

export const wakeKoi = defineShape({
  name: 'wake-koi',
  about: 'A swimming fish seen from above with paired fins, saddle markings and a forked tail.',
  params: { bend: 0, fan: 1, gleam: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float back = max(0.0, -x);
  float y = abs(uv.y - p_bend * back * back);
  // The snout is round, the tail stalk pinched. Both lobes bend with the spine.
  float body = (length(vec2((x - 0.105) * 0.425, y / (1.0 + 0.58 * x))) - 0.294) * (1.0 + 0.58 * x);
  float t = clamp((-x - 0.45) / 0.47, 0.0, 1.0);
  float lobe = length(vec2(x + 0.45 + 0.47*t, y - p_fan * (0.022 + 0.37*t*t))) - (0.064 + 0.11*sin(t*3.14159) - 0.029*t);
  float f = clamp((y - 0.19) / (0.31 * p_fan), 0.0, 1.0);
  float fin = length(vec2((x - 0.24 + 0.28*f)*0.78, y - 0.19 - f*0.31*p_fan)) - (0.125 - 0.079*f*f);
  float d = min(body, min(fin, lobe));
  vec3 fins = mix(c1, c2, smoothstep(0.26, 0.92, max(t, f)));
  float saddle = min(length(vec2(x - 0.32 + y*0.52, y*0.58)), length(vec2(x + 0.19 - y*0.35, y*0.72)));
  vec3 scales = mix(c0, c1, fillw(saddle - 0.139, 0.16));
  float spine = length(vec2((x - 0.056)*0.135, y)) - 0.061;
  scales = mix(scales, c2, fillw(spine, 0.09) * (0.6 + 0.4*p_gleam));
  vec3 col = mix(fins, scales, fillw(body, 0.24));
  float eye = length(vec2(x - 0.54, y - 0.151));
  col = mix(col, c2, fillw(eye - 0.087, 0.1));
  col = mix(col, c1 * 0.19, fillw(eye - max(0.052, PIXEL*0.39), 0.055));
  return vec4(inked(col, d), fillw(d, 0.32));
}`,
});
