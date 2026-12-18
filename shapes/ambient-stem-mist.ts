import { defineShape } from '../core/define.ts';

// The noise follows a closed circle, so a patch can travel across the frame
// without a crossfade or a reset at the end of the period.
export const reedVeil = defineShape({
  name: 'reed-veil',
  about: 'A wind-combed fog bank with a broken crest and thin trailing fingers.',
  params: { phase: 0, turns: 1, curl: 1, coverage: 1, silver: 1, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * (p_phase - U * p_turns);
  float a = 5.3 * uv.x + t;
  vec2 track = vec2(cos(a), sin(a));
  float y = uv.y - p_curl * (0.21 * sin(a) + 0.09 * cos(2.0 * a + p_phase * 17.0));
  vec2 strand = 1.62 * track + vec2(p_phase * 11.0, y * 2.3);
  float roll = vnoise(strand);
  float grain = fbm(strand * 1.9 + vec2(roll, y * 2.4));
  float gaps = 0.5 + 0.5 * sin(1.6 * uv.x + a * 2.0 + roll * 3.0);
  float span = max(0.0, 1.0 - uv.x * uv.x);
  float ridge = y + (roll - 0.5) * 0.36 + (grain - 0.5) * 0.19;
  float w = p_depth * span * (0.055 + 0.39 * gaps + 0.18 * roll) * p_coverage;
  float d = abs(ridge) - w;
  float thread = abs(ridge + 0.38 * span + 0.05 * sin(3.0 * a)) - 0.13 * w;
  d = min(d, thread + 0.06 * (0.44 - grain));
  float h = smoothstep(-0.36, 0.53, ridge + 0.5 * grain - 0.13);
  vec3 tint = mix(c1, c0, h);
  tint = mix(tint, c2, smoothstep(0.43, 0.79, grain + ridge * 0.38));
  float grey = (tint.r + 2.0 * tint.g + tint.b) * 0.25;
  vec3 col = mix(tint, vec3(grey), p_silver);
  float edge = 1.0 - smoothstep(0.77, 0.99, abs(uv.x));
  float alpha = fillw(d, 0.34) * edge;
  if (EDGE > 0.2) {
    alpha = (1.0 - smoothstep(-0.23, 0.31, d)) * edge * (0.29 + 0.57 * grain) * p_depth;
  } else {
    alpha = fillw(max(d, abs(uv.x) - 0.94), 0.18);
  }
  return vec4(col, alpha * (1.0 - smoothstep(0.86, 0.99, abs(uv.y))));
}`,
});

export const marshStem = defineShape({
  name: 'marsh-stem',
  about: 'A leaning reed with two folded lance leaves and a narrow seed head.',
  params: { lean: 0, width: 1, plume: 1, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float v = (uv.y + 0.94) * 0.54;
  float x = uv.x - p_lean * v * v;
  float w = max(0.081 * p_width * (1.27 - 0.48 * v), 0.59 * PIXEL);
  float stem = max(abs(x) - w, abs(uv.y + 0.08) - 0.86);
  float s = clamp((v - 0.16) / 0.49, 0.0, 1.0);
  float blade = abs(x + 0.64 * s * s + 0.08 * s) - 0.126 * p_width * sin(3.141593 * s);
  blade = max(blade, abs(v - 0.405) - 0.245);
  float r = clamp((v - 0.43) / 0.35, 0.0, 1.0);
  float flag = abs(x - 0.52 * r * r - 0.1 * r) - 0.09 * p_width * sin(3.141593 * r);
  flag = max(flag, abs(v - 0.605) - 0.175);
  float ear = length(vec2(0.81 * x, uv.y - 0.72)) - 0.145 * p_plume;
  float d = min(min(stem, ear), min(blade, flag));
  vec3 tint = mix(c0, c1, smoothstep(-0.09, 0.09, x) * 0.6);
  if (ear < stem) tint = mix(c0, c2, 0.54 + 0.26 * sin(uv.y * 86.0));
  vec3 col = mix(tint, vec3((tint.r + 2.0 * tint.g + tint.b) * 0.25), p_silver);
  return vec4(inked(col, 2.4 * d), fillw(d, 0.08));
}`,
});
