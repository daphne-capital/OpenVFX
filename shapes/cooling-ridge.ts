import { defineShape } from '../core/define.ts';

// Both faces use the same angular samples. A hot spot opens a notch in the
// trailing slope before the last bit of the leading edge cools away.
export const coolingRidge = defineShape({
  name: 'cooling-ridge',
  about: 'A rolling annular bank with an uneven lip and a flaking inner slope.',
  params: { radius: 0.65, width: 0.17, relief: 0.6, heat: 1, erosion: 0, crest: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 radial = uv / max(r, 0.001);
  vec2 drift = radial * (4.0 + 1.4 * p_radius) + 19.0 * PLAY;
  float roll = vnoise(drift);
  float chips = vnoise(3.9 * drift + 2.5 * radial);
  float grain = 0.62 * roll + 0.38 * chips;
  float front = p_radius + p_width * p_relief * (grain - 0.5);
  float x = (r - front) / max(p_width, 0.001);
  float slope = 0.76 + p_relief * (1.25 * roll + 0.52 * chips - 0.76);
  float left = -slope + p_erosion * (1.66 - grain);
  float right = 0.22 + 0.12 * chips - 0.29 * p_erosion;
  float d = max(left - x, x - right) * p_width;
  float bright = smoothstep(-0.76, 0.15, x + 0.18 * chips);
  vec3 flank = mix(c0, c1, bright * (0.48 + 0.52 * p_heat));
  flank = mix(flank, c2, smoothstep(0.42, 0.81, grain - 0.32 * abs(x)) * 0.78);
  flank *= (0.44 + 0.56 * p_heat) * (0.73 + 0.27 * bright);
  if (p_crest > 0.5) {
    float vein = 0.24 * p_heat + 0.21 * grain - 0.11;
    float lip = max(d, (abs(x - 0.02) - vein) * p_width);
    float temp = clamp(p_heat + 0.36 * (chips - 0.5), 0.0, 1.0);
    vec3 hot = mix(c0, c2, smoothstep(0.08, 0.52, temp));
    hot = mix(hot, c1, smoothstep(0.48, 0.95, temp - 0.9 * abs(x)));
    float light = EDGE * 0.72 * p_heat * halo(max(lip, 0.0), p_width * 0.64);
    return vec4(hot, max(fillw(lip, p_width * 0.34), light));
  }
  float edge = d * max(1.0, 0.38 / max(p_width, 0.001));
  return vec4(inked(flank, edge), fillw(d, p_width));
}`,
});
