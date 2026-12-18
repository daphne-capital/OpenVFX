import { defineShape } from '../core/define.ts';

// Coordinates are in tube half-lengths along the bore and radii across it.
export const tubeGlass = defineShape({
  name: 'tube-wave-glass',
  about: 'A hollow glass sleeve with a reflected strip and two crimped terminals.',
  params: { terminal: 0, collar: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 2.5);
  float x = abs(q.x);
  float y = abs(q.y);
  if (p_terminal > 0.5) {
    float s = (x - 0.97) / p_collar;
    float lip = 1.03 + 0.23 * (1.0 - smoothstep(0.22, 0.32, s));
    float d = max((abs(s - 0.5) - 0.5) * p_collar * 4.0, y - lip);
    float pin = max((abs(s - 1.12) - 0.19) * p_collar * 4.0, y - 0.42);
    float edge = min(d, pin);
    float band = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.17, 0.24, s));
    vec3 metal = mix(c0, c1, 0.18 + 0.52 * smoothstep(-0.6, 0.6, q.y));
    metal = mix(metal, c2, max(band, 0.64 * (1.0 - smoothstep(0.03, 0.21, abs(q.y - 0.53)))));
    return vec4(inked(metal, edge), fillw(edge, 0.26));
  }
  float d = max(y - 1.0, (x - 1.0) * 4.0);
  float rim = smoothstep(0.52, 0.94, y);
  float body = 0.33 + 0.48 * rim + 0.15 * smoothstep(-0.5, 0.5, q.y);
  vec3 glass = mix(c0, c1, 0.08 + 0.68 * rim) * body;
  float shine = (1.0 - smoothstep(0.075, 0.18, abs(q.y - 0.68))) * (1.0 - smoothstep(0.8, 0.93, x));
  glass = mix(glass, c2, 0.92 * shine);
  return vec4(inked(glass, d), fillw(d, 0.45));
}`,
});

export const tubeDischarge = defineShape({
  name: 'tube-wave-discharge',
  about: 'A curved ionisation front, its broken luminous wake and the light spilled through the glass.',
  params: { head: 0, tail: 0.8, bands: 3, ripple: 0.6, phase: 0, layer: 0, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 2.5);
  float y = abs(q.y);
  float wall = (abs(q.x) - 0.982) * 5.0;
  float behind = p_head - q.x - 0.105 * q.y * q.y;
  float t = behind / p_tail;
  float crest = 1.0 - smoothstep(0.01, 0.21, abs(t));
  float wake = (1.0 - smoothstep(0.38, 1.0, t)) * smoothstep(-0.08, 0.01, t);
  float beat = sin(6.2831853 * (t * p_bands + p_phase + 0.065 * q.y));
  float charge = wake * (1.0 - p_ripple * smoothstep(-0.7, 0.7, beat));
  if (p_layer < 0.5) {
    float d = length(vec2((q.x - p_head + 0.13 * p_tail) * 3.2 / p_tail, q.y));
    float gate = smoothstep(-1.24, -0.84, p_head) * (1.0 - smoothstep(0.98, 1.52, p_head));
    float pool = max(d - 0.84, 0.0);
    float light = halo(pool, 1.62 * p_spread) * (1.0 - smoothstep(0.96, 1.23, abs(q.x))) * gate;
    if (EDGE < 0.2) light = fillw(d - 1.39 * gate * p_spread, 0.24) * (1.0 - smoothstep(0.95, 1.1, abs(q.x)));
    return vec4(mix(c0, c1, crest), light);
  }
  if (p_layer < 1.5) {
    float width = 0.12 + 0.62 * charge;
    float d = max(max(y - width, wall), max(-t - 0.03, t - 1.0) * 3.0);
    vec3 gas = mix(c0, c1, smoothstep(0.08, 0.83, charge));
    gas = mix(gas, c2, 0.8 * charge * (1.0 - smoothstep(0.01, 0.19, y)));
    return vec4(inked(gas, d * 2.0), fillw(d, 0.28));
  }
  float front = max(abs(behind) - 0.088 * p_tail, (y - 0.84) * 0.37);
  float needle = max(abs(behind - 0.12 * p_tail) - 0.28 * p_tail, (y - 0.14) * 0.5);
  float d = max(min(front, needle) * 3.0, wall);
  vec3 hot = mix(c0, c1, smoothstep(0.03, 0.23, abs(behind) + 0.21 * y));
  return vec4(inked(hot, d * 2.5), fillw(d, 0.15));
}`,
});
