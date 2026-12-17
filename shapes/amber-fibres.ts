import { defineShape } from '../core/define.ts';

export const amberFibres = defineShape({
  name: 'amber-fibres',
  about: 'Warmth seeps through growth lines curving around a knot or through plain paper fibres.',
  params: { grain: 7, knot: 0.3, x: 0, pass: 0, spread: 0.7, heat: 0.6, open: 1, warmth: 1, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_x, 0.09);
  float fleck = vnoise(uv * vec2(25.0, 88.0) + PLAY);
  float wave = vnoise(uv * vec2(2.4, 5.1) + PLAY * 6.0);
  vec2 edge = abs(uv) - vec2(0.89, 0.83);
  float d = max(edge.x, edge.y) + 0.013 * (fleck - 0.5);
  float mask = max(d, max(abs(uv.x), abs(uv.y) + 0.07) - 1.04 * p_open + 0.1);
  float paper = 1.0 - smoothstep(0.0, 0.12, p_knot);
  q.y += 0.11 * (wave - 0.5) + 0.035 * sin(6.0 * uv.x);
  float dist = length(q * vec2(1.18, 1.0)) + 0.045 * (wave - 0.5);
  float ring = dist - p_knot;
  float y = q.y * (1.0 - 0.8 * exp(-2.2 * max(ring, 0.0)) * (1.0 - paper));
  float bands = p_grain / (1.0 + 0.9 * smoothstep(0.04, 0.12, PIXEL));
  float cycle = mix(y * bands, dist * bands, 1.0 - smoothstep(-0.02, 0.02, ring));
  float line = abs(fract(cycle + wave * 0.28) - 0.5);
  float ridge = smoothstep(0.18, 0.47, line);
  float fibre = mix(ridge, fleck, paper);
  float tone = 0.08 + 0.69 * fibre + 0.13 * wave;
  vec3 base = mix(c1, c0, p_tinted);
  vec3 wood = mix(c1 * (0.31 + 0.4 * p_tinted), mix(base, c2, 0.4 * fibre) * 0.72, tone) * (0.88 + 0.18 * fleck);
  vec3 sheet = mix(c1, c2, 0.57 + 0.21 * fleck + 0.08 * wave);
  if (p_pass < 0.5) {
    return vec4(inked(mix(wood, sheet, paper), d), fillw(mask, 0.36));
  }
  vec2 spread = vec2(p_spread, 0.78) * (0.44 + 0.75 * p_warmth);
  float r = length(q / spread) + (wave - 0.5) * 0.21;
  float light = (1.0 - smoothstep(0.0, 1.0, r)) * p_warmth;
  float level = light * p_heat;
  vec3 warm = mix(base, c2, (0.22 + 0.45 * light) * (1.0 - paper));
  float a = level * (0.47 + 0.52 * fibre);
  if (p_pass > 1.5) {
    a = smoothstep(0.24, 0.8, fibre) * level;
    warm = c2 * 1.22;
  }
  if (PIXEL > 0.0) {
    warm *= 0.65 + 0.5 * level;
    a = step(p_pass > 1.5 ? 0.28 : 0.12, a);
  }
  return vec4(warm, fillw(mask, 0.36) * a);
}`,
});
