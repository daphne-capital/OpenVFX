import { defineShape } from '../core/index.ts';

// All passes use the same cloth coordinates, including the direction of the twill.
export const wetFabric = defineShape({
  name: 'wet-fabric',
  about: 'Folded twill, a capillary front, water beads and a water-sensitive print.',
  params: { pass: 0, spread: 0, dry: 0, threads: 18, folds: 3, depth: 0.58, beads: 5, print: 0 },
  glsl: `float threadLine(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= 0.055 * q.y + 0.016 * sin(6.0 * q.y + (PLAY * 6.283));
  float bend = q.x * (3.14159 * p_folds) + 0.68 * q.y + (PLAY * 6.283);
  float roll = sin(bend) + 0.32 * sin(2.0 * bend - 0.6);
  q.y += 0.044 * roll - 0.075 * q.x * q.x;
  vec2 edge = abs(q) - vec2(0.825, 0.635);
  float hem = min(max(edge.x, edge.y), 0.0) + length(max(edge, vec2(0.0))) - 0.048;
  float shade = 0.83 + 0.12 * roll - 0.09 * cos(2.0 * bend + 0.85);
  vec2 yarn = vec2(q.x + 0.016 * cos(bend), q.y) * p_threads;
  float grain = sin(yarn.x * 6.283) * sin(yarn.y * 6.283);
  float rib = cos((yarn.x - yarn.y) * 3.14159);
  shade *= 1.0 + (0.072 * grain + 0.052 * rib) * (1.0 - smoothstep(0.016, 0.045, PIXEL));
  if (p_pass < 0.5) {
    float trim = fillw(hem + 0.155, 0.1);
    float weft = 0.15 + 0.32 * smoothstep(-0.96, 0.75, -roll);
    vec3 cloth = mix(c2, mix(c0, c1, weft), trim);
    float seam = stroke(hem + 0.105, 0.016) * fillw(abs(fract((abs(q.x) + abs(q.y)) * 10.0) - 0.5) - 0.29, 0.06);
    cloth = mix(cloth, c1, seam * 0.92);
    cloth *= shade * (1.0 - 0.34 * stroke(hem + 0.055, 0.024));
    return vec4(inked(cloth, hem), fillw(hem, 0.25));
  }
  vec2 w = q * vec2(1.0, 1.26);
  vec2 seed = vec2(PLAY * 8.0, (PLAY * 6.283));
  float nap = vnoise(w * vec2(5.0, 7.0) + seed) - 0.5;
  float wick = vnoise(w * vec2(19.0, 11.0) + seed) - 0.5;
  float d = length(w) * (1.0 + 0.35 * nap + 0.13 * wick) - p_spread + 0.09 * p_dry * wick;
  d = max(d, hem + 0.04);
  if (p_spread < 0.001 && p_pass < 2.5) return vec4(c0, 0.0);
  if (p_pass < 1.5) {
    float front = smoothstep(-0.13, 0.015, d);
    float saturation = p_depth * (1.0 - 0.53 * p_dry) * (1.0 - 0.56 * front);
    vec3 soaked = mix(c0, c1, (0.27 + 0.24 * nap) * (1.0 - front));
    vec3 wet = soaked * (1.0 - saturation) * (1.0 + 0.035 * rib);
    wet = mix(wet, c2 * 0.63, 0.16 * stroke(d + 0.048, 0.023));
    return vec4(wet * shade, fillw(d, 0.22));
  }
  if (p_pass < 2.5) {
    float bead = 2.0;
    float glint = 2.0;
    float base = 2.0;
    for (int i = 0; i < 8; i++) {
      float n = float(i);
      if (n < p_beads) {
        float a = 2.4 * n + (PLAY * 6.283);
        vec2 pos = vec2(cos(a), sin(a)) * (0.075 + 0.056 * n + 0.16 * min(p_print, 1.0));
        float r = (0.084 - n * 0.006) * smoothstep(0.0, 0.17, p_spread - length(pos)) * (1.0 - p_dry);
        vec2 v = uv - pos * vec2(1.0, 0.79) + vec2(3.0) * (1.0 - step(0.004, r));
        bead = min(bead, length(v) - r);
        glint = min(glint, length(v + vec2(0.31, -0.38) * r) - 0.28 * r);
        base = min(base, length(v - vec2(0.0, -0.32) * r) - 0.57 * r);
      }
    }
    vec3 water = mix(c1 * 0.56, c0, fillw(base, 0.05));
    water = mix(water, c2, fillw(glint, 0.03));
    return vec4(water, fillw(max(bead, d), 0.065));
  }
  // Three angular dye stamps. The wet reflective surface gives way to dark pigment.
  float side = clamp(floor(q.x / 0.36 + 0.5), -1.0, 1.0);
  vec2 g = vec2(q.x - side * 0.36, q.y) * (1.0 + 0.28 * abs(side));
  g.x *= side < 0.0 ? -1.0 : 1.0;
  float mark = threadLine(g, vec2(0.0,-0.32), vec2(0.0,0.32));
  if (abs(side) < 0.5) {
    mark = min(mark, threadLine(abs(g), vec2(0.0,0.24), vec2(0.143,0.035)));
    mark = min(mark, threadLine(abs(g), vec2(0.0,0.06), vec2(0.143,0.035)));
  } else {
    mark = min(mark, threadLine(g, vec2(-0.14,0.28), vec2(0.14,0.035)));
    mark = min(mark, threadLine(g, vec2(0.14,0.035), vec2(0.0,-0.115)));
    mark = min(mark, threadLine(g, vec2(-0.14,0.02), vec2(0.0,-0.115)));
  }
  float stain = smoothstep(0.02, 0.91, p_dry + 0.14 * nap);
  float line = mark - 0.023 * p_print;
  vec3 pigment = mix(mix(c0, c2, 0.5), c1 * 0.22, stain);
  return vec4(mix(c1 * 0.24, pigment, fillw(line, 0.04)) * shade, fillw(line - 0.012 * p_print, 0.07));
}`,
});
