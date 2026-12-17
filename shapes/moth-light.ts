import { defineShape } from '../core/define.ts';

export const mothLamp = defineShape({
  name: 'moth-lamp',
  about: 'Square diffuser with a bevel, diagonal glass sheen and a luminous centre.',
  params: { level: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = max(q.x, q.y);
  float cut = max(d, (q.x + q.y + 0.07) * 0.5);
  float sheen = fillw(abs(uv.y - 0.55 * uv.x - 0.36) - 0.09, 0.1);
  float hotspot = (1.0 - smoothstep(0.12, 0.73, d)) * p_level;
  vec3 glass = mix(c0, c2, min(1.0, hotspot + 0.28 * sheen));
  vec3 rgb = mix(c1, glass, fillw(cut - 0.73, 0.14) * (0.13 + 0.87 * p_level));
  float gilt = fillw(abs(cut - 0.835) - 0.025, 0.08);
  rgb = mix(rgb, c0, gilt);
  return vec4(inked(rgb, cut - 0.91), fillw(cut - 0.91, 0.18));
}`,
});

export const mothGleam = defineShape({
  name: 'moth-gleam',
  about: 'A diffuse spill with eight short glints at the compass points.',
  params: { level: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 diag = vec2(q.x + q.y, abs(q.x - q.y)) * 0.7071;
  float r = length(uv);
  float shaft = min(min(q.x, q.y), diag.y);
  float limit = (diag.y < min(q.x, q.y) ? 0.93 : 0.81) * (0.6 + 0.4 * p_level);
  float ray = max(abs(r - limit * 0.8) * 0.31 + shaft - 0.06 * p_level, 0.48 - r);
  float a = fillw(ray, 0.12);
  float spill = EDGE > 0.2 ? (1.0 - smoothstep(0.08, 0.96, r)) * p_level * 0.46 : 0.0;
  return vec4(mix(c0, c1, a), max(a, spill));
}`,
});

export const lampMoth = defineShape({
  name: 'lamp-moth',
  about: 'A moth with paired forewings, scalloped hindwings and eyespots.',
  params: { spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) / p_spread, uv.y);
  vec2 fore = q - vec2(0.45, 0.18);
  fore.y -= 0.54 * fore.x;
  float top = length(fore * vec2(0.66, 1.0)) - 0.32;
  vec2 hind = q - vec2(0.31, -0.22);
  hind.y += 0.5 * hind.x;
  float wing = min(top, length(hind * vec2(0.85, 1.0)) - 0.25);
  float body = length(uv * vec2(1.0, 0.31)) - 0.143;
  float spots = length(q - vec2(0.64, 0.29)) - 0.129;
  vec3 silk = mix(c0, c2, fillw(spots, 0.12));
  vec3 rgb = mix(silk, c1, max(fillw(body, 0.16), fillw(wing + 0.084, 0.11) * 0.22));
  float d = min(wing, body);
  return vec4(inked(rgb, d), fillw(d, 0.22));
}`,
});
