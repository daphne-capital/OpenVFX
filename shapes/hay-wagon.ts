import { defineShape } from '../core/define.ts';

export const harvestWagon = defineShape({
  name: 'harvest-wagon',
  about: 'A slatted wagon bed with flared stakes, a hitch and two open spoke wheels.',
  params: { wheel: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.12, 0.493);
  float x = abs(q.x);
  float board = max(x - 0.835, abs(q.y - 0.116) - 0.096);
  float stake = max(abs(x - 0.797 - 0.15 * q.y) - 0.034, abs(q.y - 0.18) - 0.168);
  float tongue = max(abs(q.x - 0.84) - 0.13, abs(q.y + 0.033 - 0.35 * (q.x - 0.84)) - 0.024);
  float hitch = abs(length(q - vec2(0.949, 0.007)) - 0.032) - 0.013;
  float chassis = max(x - 0.731, abs(q.y + 0.004) - 0.04);
  float bed = min(min(board, stake), min(chassis, min(tongue, hitch)));
  float seam = fillw(abs(q.y - 0.12) - 0.009, 0.06);
  float lip = fillw(abs(q.y - 0.193) - 0.012, 0.04);
  float peg = length(vec2(x - 0.587, q.y - 0.158)) - 0.018;
  vec3 wood = mix(c0, c1, 0.21 + 0.35 * step(0.12, q.y));
  wood = mix(wood, c0 * 0.42, max(seam, step(q.y, 0.025)));
  wood = mix(wood, c2, max(lip, fillw(peg, 0.04)));
  wood = mix(wood, c1, fillw(stake, 0.08));
  vec2 v = vec2(x - 0.518, q.y + 0.114);
  float r = length(v);
  float rim = abs(r - p_wheel * 0.85) - p_wheel * 0.15;
  float spokes = min(min(abs(v.x), abs(v.y)), abs(abs(v.x) - abs(v.y)) * 0.7071);
  float spoke = max(spokes - p_wheel * 0.104, r - p_wheel * 0.81);
  float wheel = min(rim, min(spoke, r - p_wheel * 0.29));
  vec3 paint = mix(c0, c1, 0.24 + 0.6 * fillw(abs(r - p_wheel * 0.85) - p_wheel * 0.085, 0.05));
  paint = mix(paint, c2, fillw(r - p_wheel * 0.20, 0.055));
  float d = min(wheel, bed);
  vec3 col = mix(wood, paint, fillw(wheel, 0.07));
  return vec4(inked(col, d * 3.4), fillw(d, 0.08));
}`,
});

export const tiedHay = defineShape({
  name: 'tied-hay',
  about: 'Pressed hay with cut ends, broken straw grain, two recessed ties and a bright upper bevel.',
  params: { tie: 0.07, grain: 0.05, shine: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.48;
  float row = floor((q.y + 1.0) * 11.0);
  float tuft = hash21(vec2(row, SEED * 19.0 + step(0.0, q.x)));
  float fibres = q.y + 0.027 * sin(6.0 * q.x + SEED * 9.0) + 0.019 * q.x;
  vec2 cell = vec2(q.x * 3.0 + tuft * 6.0, fibres * 9.0);
  float grain = hash21(floor(cell) + vec2(3.0, SEED * 10.0));
  float thread = fillw(abs(fract(cell.y) - 0.5) - 0.15, 0.04) * step(0.32, grain);
  float rope = abs(abs(q.x + 0.023 * q.y) - 0.48);
  vec2 b = abs(q) - vec2(0.744 + p_grain * (tuft - 0.5), 0.655);
  b.y += 0.047 * (1.0 - smoothstep(p_tie, p_tie + 0.085, rope));
  float d = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.145;
  float top = smoothstep(0.41, 0.48, fibres);
  float end = smoothstep(0.63, 0.70, q.x - 0.07 * q.y);
  vec3 straw = mix(c0, c2, top * 0.46 + thread * 0.28);
  straw *= 0.94 + 0.12 * grain - 0.22 * end - 0.27 * (1.0 - smoothstep(-0.69, -0.44, fibres));
  vec3 cord = mix(c1 * 0.52, c1, smoothstep(0.0, 0.45, q.y));
  cord = mix(cord, c2, 0.44 * fillw(abs(rope - p_tie * 0.64) - 0.009, 0.025));
  vec3 col = mix(straw, cord, fillw(rope - p_tie, 0.1));
  col = mix(col, c2, p_shine * 0.58 * smoothstep(-0.18, 0.0, d));
  float aura = p_shine * p_shine * halo(max(d, 0.0), 0.48);
  col = mix(col, c0, smoothstep(0.0, 0.08, d));
  return vec4(inked(col, d), max(fillw(d, 0.24), aura * EDGE));
}`,
});
