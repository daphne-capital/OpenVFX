import { defineShape } from '../core/define.ts';

// Use material coordinates for both the weave and the light projected on it.
const fabric = `
vec2 clothPoint(vec2 uv) {
  float x = uv.x + 0.17 * uv.y + 0.08 * uv.y * uv.y;
  float wave = 12.5 * x + p_phase + 0.42 * sin(5.0 * x - uv.y);
  float ridge = sin(wave) - sin(p_phase);
  return uv + p_folds * vec2(0.022 * ridge + 0.027 * sin(5.0 * uv.y),
    0.065 * ridge + 0.058 * uv.x * uv.x - 0.022 * sin(6.0 * uv.y));
}
float sheen(vec2 uv) {
  float x = uv.x + 0.17 * uv.y + 0.08 * uv.y * uv.y;
  return 0.5 + 0.5 * cos(12.5 * x + p_phase + 0.42 * sin(5.0 * x - uv.y));
}`;

export const wovenCloth = defineShape({
  name: 'woven-cloth',
  about: 'A folded square of fabric with a running stitch around its hem.',
  params: { folds: 0.7, phase: 0, weave: 22 },
  glsl: fabric + `
vec4 shape(vec2 uv) {
  vec2 q = clothPoint(uv);
  vec2 side = abs(q) - vec2(0.81, 0.74);
  float edge = max(side.x, side.y);
  float s = sheen(uv);
  vec2 thread = sin(q * p_weave * 3.14159);
  float grain = thread.x * thread.y;
  float light = 0.61 + 0.57 * p_folds * (s - 0.5) + 0.11 * grain;
  vec3 dye = mix(c0, c1, 0.14 + 0.20 * s);
  vec3 col = mix(dye, c2, 0.12 + 0.50 * pow(s, 3.0) * p_folds) * light;
  float along = side.x > side.y ? q.y : q.x;
  float seam = max(abs(edge + 0.059) - 0.014, abs(fract(along * 9.0) - 0.5) * 0.11 - 0.034);
  col = mix(col, c2, fillw(seam, 0.028) * 0.86);
  return vec4(inked(col, edge), fillw(edge, 0.1));
}`,
});

export const clothWave = defineShape({
  name: 'cloth-wave',
  about: 'A narrow luminous wave bending across the raised threads.',
  params: { folds: 0.7, phase: 0, radius: 0.58, width: 0.052 },
  glsl: fabric + `
vec4 shape(vec2 uv) {
  float r = length(mix(uv, clothPoint(uv), 0.55)) - p_radius;
  float w = max(PIXEL * 0.62, p_width * 0.5);
  float d = abs(r) - w;
  float body = fillw(d, w);
  float glow = EDGE * 0.62 * halo(max(d, 0.0), w * 3.6);
  vec3 hue = mix(c0, c1, sheen(uv));
  vec3 col = mix(hue * 1.4, c2, body * 0.78 * (1.0 - smoothstep(0.0, w, abs(r + w * 0.23))));
  return vec4(col, max(body, glow));
}`,
});
