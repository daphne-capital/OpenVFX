import { defineShape } from '../core/define.ts';

export const floatingPetal = defineShape({
  name: 'floating-petal',
  about: 'Cupped blossom petal with a split lip and a vein curving up from its narrow foot.',
  params: { curl: 0.13, rough: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - p_curl * (y * y - 0.14);
  float split = max(0.0, 0.31 - abs(x) * 1.35) * smoothstep(0.25, 0.55, y);
  vec2 q = vec2(x / (0.66 + y * 0.39), y + split);
  float d = (length(q) - 0.84) * 0.68;
  d += p_rough * (vnoise(uv * 5.0 + PLAY) - 0.42) * 0.42;
  float vein = x + 0.15 * (0.6 - y * y);
  vec3 rgb = mix(c1, c0, smoothstep(-0.65, 0.5, y + vein));
  rgb = mix(rgb, c2, 0.52 * smoothstep(-0.04, 0.08, vein) * (1.0 - p_rough));
  float rib = abs(vein) + abs(y + 0.17) * 0.07 - 0.045;
  float rim = length((uv - vec2(0.26, 0.51)) * vec2(1.3, 0.65)) - 0.09;
  rgb = mix(rgb, c2, fillw(min(rib, rim), 0.08));
  return vec4(inked(rgb, d), fillw(d, 0.45));
}`,
});

export const petalWake = defineShape({
  name: 'petal-wake',
  about: 'A pair of concentric crests breaking into arcs of reflected light.',
  params: { width: 0.06, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_angle;
  float wave = 0.007 * sin(7.0 * a + 4.0 * U) + 0.009 * cos(3.0 * a);
  float t = r - 0.84 + wave;
  float shine = sin(a * 4.0 + U * 3.0) + 0.42 * cos(a * 9.0);
  float band = abs(t) - p_width * (0.6 + 0.25 * shine);
  float echo = abs(t + 0.105) - p_width * 0.42;
  float d = min(band, max(echo, 0.04 * (shine + 0.18)));
  vec3 rgb = mix(c0, c1, smoothstep(-0.03, 0.017, t));
  rgb = mix(rgb, c2, smoothstep(0.22, 0.91, shine) * smoothstep(-0.025, 0.0, t));
  return vec4(rgb, p_width > 0.0 ? fillw(d, max(0.05, p_width)) : 0.0);
}`,
});
