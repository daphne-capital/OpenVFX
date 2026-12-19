import { defineShape } from '../core/index.ts';

// The ribs are radial about a point below the hinge. Each flute ends in its own rounded lip.
export const carvedValve = defineShape({
  name: 'carved-valve',
  about: 'Scalloped relief with a double cut border, fluted face, hinge ears and a pearl boss.',
  params: { ribs: 9, cut: 0.5, gleam: 0, pearl: 0.14, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(1.54 * uv.x, uv.y + 0.86);
    float a = atan(q.x, max(q.y, 0.001));
    float r = length(q);
    float f = a * p_ribs * 3.02;
    float ridge = 0.5 + 0.5 * cos(f);
    float rim = r - 1.65 - 0.096 * (ridge - 0.5);
    float flank = abs(uv.x) * 0.9 - q.y;
    float fan = max(max(rim * 0.68, flank), -0.73 - uv.y);
    float ear = max(abs(uv.y + 0.554) - 0.164, abs(uv.x) - 0.495 + 0.17 * (uv.y + 0.55));
    float d = min(fan, ear);
    float vein = sin(31.0 * r + p_grain + sin(a * 7.0));
    float lit = clamp(0.44 + 0.34 * ridge - 0.21 * sin(f) - 0.23 * uv.x + 0.052 * vein, 0.0, 1.0);
    vec3 col = mix(c1, c0, smoothstep(0.25, 0.84, lit));
    col = mix(col, c1, 0.78 * (1.0 - smoothstep(0.52, 0.91, r)));
    col *= 1.0 - p_cut * (1.0 - smoothstep(0.0, 0.26, ridge));
    col = mix(col, c2, smoothstep(0.76, 0.98, ridge) * (0.48 + 0.28 * r));
    col = mix(col, c1 * 0.28, 1.0 - smoothstep(0.012, 0.035, abs(rim + 0.19)));
    col = mix(col, c2, 1.0 - smoothstep(0.021, 0.04, abs(rim + 0.093)));
    if (fan > 0.0) { col = mix(c1 * 0.41, c2, smoothstep(-0.14, -0.06, ear)); }
    float band = abs(uv.y + 0.64);
    col = mix(col, c1 * 0.38, 1.0 - smoothstep(0.041, 0.055, band));
    float pearl = length(uv - vec2(0.0, -0.55)) / p_pearl;
    col = mix(col, c1 * 0.28, 1.0 - smoothstep(1.16, 1.27, pearl));
    col = mix(col, c2, 1.0 - smoothstep(0.92, 1.0, pearl));
    col = mix(col, c0, 0.82 * smoothstep(0.0, 0.8, pearl) * (1.0 - smoothstep(0.78, 0.90, pearl)));
    float shine = max(0.0, 1.0 - abs(uv.x - uv.y * 0.34 - p_gleam) * 6.0);
    col = mix(col, c2, 0.52 * shine);
    return vec4(inked(col, d), fillw(d, 0.22));
  }`,
});

export const thresholdLight = defineShape({
  name: 'threshold-light',
  about: 'Light spilling across the floor in perspective, split by the stone jambs.',
  params: { length: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (0.52 - uv.y) / max(p_length, 0.001);
    float x = abs(uv.x) / (0.46 + 0.42 * clamp(t, 0.0, 1.0));
    float tip = 0.88 - 0.31 * x * x + 0.08 * cos(17.0 * x);
    float d = max(x - 1.0, max(-t, t - tip));
    vec3 col = mix(c2, c0, smoothstep(0.12, 0.95, t));
    col = mix(col, c1, 0.68 * (1.0 - smoothstep(0.01, 0.09, abs(x - 0.64))));
    float fade = EDGE > 0.2 ? 1.0 - smoothstep(0.0, 0.92, t) : 1.0;
    return vec4(col, fillw(d, 0.22) * fade);
  }`,
});

export const stairVault = defineShape({
  name: 'stair-vault',
  about: 'A stone arch with wedge blocks framing a stairway receding to a smaller lit arch.',
  params: { open: 1, depth: 0.33, steps: 5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, max(0.0, uv.y - 0.21));
    float arch = length(q);
    float d = max(arch - 0.57, -uv.y - 0.72);
    float foot = max(abs(uv.x) - 0.625, abs(uv.y + 0.668) - 0.079);
    d = min(d, foot);
    d = max(d, uv.x + 0.65 - p_open * 1.33);
    float joint = uv.y > 0.21 ? atan(q.x, q.y) * 2.865 + 0.5 : (uv.y - 0.21) * 4.6;
    float mortar = smoothstep(0.022, 0.073, min(fract(joint), 1.0 - fract(joint)));
    vec3 col = mix(c1 * 0.18, mix(c0, c1, 0.35 + 0.25 * uv.x), mortar);
    col = mix(col, c2, 1.0 - smoothstep(0.012, 0.025, abs(arch - 0.43)));
    if (arch < 0.403 && uv.y > -0.64) {
      vec2 tunnel = vec2(uv.x, max(0.0, uv.y - 0.07));
      float span = max(length(tunnel), -uv.y * 0.63);
      float door = max(length(tunnel) - p_depth, -uv.y - p_depth * 1.58);
      float falloff = 1.0 - smoothstep(0.0, 0.38, abs(door));
      col = c1 * (0.09 + 0.28 * falloff);
      col = mix(col, c0, 0.46 * (1.0 - smoothstep(0.006, 0.018, abs(span - 0.295))));
      if (door < 0.0) { col = mix(c0, c2, smoothstep(-0.26, 0.21, uv.y)); }
      float treadWidth = -uv.y * 0.59 + 0.012;
      if (uv.y < -p_depth * 1.58 && abs(uv.x) < treadWidth) {
        float stepY = (-uv.y - p_depth * 1.58) / (0.64 - p_depth * 1.58);
        float count = min(p_steps, max(1.0, floor((0.64 - p_depth * 1.58) / max(0.001, 2.1 * PIXEL))));
        float stair = fract((1.32 - 0.32 * stepY) * stepY * count);
        col = mix(c1 * 0.28, mix(c0, c2, 0.46), smoothstep(0.48, 0.6, stair));
        col = mix(col, c0, smoothstep(treadWidth - 0.04, treadWidth - 0.015, abs(uv.x)));
      }
    }
    if (uv.y < -0.64) { col = mix(c1 * 0.39, c0, smoothstep(-0.74, -0.64, uv.y)); }
    return vec4(inked(col, d), fillw(d, 0.18));
  }`,
});
