import { defineShape } from '../core/define.ts';

// Two exposures of the scene, not a radial rainbow: every edge has the same displacement.
export const registerScene = defineShape({
  name: 'register-scene',
  about: 'Slide red against cyan until the two exposures coincide.',
  warp: true, channels: [1, -1, -1], params: { x: 0, y: 0 },
  glsl: `vec2 warp(vec2 uv) {
  return vec2(p_x, p_y);
}`,
});

// A transparent line print while separated; the same contours pick up solid colour at lock.
export const registerPrint = defineShape({
  name: 'register-print',
  about: 'A mountain and its reflection in a rounded photograph, from an outline to a developed print.',
  params: { weight: 0.055, sun: 0.36, rise: 0.33, develop: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.78, 0.49);
  float frame = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.105;
  float w = max(p_weight, PIXEL * 0.54);
  float rim = abs(frame) - w;
  float sun = length(uv - vec2(p_sun, 0.263)) - 0.142;
  float peak = (uv.y + abs(uv.x + 0.23) * 1.19 - p_rise) * 0.65;
  float foot = (uv.y + abs(uv.x - 0.35) * 0.91 - 0.072) * 0.74;
  float shore = -uv.y - 0.238;
  float mountain = max(shore, min(peak, foot));
  float ridge = max(abs(mountain) - w * 0.85, frame + w * 1.9);
  float lake = max(abs(uv.x - 0.035) - 0.52, abs(uv.y + 0.392) - w * 0.64);
  float line = min(min(rim, ridge), min(sun, lake));
  float d = mix(line, frame - w, p_develop);
  vec3 sky = mix(c1, c0, 0.32 * smoothstep(-0.28, 0.6, uv.y));
  vec3 paper = mix(sky, c2, fillw(sun, 0.22));
  float snow = max(peak, -uv.y + p_rise - 0.17 + 0.048 * sin(29.0 * uv.x));
  vec3 stone = mix(c0, mix(c0, c2, 0.56), fillw(foot, 0.32));
  stone = mix(stone, c2, fillw(snow, 0.15));
  paper = mix(paper, stone, fillw(mountain, 0.45));
  paper = mix(paper, c2, fillw(min(rim, lake), 0.11));
  vec3 paint = mix(c0, paper, p_develop);
  return vec4(inked(paint, d * 2.6), fillw(d, 0.21));
}`,
});

export const registerCorners = defineShape({
  name: 'register-corners',
  about: 'Four short right angles on the corners of a viewfinder.',
  params: { arm: 0.22, weight: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) - vec2(0.9, 0.62);
  float w = max(PIXEL * 0.53, p_weight);
  float corner = max(max(a.x, a.y), -max(a.x, a.y) - 2.0 * w);
  float d = max(corner, -min(a.x, a.y) - p_arm);
  return vec4(inked(c0, d * 3.0), fillw(d, 0.15));
}`,
});
