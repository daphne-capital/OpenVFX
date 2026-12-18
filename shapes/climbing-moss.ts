import { defineShape } from '../core/define.ts';

// Both passes use the same boot last. Local x points towards the toe on either side.
export const mossGaiter = defineShape({
  name: 'moss-gaiter',
  about: 'A cuffed boot and a separate spreading carpet of knobbly moss on its surface.',
  params: { side: 1, coat: 0, front: 0, grain: 8, pile: 0.05, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side * 0.68, uv.y);
  float y = q.y;
  float x = q.x + 0.09 * y + 0.035;
  float calf = 0.164 + 0.071 * smoothstep(-0.54, 0.28, y) - 0.038 * smoothstep(0.32, 0.73, y);
  float shaft = max(abs(x) - calf, abs(y - 0.07) - 0.774);
  float cuff = length(max(abs(vec2(x, y - 0.733)) - vec2(0.202, 0.086), 0.0)) - 0.038;
  float foot = length(max(abs(vec2(q.x - 0.15, y + 0.751)) - vec2(0.18, 0.041), 0.0)) - 0.113;
  float tongue = length(vec2((q.x - 0.099) * 0.81, y + 0.642)) - 0.157;
  float sole = length(max(abs(vec2(q.x - 0.15, y + 0.873)) - vec2(0.268, 0.01), 0.0)) - 0.044;
  float d = min(min(shaft, cuff), min(sole, min(foot, tongue)));
  if (p_coat < 0.5) {
    float lit = smoothstep(-0.21, 0.15, -x * p_side);
    float trim = max(1.0 - smoothstep(0.012, 0.025, abs(y - 0.648)), 1.0 - smoothstep(0.017, 0.026, abs(y + 0.45 - x * 0.25)));
    float panel = smoothstep(0.02, 0.12, -x * p_side) * smoothstep(-0.7, -0.43, y);
    vec3 boot = mix(c0, c1, 0.14 * lit + 0.48 * panel) * (0.32 + 0.38 * lit);
    boot = mix(boot, c1 * 0.74, trim);
    boot = mix(boot, c2 * 0.72, (1.0 - smoothstep(0.01, 0.023, abs(y - 0.81))) * lit);
    if (sole < 0.0) boot = c0 * 0.27;
    return vec4(inked(boot, d * 1.85), fillw(d, 0.23));
  }
  vec2 st = q * p_grain + vec2(p_phase, -p_phase * 0.32);
  float lump = vnoise(st * 1.65);
  float fleck = vnoise(st * 4.8);
  float ridge = sin(y * 10.0 + p_phase) * 0.09;
  float edge = y + 0.14 * sin(7.0 * x + p_phase) + 0.21 * (lump - 0.5) + 0.065 * (fleck - 0.5) - p_front;
  float pile = p_pile * (0.22 + 0.94 * lump + 0.28 * fleck);
  float velvet = max(d - pile, -0.923 - y);
  float cover = max(velvet, edge);
  float lightness = 0.58 * lump + 0.28 * fleck + 0.17 * cos((x + ridge) * 12.0);
  vec3 moss = mix(mix(c0, c1, 0.36) * 0.31, c0, smoothstep(0.08, 0.55, lightness));
  moss = mix(moss, c2, 0.53 * smoothstep(0.48, 0.76, lightness));
  moss *= 0.76 + 0.24 * smoothstep(-0.065, 0.0, edge);
  moss = mix(moss, c0, 0.54 * (1.0 - smoothstep(0.0, 0.048, -edge)));
  return vec4(inked(moss, cover * 2.9), fillw(cover, 0.085));
}`,
});

export const mossTips = defineShape({
  name: 'moss-tips',
  about: 'Three tapered leaves unfold together from one point on a cushion of moss.',
  params: { lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.92) * 0.55;
  float x = uv.x - p_lean * h * h;
  float a = abs(x) - 0.19 * sin(3.14159 * clamp(h, 0.0, 1.0));
  float b = abs(x + h * 0.93) - 0.22 * sin(3.14159 * clamp(h / 0.69, 0.0, 1.0));
  float c = abs(x - h * 1.19) - 0.215 * sin(3.14159 * clamp(h / 0.52, 0.0, 1.0));
  float d = max(-h, min(max(a, h - 1.0), min(max(b, h - 0.69), max(c, h - 0.52))));
  vec3 leaf = mix(c1 * 0.55, c0, smoothstep(0.0, 0.62, h));
  if (x > 0.0) leaf = mix(leaf, c2, 0.46);
  return vec4(inked(leaf, d), fillw(d, 0.32));
}`,
});
