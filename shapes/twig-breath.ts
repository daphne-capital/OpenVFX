import { defineShape } from '../core/define.ts';

// The two folds share a narrow foot but drift apart as the vapour unrolls.
export const twigBreath = defineShape({
  name: 'twig-breath',
  about: 'A cold filament swelling into two ragged folds of mist above a twig tip.',
  params: { phase: 0, curl: 1, lean: 0, cycles: 2, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp(0.5 + 0.5 * uv.y, 0.0, 1.0);
  float t = 6.2831853 * (p_phase + p_cycles * U);
  float wave = 11.0 * h - t;
  float curl = sin(wave) + 0.32 * sin(1.7 * wave + 0.7 * t + p_phase);
  float x = uv.x - h * p_lean - (0.04 + 0.18*h) * p_curl * curl;
  vec2 roll = vec2(sin(t), cos(t));
  float n = vnoise(vec2(4.0*x, 8.0*h) + 1.3*roll + p_phase * 9.0);
  float fray = vnoise(vec2(6.0*x, 13.0*h) + 1.2*roll.yx + p_phase*4.0);
  float crest = 0.5 + 0.5*cos(wave + n * 2.5);
  float top = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.54, 0.96, h / max(0.01, sqrt(p_weight))));
  float r = (0.07 + 0.48*h) * (0.24 + 0.5*crest + 0.68*n + 0.42*fray) * top * p_weight;
  float fold = x + h * (0.49*sin(wave - 1.8) - 0.15);
  float d = min(abs(x) - r, abs(fold) - r * (0.35 + 0.27*n));
  float edge = max(d, max(0.012 - h, h - 0.98));
  vec3 col = mix(c2, c0, smoothstep(0.05, 0.8, h + 0.18*n));
  col = mix(col, c1, (1.0 - smoothstep(0.0, 0.65*r + 0.002, abs(x + 0.37*r))) * (0.42 + 0.5*crest));
  if (EDGE < 0.2) {
    return vec4(inked(col, edge*3.0), fillw(edge, 0.18) * step(0.009, r));
  }
  float a = halo(abs(x), 1.55*r + 0.005);
  float b = halo(abs(fold), 0.92*r + 0.005);
  return vec4(col, (0.72*a + 0.38*b) * top * (1.0 - 0.62*h) * p_weight);
}`,
});
