import { defineShape } from '../core/define.ts';

// The lens and the diodes share one swept outline, even when the game hides the housing.
export const stopLens = defineShape({
  name: 'brake-light-lens',
  about: 'A swept rear lens with a bright folded rim and a bank of inset prismatic cells.',
  params: { cells: 7, sweep: 0.3, emit: 0, power: 1, focus: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.085 * uv.y;
  float y = (uv.y * (1.0 + 0.4 * abs(p_sweep)) - p_sweep * (x * x - 0.15)) / (0.92 + 0.22 * x);
  vec2 q = abs(vec2(x, y)) - vec2(0.765, 0.53);
  float d = length(max(q, 0.0) * vec2(3.4, 1.0)) + min(max(q.x * 3.4, q.y), 0.0) - 0.22;
  float lip = 1.0 - smoothstep(0.014, 0.085, abs(d + 0.13));
  float t = (x + 0.72) * p_cells / 1.44;
  float facet = abs(fract(t) - 0.5) * 2.0;
  float shade = smoothstep(-0.75, 0.7, y);
  if (p_emit < 0.5) {
    vec3 base = mix(c1, c0, 0.6 + 0.22 * shade) * (0.3 + 0.38 * shade + 0.17 * facet);
    vec3 bevel = mix(c0, c2, 0.12 + 0.23 * shade);
    vec3 glass = mix(base, bevel, lip * (0.65 + 0.35 * p_power));
    return vec4(inked(glass, d), fillw(d, 0.32));
  }
  float lamp = max(max((facet - 0.80) * 1.7 / p_cells, abs(x) - 0.72), (abs(y) - 0.405) * 0.32);
  float hot = (1.0 - smoothstep(0.0, 0.375, abs(y - 0.045))) * (1.0 - facet * 0.72);
  float center = exp(-5.0 * (x - p_focus) * (x - p_focus));
  vec3 cell = mix(c0, c1, 0.18 + 0.37 * hot);
  cell = mix(cell, c2, hot * (0.3 + 0.67 * center) * p_power);
  return vec4(cell * (0.48 + 0.52 * p_power), fillw(lamp, 0.045));
}`,
});

export const stopBloom = defineShape({
  name: 'brake-light-bloom',
  about: 'Light scattering out from a short horizontal bank of emitters.',
  params: { focus: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(max(0.0, abs(uv.x) - 0.28), uv.y * 0.78);
  float r = length(v);
  float hot = length(uv - vec2(p_focus, 0.0));
  float a = exp(-5.8 * r * r) * (1.0 - smoothstep(0.50, 0.71, r));
  vec3 tint = mix(c1, c0, 1.0 - smoothstep(0.14, 0.62, r));
  if (EDGE < 0.2) {
    float d = abs(uv.y - 0.08 * uv.x) + 0.58 * abs(uv.x) - (0.16 + 0.30 * p_power);
    return vec4(tint * (0.52 + 0.35 * p_power), fill(d));
  }
  return vec4(tint, a * (0.56 + 0.42 * halo(hot, 0.46)));
}`,
});

export const stopFlare = defineShape({
  name: 'brake-light-flare',
  about: 'A narrow horizontal flare crossing a pair of tapering diffraction spikes.',
  params: { thickness: 1, focus: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = abs(uv.y);
  float beam = y - p_thickness * (EDGE < 0.2 ? 0.112 * (1.0 - x) + 0.018 : 0.061 * pow(max(0.0, 1.0 - x), 1.5));
  vec2 v = vec2(uv.x - p_focus - uv.y * 0.045, uv.y);
  float spike = abs(v.x) - 0.05 * p_thickness * pow(max(0.0, 1.0 - y * 1.14), 3.0);
  float d = min(max(beam, x - 0.94), max(spike, y - 0.86));
  float a = fillw(d, 0.04);
  if (EDGE > 0.2) a = max(a, halo(max(d, 0.0), 0.095) * max(0.0, 1.0 - length(uv)));
  vec3 tint = mix(c0, c1, 1.0 - smoothstep(0.0, 0.7, abs(v.x) + y));
  return vec4(tint, a);
}`,
});
