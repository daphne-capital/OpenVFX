import { defineShape } from '../core/index.ts';

export const reefDawn = defineShape({
  name: 'reef-dawn',
  about: 'A rising disc, refracted fan and moving light front shared by coral forks and leaves.',
  params: { layer: 0, phase: 0, drift: 0, count: 5, height: 0.53, foliage: 0, spread: 0.36, rays: 5, sun: 0.17, ripples: 6 },
  glsl: `
float twig(vec2 q, vec2 a, vec2 b, float w) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - t * ab) - w * (1.0 - 0.38 * t);
}
float blade(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  float bulge = sin(3.14159 * t);
  vec2 mid = a + t * ab + vec2(0.0, 0.04 * bulge);
  return length(q - mid) - 0.153 * bulge;
}
vec4 shape(vec2 uv) {
  float f = p_phase;
  float surface = 0.49 + 0.012 * sin(14.0 * uv.x + 5.0 * p_drift);
  vec2 sun = vec2(-0.31 + 0.32 * f, 0.445 + 0.22 * f);
  surface = mix(surface, sun.y - 0.64 * p_sun, p_foliage);
  float target = mix(-0.7 + 1.4 * f, 0.0, p_foliage);
  float depth = clamp((surface - uv.y) / 1.16, 0.0, 1.0);
  float axis = mix(sun.x, target, depth);
  float band = p_spread * (0.22 + depth) + 0.48 * p_foliage * depth;
  float across = (uv.x - axis) / band;
  float front = mix(uv.x - target, 0.32 - 1.18 * f - uv.y, p_foliage);
  if (p_layer < 0.5) {
    float d = length(uv - sun) - p_sun;
    float rim = max(d, surface - uv.y);
    float aura = halo(max(0.0, d), 0.22) * fillw(surface - uv.y, 0.09);
    vec3 col = mix(c0, c2, smoothstep(0.0, p_sun, uv.y - surface));
    if (EDGE < 0.2) return vec4(mix(c0, col, fill(d + 0.034)), fillw(rim, 0.3));
    return vec4(mix(c0, col, fillw(rim, 0.25)), max(fillw(rim, 0.25), aura * 0.52));
  }
  if (p_layer < 1.5) {
    float ray = (across * 0.5 + 0.5) * p_rays;
    float index = clamp(floor(ray), 0.0, p_rays - 1.0);
    float flicker = sin(7.0 * p_drift + 3.6 * index + PLAY * 6.28);
    float width = (0.34 + 0.095 * flicker) * (1.0 - 0.75 * smoothstep(0.74, 1.0, depth));
    float d = (abs(ray - index - 0.5) - width) * 2.0 * band / p_rays;
    float end = -0.66 + 0.1 * flicker + abs(across) * 0.12;
    float crop = max(max(uv.y - surface, end - uv.y), abs(uv.x) - 0.91);
    float shine = 1.0 - smoothstep(0.0, 1.0, abs(across));
    vec3 color = mix(c1, c0, 0.28 + 0.72 * shine);
    color = mix(color, c2, 0.57 * (1.0 - depth));
    if (EDGE < 0.2) return vec4(color, fillw(max(d, crop), 0.08));
    float fog = halo(max(0.0, abs(uv.x - axis) - band * 0.54), 0.16);
    float light = fillw(d, 0.24) * (0.75 - 0.43 * depth) + 0.23 * fog;
    return vec4(color, light * fillw(crop, 0.42));
  }
  if (p_layer < 2.5) {
    float row = (0.53 - uv.y) * p_ripples / 0.22;
    float i = clamp(floor(row), 0.0, p_ripples - 1.0);
    float wiggle = sin(5.0 * p_drift + i * 2.4 + PLAY * 6.28);
    float x = uv.x - sun.x * 0.42 + 0.11 * wiggle;
    float d = abs(row - i - 0.5 + 0.19 * sin(x * 17.0 + i)) * 0.22 / p_ripples;
    float halfSpan = 0.67 - 0.41 * i / p_ripples + 0.08 * wiggle;
    float gap = 0.08 - abs(fract(x * 2.4 + wiggle) - 0.5);
    float line = max(d - 0.009, max(abs(x) - halfSpan, gap * 0.42));
    return vec4(mix(mix(c1, c0, 0.6), c2, 1.0 - smoothstep(0.03, 0.31, abs(uv.x - sun.x))), stroke(max(line + 0.009, 0.0), 0.018));
  }
  float floorY = -0.68 + 0.045 * sin(7.0 * uv.x) + 0.038 * cos(13.0 * uv.x);
  float shelf = (floorY - uv.y) / max(0.03, 1.0 - p_foliage);
  float rock = max(uv.y - floorY, length(vec2(uv.x, shelf * 4.6)) - 0.93);
  float field = p_foliage > 0.95 ? 1.0 : rock;
  float tint = 0.06;
  float tips = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float enabled = 1.0 - step(p_count, fi);
    float x = (fi + 0.5) * 1.66 / p_count - 0.83;
    float n = sin(4.37 * fi + PLAY * 6.28);
    float y = -0.70 + 0.045 * sin(7.0 * x) + 0.038 * cos(13.0 * x);
    float h = p_height * (0.87 + 0.13 * n);
    vec2 q = (uv - vec2(x, y)) / vec2(1.54 / p_count, h);
    q.x -= 0.085 * sin(4.4 * q.y + n) * q.y + n * 0.12 * q.y;
    float plant = twig(q, vec2(0.0), vec2(0.0, 0.96), mix(0.117, 0.048, p_foliage));
    float crown = blade(q, vec2(0.0, 0.76), vec2(0.08 * n, 1.14));
    plant = min(plant, crown + 0.23 * (1.0 - p_foliage));
    for (int j = 0; j < 4; j++) {
      float side = mod(float(j), 2.0) * 2.0 - 1.0;
      float base = 0.14 + 0.155 * float(j);
      vec2 a = vec2(0.0, base);
      vec2 b = vec2(side * (0.43 - 0.045 * float(j)), base + 0.29 + 0.06 * n);
      vec2 elbow = mix(a, b, 0.64) - vec2(0.0, 0.065);
      float branch = min(twig(q, a, elbow, 0.096), twig(q, elbow, b, 0.074));
      branch = min(branch, twig(q, elbow, elbow + vec2(-side * 0.035, 0.20), 0.066));
      plant = min(plant, mix(branch, blade(q, a, b), p_foliage));
    }
    float distanceToPlant = mix(2.0, plant * h, enabled);
    if (distanceToPlant < field) {
      field = distanceToPlant;
      tint = 0.22 + 0.46 * clamp(q.y, 0.0, 1.0) + 0.11 * n;
      tips = smoothstep(0.58, 1.0, q.y);
    }
  }
  float lit = 1.0 - smoothstep(0.02, p_spread, abs(front));
  float shimmer = 0.5 + 0.5 * sin(uv.x * 24.0 + 6.0 * p_drift + uv.y * 17.0);
  vec3 reef = mix(c0, c1, tint);
  reef = mix(reef, c2, lit * (0.36 + 0.27 * shimmer + 0.37 * tips));
  return vec4(inked(reef, field * 4.0), fillw(field, 0.065));
}`,
});
