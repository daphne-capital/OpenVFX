import { defineShape } from '../core/define.ts';

/** The lip is split at its equator so the curds sit inside, not on top of it. */
export const sieveBack = defineShape({
  name: 'curd-sieve-back',
  about: 'Rolled metal rim, wire rest and a tapered grip with a hanging eye.',
  params: { handle: 0.4 },
  glsl: `float bar(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.14, 0.12);
  float lip = length(q * vec2(0.27, 1.0)) - 0.162;
  lip *= 1.0 + 1.5 * smoothstep(0.36, 0.62, abs(q.x));
  float rim = abs(lip) - 0.032;
  float rest = abs(length((q + vec2(0.63, 0.0)) * vec2(0.72, 1.0)) - 0.075) - 0.016;
  vec2 a = vec2(0.59, 0.0);
  vec2 b = a + vec2(1.0, 0.46) * p_handle;
  vec2 h = mix(a, b, 0.29);
  float stem = bar(q, a, h) - 0.036;
  float grip = max(bar(q, h, b) - 0.067, 0.025 - length(q - b));
  float d = min(min(min(lip - 0.032, rest), stem), grip);
  vec3 paint = mix(c1, c0, 0.32 + 0.45 * smoothstep(-0.6, 0.5, q.x));
  if (rest < 0.0 || stem < 0.0) paint = c0;
  if (grip < 0.005) {
    float side = dot(q - h, vec2(-0.418, 0.908));
    paint = mix(c2 * 0.54, c2, smoothstep(-0.05, 0.018, side));
    paint = mix(paint, c0, 0.75 * stroke(length(q - h), 0.018) * step(q.x, h.x));
  }
  if (rim < 0.0) paint = mix(c0, c1, smoothstep(-0.01, 0.026, lip));
  return vec4(inked(paint, d * 3.0), fillw(d, 0.15));
}`,
});

export const sieveCurds = defineShape({
  name: 'curd-sieve-curds',
  about: 'Staggered rows of broken curds, with crimped faces and moist upper edges.',
  params: { height: 0.37, grains: 8, seed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.14, 0.12);
  float d = 1.0;
  vec3 col = c1;
  // Rows overlap from the peak to the near edge. Sample the two nearest lumps in each.
  for (int j = 0; j < 5; j++) {
    float row = float(j) * 0.25;
    float span = 0.115 + 0.35 * sqrt(row);
    float pitch = 0.96 / p_grains;
    float shift = hash21(vec2(p_seed, row)) - 0.5;
    float cell = floor(q.x / pitch - shift);
    for (int i = 0; i < 2; i++) {
      float n = cell + float(i);
      float x = (n + shift) * pitch;
      vec2 key = vec2(n + 9.0, float(j) + p_seed);
      float r = hash21(key);
      float s = hash21(key.yx + 2.5);
      float y = mix(p_height - 0.075, -0.065, row) - (0.3 - 0.4 * row) * abs(x) + 0.052 * (s - 0.5);
      vec2 v = (q - vec2(x, y)) / vec2(pitch * (0.62 + 0.18 * s), 0.077 + 0.023 * r + 0.046 * p_height);
      v.x += (r - 0.5) * 0.57 * v.y;
      float edge = max(max(abs(v.x), abs(v.y)), abs(v.x) * 0.73 + abs(v.y) * 0.7);
      float dist = (mix(length(v), edge, 0.64) + 0.075 * sin(5.0 * v.x + 4.0 * v.y + r * 12.0) - 1.0) * 0.09;
      if (abs(x) <= span && dist < 0.012) {
        float top = smoothstep(-0.68, 0.06, v.y - 0.32 * v.x);
        vec3 shade = mix(c1, c0, 0.26 + 0.2 * s) * 0.64;
        vec3 face = mix(shade, c0, top * (0.57 + r * 0.4));
        face = mix(face, c2, 0.09 * row + 0.18 * (1.0 - top));
        face *= 1.0 - 0.35 * smoothstep(-0.024, 0.0, dist);
        col = mix(col, face, fillw(dist, 0.09));
        d = min(d, dist);
      }
    }
  }
  return vec4(inked(col, 2.6 * d), fillw(d, 0.1));
}`,
});

export const sieveMesh = defineShape({
  name: 'curd-sieve-mesh',
  about: 'Woven diagonal wires bowed out under the load with a polished front rim.',
  params: { depth: 0.46, weave: 14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.14, 0.12);
  float x = q.x / 0.6;
  float arc = sqrt(max(0.0, 1.0 - x*x));
  float bottom = (length(vec2(x, q.y / p_depth)) - 1.0) * p_depth;
  float lip = length(vec2(0.27 * q.x, q.y)) - 0.162;
  lip *= 1.0 + 1.5 * smoothstep(0.36, 0.62, abs(q.x));
  float bowl = max(bottom, q.y + 0.162 * arc);
  float rim = max(abs(lip) - 0.033, q.y);
  float hem = abs(bottom) - 0.012;
  float z = -q.y / p_depth;
  vec2 grid = vec2(q.x * (1.0 + 0.24 * z*z), q.y - 0.09 * x*x);
  float frequency = min(p_weave, 0.32 / max(PIXEL, 0.001));
  vec2 cell = abs(fract((grid.x + vec2(grid.y, -grid.y)) * frequency + 0.5) - 0.5) / frequency;
  float wire = min(cell.x, cell.y) - max(0.012, PIXEL * 0.45);
  float net = max(min(wire, hem), max(bowl - 0.011, q.y));
  float d = min(net, rim);
  vec3 paint = mix(c1, c0, 0.6 + 0.26 * (1.0 - z) + 0.13 * cos(q.x * 12.0));
  if (hem < 0.0) paint = c1;
  if (rim < 0.006) {
    paint = mix(c0, c1, smoothstep(0.0, 0.027, lip));
    paint = mix(paint, c2, stroke(lip + 0.012, 0.013) * (0.58 + 0.38 * cos(13.0 * q.x)));
    paint = inked(paint, rim * 4.0);
  }
  return vec4(paint, fillw(d, 0.055));
}`,
});
