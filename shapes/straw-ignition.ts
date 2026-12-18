import { defineShape } from '../core/define.ts';

// A tongue folds back on itself as the hot centre lifts. The notch runs up
// one side rather than moving the foot away from the fuel.
export const strawLick = defineShape({
  name: 'straw-lick',
  about: 'A fork of flame with a rolling shoulder, a narrow tip and a hot inner tongue.',
  params: { phase: 0, curl: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.37, 1.26);
  float h = clamp(0.5 + 0.5 * q.y, 0.0, 1.0);
  float wave = p_phase - 7.5 * h;
  float x = q.x - p_curl * h * (sin(wave) + 0.35 * sin(1.7 * wave));
  float width = 0.72 * pow(1.0 - h, 0.8) * smoothstep(0.0, 0.16, h);
  width *= 1.0 + 0.17 * sin(11.0 * h - p_phase);
  float body = max(abs(x) - width, abs(q.y + 0.015) - 0.96);
  float barb = length(vec2((x + 0.44 + 0.17 * h) * 1.8, q.y + 0.21)) - 0.43;
  float d = min(body, barb);
  float heat = abs(x - 0.07 * sin(wave)) + 0.91 * h;
  vec3 rgb = mix(c0, c1, smoothstep(0.33, 0.39, heat));
  rgb = mix(rgb, c2, smoothstep(0.58, 0.79, heat));
  return vec4(inked(rgb, d), max(fill(d), EDGE * 0.34 * halo(max(0.0, d), 0.16)));
}`,
});
