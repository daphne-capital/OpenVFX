import { defineShape } from '../core/index.ts';

// Perspective compresses the wave rows at the point of the reflection. All passes
// use the same water coordinates, so a whitecap follows the crest beneath it.
export const flareWedge = defineShape({
  name: 'flare-wedge',
  about: 'Broken wave faces with a fan of reflected light and pinprick flares.',
  params: { pass: 0, spread: 0.66, rows: 14, chop: 1, pulse: 1, phase: 0, drift: 1, gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  float z = (0.81 - uv.y) / 1.62;
  float x = uv.x;
  float seed = PLAY * 5.9;
  float bend = sin(x * 12.0 + z * 7.0 + seed + p_drift * sin(t));
  float crossWave = sin(x * 23.0 - z * 11.0 - seed + p_drift * cos(t));
  float water = z + p_chop * (0.009 * bend + 0.004 * crossWave) * (0.5 + z);
  float grid = (1.48 * water - 0.48 * water * water) * p_rows;
  float row = floor(grid);
  float key = hash21(vec2(row, PLAY * 7.0));
  float roll = sin(t + 6.28 * key);
  float ridge = fract(grid) - 0.5 - 0.075 * p_drift * roll - 0.085 * (key - 0.5);
  float unit = 1.62 / (p_rows * max(0.52, 1.48 - 0.96 * z));
  float sway = x + (0.03 + 0.05 * z) * p_drift * roll;
  float ripple = sin(sway * (10.0 + 9.0 * key) + key * 19.0) + 0.6 * sin(31.0 * sway - key * 27.0);
  ridge += (0.055 + 0.035 * key) * ripple * p_chop;
  float edge = max(-water, water - 1.0) * 1.62;
  float opening = p_spread * (0.08 + 0.92 * clamp(water, 0.0, 1.0));
  float beam = abs(x + 0.025 * bend + 0.035 * roll) - opening * (0.81 + 0.19 * p_pulse);
  float d = beam + 0.045 * ripple * p_chop;
  if (p_pass < 0.5) {
    float bank = abs(sway) - (0.31 + 0.37 * z + 0.16 * sin(z * 3.14) + 0.19 * key);
    float wave = (abs(ridge) - 0.19 - 0.14 * ripple + 0.07 * abs(sway)) * unit;
    float cut = max(edge, max(max(bank + 0.08 * ripple, abs(x) - 0.91 + 0.04 * bend), wave));
    vec3 tint = mix(c0, c1, smoothstep(-0.8, 1.5, ripple) * 0.65);
    return vec4(tint, fillw(cut, 0.09));
  }
  if (p_pass < 1.5) {
    float face = (abs(ridge) - 0.33 - 0.09 * ripple) * unit;
    float cut = max(edge, max(d, face));
    vec3 tint = mix(c0, c1, smoothstep(-0.35, 0.16, ridge));
    tint = mix(tint, c2, smoothstep(0.01, 0.28, -d) * p_pulse * 0.68);
    float bloom = EDGE > 0.2 ? 0.28 * halo(max(0.0, max(edge, d)), 0.13) : 0.0;
    return vec4(tint, max(fillw(cut, 0.1), bloom));
  }
  if (p_pass < 2.5) {
    float shine = 0.08 + 0.18 * p_pulse + 0.08 * ripple;
    float crest = (abs(ridge - 0.10) - shine * p_gleam) * unit;
    float cut = max(edge, max(d + opening * (0.49 - 0.36 * p_pulse), crest));
    return vec4(mix(c0, c1, 0.24 + 0.76 * p_pulse), fillw(cut, 0.055));
  }
  float spark = 0.0;
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    float a = hash21(vec2(n + 2.0, PLAY));
    float depth = 0.06 + n * 0.17;
    float cx = (mod(n, 2.0) * 2.0 - 1.0) * (0.56 + 0.48 * a) * p_spread * depth;
    float cy = 0.81 - 1.62 * depth + 0.018 * p_drift * sin(t + n);
    vec2 q = abs(uv - vec2(cx, cy));
    float peak = max(0.0, cos(t - 4.0 * depth + 3.0 * a));
    float r = (0.032 + 0.145 * peak * peak) * p_gleam * (0.6 + 0.4 * p_pulse);
    float star = min(q.x + 4.8 * q.y, q.y * 1.3 + 4.8 * q.x) - r;
    spark = max(spark, fillw(star * 0.21, 0.04));
  }
  return vec4(c0, spark);
}`,
});
