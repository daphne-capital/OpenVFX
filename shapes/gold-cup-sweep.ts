import { defineShape } from '../core/define.ts';

export const goldCupSweep = defineShape({
  name: 'gold-cup-sweep',
  about: 'Handled trophy with a rolled lip, a fluted foot and a travelling reflection.',
  params: { pass: 0, band: 0.14, tilt: 0.36, handles: 0.2, sweep: 0, noise: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float h = p_handles;
  float loopD = abs(length(vec2(x - 0.48, (y - 0.29) * h / 0.245)) - h) - 0.055;
  float bowl = max(length(vec2(x, min(y - 0.36, 0.0) * 0.96)) - (0.45 + 0.09 * y), y - 0.59);
  float lip = length(vec2(max(x - 0.49, 0.0), y - 0.6)) - 0.055;
  float stem = max(x - 0.078 - 1.8 * pow(max(-y - 0.28, 0.0), 2.0), abs(y + 0.31) - 0.28);
  float knot = length(vec2(x, (y + 0.235) * 1.6)) - 0.142;
  float foot = max(x - 0.305 + (y + 0.6) * 0.45, abs(y + 0.655) - 0.09);
  float d = min(min(bowl, lip), min(loopD, min(stem, min(knot, foot))));
  float grain = hash21(floor(uv * vec2(44.0, 66.0)) + floor(T * 19.0) + PLAY);
  float mask = fillw(d, 0.16) * step(p_noise, grain);
  if (p_pass > 1.5) {
    float snow = step(grain, p_noise) * fillw(d - 0.09 * p_noise, 0.16);
    return vec4(mix(c0, c1, grain), snow);
  }
  if (p_pass > 0.5) {
    float z = uv.x - y * p_tilt - p_sweep;
    float beam = 1.0 - smoothstep(0.0, p_band, abs(z));
    float echo = 1.0 - smoothstep(0.0, 0.24 * p_band, abs(z + 1.2 * p_band));
    return vec4(mix(c1, c0, beam), mask * (beam + 0.6 * echo));
  }
  float side = uv.x + 0.095 * (0.48 - y);
  float shine = 1.0 - smoothstep(0.035, 0.22, abs(side + 0.25));
  float value = 0.99 - 0.5 * smoothstep(0.03, 0.22, side) + 0.43 * smoothstep(0.27, 0.41, side);
  value *= 0.54 + 0.46 * smoothstep(-0.10, 0.25, y);
  if (bowl > 0.0) value = 0.64 + 0.32 * sin(y * 22.0);
  if (lip < 0.0) value = 0.92 + 0.26 * sin((y - 0.6) * 39.0);
  if (foot < 0.0) value = 0.37 + 0.55 * step(-0.62, y);
  vec3 metal = mix(c0 * value, c1, 0.82 * shine * smoothstep(-0.08, 0.09, y));
  if (bowl > 0.0 && (loopD < 0.0 || foot < 0.0 || lip < 0.0)) {
    metal = mix(c0, c2, 0.6) * value;
  }
  vec2 q = vec2(x, y - 0.27);
  float a = abs(mod(atan(q.x, q.y + 0.0001) + 0.62832, 1.25664) - 0.62832);
  float star = length(q) * cos(1.19 - a) - 0.075;
  metal = mix(metal, c0 * 0.23, fillw(star - 0.015, 0.06));
  metal = mix(metal, c2, fillw(star, 0.06));
  return vec4(inked(metal, 1.9 * d), mask);
}`,
});

export const cupGlint = defineShape({
  name: 'cup-glint',
  about: 'A sharp four-point sparkle with a soft centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = sqrt(abs(uv));
  return vec4(c0, max(fillw(p.x + p.y - 0.95, 0.2), 0.5 * halo(length(uv), 0.54)));
}`,
});
