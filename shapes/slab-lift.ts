import { defineShape } from '../core/define.ts';

/** A broken flagstone. The cap recedes up and right from a chipped lip. */
export const flagstone = defineShape({
  name: 'lifted-flagstone',
  about: 'Rough stone plate with a cleft cap, stratified sides and a fractured front edge.',
  params: { grain: 0, grey: 1, cut: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float g = p_grain;
  float grit = vnoise(uv * vec2(16.0, 9.0) + g);
  float strata = vnoise(uv * vec2(3.0, 8.0) + g);
  float lip = 0.06 - uv.x * 0.11 + (grit - 0.5) * 0.052 * p_cut;
  float recede = max(uv.y - lip, 0.0);
  vec2 q = vec2(uv.x + 0.09 - recede * 0.31, uv.y + uv.x * 0.11);
  float corner = abs(q.x) + 0.45 * abs(q.y) - 1.02;
  float d = max(max(abs(q.x) - 0.79, abs(q.y) - 0.74), corner);
  float chip = max(0.0, 0.095 - abs(q.x + 0.36 + g * 0.03));
  d += p_cut * (0.07 * (strata - 0.45) + chip);

  // A stepped fracture continues down the front, changing direction at the lip.
  float seam = q.x - 0.16 - 0.27 * sin(g) + recede * 0.47;
  seam += abs(fract(q.y * 1.75 + g) - 0.5) * 0.26;
  float vein = min(abs(seam), abs(seam + (q.y - 0.32) * 0.95) + max(0.0, 0.32 - q.y));
  float split = (1.0 - smoothstep(0.007, 0.034, vein)) * smoothstep(-0.63, -0.06, q.y);
  float cap = smoothstep(-0.015, 0.015, uv.y - lip);
  float side = smoothstep(0.55, 0.575, q.x + 0.055 * strata);
  float ledge = step(0.53, strata) * 0.13 + step(0.72, grit) * 0.12;
  vec3 front = mix(c1, c0, 0.31 + ledge + q.y * 0.28);
  vec3 stone = mix(front, c2, cap);
  stone *= (0.66 + 0.25 * strata + ledge) * (1.0 - side * (1.0 - cap) * 0.48);
  stone += c2 * (1.0 - smoothstep(0.0, 0.057, abs(uv.y - lip))) * 0.37;
  stone *= 1.0 - 0.75 * split;
  float value = (stone.r + stone.g + stone.b) / 3.0;
  stone = mix(stone, vec3(value), p_grey);
  return vec4(inked(stone, d), fillw(d, 0.23));
}`,
});
