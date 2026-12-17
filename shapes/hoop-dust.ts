import { defineShape } from '../core/define.ts';

export const hoopDust = defineShape({
  name: 'hoop-dust',
  about: 'Rolling lobes of powder with a shaded underside and broken edges.',
  params: { phase: 0, scatter: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.46 + p_scatter * 0.52;
  float light = 0.0;
  for (int i = 0; i < 6; ++i) {
    float a = float(i) * 1.0472 + p_phase + 0.45 * U;
    vec2 axis = vec2(cos(a), sin(a));
    float radius = 0.30 + 0.075 * sin(a * 3.0 + SEED * 5.0);
    vec2 q = uv - axis * (0.39 + p_scatter * 0.24);
    float lobe = length(q) - radius * (1.0 - p_scatter);
    d = min(d, lobe);
    light = max(light, 1.0 - smoothstep(0.0, radius, length(q - vec2(-0.06, 0.09))));
  }
  float grit = vnoise(uv * 9.0 + vec2(SEED * 20.0, U * 1.8)) - 0.5;
  d += grit * 0.11;
  float tone = uv.y + light * 0.38 + grit * 0.22;
  vec3 dust = mix(c1, c0, smoothstep(-0.23, 0.08, tone));
  dust = mix(dust, c2, smoothstep(0.33, 0.76, tone) * 0.83);
  return vec4(inked(dust, d), fillw(d, 0.42));
}`,
});
