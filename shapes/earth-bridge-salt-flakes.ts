import { defineShape } from '../core/define.ts';

export const saltSpan = defineShape({
  name: 'salt-span',
  about: 'A single stone arch with radial joints, a coping course and an open parapet.',
  params: { rise: 0.72, reveal: 1 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord * 1.12;
  float x = abs(uv.x);
  float y = uv.y;
  vec2 arch = vec2(uv.x / 0.76, max(0.0, y + p_rise) / p_rise);
  float inner = (length(arch) - 1.0) * p_rise;
  float stone = max(max(-inner, x - 0.94), max(y - 0.43, -0.91 - y));
  float deck = max(x - 0.98, abs(y - 0.46) - 0.058);
  float rail = max(x - 0.95, abs(y - 0.79) - 0.031);
  float postX = abs(fract(uv.x * 6.5 + 0.5) - 0.5) / 6.5;
  float posts = max(max(postX - 0.019, x - 0.94), abs(y - 0.64) - 0.15);
  float d = min(min(deck, stone), min(rail, posts));
  float grit = vnoise(uv * vec2(34.0, 17.0) + PLAY * 9.0);
  // Withdraw the masonry one course at a time, leaving open space under the rail.
  float course = hash21(floor(uv * vec2(5.5, 6.0)) + PLAY);
  float erosion = 0.43 * x + 0.50 * abs(y - 0.12) + 0.12 * course + 0.11 * grit;
  d = max(d, erosion - p_reveal);
  float ring = 1.0 - smoothstep(0.20, 0.215, inner);
  float angle = atan(arch.x, max(0.001, arch.y));
  float voussoir = fract(5.41 * angle + 0.5);
  vec2 block = vec2(uv.x * 4.4, y * 6.0);
  block.x += 0.5 * mod(floor(block.y), 2.0);
  vec2 edge = abs(fract(block) - 0.5);
  float seams = mix(step(0.46, max(edge.x, edge.y)), step(0.93, voussoir), ring);
  float rim = step(0.16, inner) * ring;
  vec3 face = mix(c0, c1, 0.12 + 0.21 * grit + 0.24 * ring);
  face = mix(face, c2, rim * 0.65);
  face *= 0.57 + 0.19 * grit - 0.26 * seams;
  if (y > 0.4) face = mix(c0, c1, 0.25 + 0.54 * step(0.48, y));
  if (y > 0.53) face = mix(c0, c2, 0.42 + 0.34 * step(0.79, y));
  return vec4(inked(face, d * 3.8), fillw(d, 0.09));
}`,
});

export const saltScale = defineShape({
  name: 'salt-scale',
  about: 'An uneven ledge of salt split into faceted plates that lift and shed from below.',
  params: { split: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Keep the full rough edge and its antialiasing inside the padded quad.
  vec2 p = uv * 1.35;
  float seed = SEED * 12.0;
  float grain = vnoise(p * 12.0 + seed);
  float lumps = vnoise(vec2(p.x * 3.8, seed));
  float bottom = -0.37 - 0.42 * lumps + 1.88 * p_split;
  float top = 0.49 + 0.26 * vnoise(vec2(p.x * 2.7, seed + 2.0));
  float boundary = max(abs(p.x) + abs(p.y) * 0.24 - 0.94, max(bottom - p.y, p.y - top));
  float cleft = abs(fract(p.x * 1.76 + 0.28 * abs(p.y - 0.19) + seed) - 0.5);
  float d = max(boundary + 0.19 * (grain - 0.5), 0.008 + p_split * 0.14 - cleft);
  float facets = step(0.54, grain) * 0.16 + 0.28 * step(0.36, cleft);
  vec3 salt = mix(c0, c1, facets);
  salt = mix(salt, c2, 0.72 * (1.0 - smoothstep(0.05, 0.29, p.y - bottom)));
  return vec4(inked(salt, d * 1.7), fillw(d, 0.16));
}`,
});
