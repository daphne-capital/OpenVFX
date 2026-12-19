import { defineShape } from '../core/define.ts';

export const pressedNote = defineShape({
  name: 'crumpled-paper-unroll',
  about: 'A crushed note with triangular valleys, broken pen strokes and a rolling front that leaves a dog-ear.',
  params: { open: 0, height: 0.56, wad: 0.27, crush: 0.87, curl: 0.18, lines: 4, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_open;
  float loose = 1.0 - t;
  float lift = 4.0 * t * loose;
  float rise = smoothstep(0.0, 0.72, t);
  float left = mix(-p_wad, -0.79, smoothstep(0.0, 0.63, t));
  float right = mix(p_wad, 0.79, t * (0.45 + 0.55 * t));
  float h = mix(p_wad, p_height, rise);
  vec2 halfPage = vec2((right - left) * 0.5, h);
  vec2 q = uv - vec2((left + right) * 0.5, 0.0);
  q.x += lift * (0.08 * q.y + 0.035 * sin(q.y * 8.0 + PLAY * 6.0));
  q.y += lift * (0.062 * sin(q.x * 6.0 + 4.0 * t) + 0.04 * q.x);
  vec2 st = q / halfPage;
  float phase = PLAY * 6.28;
  float theta = atan(st.y, st.x + 0.00001);
  float crinkle = abs(fract(theta * 1.27324 + PLAY) - 0.5) - 0.25;
  float rumple = (0.23 * crinkle + 0.052 * sin(5.0 * theta + phase) + 0.044 * sin(13.0 * theta - phase)) * p_crush;
  float ball = (length(st) - 1.0 + rumple) * min(halfPage.x, h);
  vec2 edge = abs(q) - halfPage;
  edge += (0.007 + 0.033 * loose) * p_crush * (abs(fract(st.yx * 3.3 + PLAY) - 0.5) * 2.0 - 0.5);
  float corner = 0.13 + 0.89 * p_curl;
  float cut = edge.x + edge.y + corner * 0.63;
  float page = max(max(edge.x, edge.y), (st.x > 0.0 && st.y < 0.0) ? cut * 0.707 : -1.0);
  float d = mix(ball, page, smoothstep(0.0, 0.85, t));
  float lip = p_curl * (lift + 0.13 * t);
  float roll = halfPage.x - q.x;
  float dog = edge.x + edge.y + corner * 1.21 * smoothstep(0.45, 0.9, t);
  if (p_pass > 1.5) {
    float flap = max(-dog, max(-q.x, q.y));
    float band = max(roll - lip, -roll);
    float mask = min(flap, band);
    float z = clamp(roll / max(0.001, lip), 0.0, 1.0);
    vec3 curl = mix(c0 * 0.52, c1, smoothstep(0.0, 0.42, z));
    curl = mix(curl, c2, 0.88 * exp(-48.0 * (z - 0.64) * (z - 0.64)));
    curl = mix(curl, c0 * 0.45, smoothstep(0.79, 1.0, z));
    if (flap < band) curl = mix(c0 * 0.58, c2, 0.76 * smoothstep(0.0, corner * 0.34, dog));
    return vec4(curl, fillw(max(max(d, mask), 0.12 - t), 0.08));
  }
  if (p_pass > 0.5) {
    float row = (0.67 - st.y) * p_lines / 1.38;
    float k = floor(row);
    float r = hash21(vec2(k + 3.0, PLAY));
    float x = st.x + 0.73 - 0.12 * r;
    float pen = x * 53.0 + r * 12.0;
    float blot = abs(fract(row) - 0.48 + 0.06 * sin(pen) + 0.043 * sin(pen * 2.3));
    float run = min(1.31 - 0.35 * r, (t - 0.34 - 0.015 * k) * 2.45);
    float dash = max(max(-x, x - run), (abs(fract(3.1 * x + r) - 0.5) - 0.445) * 0.25);
    float line = max(dash, (blot - 0.135) * 1.38 * h / p_lines);
    float clipLine = max(max(-row, row - p_lines), max(0.41 - t, lip - roll));
    return vec4(mix(c0 * 0.46, c1 * 0.68, 1.0 - step(0.5, k)), fillw(max(line, max(d, clipLine)), 0.045));
  }
  // Skew an irregular triangulation in sheet coordinates so the same dents stretch out with the paper.
  vec2 cell = vec2(st.x * 2.7 + st.y * 0.86, st.y * 2.34 - st.x * 0.29) + PLAY * 4.0;
  cell += 0.24 * sin(cell.yx * 2.7 + phase);
  vec2 tile = floor(cell);
  vec2 f = fract(cell);
  float side = step(1.0, f.x + f.y);
  float facet = hash21(tile + side * vec2(7.0, 3.0));
  float ridge = min(abs(f.x + f.y - 1.0) * 0.71, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)));
  float depth = p_crush * (0.085 + 0.915 * loose);
  float light = clamp(0.72 + 0.055 * t + depth * (facet - 0.64) * 1.73 - 0.25 * loose * (st.x - st.y), 0.0, 1.0);
  vec3 paper = mix(c2 * 0.43, c1, smoothstep(0.0, 0.61, light));
  paper = mix(paper, c0, smoothstep(0.49, 0.95, light));
  paper = mix(paper, c2 * 0.43, (1.0 - smoothstep(0.0, 0.075, ridge)) * depth * (0.78 - facet * 0.51));
  // Side light tints the downward-facing planes even once the hard ridges have relaxed.
  float shade = clamp(0.23 + 0.15 * (0.5 - facet) - 0.105 * st.y, 0.04, 0.44);
  paper = mix(paper, c2, shade * rise);
  paper *= 1.0 - 0.36 * lift * (1.0 - smoothstep(0.0, 0.082, abs(roll - lip)));
  return vec4(inked(paper, d * 1.9), fillw(d, 0.16));
}`,
});
