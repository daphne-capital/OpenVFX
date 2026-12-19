import { defineShape } from '../core/define.ts';

// Each cell owns a tilted, broken slab. Check the two neighbours as well so the
// top of a slab can overhang its cell without getting cut off at the boundary.
export const pressureRow = defineShape({
  name: 'ice-pressure-row',
  about: 'Interlocking ice fragments with chipped corners, sloping caps and split faces.',
  params: { cells: 11, salt: 1, lean: 0.3, lift: 1, loss: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * vec2(1.08, 1.32);
  float x = (local.x * 0.5 + 0.5) * (p_cells + 2.0) - 1.0;
  float best = 2.0;
  vec3 paint = c0;
  for (int i = -1; i <= 1; ++i) {
    float n = floor(x) + float(i);
    float inside = step(0.0, n) * (1.0 - step(p_cells, n));
    vec2 id = vec2(n, p_salt);
    float a = hash21(id);
    float b = hash21(id + vec2(5.3, 1.4));
    float c = hash21(id + vec2(1.8, 7.2));
    float side = (n + 0.5) / p_cells * 2.0 - 1.0;
    float delay = 0.35 * abs(side) + 0.13 * b;
    float push = smoothstep(delay, delay + 0.55, p_lift);
    float keep = 1.0 - smoothstep(0.36 * c, 0.68 + 0.31 * c, p_loss);
    float h = (0.94 + 0.87 * a) * (1.0 - 0.57 * side * side) * push * keep * keep;
    float y = local.y + 0.84 - 0.12 * b;
    float dx = x - n - 0.5 - (b - 0.5) * 0.26 - y * (1.43 * c - 0.72 + 0.48 * side) * p_lean * push;
    float w = (0.49 + 0.22 * c) * keep;
    float roof = y - h + dx * (b - 0.5) * 1.18;
    float wall = abs(dx) - w + 0.085 * y;
    float d = max(max(wall, roof), -y - 0.05);
    d = max(d, roof * 0.78 + abs(dx + 0.09) - w * 0.56);
    d = max(d, -y * 0.7 + abs(dx - 0.1) - w * 0.67);
    d = max(d, 0.045 - h * inside);
    if (d < best) {
      best = d;
      float edge = dx + 0.19 * y - 0.13 - (a - 0.5) * 0.32;
      vec3 face = mix(c0, c1, step(0.0, edge));
      face = mix(face, c1, 0.47 * step(y + dx * (c - 0.6), 0.38 * h));
      float split = y - h * (0.32 + 0.33 * c) + dx * (0.86 - 1.6 * a) - 0.32 * abs(dx + b - 0.5);
      face = mix(face, mix(c0, c1, 0.7 * b), 0.88 * step(split, 0.0));
      float top = roof + 0.17 * h + 0.26 * abs(dx - 0.08);
      face = mix(face, c2, step(0.0, top));
      float bevel = min(abs(split), min(abs(top), abs(edge) + max(0.0, 0.43 * h - y)));
      paint = mix(face, c2, 0.82 * (1.0 - smoothstep(0.012, 0.035, bevel)));
    }
  }
  return vec4(inked(paint, best * 1.6), fillw(best, 0.22));
}`,
});
