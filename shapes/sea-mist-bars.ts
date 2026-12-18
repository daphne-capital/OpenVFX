import { defineShape } from '../core/define.ts';

/** The nearest upright is also the anchor for each pocket of salt fog. */
export const pierBars = defineShape({
  name: 'pier-bars',
  about: 'Wet round uprights set into two tarnished rails, with crimped sockets and a reflected edge.',
  params: { count: 5, gauge: 0.037, height: 0.63 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 1.32 / (p_count - 1.0);
  float post = clamp(floor((uv.x + 0.66) / pitch + 0.5), 0.0, p_count - 1.0);
  float x = uv.x + 0.66 - pitch * post;
  float y = abs(uv.y) - p_height;
  float socket = 1.0 - smoothstep(0.082, 0.098, abs(y));
  float radius = mix(p_gauge, min(p_gauge * 1.52, pitch * 0.425), socket);
  float shaft = max(abs(x) - radius, y - 0.056);
  float rail = length(vec2(max(abs(uv.x) - 0.755, 0.0), y)) - p_gauge * 1.18;
  float d = min(shaft, rail);
  float face = x / radius;
  if (rail < shaft && socket * step(abs(x), radius) < 0.5) face = -sign(uv.y) * y / (1.18 * p_gauge);
  float wet = 0.5 + 0.5 * sin(uv.y * 13.0 + post * 2.7);
  float bevel = smoothstep(-1.0, -0.38, face) * (1.0 - smoothstep(-0.38, 0.85, face));
  float shine = 1.0 - smoothstep(0.04, 0.24, abs(face + 0.43));
  vec3 metal = mix(c0 * 0.34, c1, 0.62 * bevel);
  metal = mix(metal, c2, shine * (0.32 + 0.48 * wet));
  float seam = abs(abs(y) - 0.069) - 0.008;
  if (abs(x) < radius && seam < 0.0) metal = mix(c0, c2, bevel);
  return vec4(inked(metal, d * 5.0), fillw(d, 0.055));
}`,
});

export const saltVeil = defineShape({
  name: 'salt-veil',
  about: 'Wind-folded banks with deep scallops where vapour catches on an upright.',
  params: { count: 5, depth: 0.22, cling: 0.15, phase: 0, drift: 0.16, front: 0, tide: 0, swell: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 1.32 / (p_count - 1.0);
  float post = clamp(floor((uv.x + 0.66) / pitch + 0.5), 0.0, p_count - 1.0);
  float x = uv.x + 0.66 - post * pitch;
  float theta = p_phase + p_front * 2.7;
  float bank = 0.035 - 0.135 * p_front + 0.066 * sin(5.4 * uv.x + p_phase + 0.65 * p_tide);
  bank += 0.046 * sin(10.0 * uv.x + theta + p_swell);
  float y = uv.y - bank;
  float root = x + 0.025 * sin(15.0 * y + theta + p_swell) - y * 0.11;
  float reach = 0.052 + 0.015 * sin(theta + post * 2.3 + p_tide);
  float cling = exp(-root * root / (reach * reach)) * p_cling;
  cling *= 1.0 - smoothstep(0.28 * pitch, 0.5 * pitch, abs(x));
  vec2 q = vec2(uv.x * 3.5, y * 6.3) + vec2(theta, 4.3);
  q += vec2(-p_drift * p_tide * 4.0, p_swell * 0.43);
  float roll = vnoise(q);
  float froth = vnoise(q * 2.75 + vec2(roll * 2.4, p_tide * 0.37));
  float folds = 0.68 * roll + 0.32 * froth;
  float border = max(0.0, 1.0 - pow(abs(uv.x) / 0.96, 4.0));
  float width = p_depth * (0.27 + 1.23 * folds) * (1.0 - 0.58 * p_front);
  width += (froth - 0.53) * 0.12 * p_front;
  float d = abs(y + (roll - 0.5) * 0.14) - (width + cling) * border;
  d = max(d, abs(uv.x) - 0.925 + 0.045 * (1.0 - folds));
  float edge = clamp(0.5 + d / max(0.04, p_depth), 0.0, 1.0);
  vec3 col = mix(c0, c1, smoothstep(0.18, 0.82, folds + 0.48 * y));
  col = mix(col, c2, 0.65 * edge + 0.23 * smoothstep(0.55, 0.8, froth));
  if (EDGE < 0.2) {
    return vec4(inked(col, d * 3.8), fillw(d, 0.13));
  }
  float body = fillw(d, 0.42);
  float haze = halo(max(0.0, d), 0.12) * border;
  float veil = (0.38 * body + 0.49 * haze) * (0.46 + 0.54 * folds);
  return vec4(inked(col, d * 3.8), veil * (1.0 - smoothstep(0.9, 0.99, abs(uv.x))));
}`,
});
