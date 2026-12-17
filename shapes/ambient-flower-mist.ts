import { defineShape } from '../core/define.ts';

// Fold the disc into one petal sector. The narrow light veins point back to the eye.
export const mistBlossom = defineShape({
  name: 'mist-blossom',
  about: 'Rounded forget-me-not petals with a fluted throat and a pin of pollen.',
  params: { petals: 5, fullness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float stepAngle = 6.2831853 / p_petals;
  float a = mod(atan(uv.y, uv.x + 0.00001) + stepAngle * 0.5, stepAngle) - stepAngle * 0.5;
  vec2 q = vec2(cos(a), sin(a)) * r;
  float w = 0.55 * sin(stepAngle * 0.5) * p_fullness;
  vec2 petal = vec2((q.x - 0.52) / 0.41, q.y / w);
  float d = min(r - 0.28, (length(petal) - 1.0) * w);
  float flute = smoothstep(0.18, 0.78, q.x + 0.26 * petal.y);
  float vein = (1.0 - smoothstep(0.01, 0.055, abs(q.y))) * (1.0 - smoothstep(0.26, 0.7, r));
  vec3 blue = mix(c1, c0, 0.15 + 0.8 * flute);
  blue = mix(blue, c2, 0.54 * vein + 0.22 * smoothstep(0.7, 0.9, r));
  float throat = r - 0.19 - 0.055 * cos(a * p_petals);
  vec3 paint = mix(blue, c2, fillw(throat, 0.15));
  paint = mix(paint, c1, fillw(r - 0.085, 0.08));
  return vec4(inked(paint, d), fillw(d, 0.32));
}`,
});

export const mistSprig = defineShape({
  name: 'mist-sprig',
  about: 'An arched stem with a pair of tapered, folded leaves.',
  params: { bend: 0.2, leaves: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = 1.32 * uv;
  float y = local.y;
  float x = local.x - p_bend * (1.0 - y * y);
  float stem = max(abs(x) - 0.074, abs(y) - 0.94);
  float side = sign(x);
  float f = abs(x) / p_leaves;
  float axis = y + 0.58 - side * 0.17 - 0.59 * f - f * f * 0.2;
  float leaf = abs(axis) - 0.19 * max(0.0, sin(4.35 * f));
  leaf = max(leaf, f - 0.72);
  float d = min(stem, leaf);
  vec3 paint = mix(c0, c1, 0.18 + 0.65 * smoothstep(-0.02, 0.025, axis));
  paint = mix(paint, c2, 0.38 * fillw(abs(axis) - 0.016, 0.05));
  return vec4(inked(paint, d * 1.9), fillw(d, 0.12));
}`,
});

export const flowerVeil = defineShape({
  name: 'flower-veil',
  about: 'A long bank of vapour opening into wind-sheared wisps.',
  params: { phase: 0, curl: 1, drift: 1, dissolve: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = U * p_drift;
  vec2 q = vec2(uv.x * 3.6 - t, uv.y * 1.9 + 0.4 * t) + vec2(1.2, 3.4) * p_phase;
  float n = fbm(q + vec2(0.5 * sin(q.y + t), 0.28 * cos(q.x)));
  float billow = vnoise(q * 1.7 + vec2(t, n));
  float slope = 0.12 * sin(5.0 * uv.x + p_phase + t);
  float d = length(vec2(uv.x * 0.99, (uv.y + slope) * 1.12)) - 0.71;
  float folds = EDGE > 0.2 ? n : mix(n, vnoise(q), 0.65);
  d += (0.5 - folds) * p_curl * 0.56 + (0.5 - billow) * 0.19;
  d += p_dissolve * (1.16 - folds * 0.48);
  d = max(d, max(abs(uv.x), abs(uv.y)) - 0.94);
  vec3 cloud = mix(c0, c1, smoothstep(0.18, 0.83, n + 0.26 * uv.y));
  cloud = mix(cloud, c2, 0.64 * smoothstep(0.58, 0.89, billow + uv.y * 0.28));
  float cover = EDGE > 0.2 ? 1.0 - smoothstep(-0.51, 0.055, d) : fill(d);
  return vec4(inked(cloud, d * 2.5), cover);
}`,
});
