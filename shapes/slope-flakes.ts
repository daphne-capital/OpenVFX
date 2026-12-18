import { defineShape } from '../core/index.ts';

// A bedding plane, with chipped corners and a second, thinner mineral seam.
export const shalePlate = defineShape({
  name: 'shale-plate',
  about: 'Split stone with an uneven lip, a bevel and a broken vein along the grain.',
  params: { cut: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float crest = 0.68 - abs(x + 0.32) * 0.15 + min(0.0, abs(x - p_cut) - 0.13);
    float foot = -0.74 + 0.18 * abs(x - p_cut);
    float d = max(y - crest, foot - y);
    d = max(d, max(-x - 0.83 - 0.15 * y, x - 0.85 + 0.14 * y));
    d = max(d, abs(x + 0.09 * y) + 0.27 * abs(y) - 0.96);
    float shelf = 0.11 + 0.24 * abs(x - p_cut) - 0.18 * x;
    vec3 rock = mix(c1, c0, smoothstep(-0.035, 0.035, y + shelf));
    rock = mix(rock, c2, smoothstep(crest - 0.32, crest - 0.28, y + 0.09 * x));
    float vein = abs(y + 0.34 - abs(x + p_cut) * 0.15);
    rock = mix(rock, c0, 0.65 * stroke(vein, 0.085) * smoothstep(-0.4, 0.2, x));
    return vec4(inked(rock, d), fill(d));
  }`,
});
