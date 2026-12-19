import { defineShape } from '../core/define.ts';

export const skyMirror = defineShape({
  name: 'sky-swirl-reflection',
  about: 'Cloud filaments and little stars reflected through the same moving water surface.',
  params: { depth: 0.56, curl: 5.7, breadth: 1, ripples: 9, chop: 0.055, drift: 0.46,
    starlight: 1, phase: 0, motion: 1, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_depth);
  float t = 6.2831853 * U;
  float swell = sin(t + p_phase) * p_motion;
  float wash = cos(t + p_phase) * p_motion;
  float line = q.y * p_ripples * 3.14159265 + 0.58 * sin(q.x * 7.0 + swell + p_phase);
  float wave = sin(line + p_phase + 2.1 * wash) + 0.42 * sin(line * 2.4 - 4.0 * q.x + swell);
  // Keep the wave offset smaller than the gap between tightly wound arms.
  float shift = p_chop / (1.0 + 0.14 * max(p_curl - 5.0, 0.0) + 0.065 * max(p_ripples - 9.0, 0.0));
  vec2 v = q + shift * vec2(wave, 0.38 * cos(line + 4.0 * q.x + 1.7 * swell));
  float r = length(v);
  float edge = max(length(q) - 0.965, r - 0.9);
  float soft = step(0.2, EDGE);
  float mask = fillw(edge, 0.25);
  float crest = cos(line + 1.8 * wash + 0.4 * q.x);
  float grain = vnoise(v * vec2(5.0, 10.0) + vec2(p_phase, swell * 0.4));
  float angle = p_phase + p_curl * r + p_drift * swell + 0.44 * (grain - 0.5);
  // Project onto a turning axis rather than taking atan across its branch cut.
  float axis = dot(v, vec2(cos(angle), sin(angle))) / (0.14 + r);
  float bank = abs(axis - 0.12 * sin(v.y * 5.0 + p_phase)) - p_breadth * (0.22 + 0.16 * grain);
  if (p_layer < 0.5) {
    float d = max(edge + 0.06 + 0.09 * wave, (bank - 0.21 - 0.1 * (1.0 - soft)) * 0.4);
    float a = mix(fillw(max(d, (-0.28 - crest) * 0.05), 0.2),
      0.32 * halo(max(d, 0.0), 0.12) * (0.82 + 0.18 * crest), soft);
    vec3 tint = mix(c0, c1, 0.28 * (1.0 - r) + 0.14 * grain);
    return vec4(tint, a * mask);
  }
  if (p_layer < 1.5) {
    float d = max(bank * 0.23, edge + 0.04 + 0.09 * grain);
    float ridge = 1.0 - smoothstep(0.0, 0.19, abs(bank + 0.11));
    float a = mix(fillw(max(d - 0.012, (-0.82 - crest - 0.22 * ridge) * 0.05), 0.16),
      (0.3 + 0.2 * ridge + 0.13 * crest) * halo(max(d, 0.0), 0.035), soft);
    vec3 tint = mix(c0, c1, 0.27 + 0.46 * ridge + 0.12 * crest);
    return vec4(tint, mask * a);
  }
  // One squashed four-point glint in each jittered cell, split by wave troughs.
  vec2 grid = mix(q, v, 0.44) * vec2(3.0, 2.0);
  vec2 id = floor(grid);
  float seed = hash21(id + p_phase);
  vec2 spot = fract(grid) - 0.5 - 0.44 * (vec2(seed, hash21(id + 7.8 + p_phase)) - 0.5);
  float spark = 0.74 + 0.24 * cos(6.28 * seed + 2.5 * wash);
  vec2 b = abs(spot) / (spark * vec2(p_starlight, 1.0));
  float star = min(b.x * 0.26 + b.y, b.x + b.y * 0.43) - (0.056 + 0.038 * seed);
  float echo = abs(spot.y + 0.13) + 0.16 * b.x - 0.029 * spark;
  float d = max(min(star, echo) / 2.5, edge + 0.055);
  float a = fillw(d, 0.085) + soft * 0.24 * halo(max(d, 0.0), 0.048);
  return vec4(mix(c1, c0, spark), min(a, 1.0) * mask);
}`,
});
