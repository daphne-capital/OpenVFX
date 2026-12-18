import { defineShape } from '../core/index.ts';

// Two rows of shoots use the same local clock as the passing wind strokes.
export const hedgeSprigs = defineShape({
  name: 'hedge-sprigs',
  about: 'Overlapping sprays of pointed leaves that fold with a travelling gust.',
  params: { count: 7, span: 0.7, leaf: 1, bend: 1, travel: 0.5, row: 0, open: 1, flutter: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.001) return vec4(0.0);
  float spacing = 2.0 * p_span / (p_count - 1.0);
  float start = -p_span + p_row * spacing * 0.47;
  float nearest = floor((uv.x - start) / spacing + 0.5);
  vec3 paint = c0;
  float cover = 0.0;
  for (int n = -1; n <= 1; ++n) {
    float i = nearest + float(n);
    float activeShoot = step(0.0, i) * (1.0 - step(p_count - p_row, i));
    float h = hash21(vec2(i + 2.3, PLAY * 23.0 + 5.0 * p_row));
    float x = start + spacing * i;
    float t = max(0.0, U - 0.085 - p_travel * (0.5 + 0.5 * x / p_span) - p_row * 0.028);
    float wave = sin(t * 31.0 * p_flutter) * exp(-8.0 * t);
    float push = p_bend * (wave + 0.7 * sin(min(1.0, t * 5.0) * 3.14159));
    vec2 root = vec2(x, -0.12 - p_row * 0.14 + 0.076 * (h - 0.5) - 0.05 * abs(x));
    float scale = p_open * p_leaf * (0.90 + 0.18 * h) * (1.0 - 0.2 * p_row);
    vec2 q = (uv - root) / max(0.001, scale);
    q.x -= (q.y + 0.08) * (0.48 * push + 0.65 * (h - 0.5));
    for (int j = 0; j < 5; ++j) {
      float f = float(j);
      float side = mod(f, 2.0) * 2.0 - 1.0;
      float a = side * (1.47 - 0.22 * f + 0.25 * (h - 0.5)) + 0.26 * push;
      if (j == 4) a = 0.35 * (h - 0.5) + 0.24 * push;
      vec2 axis = vec2(sin(a), cos(a));
      vec2 v = q - vec2(0.0, -0.06 + 0.035 * f);
      float len = 0.197 + 0.041 * sin(9.0 * h + f * 2.7) + 0.013 * f;
      float along = dot(v, axis) / len;
      float across = dot(v, vec2(axis.y, -axis.x)) - 0.026 * sin(along * 3.14159) * side;
      float width = len * (0.27 + 0.055 * h) * (1.0 - 0.25 * abs(push));
      float d = max(abs(across) - width * (1.0 - pow(abs(along * 2.0 - 1.0), 1.55)),
                    (abs(along - 0.5) - 0.5) * len);
      float mask = activeShoot * fillw(d * scale, 0.075 * scale);
      vec3 face = mix(c0, c1, 0.12 + 0.16 * f);
      vec3 col = mix(face, c2, (across > 0.0 ? 0.38 : 0.04) + 0.16 * h);
      float rib = fillw(abs(across) - 0.005 * (1.0 - along), 0.012);
      col = mix(col, c2, 0.72 * rib);
      paint = mix(paint, inked(col, d * 5.5), mask);
      cover = max(cover, mask);
    }
  }
  return vec4(paint, cover);
}`,
});
