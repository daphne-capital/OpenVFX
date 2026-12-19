import { defineShape } from '../core/define.ts';

// The reflection samples the same twisted centreline as the unlit thread. Its
// narrow crest leads a longer tail, with a different delay on each filament.
export const fiberBundle = defineShape({
  name: 'candlelit-fiber-bundle',
  about: 'Fine plied threads fanning out above a wick, or the light running up them.',
  params: { count: 6, spread: 0.66, curl: 0.105, thickness: 0.016, reach: 0.19, seed: 1, breath: 0, travel: 0, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec3 paint = c0;
  float cover = 0.0;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float enabled = 1.0 - step(p_count, j);
    float side = 2.0 * j / (p_count - 1.0) - 1.0;
    float phase = p_seed + 2.4 * j;
    float foot = -0.58 + 0.06 * abs(side) + (abs(side) < 0.01 ? 0.54 : 0.0);
    float endY = 0.9 - 0.21 * side * side + 0.045 * sin(phase);
    float h = (uv.y - foot) / (endY - foot);
    float t = clamp(h, 0.0, 1.0);
    float curve = sin(3.141593 * t);
    float root = sign(side) * (0.11 + 0.20 * abs(side));
    float x = mix(root, side * p_spread, smoothstep(0.02, 0.93, t));
    x += p_curl * curve * smoothstep(0.04, 0.4, t) * (sin(7.2 * t + 0.51 * side + p_seed) + 0.68 * sin(9.3 * t + phase));
    float dx = uv.x - x;
    float ply = sin(88.0 * t + phase);
    float w = max(p_thickness * (1.12 + 0.13 * ply) * (1.0 - 0.72 * smoothstep(0.84, 1.0, t)), 0.85 * PIXEL);
    float cap = max(foot - uv.y, uv.y - endY);
    float d = max(abs(dx) - w, cap);
    float a = fillw(d, 0.028);
    vec3 col = mix(c0, c1, smoothstep(-w, w, dx + 0.48 * w * ply));
    col = mix(col, c2, 0.54 * (1.0 - smoothstep(0.0, w, abs(dx - 0.55 * w * ply))));
    if (p_lit > 0.5) {
      float lag = 0.17 * abs(side) + 0.075 * sin(phase);
      float pos = fract(p_travel - lag + 0.5 - t + 0.035 * p_breath) - 0.5;
      float span = p_reach * (1.0 + 0.32 * p_breath);
      float shine = 1.0 - smoothstep(0.0, span, max(pos, -2.7 * pos));
      float strength = shine * (1.0 + 0.34 * p_breath) * (1.0 - 0.58 * smoothstep(0.92, 1.0, t));
      float rim = max(abs(dx) - w * (0.76 + 1.12 * strength), cap);
      float flare = halo(max(rim, 0.0), 0.07 + 0.06 * strength) * (1.0 - smoothstep(-0.025, 0.035, cap));
      a = max(fillw(rim, 0.028) * smoothstep(0.02, 0.38, strength), EDGE * flare * 0.55 * strength);
      col = mix(c1, c0, smoothstep(0.03, 0.52, strength));
      col = mix(col, c2, smoothstep(0.57, 1.1, strength) * (1.0 - smoothstep(0.0, 1.6 * w, abs(dx))));
    }
    a *= enabled;
    if (a > cover) { paint = col; cover = a; }
  }
  return vec4(paint, min(cover, 1.0));
}`,
});

export const fiberCandle = defineShape({
  name: 'fiber-candle',
  about: 'A short taper with a melted lip, a hooked wick and a wind-bent flame.',
  params: { flame: 0.38, breath: 0, lean: 0, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.63;
  if (p_lit < 0.5) {
    float lip = 0.018 * sin(21.0 * x) - 0.045 * cos(11.0 * x);
    float body = max(abs(x) - 0.19, max(-y - 0.28 + 0.64 * x * x, y - lip));
    float top = length(vec2(x, (y - lip) * 4.6)) - 0.19;
    float wick = max(abs(x + 0.022 * sin(y * 24.0)) - 0.014, abs(y - 0.027) - 0.085);
    float drip = length(vec2(x - 0.115, max(-0.09 - y, y))) - 0.028;
    float d = min(min(body, top), min(drip, wick));
    vec3 wax = mix(c1, c0, 1.0 - smoothstep(0.045, 0.21, abs(x + 0.033)));
    wax = mix(wax, c2, 0.75 * fillw(min(top, drip), 0.04));
    wax = mix(wax, c1, fillw(wick, 0.02));
    return vec4(inked(wax, d * 3.5), fillw(d, 0.09));
  }
  float height = p_flame * (1.0 + 0.26 * p_breath);
  float t = clamp((y - 0.04) / height, 0.0, 1.0);
  float axis = p_lean * t * t - 0.014 * cos(5.0 * t);
  float width = p_flame * 0.34 * sqrt(t) * (1.0 - t) * 1.85;
  float d = max(abs(x - axis) - width, max(0.04 - y, y - 0.04 - height));
  float heart = length(vec2((x - axis) * 1.7, y - 0.045 - 0.26 * height));
  vec3 fire = mix(c0, c1, 0.42 * smoothstep(0.28, 0.9, t));
  fire = mix(fire, c2, 1.0 - smoothstep(0.035, 0.31 * height, heart));
  float pool = halo(max(0.0, d), 0.3 + 0.08 * p_breath);
  return vec4(inked(fire, d * 3.0), max(fillw(d, 0.085), EDGE * pool * (0.54 + 0.16 * p_breath)));
}`,
});
