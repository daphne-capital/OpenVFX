import { defineShape } from '../core/define.ts';

// The two diagonal axes turn the diamond quilt into a square grid. The same
// cell index drives all three passes, so an empty setting stays in register.
export const diamondQuilt = defineShape({
  name: 'diamond-quilt',
  about: 'A field of cut lozenges which lose their light along a folded path.',
  params: {
    cells: 3, pitch: 0.3, fillRatio: 0.9, bevel: 0.12, jewel: 0.36, phase: 0,
    softness: 0.12, layer: 0, leaving: 0, noise: 0, reverse: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
    vec2 grid = vec2(uv.x - uv.y, -uv.x - uv.y) * (0.5 / p_pitch) + p_cells * 0.5;
    vec2 cell = clamp(floor(grid), vec2(0.0), vec2(p_cells - 1.0));
    vec2 local = grid - cell - 0.5;
    vec2 q = vec2(local.x - local.y, -local.x - local.y);
    float rankX = mix(cell.x, p_cells - 1.0 - cell.x, mod(cell.y, 2.0));
    float rank = (cell.y * p_cells + rankX) / (p_cells * p_cells - 1.0);
    rank = mix(rank, 1.0 - rank, p_reverse);
    float power = 1.0 - smoothstep(rank, rank + p_softness, p_phase);
    float rnd = hash21(cell + vec2(13.0, 7.0) * p_noise);
    float taxicab = abs(q.x) + abs(q.y);
    float metric = 0.7071 * p_pitch;
    float rim = p_fillRatio * (1.0 - p_leaving);
    if (rim <= 0.001) return vec4(c0, 0.0);
    float band = p_bevel * (0.62 + 0.38 * power) * (1.0 - p_leaving);
    float radius = rim - band;
    if (p_layer < 0.5) {
      float edge = (abs(taxicab - (rim - 0.5 * band)) - 0.5 * band) * metric;
      vec3 enamel = mix(c0 * 0.46, mix(c1, c2, step(0.0, q.y)), power);
      return vec4(enamel, fillw(edge, p_pitch));
    }
    if (p_layer < 1.5) {
      float side = step(abs(q.x), abs(q.y));
      vec3 facet = mix(mix(c1, c0, step(0.0, q.x)), mix(c0, c2, step(0.0, q.y)), side);
      vec3 unlit = mix(c1, facet, 0.23) * (0.21 + 0.14 * side);
      vec3 paint = mix(unlit, facet * (0.87 + 0.13 * rnd), power);
      float edge = (taxicab - radius * (0.96 + 0.04 * power)) * metric;
      return vec4(inked(paint, edge / p_pitch), fillw(edge, p_pitch));
    }
    float heart = radius * p_jewel * (0.82 + 0.36 * rnd) * power;
    float edge = (taxicab - heart) * metric;
    float shine = fillw(edge, p_pitch * 0.45);
    if (EDGE > 0.2) shine = max(shine, 0.46 * halo(max(edge, 0.0), p_pitch * 0.17));
    return vec4(mix(c0, c1, step(0.0, q.y) * 0.32), shine * power);
  }`,
});
