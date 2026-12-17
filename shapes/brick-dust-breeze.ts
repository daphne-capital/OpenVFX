import { defineShape } from '../core/define.ts';

/** Two staggered courses with worn corners and a sunlit lip. */
export const brickLedge = defineShape({
  name: 'brick-ledge',
  about: 'Rough brick faces in running bond, with a bevel along the sill.',
  params: { open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = (uv + vec2(1.0)) * vec2(1.5, 1.0);
  grid.x += 0.5 * (1.0 - floor(grid.y));
  vec2 cell = floor(grid);
  vec2 st = fract(grid) - 0.5;
  float wear = vnoise(uv * vec2(39.0, 12.0) + PLAY);
  vec2 q = abs(st) - vec2(0.416, 0.39);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.056 + 0.045 * (wear - 0.5);
  d = max(d, abs(uv.x) - 0.969);
  float order = 0.14 * cell.x + 0.12 * (1.0 - cell.y);
  float reveal = smoothstep(order, order + 0.46, p_open);
  d += (1.0 - reveal) * 0.58;
  float tint = 0.18 + 0.45 * hash21(cell + PLAY) + 0.15 * wear;
  vec3 brick = mix(c1, c0, tint);
  brick = mix(brick, c1, 0.75 * step(st.y, -0.29));
  brick = mix(brick, c2, 0.84 * step(0.31, st.y));
  brick = mix(brick, c1, 0.6 * step(0.76, wear));
  return vec4(inked(brick, d), fillw(d, 0.21));
}`,
});
