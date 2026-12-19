import { defineShape } from '../core/define.ts';

export const powderMoth = defineShape({
  name: 'powder-moth',
  about: 'A night moth with scalloped hindwings, paired eye spots and fine curved feelers.',
  params: { spread: 1, bank: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float s = abs(uv.x) / (p_spread + sign(uv.x) * p_bank);
  float y = uv.y;
  float t = clamp((s - 0.05) / 0.83, 0.0, 1.0);
  float arch = sqrt(max(0.0, t * (1.0 - t)));
  float edge = 0.02 * sin(29.0 * s) * t;
  float fore = max(abs(y - (0.055 + 0.43 * t * t)) - arch * (0.55 + 0.29 * t) + edge, s - 0.88);
  float hind = (length(vec2((s - 0.32) * 1.18, y + 0.20 + 0.28 * s)) - 0.34)
    + 0.018 * cos(s * 34.0);
  float wing = min(fore, hind);
  float band = s - 0.16 * y + 0.035 * sin(y * 17.0 + s * 4.0);
  float stripe = smoothstep(0.0, 0.03, abs(band - 0.56) - 0.045);
  vec3 col = mix(c1, c0, stripe * (0.52 + 0.48 * smoothstep(-0.05, 0.04, hind - fore)));
  col = mix(col, c1, smoothstep(0.68, 0.73, band));
  float eye = length(vec2(s - 0.40, y - 0.16));
  col = mix(col, c1, fillw(eye - 0.123, 0.16));
  col = mix(col, c2, fillw(eye - 0.067, 0.09));
  col = mix(col, c2, fillw(abs(wing + 0.077) - 0.018, 0.05) * 0.72);
  float x = abs(uv.x);
  float body = length(vec2(x, (y + 0.07) * 0.24)) - 0.11;
  float head = length(vec2(x, y - 0.33)) - 0.115;
  float shell = min(body, head);
  col = mix(col, mix(c1, c2, 0.48 * smoothstep(0.05, 0.30, y)), fillw(shell, 0.14));
  float feeler = max(abs(x - 0.055 - 0.96 * (y - 0.34) * (y - 0.34)) - max(0.022, PIXEL * 0.48), abs(y - 0.55) - 0.19);
  float d = min(wing, shell);
  return vec4(mix(inked(col, d), c2, fillw(feeler, 0.04)), max(fillw(d, 0.4), fillw(feeler, 0.04)));
}`,
});

export const wickFire = defineShape({
  name: 'moth-wick-fire',
  about: 'A tapering flame with a curling tip, a small split tongue and a hot inner drop.',
  params: { curl: 0, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.79) / 1.64;
  float t = clamp(h, 0.0, 1.0);
  float bend = (0.12 * sin(7.0 * t + p_curl) + 0.09 * sin(2.0 * p_curl - 3.0 * t)) * t;
  float x = uv.x / p_breadth - bend;
  float width = 1.32 * sqrt(max(t * (1.0 - t), 0.0)) * (1.0 - t);
  float drop = max(abs(x) - width, max(-h, h - 1.0));
  float a = clamp((h - 0.12) / 0.54, 0.0, 1.0);
  float lip = 0.23 + 0.23 * sin(2.54 * a) + 0.08 * a * sin(p_curl + 3.0 * a);
  float tongue = abs(x + lip) - 0.49 * sqrt(a) * (1.0 - a);
  float d = min(drop, max(tongue, max(0.12 - h, h - 0.66)));
  float heat = abs(x + 0.025 - 0.08 * sin(6.0 * t - p_curl) * t) - width + 0.35 * t + 0.035;
  float heart = length(vec2((x - 0.028) * (1.0 + 1.6 * t), (t - 0.17) * 1.01)) - 0.157;
  vec3 col = mix(c1, c0, fillw(heat, 0.38));
  col = mix(col, c2, fillw(heart, 0.18));
  return vec4(inked(col, d), fillw(d, 0.55));
}`,
});
