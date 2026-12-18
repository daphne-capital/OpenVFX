import { defineShape } from '../core/index.ts';

// All passes share the same centreline so the halo follows the glass around the bends.
export const neonBend = defineShape({
  name: 'neon-bend',
  about: 'Bent tube light with rounded returns and optional inset direction chevrons.',
  params: { height: 0.36, bend: 0.7, width: 0.025, spill: 0.2, pulse: 0.4, pass: 0, arrows: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_height * p_bend;
    vec2 q = abs(uv) - vec2(0.62, p_height) + r;
    float d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r);
    float t = 6.2831853 * (U + PLAY);
    float wave = cos(t - 3.6 * uv.x - 2.0 * uv.y);
    float tint = smoothstep(-0.42, 0.42, uv.x + 0.5 * uv.y + 0.14 * sin(t));
    float arrow = 0.0;
    float wall = d;
    float wallWave = wave;
    float wallTint = tint;
    float signs = 0.0;
    float flicker = 0.18 * sin(2.0 * t);
    for (int i = 0; i < 3; i++) {
      if (float(i) < p_arrows) {
        float x = (float(i) - (p_arrows - 1.0) * 0.5) * 0.255;
        vec2 a = vec2(uv.x - x - 0.075, abs(uv.y));
        vec2 v = vec2(-0.15, p_height * 0.48);
        float h = clamp(dot(a, v) / dot(v, v), 0.0, 1.0);
        float da = length(a - h * v);
        float current = cos(t - 1.7 * float(i));
        float power = 1.0 + p_pulse * (0.5 * current + flicker);
        if (p_pass < 0.5 && EDGE > 0.2) {
          float haze = halo(max(0.0, da - p_width * 0.82 * p_power), max(0.001, p_spill * 0.62 * power * p_power));
          signs += haze * min(1.0, power);
        }
        if (da < d) {
          d = da;
          arrow = 1.0;
          wave = current;
          tint = 1.0 - wallTint;
        }
      }
    }
    float heat = 1.0 + p_pulse * (0.5 * wave + 0.18 * sin(2.0 * t));
    float w = max(p_width * (1.0 - 0.18 * arrow), PIXEL * 0.78) * p_power;
    vec3 gas = mix(c0, c1, tint);
    if (p_pass < 0.5) {
      float reach = min(0.32, p_spill * heat) * p_power;
      if (EDGE <= 0.2) {
        float outside = d - w - reach * 0.26;
        return vec4(inked(mix(c2, gas, 0.36), outside * 1.8), fillw(outside, 0.1));
      }
      float wallHeat = 1.0 + p_pulse * (0.5 * wallWave + flicker);
      float radius = max(0.001, min(0.32, p_spill * wallHeat) * p_power);
      float light = halo(max(0.0, wall - p_width * p_power), radius) * min(1.0, wallHeat);
      float sum = light + signs;
      vec3 lit = mix(c0, c1, mix(wallTint, 1.0 - wallTint, signs / max(0.001, sum)));
      float inner = smoothstep(0.4, 0.95, sum);
      return vec4(mix(c2, lit, 0.1 + 0.8 * inner), min(1.0, sum));
    }
    if (p_pass < 1.5) {
      float edge = d - w * (1.0 + 0.2 * wave * p_pulse);
      return vec4(mix(gas, c2, smoothstep(0.5 * w, 1.3 * w, d) * 0.55), fillw(edge, 0.045));
    }
    float filament = max(w * (0.23 + 0.2 * heat), PIXEL * 0.48 * p_power);
    return vec4(mix(c0, mix(c1, c2, tint), 0.16), fillw(d - filament, 0.022));
  }`,
});
