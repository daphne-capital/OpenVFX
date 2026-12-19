import { defineShape } from '../core/define.ts';

// The six spans join at the same knots used to place the next generation of cracks.
export const wallSplit = defineShape({
  name: 'wall-split',
  about: 'An angular split in plaster with a travelling pocket of shadow and two chipped lips.',
  params: {
    a: 0, b: 0, c: 0, d: 0, e: 0, seed: 0, width: 0.13, depth: 0, travel: 0.75,
    beat: 1, force: 1, calm: 0, open: 1, rough: 0.06, root: 0, tone: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float along = 0.5 + uv.x * 0.68;
  float t = clamp(along, 0.0, 1.0);
  float n = t * 6.0;
  float bend = mix(0.0, p_a, min(n, 1.0));
  bend += (p_b - p_a) * clamp(n - 1.0, 0.0, 1.0);
  bend += (p_c - p_b) * clamp(n - 2.0, 0.0, 1.0);
  bend += (p_d - p_c) * clamp(n - 3.0, 0.0, 1.0);
  bend += (p_e - p_d) * clamp(n - 4.0, 0.0, 1.0);
  bend -= p_e * clamp(n - 5.0, 0.0, 1.0);
  float grit = vnoise(vec2(t * 39.0, p_seed));
  bend += p_rough * (grit - 0.5) * (1.0 - abs(2.0 * fract(n) - 1.0));
  float phase = U * p_beat - (p_depth + t * p_travel) * (1.0 - p_calm);
  float wave = 0.5 + 0.5 * cos(6.2831853 * phase);
  float swell = wave * wave * wave * p_force * (1.0 - 0.88 * p_calm);
  float root = mix(smoothstep(0.0, 0.14, t), smoothstep(-0.035, 0.0, along), p_root);
  float taper = root * (1.0 - t * t);
  float w = p_width * p_open * taper * (0.91 + 1.36 * swell) * (0.78 + 0.49 * grit);
  float y = uv.y - bend;
  float rim = w * (0.48 + 0.27 * EDGE);
  float edge = max(abs(y) - w - rim, -along);
  float face = abs(y) / max(w, 0.0001);
  float lip = smoothstep(0.61 + 0.17 * swell, 1.04, face);
  vec3 stone = mix(c0, c2, step(0.0, y)) * (0.57 + 0.38 * grit + 0.19 * swell);
  vec3 hollow = c1 * mix(0.78, 0.22 - 0.15 * swell, p_tone);
  vec3 col = mix(hollow, stone, lip);
  float fringe = 0.39 * EDGE * halo(max(0.0, edge), 1.1 * rim + 0.001) * (1.0 - smoothstep(0.78, 0.98, abs(uv.y)));
  float coverage = max(fringe, fillw(edge, 0.08)) * smoothstep(0.0001, 0.018, w);
  return vec4(col, coverage);
}`,
});
