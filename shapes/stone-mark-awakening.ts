import { defineShape } from '../core/define.ts';

// The face, cast shadow and inlay share a coordinate system, including the chipped edge.
export const stoneMarks = defineShape({
  name: 'stone-mark-awakening',
  about: 'A broken stone face and its carved signs under a creeping, scalloped umbra.',
  params: { layer: 0, front: 0, count: 5, cut: 0.022, reach: 0.14, grain: 0.5, depth: 0.46, seed: 0 },
  glsl: `float incision(vec2 q, vec2 a, vec2 b) {
  vec2 e = b - a;
  vec2 r = q - a;
  return length(r - e * clamp(dot(r, e) / dot(e, e), 0.0, 1.0));
}
float carving(vec2 q, float index) {
  float d = incision(q, vec2(0.0, -0.96), vec2(0.0, 0.2));
  float type = mod(index, 4.0);
  if (type < 0.5) {
    vec2 a = vec2(abs(q.x), q.y);
    d = min(d, incision(a, vec2(0.0, 0.04), vec2(0.58, 0.6)));
    d = min(d, incision(a, vec2(0.0, -0.48), vec2(0.43, -0.1)));
    d = min(d, incision(a, vec2(0.0, 0.12), vec2(0.0, 0.95)));
  } else if (type < 1.5) {
    d = incision(q, vec2(-0.36, -0.92), vec2(-0.36, 0.92));
    d = min(d, incision(q, vec2(-0.36, 0.92), vec2(0.51, 0.29)));
    d = min(d, incision(q, vec2(0.51, 0.29), vec2(-0.36, -0.19)));
    d = min(d, incision(q, vec2(-0.36, -0.19), vec2(0.47, -0.88)));
  } else if (type < 2.5) {
    vec2 a = vec2(abs(q.x), abs(q.y));
    d = incision(a, vec2(0.0, 0.76), vec2(0.64, 0.0));
    d = min(d, incision(a, vec2(0.0, 0.76), vec2(0.0, 1.1)));
    d = min(d, length(q) - 0.045);
  } else {
    d = incision(q, vec2(0.32, 0.96), vec2(-0.48, 0.1));
    d = min(d, incision(q, vec2(-0.48, 0.1), vec2(0.46, -0.1)));
    d = min(d, incision(q, vec2(0.46, -0.1), vec2(-0.34, -0.96)));
  }
  return d;
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= 0.065 * q.x;
  vec2 seed = vec2(p_seed, 3.4 * p_seed);
  float fleck = vnoise(q * 38.0 + seed);
  float chip = vnoise(q * 12.5 + seed);
  float rough = p_grain * (0.09 * (chip - 0.5) + 0.038 * (fleck - 0.5));
  vec2 b = abs(q) - vec2(0.915, p_depth);
  float face = max(max(b.x, b.y), (b.x + b.y + 0.145 + 0.06 * q.x * sign(q.y)) * 0.707) + rough;
  float rim = 0.052 + 0.054 * chip;
  float facet = smoothstep(-0.05, 0.07, q.y - q.x * 0.42 + 0.16 * (chip - 0.5));
  float bevel = smoothstep(-rim - 0.006, -rim + 0.006, face);
  if (p_layer < 0.5) {
    float strata = vnoise(vec2(5.0, 14.0) * q + seed);
    float stone = 0.36 + 0.24 * q.y + p_grain * (0.35 * (strata - 0.5) + 0.3 * (fleck - 0.5));
    vec3 mineral = mix(c0, c2, 0.32 + 0.39 * strata);
    vec3 rgb = mix(c1, mineral, 0.24 + 0.79 * stone) * (0.83 + 0.21 * strata);
    vec3 cutFace = mix(c1 * 0.56, c2, facet);
    rgb = mix(rgb, cutFace * (0.65 + 0.44 * chip), bevel);
    vec2 v = vec2(abs(q.x + 0.06), q.y * sign(q.x));
    float seam = abs(v.x - 0.46 - 0.33 * abs(v.y - 0.34) - rough);
    rgb *= 1.0 - 0.55 * fillw(seam - 0.009, 0.02) * smoothstep(0.17, 0.28, v.y);
    return vec4(inked(rgb, face), fillw(face, 0.14));
  }
  float roll = q.y / p_depth;
  float wave = 0.54 * sin(5.6 * roll + p_seed) + 0.28 * sin(11.0 * roll + p_seed) - 0.65 * roll;
  float edge = q.x - p_front - p_reach * wave + rough * 0.62;
  if (p_layer < 1.5) {
    float border = max(face, edge);
    vec3 shade = mix(c0, c1, 0.37 + 0.23 * chip);
    shade = mix(shade, c2, 0.24 + 0.46 * smoothstep(-0.23, 0.0, edge));
    shade *= (0.39 + 0.11 * chip) * mix(1.0, 0.51 + 0.89 * facet, bevel);
    return vec4(shade, fillw(border, 0.24));
  }
  float space = 1.54 / p_count;
  float i = floor(q.x / space + 0.5 * p_count);
  float x = (i + 0.5 - 0.5 * p_count) * space;
  float height = min(p_depth * 0.54, space * 0.89);
  vec2 local = vec2((q.x - x) / (space * 0.44), q.y / height);
  float line = carving(local, i) * min(space * 0.44, height);
  float cut = p_cut * min(1.0, 0.4 * space / height + 0.28);
  float limit = max(abs(q.x) - 0.77, abs(q.y) - 0.75 * p_depth);
  if (p_layer < 2.5) {
    float groove = max(limit, line - cut * 1.45);
    return vec4(mix(c1 * 0.18, c0 * 0.58, smoothstep(cut, cut * 1.45, line)), fillw(groove, 0.035));
  }
  float lit = smoothstep(-0.06, 0.11, -edge);
  float d = max(limit, line - max(cut, PIXEL * 0.46) * lit);
  float flare = 1.0 - smoothstep(0.0, 0.33, abs(edge + 0.095));
  vec3 color = mix(c0, c1, 0.35 + 0.35 * sin(i * 2.1));
  // A light backdrop can give the core a dark tone, but these cuts sit inside the umbra.
  float hot = smoothstep(0.27, 0.74, max(c2.r, max(c2.g, c2.b)));
  color = mix(color * (1.5 - 0.5 * hot), c2, hot * (0.28 + 0.69 * flare));
  float aura = EDGE > 0.2 ? halo(max(d, 0.0), 0.075) * 0.48 : 0.0;
  return vec4(color, lit * max(fillw(d, 0.022), aura) * (1.0 - smoothstep(0.0, 0.04, limit)));
}`,
});
