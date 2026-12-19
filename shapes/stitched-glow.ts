import { defineShape } from '../core/define.ts';

export const stitchedLinen = defineShape({
  name: 'stitched-linen',
  about: 'A pinked linen patch with alternating over-under strands and an inset running stitch.',
  params: { aspect: 2, weave: 20, hem: 0, seed: 0, shine: 0, count: 12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_aspect, 1.0);
  vec2 edge = vec2(p_aspect - 0.075, 0.9) - abs(q);
  float rim = min(edge.x, edge.y);
  float along = edge.x < edge.y ? q.y : q.x;
  float tooth = abs(fract(along * 9.0) - 0.5);
  float cut = 0.052 * tooth - rim;
  if (p_hem > 0.5) {
    float pitch = 1.0 / p_count;
    float stepAlong = (fract(along / pitch + 0.5) - 0.5) * pitch;
    vec2 cord = vec2(max(0.0, abs(stepAlong) - pitch * 0.24), rim - 0.126);
    float d = length(cord) - max(0.022, PIXEL * 0.52);
    float shine = smoothstep(0.0, 0.028, 0.018 - abs(cord.y - 0.006));
    return vec4(mix(c0, c1, shine * 0.7), fillw(d, 0.04));
  }
  vec2 loom = (q + vec2(p_seed, 0.0)) * p_weave;
  vec2 yarn = abs(fract(loom) - 0.5);
  float odd = mod(floor(loom.x) + floor(loom.y), 2.0);
  float over = mix(yarn.x, yarn.y, odd);
  float grain = 1.0 - smoothstep(0.08, 0.48, over);
  float fold = 0.5 + 0.5 * sin(q.x * 5.4 + p_seed + 0.9 * q.y);
  float seam = 1.0 - smoothstep(0.02, 0.065, abs(rim - 0.126));
  vec3 cloth = mix(c0, c1, 0.08 + 0.11 * grain + 0.07 * fold);
  // The accent yarn runs across the full patch, resurfacing at each overpass.
  float weft = (0.13 + 0.49 * odd * grain) * smoothstep(0.07, 0.34, rim);
  cloth = mix(cloth, c2, weft);
  cloth *= (0.35 + 0.22 * grain + 0.09 * fold + 0.05 * p_shine) * (1.0 - 0.38 * seam);
  float binding = 1.0 - smoothstep(0.16, 0.19, rim);
  float welt = 1.0 - smoothstep(0.05, 0.09, rim);
  vec3 braid = mix(c0, c2, welt) * (0.73 + 0.25 * grain);
  cloth = mix(cloth, braid, binding);
  return vec4(inked(cloth, cut * 2.4), fillw(cut, 0.07));
}`,
});

export const stitchedLetter = defineShape({
  name: 'stitched-letter',
  about: 'A seven-row sampler of crossed threads with a brighter strand on top and a travelling sheen.',
  params: { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0, thread: 0.16, reach: 0.33, shine: 0, aura: 0, seed: 0 },
  glsl: `float sewnCell(vec2 cell) {
  float y = cell.y;
  float row = y > 2.5 ? p_a : y > 1.5 ? p_b : y > 0.5 ? p_c : y > -0.5 ? p_d : y > -1.5 ? p_e : y > -2.5 ? p_f : p_g;
  float bit = mod(floor(row / exp2(2.0 - cell.x)), 2.0);
  return bit * step(abs(cell.x), 2.0) * step(abs(y), 3.0);
}
vec4 shape(vec2 uv) {
  vec2 grid = uv * vec2(3.0, 4.0);
  vec2 cell = floor(grid + 0.5);
  float mask = sewnCell(cell);
  vec2 local = grid - cell;
  float tug = hash21(cell + vec2(p_seed, 6.0)) - 0.5;
  vec2 tilt = vec2(local.x + local.y, local.x - local.y) * 0.707107;
  float radius = max(p_thread, PIXEL * 1.65);
  float len = p_reach + tug * 0.056;
  float top = length(vec2(max(0.0, abs(tilt.x) - len), tilt.y)) - radius;
  float under = length(vec2(max(0.0, abs(tilt.y) - len), tilt.x)) - radius;
  float dist = min(top, under);
  if (p_aura > 0.5) {
    vec2 base = floor(grid);
    vec2 t = smoothstep(vec2(0.0), vec2(1.0), fract(grid));
    float low = mix(sewnCell(base), sewnCell(base + vec2(1.0, 0.0)), t.x);
    float high = mix(sewnCell(base + vec2(0.0, 1.0)), sewnCell(base + vec2(1.0)), t.x);
    float pool = mix(low, high, t.y);
    float lit = EDGE < 0.2 ? step(0.54, pool) : pool * (0.56 + 0.4 * p_shine);
    return vec4(mix(c0, c1, p_shine) * (0.54 + p_shine * 0.26), lit);
  }
  float upper = 1.0 - smoothstep(-0.035, 0.035, top);
  float filament = mix(tilt.x, tilt.y, upper) / radius;
  float ridge = 1.0 - smoothstep(0.05, 0.85, abs(filament - 0.19));
  vec3 yarn = mix(c1, c0, 0.18 + 0.65 * upper);
  yarn = mix(yarn, c2, (0.26 + p_shine * 0.59) * ridge + 0.1 * p_shine);
  yarn *= 1.14 + 0.15 * upper + 0.12 * tug + 0.24 * p_shine;
  return vec4(yarn, mask * fillw(dist * 0.25, 0.055));
}`,
});
