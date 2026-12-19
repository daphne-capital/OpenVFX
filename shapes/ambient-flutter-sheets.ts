import { defineShape } from '../core/define.ts';

/** A flexible page in projection. The twist brings opposite corners towards the eye. */
export const flutterSheet = defineShape({
  name: 'flutter-sheet',
  about: 'A blank sheet with a travelling bend, a shaded return and a fine cut edge.',
  params: { wave: 0, bend: 0.16, pitch: 1, hand: 1, tint: 0.16, paper: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_hand;
  float z = 3.65 * x - p_wave;
  float arch = p_bend * (sin(z) + 0.23 * cos(1.8 * z));
  float halfPage = 0.53 * p_pitch * (1.0 + 0.24 * x * cos(p_wave));
  float y = uv.y - arch;
  float side = x + 0.13 * y * sin(p_wave) + 0.044 * y * y;
  float d = max(abs(side) - 0.765, abs(y) - halfPage);
  float turn = smoothstep(0.32, 0.8, side + 0.23 * y + 0.17 * sin(p_wave));
  float shade = 0.5 + 0.5 * cos(z + 0.65);
  float shine = max(max(c0.r, c0.g), c0.b);
  vec3 stock = mix(c0, vec3(pow(shine, 0.13)), p_paper * 0.96);
  vec3 face = mix(stock, c2, p_tint * shade * shade);
  face = mix(face, c1, turn * p_tint + 0.045 * (1.0 - p_pitch));
  face *= 1.0 - 0.18 * turn * shade - 0.12 * (1.0 - p_pitch);
  float lip = 1.0 - smoothstep(0.0, 0.035, halfPage + y);
  float rim = smoothstep(-0.095, -0.028, d);
  face = mix(face, c1, max(0.61 * lip, 0.68 * rim));
  face *= 1.0 - 0.27 * rim * p_paper;
  return vec4(inked(face, d), fillw(d, 0.24));
}`,
});
