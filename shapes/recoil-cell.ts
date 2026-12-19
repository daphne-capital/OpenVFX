import { defineShape } from '../core/define.ts';

/** A flexible membrane with a light-facing cleft and suspended vesicles. */
export const recoilCell = defineShape({
  name: 'recoil-cell',
  about: 'A scalloped cell wall that tucks in on the left as the cytoplasm surges right.',
  params: { pinch: 0, phase: 0, shine: 0, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= p_pinch * 0.37 * exp(-18.0 * q.y * q.y) * (1.0 - smoothstep(-0.4, -0.08, q.x));
  float a = atan(q.y, q.x + 0.00001);
  float r = length(q);
  float ripple = 0.043 * sin(3.0*a + p_phase) + 0.024 * cos(5.0*a - p_phase) + 0.017 * sin(8.0*a + 1.7*p_phase);
  float d = r - 0.71 - ripple;
  float lit = 1.0 - smoothstep(-0.68, 0.05, q.x);
  float rim = smoothstep(-0.17, -0.095, d);
  vec3 gel = mix(c0, c1, 0.19 + 0.43 * smoothstep(-0.45, 0.6, q.x + q.y * 0.37));
  gel = mix(gel, c1, rim);
  gel = mix(gel, c0, stroke(d + 0.054, 0.068));
  gel = mix(gel, c2, (0.26 + 0.74*p_shine) * lit * smoothstep(-0.28, -0.04, d));
  for (int i = 0; i < 7; ++i) {
    float j = float(i);
    float b = 0.9*j + 0.21*p_phase + 0.2*sin(j*3.5 + PLAY*6.28);
    vec2 spot = vec2(cos(b), sin(b)) * (0.44 + 0.062*sin(5.0*j + p_phase));
    float bead = length(q - spot) - (0.079 + 0.029*cos(j*3.0))*p_grain;
    gel = mix(gel, c1, fillw(bead, 0.08));
    gel = mix(gel, c2, 0.96*fillw(bead + 0.026*p_grain, 0.05));
  }
  float glint = smoothstep(0.32, 0.53, q.y) * (1.0 - smoothstep(0.18, 0.38, abs(q.x + 0.19)));
  gel = mix(gel, c2, glint * stroke(d + 0.072, 0.05));
  return vec4(inked(gel, d), max(fill(d), EDGE*0.32*halo(abs(d), 0.12)));
}`,
});
