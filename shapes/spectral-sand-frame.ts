import { defineShape } from '../core/define.ts';

export const mirageBorder = defineShape({
  name: 'mirage-border',
  about: 'A hollow bevelled frame with a second broken outline and travelling bands of refraction.',
  params: { phase: 0, shimmer: 1, power: 1, gauge: 0.08, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float height = uv.y + 0.8;
  float wave = sin(height * 11.0 - p_phase) + 0.44 * sin(height * 24.0 - 1.7 * p_phase);
  float fault = pow(0.5 + 0.5 * sin(6.8 * height - p_phase), 6.0);
  vec2 q = abs(uv + vec2(p_shimmer * (0.013 * wave + 0.055 * fault), 0.009 * p_shimmer * sin(uv.x * 9.0 + p_phase)));
  float rim = max(max(q.x, q.y) - 0.76, (q.x + q.y - 1.39) * 0.7071);
  float energy = p_power * (1.0 - min(0.85, p_shimmer * fault * 0.63));
  float w = p_gauge * (0.56 + 0.44 * energy) * (EDGE < 0.2 ? 1.24 : 1.0);
  float line = abs(rim) - 0.5 * w;
  float inset = abs(rim + 0.118) - 0.19 * w;
  float detail = min(q.x, q.y);
  float split = max(0.09 - detail, min(detail - 0.23, 0.39 - detail));
  float d = min(line, max(inset, split));
  float sweep = height - p_reach * 1.88 + 0.04 * wave;
  d = max(d, sweep);
  float body = fillw(d, 0.09);
  float haze = EDGE * (0.25 + 0.45 * energy) * halo(max(0.0, d), 0.135);
  vec3 tint = mix(c1, c0, smoothstep(0.08, 0.85, energy));
  tint = mix(tint, c2, (1.0 - smoothstep(0.0, 0.49 * w, abs(rim))) * energy);
  tint = mix(tint, c1, 0.74 * smoothstep(0.045, 0.11, -rim));
  return vec4(mix(c0, inked(tint, d * 2.7), body), max(body, haze));
}`,
});

export const sandBank = defineShape({
  name: 'mirage-sand-bank',
  about: 'Overlapping wind-cut dunes with a lit crest, granular faces and tapering ripples.',
  params: { drift: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float bank = 0.59 * exp(-8.0 * (x + 0.28) * (x + 0.28)) + 0.35 * exp(-18.0 * (x - 0.46) * (x - 0.46));
  float crest = bank - 0.19 + 0.037 * sin(12.0 * x + p_seed);
  float foot = -0.56 + 0.39 * x * x + 0.038 * sin(9.0 * x - p_seed);
  float d = max(max(uv.y - crest, foot - uv.y), abs(x) - 0.97);
  float ridge = -0.23 + 0.39 * exp(-7.0 * (x - 0.26) * (x - 0.26)) - 0.065 * sin(7.0 * x);
  float face = uv.y - ridge;
  float ripple = sin(31.0 * (face + 0.17 * x) + p_drift);
  float fleck = hash21(floor(uv * vec2(48.0, 12.0)) + p_seed);
  vec3 sand = mix(c1, c0, (0.34 + 0.47 * step(0.0, face)) + 0.14 * fleck);
  sand = mix(sand, c0, 0.65 * step(0.70, ripple) * smoothstep(0.8, 1.0, 1.0 - abs(x + 0.22)));
  sand = mix(sand, c2, 0.76 * (1.0 - smoothstep(0.018, 0.087, min(abs(face), abs(crest - uv.y)))));
  return vec4(inked(sand, d * 1.9), fillw(d, 0.25));
}`,
});
