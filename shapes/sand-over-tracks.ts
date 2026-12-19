import { defineShape } from '../core/define.ts';

// The rut and the slip face read the same front, even when a game hides the deposited sand.
export const trackDrift = defineShape({
  name: 'track-drift',
  about: 'Paired tread impressions cut off by the scalloped lip of a wind-blown sand sheet.',
  params: { bed: 0, phase: 0, front: -1, gap: 0.3, tire: 0.14, lugs: 10, curl: 0.12, ripples: 6, clear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float grit = vnoise(uv * 39.0 + p_phase);
  float wav = sin(y * 8.0 + p_phase) + 0.46 * sin(y * 19.0 - p_phase);
  float lip = p_front + p_curl * wav + 0.18 * y + 0.05 * (grit - 0.5);
  float across = x - lip;
  float endCut = -1.18 + 2.36 * p_clear - x + 0.11 * wav;
  if (p_bed < 0.5) {
    float lane = x - 0.19 * y - 0.075 * sin(y * 2.8 + p_phase * 0.3);
    float local = abs(lane) - p_gap;
    float side = abs(local) / p_tire;
    float tread = y * p_lugs * 0.59 - side * 0.39 + step(0.0, lane) * 0.23;
    float slot = abs(fract(tread) - 0.5);
    float edge = abs(local) - p_tire + 0.014 * (grit - 0.5);
    float cap = abs(y) - 0.81 + 0.055 * side * side + 0.03 * sin(31.0 * x);
    float d = max(max(edge, cap), -across - 0.025);
    float grooves = smoothstep(0.18, 0.26, slot);
    float ridge = smoothstep(0.71, 0.83, side);
    float split = 1.0 - smoothstep(0.04, 0.12, side);
    vec3 pressed = mix(c0 * 0.44, c1, 0.76 * grooves * (1.0 - split));
    vec3 bank = mix(c0, c2, 0.35 + 0.55 * step(0.0, local * sign(lane)));
    vec3 clay = mix(pressed, bank, ridge) * (0.82 + grit * 0.31);
    return vec4(inked(clay, d * 3.0), fillw(d, 0.09));
  }
  float rough = vnoise(uv * vec2(5.0, 8.0) + p_phase);
  vec2 rim = vec2((x - 0.13 * y - 0.052 * wav) / 0.78, y / 0.94);
  float bankEdge = length(rim) - 0.96 + 0.22 * (rough - 0.5) + 0.09 * (grit - 0.5);
  float d = max(max(bankEdge, across), endCut);
  float roll = x - 0.041 * wav - 0.19 * y + 0.14 * rough + 0.06 * sin(6.0 * x + y * 5.0);
  float ripple = fract(roll * p_ripples + p_phase);
  float lee = smoothstep(0.52, 0.93, ripple) * (1.0 - smoothstep(0.93, 1.0, ripple));
  float crest = 1.0 - smoothstep(0.0, 0.29, ripple);
  float grains = hash21(floor(uv * 82.0) + p_phase);
  vec3 sand = mix(c0, c1, 0.13 + 0.34 * lee + 0.09 * rough);
  sand = mix(sand, c2, 0.25 * crest + 0.36 * step(0.92, grains));
  sand *= 0.89 + 0.15 * grit + 0.08 * grains;
  sand = mix(sand, c1 * 0.62, 0.82 * smoothstep(-0.056, -0.012, across));
  sand = mix(sand, c2, 0.86 * (1.0 - smoothstep(0.007, 0.041, abs(across + 0.074))));
  return vec4(inked(sand, d * 2.6), fillw(d, 0.12));
}`,
});
