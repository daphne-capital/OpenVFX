import { defineShape } from '../core/define.ts';

// Bend the centre line first, then measure both rows of leaflets along it.
export const fernBlade = defineShape({
  name: 'fern-blade',
  about: 'A bowing rachis with paired, tapered pinnae and a pale central vein.',
  params: { lean: 0, bend: 0.12, breadth: 1, pairs: 8, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = vec2(sin(p_lean), cos(p_lean));
  vec2 q = vec2(dot(uv, vec2(axis.y, -axis.x)), dot(uv, axis));
  float t = (q.y + 0.82) / 1.64;
  float x = q.x + p_bend * (4.0 * t * (1.0 - t));
  float rib = max(abs(x) - mix(0.036, 0.012, t), max(-t, t - 1.0));
  float a = abs(x) / p_breadth;
  float station = t - 0.28 * a - 0.5 * a * a + 0.016 * sign(x);
  float row = (station - 0.16) * p_pairs / 0.75;
  float k = floor(row + 0.5);
  float f = clamp(k / p_pairs, 0.0, 1.0);
  float reach = (0.15 + 0.175 * sin(1.1 + 2.27 * f)) * (0.93 + 0.07 * sin(k * 4.7 + SEED * 5.0));
  float s = clamp(a / reach, 0.0, 1.0);
  float halfLeaf = (0.23 + 0.23 * sin(3.14159 * pow(s, 0.76))) * (1.0 - 0.31 * f);
  float blade = max((abs(row - k) - halfLeaf) * 1.23 / p_pairs, a - reach);
  blade = max(blade, max(-row - 0.48, row - p_pairs + 0.51) * 0.1);
  float tip = length(vec2(x * 3.45, q.y - 0.712)) - 0.137;
  float d = max(min(min(blade, rib), tip), (t - p_open) * 1.64);
  float lit = clamp(0.14 + 0.53 * t + 0.23 * s + 0.12 * sign(x), 0.0, 1.0);
  vec3 leaf = mix(c1, c0, lit);
  leaf = mix(leaf, c2, 0.48 * smoothstep(0.02, 0.35, row - k) + 0.7 * fillw(rib + 0.009, 0.016));
  return vec4(inked(leaf, d * 5.5), fillw(d, 0.064));
}`,
});

export const fernHaze = defineShape({
  name: 'fern-haze',
  about: 'Low banks of backlit vapour that part into scalloped, wind-combed wisps.',
  params: { drift: 0, depth: 0.3, cover: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_depth);
  vec2 air = vec2(q.x * 3.5 - p_drift, q.y * 1.45 + p_phase);
  float roll = vnoise(air + vec2(p_phase, 0.0));
  q.y += 0.13 * sin(air.x * 1.78 + p_phase) + 0.5 * (roll - 0.5);
  float lace = fbm(vec2(air.x + 0.65 * roll, q.y * 2.65 + p_phase));
  float bank = 0.81 - length(q * vec2(1.12, 0.87)) + 0.67 * (lace - 0.5);
  float gap = (1.0 - p_cover) * (0.59 + 0.48 * exp(-6.0 * q.x * q.x) + 0.24 * (1.0 - roll));
  float d = gap - bank;
  float sun = smoothstep(-0.58, 0.55, q.y + 0.7 * (roll - 0.5));
  vec3 tint = mix(c1, c0, 0.25 + 0.72 * sun);
  tint = mix(tint, c2, smoothstep(0.47, 0.89, lace) * 0.64);
  if (EDGE < 0.2) {
    float cut = max(d, 0.43 - lace - 0.13 * p_cover);
    return vec4(inked(tint, cut * 2.0), fillw(cut, 0.12));
  }
  return vec4(tint, smoothstep(0.0, 0.84, -d) * (0.38 + 0.6 * lace));
}`,
});
