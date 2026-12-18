import { defineShape } from '../core/define.ts';

// Drifting ridges travel through a stationary, feathered envelope. The noise
// follows a closed orbit so the wind never resets at the loop boundary.
export const dustFold = defineShape({
  name: 'rose-dust-fold',
  about: 'Uneven banks of backlit dust, with a torn sunward lip and long gaps between folds.',
  params: { phase: 0, travel: 1, curl: 1, veil: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = U * 6.2831853;
  float phase = p_phase + PLAY * 3.0;
  vec2 orbit = vec2(cos(t), sin(t)) * p_travel;
  vec2 q = uv * vec2(3.7, 1.65) + vec2(phase, 2.2 * phase);
  float roll = vnoise(q + orbit * 0.65);
  float grain = vnoise(q * 2.7 - orbit + roll);
  float crest = sin(7.0 * uv.x - t + phase) * 0.085 * p_travel;
  float y = uv.y - p_curl * (crest + 0.52 * (roll - 0.5) + 0.16 * (grain - 0.5));
  float end = max(0.0, 1.0 - uv.x * uv.x);
  float thickness = end * (0.2 + 0.36 * roll + 0.12 * grain) * p_veil;
  float d = abs(y) - thickness;
  float sun = smoothstep(-0.18, 0.38, y + 0.28 * (grain - 0.5));
  vec3 tint = mix(mix(c1, c0, 0.26 + 0.72 * roll), c2, 0.18 + 0.75 * sun);
  if (EDGE < 0.2) {
    float cut = d + 0.17 + 0.12 * (1.0 - grain);
    float gap = abs(y + 0.09 - roll * 0.14) - 0.058 * smoothstep(0.23, 0.64, grain);
    cut = max(cut, -gap);
    float ridge = abs(y - thickness - 0.09) - 0.052 * end * p_veil;
    float lip = max(ridge, 0.5 - grain);
    return vec4(lip < cut ? c2 : tint, fill(min(lip, cut)));
  }
  float fog = halo(max(0.0, abs(y) - thickness * 0.16), 0.12 + 1.1 * thickness);
  float rim = halo(abs(y - thickness * 0.55), 0.15) * grain;
  float mask = smoothstep(0.0, 0.36, end) * (1.0 - smoothstep(0.76, 1.0, abs(uv.y)));
  return vec4(tint, mask * p_veil * (fog * (0.34 + 0.5 * grain) + rim * 0.26));
}`,
});

export const dustReflection = defineShape({
  name: 'rose-dust-reflection',
  about: 'Broken horizontal reflections narrow towards the far bank.',
  params: { travel: 1, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = U * 6.2831853;
  float row = floor(uv.y * 5.0);
  float seed = hash21(vec2(row, PLAY));
  float x = uv.x + (seed - 0.5) * 0.43 - 0.12 * sin(t + 19.0 * seed) * p_travel;
  float y = fract(uv.y * 5.0) - 0.5 + 0.1 * sin(9.0 * x + t + row) * p_travel;
  float ripple = vnoise(vec2(6.0 * x + cos(t) * p_travel, row + 0.4 * sin(t) * p_travel));
  float w = max(0.0, 1.0 - abs(x) * (1.25 + seed)) * (0.4 + 0.6 * ripple);
  float d = max(abs(y) - w * p_sheen * 0.44, 0.32 - ripple);
  float coverage = fillw(max(d, 0.08 - w), 0.12);
  return vec4(mix(c1, mix(c0, c2, ripple), w), coverage * (EDGE < 0.2 ? 1.0 : w));
}`,
});
