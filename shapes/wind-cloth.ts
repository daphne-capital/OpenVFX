import { defineShape } from '../core/index.ts';

// The pin sits on the right. The free edge lags behind each wave and splits into two tips.
export const windCloth = defineShape({
  name: 'wind-cloth',
  about: 'Gathered scarf with a notched fly, rolling folds and a stitched border.',
  params: { billow: 0.2, breadth: 0.35, phase: 0, gather: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float s = clamp((0.91 - uv.x) / 1.78, 0.0, 1.0);
  float fly = s - 3.6 * pow(max(0.0, s - 0.86), 2.0);
  float a = fly * 7.7 - p_phase;
  float wave = sin(a) + 0.19 * sin(1.8 * fly * 7.7 - p_phase * 2.0);
  float y = uv.y - p_billow * fly * wave;
  float h = p_breadth * (0.31 + 0.64 * smoothstep(0.0, 0.74, s) + 0.09 * sin(a - 0.7)) * p_gather;
  float v = y / max(0.001, h);
  float end = -0.85 + 0.17 * max(0.0, 1.0 - abs(v + 0.05)) + 0.024 * v;
  float d = max(max(uv.x - 0.91 + 0.04 * v * v, end - uv.x), abs(y) - h);
  float ridge = cos(a + 1.45 * v + 0.6 * sin(3.4 * v + a));
  float sheen = smoothstep(-0.65, 0.65, ridge);
  if (EDGE < 0.2) sheen = step(0.05, ridge);
  vec3 dye = mix(c1, c0, 0.12 + 0.88 * sheen);
  float seam = abs(abs(v) - 0.77);
  float braid = max(stroke(seam, 0.115), stroke(uv.x - end - 0.087, 0.044));
  float stitch = step(0.5, fract(19.0 * s)) * stroke(v + 0.51, 0.065);
  dye = mix(dye, c2, max(braid, stitch));
  return vec4(inked(dye, d), fillw(d, 0.15));
}`,
});
