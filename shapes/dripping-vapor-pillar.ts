import { defineShape } from '../core/define.ts';

/** A hanging bank of mist: broad at the feed, breaking into uneven fingers at the wet end. */
export const vaporPillar = defineShape({
  name: 'dripping-vapor-pillar',
  about: 'Rolling folds of condensing mist with a scalloped lip and a tapering tongue.',
  params: { phase: 0, curl: 0.5, drift: 0, swell: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.5 - 0.5 * uv.y;
  float wave = 15.0 * h - p_drift + p_phase;
  float turn = sin(wave + 1.3 * sin(6.0 * h + p_phase));
  float x = uv.x - p_curl * (0.14 * turn + 0.08 * sin(8.0 * h - p_phase));
  vec2 q = vec2(x * 3.7 + 9.0, h * 8.0 + p_phase);
  vec2 roll = vec2(cos(wave), sin(wave));
  float fold = fbm(q + 0.54 * roll);
  float fringe = vnoise(2.4 * q + roll.yx);
  float breadth = 0.56 - 0.31 * h + 0.105 * cos(wave + 2.4 * x);
  breadth += 0.36 * (fold - 0.5) + 0.12 * (fringe - 0.5);
  float side = abs(x) - breadth * p_swell;
  float cap = 0.065 + 0.37 * x * x - h + 0.115 * (0.5 - fold) + 0.027 * cos(16.0 * x + turn);
  float fingers = 0.065 * cos(14.0 * x + turn) + 0.032 * sin(29.0 * x + p_phase);
  float base = h - 0.752 + 0.18 * abs(x) - fingers;
  float d = max(side, max(cap, base) * 2.5);
  float bands = fold + 0.24 * sin(8.0 * x + 3.0 * fold + turn) - 0.25 * x;
  float soft = 0.025 + 0.23 * EDGE;
  vec3 tint = mix(c1, c0, smoothstep(0.36 - soft, 0.36 + soft, bands));
  tint = mix(tint, c2, smoothstep(0.66 - soft, 0.66 + soft, bands));
  float opacity = mix(1.0, 0.48 + 0.44 * fold, EDGE);
  return vec4(inked(tint, d), fill(d) * opacity);
}`,
});
