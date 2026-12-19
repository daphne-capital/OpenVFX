import { defineShape } from '../core/define.ts';

// Sample the floor in corridor coordinates: waves get closer as they turn away.
export const hallMist = defineShape({
  name: 'hall-mist',
  about: 'A retreating sheet of fog on a curved floor, with a ragged trailing edge.',
  params: { phase: 0, bend: 0.68, span: 0.73, retreat: 0, drift: 0, churn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float s = clamp((uv.y + 0.76) / 0.94, 0.0, 1.0);
  float breadth = p_span * (1.0 - 0.88 * s);
  float x = (uv.x - p_bend * (s*s*s - 0.22)) / breadth;
  vec2 q = vec2(x * 1.9 + p_phase, -4.0 * log(1.0 - 0.86 * s) - p_drift);
  float curl = vnoise(q + vec2(0.0, p_phase));
  float n = fbm(q * vec2(1.2, 2.7) + p_churn * vec2(curl, 1.8 * curl));
  float side = (abs(x) - 0.78 + (0.5 - n) * 0.62 * p_churn) * breadth;
  float back = -0.78 + 1.2 * p_retreat - uv.y + (0.54 - n) * breadth * 0.54;
  float d = max(side, max(back, uv.y - 0.18));
  float ridge = smoothstep(0.34, 0.72, n);
  vec3 col = mix(c1, c0, 0.18 + 0.78 * ridge);
  col = mix(col, c2, smoothstep(0.55, 0.86, n) * 0.68);
  float a = EDGE > 0.2 ? fillw(d, 0.46) * (0.22 + 0.61 * ridge) : fill(d);
  return vec4(inked(col, d * 2.5), a);
}`,
});

export const hallRoll = defineShape({
  name: 'hall-roll',
  about: 'A low bank of vapour with a rolling crest and torn skirts.',
  params: { phase: 0, roll: 0, churn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(3.2, 1.65) + vec2(p_phase, -p_roll);
  float swirl = vnoise(q + vec2(p_roll * 0.55, p_phase));
  float n = fbm(q + vec2(1.4 * swirl, 2.1 * swirl) * p_churn);
  float d = length(vec2(uv.x, uv.y * 1.08)) - 0.63 + (0.5 - n) * 0.65 * p_churn;
  float crest = 0.4 * uv.y + n + 0.14 * swirl;
  vec3 col = mix(c1, c0, smoothstep(0.18, 0.64, crest));
  col = mix(col, c2, smoothstep(0.62, 1.06, crest));
  float a = EDGE > 0.2 ? fillw(d, 0.85) * (0.22 + 0.68 * smoothstep(0.2, 0.74, n)) : fill(d);
  return vec4(inked(col, d * 1.7), a);
}`,
});
