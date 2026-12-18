import { defineShape } from '../core/define.ts';

export const ruffBird = defineShape({
  name: 'ruff-bird',
  about: 'Profile of a small bird with a pale cheek, a round eye and a two-piece bill.',
  params: { bill: 1, blink: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.2;
  vec2 h = q - vec2(-0.03, 0.49);
  float dome = length(h * vec2(0.98, 1.05)) - 0.53;
  float neck = length((q + vec2(0.07, 0.025)) * vec2(1.09, 0.83)) - 0.407;
  float body = min(dome, neck);
  float side = length((h - vec2(0.055, -0.145)) * vec2(0.89, 1.15)) - 0.345;
  vec3 col = mix(c1, c0, smoothstep(-0.4, 0.22, h.y + h.x * 0.44));
  col = mix(col, mix(c0, c2, 0.77), fillw(side, 0.22));
  float mask = length((h - vec2(0.22, 0.025)) * vec2(0.62, 1.35)) - 0.181;
  col = mix(col, c1 * 0.53, fillw(mask, 0.18));
  vec2 e = h - vec2(0.185, 0.054);
  e.y /= p_blink;
  float eye = length(e);
  col = mix(col, c2, fillw(eye - 0.114, 0.1));
  col = mix(col, c1 * 0.13, fillw(eye - 0.085, 0.08));
  col = mix(col, c2, fillw(length(e - vec2(0.026, 0.033)) - 0.029, 0.035));
  vec2 b = q - vec2(0.395, 0.47);
  float t = b.x / (0.52 * p_bill);
  float seam = b.y + 0.052 * t;
  float beak = max(-b.x - 0.025, max(seam - 0.151 * (1.0 - t*t), -seam - 0.128 * (1.0 - t)));
  vec3 billColor = mix(c2, c0, smoothstep(0.05, 0.95, t));
  billColor = mix(c1, billColor, smoothstep(-0.01, 0.014, seam));
  billColor = mix(billColor, c1 * 0.32, fillw(abs(seam) - 0.009, 0.03));
  billColor = mix(billColor, c1 * 0.38, fillw(length((b - vec2(0.081, 0.058)) * vec2(0.75, 1.4)) - 0.022, 0.03));
  col = mix(col, inked(billColor, beak * 2.0), fillw(beak, 0.24));
  float d = min(body, beak);
  return vec4(inked(col, d * 1.45), fillw(d, 0.35));
}`,
});

export const neckVane = defineShape({
  name: 'neck-vane',
  about: 'Curved feather with a split outer web, a fine shaft and a coloured terminal band.',
  params: { curl: 0.2, band: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * vec2(1.32, 1.23);
  float t = 0.5 - local.y * 0.55;
  float s = clamp(t, 0.0, 1.0);
  float x = local.x - p_curl * (4.0 * s * (1.0 - s));
  float w = 0.79 * sqrt(max(0.0, 4.0 * s * (1.0 - s))) * (1.14 - 0.32 * s);
  float barb = abs(t + abs(x) * 0.18 - 0.8);
  float split = max(0.0, 1.0 - barb * 26.0) * smoothstep(0.19, 0.55, abs(x));
  float edge = abs(x) - w + split * 0.19;
  float d = max(edge * 0.55, max(-t, t - 1.0) * 1.8);
  float web = t + 0.19 * abs(x);
  vec3 col = mix(c1, c0, smoothstep(0.05, 0.58, web));
  col = mix(col, c2, smoothstep(p_band - 0.035, p_band + 0.028, web));
  col *= (0.67 + 0.33 * smoothstep(-0.04, 0.04, x)) * (0.72 + 0.28 * smoothstep(0.0, 0.14, -edge));
  float shaft = fillw(abs(x) - 0.058 * (1.0 - s), 0.055) * smoothstep(0.14, 0.42, s) * (1.0 - smoothstep(0.55, 0.89, s));
  col = mix(col, c2, 0.8 * shaft);
  return vec4(inked(col, d * 1.7), fillw(d, 0.29));
}`,
});
