import { defineShape } from '../core/define.ts';

/** Two sawn boards seen from above the near edge. The same shear locates the dust contacts. */
export const sawnBoards = defineShape({
  name: 'sawn-boards',
  about: 'A pair of timber boards with a bevel, flowing fibres and an eye knot in each plank.',
  params: { cut: 0.5, figure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y - 0.17 * uv.x;
  float z = clamp(y, -0.54, 0.72);
  float x = uv.x - 0.12 * z;
  float side = abs(x) - (0.851 - 0.047 * z);
  float d = max(side, abs(y + 0.025) - 0.745);
  float row = step(0.09, y);
  float v = (y - 0.09) / 0.63 - row + 0.5;
  float k = mix(-0.47, 0.36, row) + (p_cut - 0.5) * 0.34;
  vec2 q = vec2((x - k) * 3.5, (v + 0.055 - 0.11 * row) * 2.2);
  float r = length(q);
  float bend = 0.63 * q.y * exp(-1.5 * r * r);
  float wave = 0.065 * sin(x * 6.1 + row * 3.8 + p_cut * 4.0) + 0.016 * sin(x * 13.1 + v * 6.0);
  float line = (v - bend + wave) * p_figure;
  float early = sin(line * 18.0 + sin(line * 7.1 + x * 2.1));
  float fine = sin(line * 49.0 + x * 3.7);
  float rings = sin(r * 21.0 + wave * 12.0);
  float fibre = mix(early * 0.8 + fine * 0.2, rings, 1.0 - smoothstep(0.29, 0.73, r));
  float shade = 0.59 + 0.13 * row - 0.16 * fibre - 0.31 * smoothstep(0.49, 0.85, fibre);
  vec3 wood = mix(c1 * 0.55, c0, shade);
  wood = mix(wood, c2, 0.14 + 0.34 * smoothstep(0.12, 0.93, -fibre));
  wood = mix(wood, c1 * 0.52, 1.0 - smoothstep(0.12, 0.2, r));
  float groove = abs(y - 0.09);
  wood = mix(wood, c1 * 0.44, fillw(groove - 0.022, 0.02));
  if (y < -0.54) {
    float bark = sin(83.0 * y + 2.2 * sin(x * 4.3) + 1.3 * sin(x * 12.0));
    wood = mix(c1, c0, 0.23 + 0.11 * bark) * 0.66;
  }
  float lip = min(abs(y + 0.523), abs(y - 0.132));
  vec3 bevel = mix(c0, c2, PIXEL > 0.0 ? 0.22 : 0.62);
  wood = mix(wood, bevel, fillw(lip - max(0.016, 0.5 * PIXEL), 0.02));
  return vec4(inked(wood, d), fillw(d, 0.1));
}`,
});
