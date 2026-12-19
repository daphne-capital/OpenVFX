import { defineShape } from '../core/define.ts';

export const reedCup = defineShape({
  name: 'reed-cup',
  about: 'A shallow woven grass cup with a rolled lip, crossed straw and two speckled eggs.',
  params: { rows: 5, seed: 0, eggs: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.12, 1.1);
  float x = q.x;
  float y = q.y - 0.28;
  float lip = length(vec2(x, y * 3.6)) - 0.99;
  float basin = length(vec2(x, min(y, 0.) * 0.91)) - 0.975;
  float fuzz = 0.012 * sin(x * 32.0 + y * 17.0 + p_seed) + 0.008 * sin(y * 51.0);
  float outer = min(lip * 0.31, max(y, basin)) + fuzz;
  float well = (length(vec2(x, y * 4.6)) - 0.86) * 0.24;
  float thread = (y + 0.28 - 0.29 * x*x + 0.027 * sin(8.0*x + p_seed)) * p_rows;
  float row = floor(thread);
  float warp = x * 5.0 + 1.24 * y + 0.5 * row + p_seed;
  float over = sin(3.141593 * warp);
  float fibre = fract(thread + 0.06 * over);
  float light = smoothstep(0.1, 0.87, fibre) * (0.76 + 0.24 * over);
  vec3 straw = mix(c1, mix(c0, c2, 0.42 + 0.38 * over), 0.35 + 0.65 * light);
  straw = mix(straw, c1, 0.72 * smoothstep(0.76, 0.98, abs(x)));
  float seam = abs(fract(warp) - 0.5);
  straw = mix(straw, c1, 0.72 * smoothstep(0.41, 0.49, seam));
  vec3 col = mix(straw, c1 * 0.54, fillw(well, 0.09));
  float d = outer;
  for (int i = 0; i < 2; ++i) {
    float side = float(i) * 2.0 - 1.0;
    vec2 a = vec2(x - side * 0.24, y - 0.11 + side * 0.044);
    a.x -= side * a.y * 0.18;
    float egg = length(vec2(a.x * (1.0 + 0.46 * a.y), a.y * 0.68)) - 0.237;
    egg = max(max(egg, -y - 0.155 + 0.13 * x*x), 0.5 - p_eggs);
    float speckle = smoothstep(0.81, 0.95, vnoise(a * 24.0 + p_seed));
    vec3 shell = mix(c2, c0, clamp(0.35 + a.x - a.y + speckle, 0.0, 1.0));
    col = mix(col, inked(shell, egg), fillw(egg, 0.12) * p_eggs);
    d = min(d, egg);
  }
  float roll = abs(y + 0.24 * sqrt(max(0., 1.0 - x*x))) - 0.082;
  float twist = 0.5 + 0.5 * sin(x * 44.0 - y * 15.0 + p_seed);
  col = mix(col, mix(c0, c2, twist), fillw(max(roll, abs(x)-0.98), 0.09));
  return vec4(inked(col, d), fillw(d, 0.19));
}`,
});
