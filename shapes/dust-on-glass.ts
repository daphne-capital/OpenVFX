import { defineShape } from '../core/define.ts';

/** A sheet of unmoving grains. Only the incident light travels across the glass. */
export const dustOnGlass = defineShape({
  name: 'dust-on-glass',
  about: 'Dust and short lint fibres picked out by a moving band of light.',
  params: { cells: 15, grain: 1, front: 0, beam: 0.42, phase: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = vec2(p_cells, p_cells * SIZE.y / SIZE.x);
  vec2 index = floor(uv * grid);
  vec2 key = index + vec2(p_phase, 0.35 * p_phase);
  vec2 centre = vec2(0.25) + 0.5 * vec2(hash21(key), hash21(key + 4.23));
  vec2 point = (index + centre) / grid;
  float seed = hash21(key + 13.47);
  float fibre = step(0.89, seed);
  vec2 q = rot2(hash21(key + 7.6) * 3.14) * ((uv - point) * grid);
  float scatter = abs(point.y) + max(0.0, abs(point.x) - 0.67);
  float pool = 1.0 - smoothstep(0.18, 1.02, scatter);
  float sweep = 1.0 - smoothstep(0.0, p_beam, abs(point.x - p_front + 0.12 * point.y));
  float clearBand = smoothstep(0.06, 0.32, abs(point.y));
  float light = p_power * pool * (0.35 + 0.92 * sweep) * (0.31 + 0.69 * clearBand);
  float radius = min(0.245, p_grain * (0.085 + 0.145 * seed * seed) * sqrt(light));
  if (EDGE < 0.2) {
    radius = min(0.24, radius * 1.45);
  }
  q.x = max(0.0, abs(q.x) - fibre * 0.11 * light);
  float d = (length(q) - radius * (1.0 - 0.56 * fibre)) / grid.x;
  float grain = fillw(d, 0.09 / grid.x) * smoothstep(0.01, 0.09, light);
  float mist = EDGE * 0.57 * light * halo(max(0.0, d), 0.21 / grid.x);
  vec3 tint = mix(c0, c1, smoothstep(0.2, 0.82, seed));
  vec3 colour = mix(tint, c2, sweep * pool);
  return vec4(colour, max(grain, mist));
}`,
});

/** The display's light reflected in the cover glass, stepped into bands on flat displays. */
export const reflectedType = defineShape({
  name: 'reflected-type',
  about: 'A shallow pool of light with a travelling highlight along its bevel.',
  params: { front: 0, beam: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.62, 0.28);
  q.x *= SIZE.x / SIZE.y;
  float d = length(max(q, vec2(0.0))) + min(0.0, max(q.x, q.y));
  float gleam = 1.0 - smoothstep(0.0, p_beam, abs(uv.x + 0.12 * uv.y - p_front));
  float rim = smoothstep(0.14, 0.44, d);
  float side = smoothstep(-0.58, 0.52, uv.y + uv.x * 0.36);
  vec3 tint = mix(c0, c1, side);
  tint = mix(tint, c2, 0.72 * gleam * rim);
  if (EDGE < 0.2) {
    tint = mix(c0, c1, step(0.15, uv.y + 0.19 * uv.x));
    tint = mix(tint, c2, step(0.62, gleam) * step(0.29, d));
    return vec4(tint, fill(d - 0.43));
  }
  return vec4(tint, halo(max(0.0, d + 0.09), 0.48) * (0.56 + 0.27 * gleam));
}`,
});
