import { defineShape } from '../core/define.ts';

/** The mouth lies on y = 0. The foot and the two inlaid bands follow the curve of the belly. */
export const mistBowl = defineShape({
  name: 'mist-bowl',
  about: 'Footed glazed bowl with a rolled lip, curved inlay and a cut lozenge.',
  params: { depth: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y / p_depth;
  float belly = max(length(vec2(x / 0.91, y)) - 1.0, y);
  float lip = (length(vec2(x, uv.y * 3.8)) - 0.94) * 0.34;
  float foot = max(abs(x) - 0.32, abs(y + 0.99) - 0.082);
  float d = min(min(belly, lip), foot);
  float across = y + 0.38 * sqrt(max(0.0, 1.0 - x*x));
  float sheen = smoothstep(0.25, 0.0 + 1.0, 1.0 - abs(x + 0.44));
  vec3 glaze = mix(c0 * 0.46, c1, 0.17 + 0.56 * sheen + 0.18 * y);
  float band = min(abs(across + 0.10) - 0.032, abs(across + 0.44) - 0.026);
  float jewel = abs(x) + abs(y + 0.64) * 0.78;
  glaze = mix(glaze, c2, fillw(min(band, jewel - 0.145), 0.08));
  glaze = mix(glaze, c0, fillw(jewel - 0.063, 0.045));
  glaze = mix(glaze, c1, fillw(foot, 0.10));
  glaze = mix(glaze, mix(c0 * 0.48, c2, smoothstep(-0.066, -0.028, lip)), fillw(lip, 0.13));
  return vec4(inked(glaze, d * 1.6), fillw(d, 0.26));
}`,
});

export const caughtMist = defineShape({
  name: 'caught-mist',
  about: 'Light spreading across the concave surface in a widening ellipse.',
  params: { wave: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv) * 1.4;
  float d = r - 0.83;
  float ripple = stroke(r - 0.75 * p_wave, 0.11) * sin(3.14159265 * p_wave);
  vec3 water = mix(c0, c1, smoothstep(0.2, 0.79, r));
  water = mix(water, c2, clamp(ripple + 1.0 - smoothstep(0.0, 0.35, r), 0.0, 1.0));
  return vec4(water, max(fillw(d, 0.24), EDGE * 0.42 * halo(max(d, 0.0), 0.16)));
}`,
});

export const mistFunnel = defineShape({
  name: 'mist-funnel',
  about: 'Two scalloped veils of vapour twist together and settle into a narrow pool.',
  params: { phase: 0, curl: 0.22, reach: 1, flow: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.96) * 0.53 / max(0.001, p_reach);
  float t = h * 8.0 + p_phase;
  float w = t + p_flow;
  float drift = p_curl * sin(w + 0.46 * sin(t)) * smoothstep(0.0, 0.65, h);
  float x = uv.x - drift;
  float wide = 0.14 + h * 0.43 + 0.052 * sin(w * 2.0);
  float twist = (0.06 + h * 0.18) * sin(w + x * 2.0);
  float a = abs(x - twist) - wide * (0.63 + 0.17 * sin(w * 3.0 + x * 5.0));
  float b = abs(x + twist) - wide * (0.48 + 0.18 * cos(w * 2.0 - x * 7.0));
  float head = uv.x - 0.32 * p_curl * sin(p_flow + p_phase);
  float bank = length(vec2(head + 0.04, (h - 0.76) * 2.1)) - 0.37;
  bank = min(bank, length(vec2(head + 0.35, (h - 0.71) * 2.6)) - 0.29 - 0.045 * cos(w));
  bank = min(bank, length(vec2(head - 0.34, (h - 0.735) * 2.3)) - 0.34 + 0.05 * sin(w));
  float throat = max(min(a, b), max(h - 0.73, -h));
  float d = min(throat, bank) - 0.05 * pow(max(0.0, 1.0 - abs(throat - bank) / 0.2), 2.0);
  float body = fillw(d, 0.36);
  float haze = halo(max(0.0, d), 0.21) * smoothstep(0.0, 0.23, h) * (1.0 - smoothstep(0.55, 1.0, h));
  float veil = smoothstep(-0.22, 0.15, b - a);
  float billow = smoothstep(0.5, 0.78, h);
  vec3 col = mix(c0, c1, mix(veil, 0.32 + 0.24 * sin(14.0 * h + 2.0 * head + p_flow), billow));
  col = mix(col, c2, (1.0 - smoothstep(0.0, 0.52, h)) * 0.82);
  float soft = (0.68 * body + 0.28 * haze) * (1.0 - smoothstep(0.32, 0.96, h));
  return vec4(col, EDGE > 0.2 ? soft : body);
}`,
});
