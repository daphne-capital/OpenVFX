import { defineShape } from '../core/define.ts';

export const printBorder = defineShape({
  name: 'ink-print-border',
  about: 'A double ruled paper mount with diamond corner stamps.',
  params: { height: 0.57 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.815, p_height);
  float d = max(q.x, q.y);
  float edge = length(max(q - 0.078, 0.0)) + min(d - 0.078, 0.0) - 0.035;
  vec2 corner = abs(q - 0.052);
  float stamp = corner.x + corner.y;
  float line = min(abs(d - 0.05) - 0.009, stamp - 0.043);
  vec3 paper = mix(c0, c1, fillw(line, 0.025));
  paper = mix(paper, c2, fillw(min(stamp - 0.018, abs(d - 0.095) - 0.008), 0.018));
  return vec4(inked(paper, edge * 3.0), fillw(edge, 0.06));
}`,
});

export const hiddenPrint = defineShape({
  name: 'ink-hidden-print',
  about: 'A woodcut of a snow peak, pine shore and a sun reflected in rippling water.',
  params: { height: 0.57, sun: 0.18, ridge: 0.35, phase: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y * 0.57 / p_height;
  float frame = max(abs(x) - 0.82, abs(uv.y) - p_height - 0.005);
  float grain = vnoise(uv * 48.0 + p_phase);
  float bank = -0.19;
  float sunX = 0.345 + 0.075 * p_phase;
  float sunD = length(vec2(x - sunX, uv.y - 0.223 * p_height / 0.57)) - p_sun * min(1.0, p_height / 0.57);
  vec3 sky = mix(c1, c2, smoothstep(-0.22, 0.35, y));
  sky = mix(sky, c1, fillw(sunD, 0.07));
  float rock = vnoise(vec2(x * 22.0, p_phase)) - 0.5;
  float farRidge = 0.14 - 0.71 * abs(x - 0.68) + 0.038 * sin(x * 18.0) + rock * 0.06;
  sky = mix(sky, mix(c1, c2, 0.21) * 0.78, fillw(y - farRidge, 0.05));
  float dx = x + 0.238;
  float ridge = p_ridge - abs(dx) * 1.05 + rock * 0.052;
  float snow = p_ridge - 0.155 + 0.032 * sin(41.0 * x) + 0.035 * sin(73.0 * x);
  float split = dx - (p_ridge - y) * 0.26 + rock * 0.043;
  vec3 mountain = mix(c0 * 0.23, c0 * 0.64, fillw(split, 0.04));
  vec3 cap = mix(c2, c1, 0.36 + 0.33 * step(0.0, split));
  mountain = mix(mountain, cap, fillw(snow - y, 0.04));
  mountain = mix(mountain, c0 * 0.26, fillw(ridge - y - 0.017, 0.022));
  sky = mix(sky, mountain, fillw(y - ridge, 0.045));
  float ripple = sin(y * 124.0 + sin(x * 15.0 + p_phase) * 0.93);
  float glint = abs(x - sunX + 0.045 * ripple) - p_sun * (0.8 + 0.32 * ripple);
  vec3 lake = mix(c1, c0, 0.24 + 0.19 * ripple) * (0.87 + 0.13 * ripple);
  lake = mix(lake, mix(c1, c2, 0.72), fillw(max(glint, -ripple * 0.045), 0.03));
  vec3 picture = mix(sky, lake, fillw(y - bank, 0.045));
  float shore = -0.65 + 0.68 * abs(x) + 0.04 * sin(9.0 * x) + 0.05 * rock;
  float trees = (0.21 + 0.09 * sin(34.0 * x)) * smoothstep(0.48, 0.72, abs(x));
  float h = (y - shore) / max(trees, 0.015);
  float branch = abs(fract((x + 0.02) * 7.5) - 0.5) - (1.0 - h) * 0.53 - 0.11 * fract(h * 3.0);
  float forest = min(y - shore, max(branch * 0.13, y - shore - trees));
  picture = mix(picture, c0 * 0.17, fillw(forest, 0.03));
  return vec4(inked(picture * (0.94 + 0.09 * grain), frame * 3.0), fillw(frame, 0.055));
}`,
});

export const fadingWash = defineShape({
  name: 'ink-fading-wash',
  about: 'A brushed pool of pigment with scattered beads, bleaching in islands from the centre.',
  params: { height: 0.57, phase: 0.3, pools: 4, fade: 0, bleed: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(2.3, 4.1) * p_phase;
  float grain = vnoise(q * 57.0);
  float brush = vnoise(q * vec2(3.0, 34.0));
  float pool = vnoise(q * p_pools) * 0.7 + vnoise(q * p_pools * 2.8) * 0.3;
  vec2 box = abs(uv) - vec2(0.82, p_height);
  float d = max(box.x, box.y);
  float rim = d - 0.008 - p_bleed * (0.52 * brush + 0.23 * grain + 0.25 * pool);
  float fleck = max(d - 0.145, 0.83 - vnoise(q * 31.0));
  float stain = min(rim, fleck);
  float front = 0.52 * length(uv * vec2(1.0, 1.18)) + 0.54 * pool + 0.06 * grain + 0.06 * brush;
  float erosion = 1.53 * p_fade - front - 0.07;
  float edge = max(stain, erosion);
  float density = 0.13 + 0.18 * pool + 0.09 * brush + 0.05 * grain;
  vec3 pigment = mix(c0, c1, 0.46 * pool) * density;
  pigment = mix(pigment, c1 * 0.68, 0.74 * smoothstep(-0.115, -0.018, erosion));
  pigment = mix(pigment, c2, 0.55 * fillw(abs(erosion + 0.021) - 0.009, 0.018));
  float veil = EDGE > 0.2 ? 1.0 - 0.88 * smoothstep(-0.28, 0.018, erosion) : 1.0;
  return vec4(inked(pigment, edge * 4.0), fillw(edge, 0.06) * veil);
}`,
});
