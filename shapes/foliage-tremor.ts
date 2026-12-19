import { defineShape } from '../core/define.ts';

export const foliageLens = defineShape({
  name: 'foliage-lens', about: 'A small two-axis shift of the scene behind the branches.',
  warp: true, params: { x: 0, y: 0 },
  glsl: `vec2 warp(vec2 uv) {
  return vec2(p_x, p_y);
}`,
});

export const leafSpray = defineShape({
  name: 'foliage-spray', about: 'A curving twig with alternating folded blades and a terminal leaf.',
  params: { x: 0, y: 0, side: 1, height: 0.7, slope: 0.4, reach: 0.6, blades: 6, width: 0.1, fork: 1, bend: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float unit = min(1.0, ASPECT);
  vec2 q = (vec2((1.0 - p_side * uv.x) * ASPECT, uv.y - p_height) + vec2(p_x * p_side, -p_y)) / unit;
  vec2 axis = normalize(vec2(1.0, p_slope));
  vec2 point = vec2(dot(q, axis), dot(q, vec2(-axis.y, axis.x)));
  float t = clamp(point.x / p_reach, 0.0, 1.0);
  float arch = 0.12 * sign(p_slope) + p_bend;
  float stem = arch * t * (1.0 - 0.68 * t) * p_reach;
  float stalk = max(p_width * (0.235 - 0.155 * t), 0.54 * PIXEL / unit);
  float d = max(abs(point.y - stem) - stalk, point.x - p_reach);
  vec3 col = mix(c0, c1, 0.36 + 0.42 * smoothstep(-stalk, stalk, point.y - stem));
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float activeBlade = 1.0 - step(p_blades, j);
    float n = hash21(vec2(j + 2.0, p_seed));
    float s = min(1.0, 0.09 + 0.91 * j / (p_blades - 1.0));
    vec2 root = p_reach * vec2(s, arch * s * (1.0 - 0.68 * s));
    float hand = mod(j, 2.0) * 2.0 - 1.0;
    float angle = hand * p_fork * (1.16 - 0.39 * s + 0.2 * (n - 0.5));
    if (s > 0.99) angle = -0.11 * hand;
    angle += p_bend * (0.42 + n) * s;
    vec2 dir = vec2(cos(angle), sin(angle));
    vec2 rel = point - root;
    float len = p_reach * (0.51 + 0.14 * n - 0.23 * s);
    float a = dot(rel, dir) / len;
    float b = clamp(a, 0.0, 1.0);
    float h = p_width * (1.1 - 0.43 * s) * (0.84 + 0.32 * n);
    float v = dot(rel, vec2(-dir.y, dir.x)) - hand * h * b * b * (0.36 + n * 0.46);
    float blade = h * (4.0 * b * (1.0 - b)) * (1.24 - 0.58 * b);
    float edge = mix(4.0, max(abs(v) - blade, max(-a, a - 1.0) * len), activeBlade);
    if (edge < d) {
      float fold = smoothstep(-0.08, 0.08, v / h);
      float vein = 1.0 - smoothstep(0.012, 0.085, abs(v) / h + b * 0.08);
      vec3 leaf = mix(c0, c1, 0.23 + fold * 0.57 + 0.18 * n);
      col = mix(leaf, c2, max(vein, (0.22 + 0.58 * n) * b * fold));
      d = edge;
    }
  }
  return vec4(inked(col, d * 5.0), fillw(d, 0.064));
}`,
});

export const canopyGlints = defineShape({
  name: 'foliage-glints', about: 'Soft pools of light caught in the gaps beside the leaves.',
  params: { x: 0, y: 0, size: 0.06, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x / ASPECT, p_y);
  float d = 3.0;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float n = hash21(vec2(p_seed, j));
    float side = mod(j, 2.0) * 2.0 - 1.0;
    float cluster = hash21(vec2(j + 18.0, p_seed));
    vec2 centre = vec2(side * (0.41 + 0.53 * n), side * (0.77 - 0.44 * floor(j * 0.5) + 0.36 * (cluster - 0.5)));
    float r = p_size * (0.33 + 0.92 * cluster);
    d = min(d, length((q - centre) * vec2(ASPECT, 1.0)) / r);
  }
  float rim = stroke(abs(d - 0.83), 0.16);
  return vec4(mix(c0, c1, 0.34 * rim), 0.26 * fillw(d - 0.86, 0.85) + 0.62 * halo(d, 1.32) + 0.12 * rim);
}`,
});
