import { defineShape } from '../core/define.ts';

export const progressWell = defineShape({
  name: 'progress-well',
  about: 'A recessed circular gauge with a bevel along the inside.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.695;
  float lip = smoothstep(-0.075, -0.025, d);
  vec3 face = mix(c0 * (0.31 - 0.13 * uv.y), c1 * 0.55, lip);
  return vec4(inked(face, d), fillw(d, 0.3));
}`,
});

export const progressWater = defineShape({
  name: 'progress-water',
  about: 'A rising pool with a bright crest and a deeper lower edge.',
  params: { level: 0.5, wave: 0.04, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float surface = uv.y - mix(-0.7, 0.78, p_level)
    - p_wave * sin(uv.x * 7.0 + p_phase) * sin(3.141593 * p_level);
  float d = max(length(uv) - 0.65, surface);
  vec3 water = mix(c1, c0, smoothstep(-0.73, -0.12, surface) * 0.74 + 0.24);
  float crest = smoothstep(-0.09, -0.045, surface);
  water = mix(water, c2, crest);
  return vec4(water, fillw(d, 0.16));
}`,
});

export const progressScale = defineShape({
  name: 'progress-scale',
  about: 'A segmented scale lights clockwise from twelve o’clock.',
  params: { count: 12, weight: 0.13, level: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float angle = atan(uv.x, uv.y + 0.00001) / 6.2831853;
  float tick = fract(angle) * p_count;
  float r = length(uv);
  float edge = abs(r - (0.72 + 0.5 * p_weight)) - 0.5 * p_weight;
  float gap = min(0.16, max(0.068, PIXEL * p_count * 0.12));
  float slot = (abs(fract(tick) - 0.5) - 0.5 + gap) * 5.0 / p_count;
  float d = max(edge, slot);
  float lead = p_level * p_count - tick;
  float tip = (1.0 - smoothstep(0.1, 1.4, lead)) * (1.0 - smoothstep(0.92, 1.0, p_level));
  vec3 lit = mix(c0, c2, tip);
  vec3 paint = mix(c1 * 0.45, lit, smoothstep(-0.05, 0.05, lead));
  return vec4(paint, fillw(d, 0.1));
}`,
});

export const progressCheck = defineShape({
  name: 'progress-check',
  about: 'A two-stroke check mark traced from left to right.',
  params: { trace: 1, pen: 0.075 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 corner = vec2(-0.1, -0.22);
  vec2 a = vec2(-0.24, 0.24);
  vec2 b = vec2(0.45, 0.47);
  vec2 q = uv - corner;
  float cut = p_trace * 1.52;
  float left = length(q - a * clamp(dot(q,a) / dot(a,a), max(0.0, 1.0 - cut * 2.0), 1.0));
  float right = length(q - b * clamp(dot(q,b) / dot(b,b), 0.0, max(0.0, cut - 0.52)));
  float d = (cut < 0.52 ? left : min(left, right)) - p_pen;
  return vec4(mix(c0, c1 * 0.15, smoothstep(-0.012, 0.009, d)), fillw(d - max(PIXEL, 0.043), 0.12));
}`,
});
