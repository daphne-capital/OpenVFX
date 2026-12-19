import { defineShape } from '../core/define.ts';

// Project the two ends of a short hollow cylinder. The opening is the intersection
// of the end holes; the near lip hides the far wall as the inclination changes.
export const orbitalAlloy = defineShape({
  name: 'orbital-alloy',
  about: 'A tilted machined ring with a recessed inner wall, rotating plates and polished edges.',
  params: { depth: 0.55, gauge: 0.2, phase: 0, panels: 12, face: 0, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.36 * p_gauge * sqrt(1.0 - p_depth * p_depth);
  vec2 top = vec2(uv.x, (uv.y - h) / p_depth);
  vec2 base = vec2(uv.x, (uv.y + h) / p_depth);
  float r = length(top);
  float inner = 0.86 - p_gauge;
  float angle = atan(top.y, top.x + 0.00001);
  float turn = (angle / 6.2831853 - p_phase) * p_panels;
  float seam = abs(fract(turn + 0.5) - 0.5);
  float joint = 1.0 - smoothstep(0.012, 0.028, seam);
  float sweep = angle + 0.38 * sin(p_phase * 6.2831853);
  float key = 0.5 + 0.5 * cos(2.0 * sweep + 1.2);
  float shine = pow(key, 18.0) * p_shine;
  float d = max(r - 0.86, inner - r);
  float across = (r - inner) / p_gauge;
  float edge = min(across, 1.0 - across);
  vec3 metal = mix(c1, c0, 0.18 + 0.65 * key);
  metal *= 0.64 + 0.22 * cos(6.2831853 * across) + 0.14 * cos(6.2831853 * turn);
  metal = mix(metal, c2, clamp(shine + 0.25 * key, 0.0, 1.0));
  metal = mix(metal, c2, (1.0 - smoothstep(0.04, 0.13, edge)) * (0.35 + 0.65 * key));
  metal *= 1.0 - 0.76 * joint;
  float groove = 1.0 - smoothstep(0.045, 0.085, abs(across - 0.29));
  metal = mix(metal, c1 * (0.8 - joint * 0.6), groove);
  if (p_face < 0.5) {
    float shell = length(vec2(uv.x, max(abs(uv.y) - h, 0.0) / p_depth));
    d = max(shell - 0.86, inner - max(r, length(base)));
    float wall = mix(0.86, inner, step(0.0, uv.y));
    float x = clamp(uv.x / wall, -1.0, 1.0);
    float wallY = sign(uv.y) * p_depth * sqrt(max(0.0, wall * wall - uv.x * uv.x));
    float level = (uv.y - wallY) / max(h, 0.001);
    float reflection = 0.5 + 0.5 * cos(8.0 * x + 1.4 + sin(p_phase * 6.2831853));
    float cell = abs(fract((atan(wallY / p_depth, uv.x + 0.00001) / 6.2831853 - p_phase) * p_panels + 0.5) - 0.5);
    metal = mix(c1, c0, reflection * 0.8) * (0.21 + 0.31 * reflection);
    metal = mix(metal, c2, 0.58 * pow(reflection, 10.0) * p_shine);
    metal *= 0.4 + 0.6 * smoothstep(0.015, 0.04, cell);
    float slot = (1.0 - smoothstep(0.12, 0.23, abs(level + 0.1))) * smoothstep(0.13, 0.2, cell);
    metal = mix(metal, c2, slot);
  }
  return vec4(inked(metal, d * 3.5), fillw(d * p_depth, 0.15));
}`,
});

export const orbitalStars = defineShape({
  name: 'orbital-stars',
  about: 'A field of distant four-point stars, one per occupied cell.',
  params: { count: 15, twinkle: 1, phase: 0, span: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = (uv + 1.0) * 4.5;
  vec2 cell = floor(grid);
  float order = mod((cell.x + cell.y * 9.0) * 31.0 + floor(PLAY * 81.0), 81.0);
  vec2 seed = cell + PLAY * 12.0;
  vec2 offset = vec2(hash21(seed), hash21(seed + 4.3)) - 0.5;
  vec2 q = abs(fract(grid) - 0.5 - offset * 0.42);
  float variation = hash21(seed + 8.5);
  float size = (0.13 + 0.15 * variation) * (0.8 + 0.2 * p_twinkle * sin(p_phase + variation * 6.2831853));
  float d = length(q) + 32.0 * q.x * q.y - size * p_span;
  float coverage = fillw(d / 4.5, 0.045) * (1.0 - step(p_count, order));
  return vec4(mix(c0, c1, variation), coverage);
}`,
});
