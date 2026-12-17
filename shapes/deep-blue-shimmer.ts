import { defineShape } from '../core/define.ts';

export const glacierFilm = defineShape({
  name: 'glacier-film',
  about: 'A shallow field of triangular ice facets with a travelling reflection.',
  params: { seed: 0, tilt: 0.4, front: 0, facets: 4, width: 0.2, reach: 1, shine: 0, cut: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(0.23) * uv;
  q += 0.17 * vec2(vnoise(q * 3.6 + p_seed), vnoise(q * 4.1 - p_seed));
  vec2 lattice = vec2(q.x - q.y * 0.58, q.y * 1.16) * p_facets + p_seed;
  vec2 f = fract(lattice);
  float tri = step(1.0, f.x + f.y);
  float h = hash21(floor(lattice) + vec2(tri * 8.2, tri * 5.1));
  float grain = vnoise(uv * 5.0 + p_seed);
  float border = length(uv) - p_reach * (0.71 + grain * 0.18 + 0.075 * h * p_cut);
  float mask = fillw(border, 0.12) * smoothstep(0.0, 0.09, p_reach);
  float edge = min(abs(f.x + f.y - 1.0), min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)));
  float seam = 1.0 - smoothstep(0.0, 0.062, edge);
  float x = uv.x - p_tilt * uv.y - p_front + (h - 0.5) * 0.24;
  float reflection = 1.0 - smoothstep(0.0, p_width * 1.6, abs(x));
  if (p_shine > 0.5) {
    float line = 1.0 - smoothstep(0.0, p_width * 0.28, abs(x + p_width * 0.48));
    float hot = clamp(line + reflection * (0.24 + h * 0.5) + seam * 0.4, 0.0, 1.0);
    float a = reflection * (0.42 + h * 0.58);
    if (EDGE < 0.2) a = step(0.39, a);
    return vec4(mix(c0, c1, hot), mask * a);
  }
  vec3 ice = mix(c0, c1, smoothstep(0.29, 0.91, h)) * (0.48 + 0.41 * h);
  ice = mix(ice, c2, seam * (0.08 + 0.38 * h));
  vec3 base = mix(c0, c1, 0.06 + 0.62 * grain);
  return vec4(inked(mix(base, ice, p_cut), border), mask);
}`,
});

export const iceStar = defineShape({
  name: 'glacier-star',
  about: 'Scattered four-pointed reflections with diamond centres.',
  params: { phase: 0, tilt: 0.4, glint: 0.2, calm: 0, count: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 0.0;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    if (j < p_count) {
      float angle = p_phase + 2.4 * j;
      vec2 center = vec2(cos(angle), sin(angle)) * 0.62 * sqrt((j + 0.4) / p_count);
      float peak = 0.535 + (center.x - center.y * p_tilt) / 3.3;
      float life = 1.0 - smoothstep(0.0, 0.14 + 0.12 * p_calm, abs(U - mix(peak, 0.5, p_calm)));
      float radius = p_glint * (0.84 + 0.16 * cos(angle)) * life;
      vec2 q = abs(rot2(center.y * 0.4) * (uv - center)) * vec2(1.24, 1.0);
      float d = (q.x + q.y + 7.0 * q.x * q.y / max(0.001, radius) - radius);
      float mark = max(fillw(d, 0.04), EDGE * halo(max(0.0, d), radius * 0.47 + 0.001));
      a = max(a, mark * smoothstep(0.0, 0.035, radius));
    }
  }
  return vec4(mix(c1, c0, a), a);
}`,
});
