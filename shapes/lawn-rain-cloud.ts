import { defineShape } from '../core/define.ts';

/** One continuous silhouette, so an ink outline never divides the lobes. */
export const lawnCloud = defineShape({
  name: 'lawn-cloud',
  about: 'A bank of overlapping billows with a scalloped shadow and a thin sunlit lip.',
  params: { roll: 0, swell: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.52);
  float a = length(q - vec2(-0.16 + p_roll, 0.095 + p_swell)) - 0.355;
  float b = length(q - vec2(0.255, 0.04 - p_swell)) - 0.31;
  float c = length(q - vec2(-0.535, -0.065)) - 0.256;
  float d = length(q - vec2(0.585 + p_roll, -0.095)) - 0.226;
  float e = length(q - vec2(-0.31, -0.156)) - 0.212;
  float f = length(q - vec2(0.036 - p_roll, -0.135)) - 0.263;
  float g = length(q - vec2(0.395, -0.157)) - 0.20;
  float edge = min(min(min(a, b), min(c, d)), min(min(e, f), g));
  float scallop = min(min(a, b), min(c, d));
  float shade = smoothstep(-0.025, 0.015, min(scallop + 0.045, -q.y - 0.08));
  float sky = smoothstep(-0.10, 0.18, q.y - 0.11 * q.x);
  vec3 paint = mix(c0, c1, shade * 0.85 + 0.15 * (1.0 - sky));
  float lip = smoothstep(-0.093, -0.068, scallop) * smoothstep(-0.07, 0.065, q.y - q.x * 0.13);
  paint = mix(paint, c2, max(lip, sky * 0.53));
  return vec4(inked(paint, edge * 1.7), fillw(edge, 0.28));
}`,
});

export const showerTurf = defineShape({
  name: 'shower-turf',
  about: 'A short oval of turf with staggered tufts leaning in the breeze.',
  params: { lean: 0, tufts: 21 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float base = length(vec2(q.x, (q.y + 0.38) * 2.9)) - 0.88;
  float bank = 1.0 - smoothstep(0.62, 0.94, abs(q.x));
  float root = -0.24 - 0.23 * q.x * q.x;
  float h = max(0.0, q.y - root);
  float x = (q.x - h * (0.045 * p_lean + 0.038 * sin(q.x * 15.0))) * p_tufts * 0.5;
  float id = floor(x);
  float noise = hash21(vec2(id + 22.0, PLAY));
  float blade = abs(fract(x) - 0.5 + (noise - 0.5) * h * 0.33);
  float tip = (0.43 + 0.64 * noise) * bank * (1.0 - 1.8 * blade);
  float sprig = max(q.y - root - tip, root - q.y - 0.08);
  float edge = min(base, max(sprig, abs(q.x) - 0.855));
  float light = smoothstep(-0.49, -0.32, q.y + 0.07 * sin(21.0 * q.x));
  vec3 turf = mix(c1, c0, 0.16 + 0.84 * light);
  turf = mix(turf, c2, smoothstep(0.03, 0.55, q.y) * (0.2 + 0.6 * noise));
  return vec4(inked(turf, edge * 2.4), fillw(edge, 0.15));
}`,
});
