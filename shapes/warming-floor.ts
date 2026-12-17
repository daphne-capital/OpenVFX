import { defineShape } from '../core/define.ts';

export const warmingFloor = defineShape({
  name: 'warming-floor',
  about: 'A lamp footprint broken by staggered joins and reflections along polished boards.',
  params: { layer: 0, heat: 0, boards: 6, sheen: 0.46, focus: 0.63, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  bool flatStyle = EDGE < 0.2;
  float r = length(uv);
  float q = flatStyle ? 1.0 : 0.82 + 0.18 * p_power;
  vec2 floorPoint = flatStyle ? uv * sqrt(p_power) : uv;
  float row = (floorPoint.y + floorPoint.y * floorPoint.y * 0.21) * p_boards * 0.5 + 0.42;
  float grain = hash21(vec2(floor(row), PLAY));
  float joint = abs(fract(floorPoint.x * (0.55 + 0.11 * floorPoint.y) + grain) - 0.5);
  float groove = min(min(fract(row), 1.0 - fract(row)) / (0.5 * p_boards), joint / 0.87);
  float surface = fillw(max(0.006, PIXEL * 0.23) * smoothstep(0.0, 0.28, p_power) - groove, 0.02);
  float cut = flatStyle ? surface : mix(0.61, 1.0, surface);
  float heat = smoothstep(0.0, 1.0, p_heat + 0.34 * r);
  float edge = p_focus * q - r;
  vec3 light = mix(c0, c1, heat);
  if (p_layer < 0.5) {
    float spill = flatStyle ? fill(r - 0.91 * q) : 1.0 - smoothstep(0.27, 0.98, r / q);
    return vec4(mix(c0, c2, 0.18 + heat * 0.82) * (flatStyle ? 0.57 : 0.94), spill * cut);
  }
  if (p_layer < 1.5) {
    float body = flatStyle ? fill(-edge) : smoothstep(-0.18, 0.21, edge);
    float rim = smoothstep(0.0, p_focus, r);
    vec3 tone = mix(light, c2, 0.45 * rim);
    return vec4(tone * (0.8 + 0.2 * grain), body * cut);
  }
  float x = uv.x - (grain - 0.5) * 0.22 * q;
  float spot = length(vec2(x / (p_sheen * (0.42 + grain * 0.8)), (uv.y + 0.13 * q) / 0.7));
  float reflection = flatStyle ? fill(spot - q * 0.72) : 1.0 - smoothstep(0.04, q, spot);
  return vec4(mix(c0, c2, 0.14 + heat * 0.41), reflection * surface);
}`,
});
