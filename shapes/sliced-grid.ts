import { defineShape } from '../core/define.ts';

export const slicedGrid = defineShape({
  name: 'sliced-grid',
  about: 'A square lattice with small junctions and two lips that peel away behind a passing edge.',
  params: { cells: 6, gauge: 0.02, front: 1, slope: 0.6, gap: 0.12, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.66;
  float cut = q.y - p_slope * q.x;
  float travel = p_front - q.x;
  float lift = p_gap * smoothstep(0.0, 0.82, travel);
  q.y -= sign(cut) * lift;
  float lip = abs(cut) - lift;
  float side = max(abs(q.x), abs(q.y));
  float pitch = 2.0 / p_cells;
  vec2 line = abs(fract((q + 1.0) / pitch + 0.5) - 0.5) * pitch;
  float w = max(p_gauge, 0.78 * PIXEL);
  float node = line.x + line.y - min(2.45 * w, 0.28 * pitch);
  float wire = min(line.x, line.y) - w;
  float frame = abs(side - 1.0) - 1.5 * w;
  float rail = lip - 2.1 * w + 0.35 * (1.0 - smoothstep(0.0, 0.36, travel));
  float d = min(min(wire, node), min(frame, rail));
  d = max(d, max(-lip, side - 1.0 - 1.5 * w));
  d = max(d, side - p_reveal);
  vec3 col = mix(c0, c1, 1.0 - smoothstep(0.0, 0.065, abs(side - 1.0)));
  col = mix(col, c2, max(1.0 - smoothstep(0.0, w, node + 1.25 * w),
                          1.0 - smoothstep(0.0, w, rail + 0.4 * w)));
  float a = max(fillw(d * 0.66, 0.044), EDGE * 0.35 * halo(max(0.0, d), w * 3.5));
  return vec4(col, a);
}`,
});
