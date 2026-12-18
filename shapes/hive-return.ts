import { defineShape } from '../core/define.ts';

// A straw skep wound from successively shorter coils. The flight hole is at (-.2, -.32).
export const skep = defineShape({
  name: 'hive-return-skep',
  about: 'Domed straw hive with a carrying loop, scalloped coils and a recessed flight hole.',
  params: { warmth: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float loopD = abs(length((uv - vec2(0.0, 0.72)) * vec2(1.0, 0.86)) - 0.13) - 0.044;
  float d = loopD;
  float ridge = 0.0;
  float sheen = 0.0;
  for (int i = 0; i < 6; ++i) {
    float row = float(i);
    float halfRun = 0.70 - 0.0195 * row * row;
    float x = abs(uv.x) - halfRun;
    float y = uv.y + 0.66 - 0.253 * row + 0.09 * uv.x * uv.x;
    float coil = length(vec2(max(x, 0.0), y)) - 0.151;
    if (coil < d) {
      d = coil;
      ridge = smoothstep(-0.13, 0.06, y) * (1.0 - smoothstep(0.08, 0.14, y));
      sheen = (1.0 - smoothstep(0.025, 0.074, abs(y - 0.054))) * (1.0 - smoothstep(0.11, 0.78, abs(uv.x + 0.21 - 0.012 * row)));
    }
  }
  float shade = mix(0.28, 1.0, ridge) * (1.0 - 0.54 * smoothstep(0.08, 0.84, uv.x));
  vec3 straw = mix(c1 * 0.73, c0, shade * shade);
  straw = mix(straw, c2, 0.76 * sheen);
  vec2 mouth = uv - vec2(-0.2, -0.32);
  float hole = length(mouth * vec2(0.94, 1.08)) - 0.195;
  straw = mix(straw, mix(c0, c2, p_warmth), fillw(hole - 0.048, 0.22));
  straw = mix(straw, c1 * (0.09 + 0.22 * p_warmth), fillw(hole, 0.2));
  return vec4(inked(straw, d), fillw(d, 0.32));
}`,
});

export const honeybee = defineShape({
  name: 'hive-return-bee',
  about: 'Striped forager in profile with two beating wings and a pollen basket.',
  params: { beat: 0.5, group: 3, fan: 1, side: 1 },
  glsl: `vec4 forager(vec2 uv, float beat) {
  vec2 a = uv - vec2(-0.14, 0.0);
  float abdomen = length(a * vec2(0.65, 1.0)) - 0.39;
  float head = length(uv - vec2(0.48, 0.045)) - 0.29;
  float bands = min(abs(a.x + 0.23), abs(a.x - 0.18)) - 0.081;
  float body = min(abdomen, head);
  vec3 shell = mix(c0, c1 * 0.16, max(fillw(bands, 0.16), fillw(head, 0.24)));
  float eye = length(uv - vec2(0.56, 0.13)) - 0.061;
  shell = mix(shell, c2, fillw(eye, 0.08));
  vec2 wing = uv - vec2(0.01, 0.19);
  wing.y /= 0.53 + 0.47 * beat;
  float back = length((wing - vec2(-0.24, 0.32)) * vec2(1.0, 0.66) + vec2(0.52 * (wing.y - 0.32), 0.0)) - 0.238;
  float front = length((wing - vec2(0.14, 0.32)) * vec2(1.0, 0.57) - vec2(0.27 * (wing.y - 0.32), 0.0)) - 0.21;
  float wings = min(back, front);
  float basket = length(uv - vec2(-0.02, -0.34)) - 0.14;
  float d = min(min(wings, body), basket);
  vec3 wingPaint = mix(mix(c0, c2, 0.8), c1 * 0.32, 0.66 * smoothstep(-0.09, -0.02, wings));
  vec3 paint = mix(wingPaint, shell, fillw(body, 0.43));
  paint = mix(paint, mix(c0, c2, 0.35), fillw(basket, 0.16));
  return vec4(inked(paint, d), fillw(d, 0.48));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 2.95;
  vec4 bee = forager(q - vec2(0.92, 0.0), p_beat);
  if (p_group > 1.5) {
    vec4 mate = forager((q - vec2(-0.62, p_side * p_fan)) * 1.15, 1.0 - p_beat);
    if (mate.a > bee.a) bee = mate;
  }
  if (p_group > 2.5) {
    vec4 last = forager((q - vec2(-1.81, -p_side * p_fan * 0.64)) * 1.31, abs(0.67 - p_beat));
    if (last.a > bee.a) bee = last;
  }
  return bee;
}`,
});
