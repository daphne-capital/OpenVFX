import { defineShape } from '../core/define.ts';

export const snowBed = defineShape({
  name: 'stamp-snow-bed',
  about: 'An irregular patch of packed powder with a compressed lip around the print.',
  params: { seat: 0.36, press: 0, grain: 2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_grain);
  float ridges = vnoise(q * 5.0);
  float granules = vnoise(q * 29.0);
  float r = length(uv);
  float d = r - 0.77 - 0.22 * (ridges - 0.5) - 0.11 * (granules - 0.5);
  float rim = smoothstep(-0.13, -0.018, d - uv.y * 0.042);
  float basin = r - p_seat + 0.014 * (granules - 0.5);
  float bank = 1.0 - smoothstep(0.0, 0.071, abs(basin));
  float frost = smoothstep(0.48, 0.83, granules);
  vec3 snow = mix(c0, c1, 0.13 + 0.22 * ridges + 0.13 * granules);
  snow = mix(snow, c2, rim * 0.7 + 0.15 * frost);
  snow = mix(snow, c1, bank * p_press * 0.83);
  snow = mix(snow, c0, smoothstep(0.04, 0.085, basin) * bank + 0.44 * frost);
  return vec4(inked(snow, d * 2.4), fillw(d, 0.24));
}`,
});

export const winterPrint = defineShape({
  name: 'winter-ink-print',
  about: 'Dry double ink circle around a six-armed snow crystal with forked tips.',
  params: { tooth: 0.04, grain: 1, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_grain);
  float grit = vnoise(q * 46.0);
  float wear = vnoise(q * 13.0);
  float r = length(uv);
  float a = mod(atan(uv.y, uv.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
  vec2 arm = vec2(cos(a), abs(sin(a))) * r;
  float stem = max(arm.y - 0.057 * p_weight, arm.x - 0.57);
  float fork = max(abs(arm.x - arm.y - 0.265) * 0.7071 - 0.049 * p_weight, arm.y - 0.195);
  float flake = min(stem, fork);
  float rim = min(abs(r - 0.837) - 0.073 * p_weight, abs(r - 0.684) - 0.03 * p_weight);
  float d = min(flake, rim) + p_tooth * (grit + 0.5 * wear - 0.75);
  d = max(d, (grit + 0.18 * wear - 1.12) * 0.44);
  vec3 dye = mix(c0, c1, 0.24 * wear + 0.32 * smoothstep(0.5, 0.93, grit));
  return vec4(inked(dye, d * 3.5), fillw(d, 0.11));
}`,
});
