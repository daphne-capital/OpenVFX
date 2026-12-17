import { defineShape } from '../core/define.ts';

export const hotBillet = defineShape({
  name: 'hot-billet',
  about: 'A forged bar with clipped corners, a glowing bevel and a brushed reflection across the upper face.',
  params: { phase: 0, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= vec2(1.25, 1.5);
  vec2 a = abs(uv);
  float d = max(max(a.x - 0.94, a.y - 0.81), a.x + 0.17 * a.y - 1.01);
  float hot = 1.0 - smoothstep(0.24, 0.85, abs(uv.x + 0.09 * sin(p_phase)));
  float gloss = 1.0 - smoothstep(0.02, 0.17, abs(uv.x - 0.09 * uv.y - 0.64 * sin(p_phase)));
  float brush = vnoise(uv * vec2(7.0, 33.0) + PLAY * 7.0);
  float face = smoothstep(0.14, 0.21, uv.y);
  vec3 metal = mix(c1, c0, hot * (0.64 + 0.19 * brush));
  metal *= 0.47 + 0.35 * face + 0.18 * brush;
  metal = mix(metal, c2, face * (0.65 * gloss + 0.26 * hot));
  float bevel = max(stroke(uv.y - 0.19, 0.15), stroke(uv.y - 0.7, 0.09));
  metal = mix(metal, c2, bevel * (0.35 + 0.65 * hot));
  return vec4(inked(metal * p_heat, d * 2.0), fillw(d, 0.1));
}`,
});

export const convectionWarp = defineShape({
  name: 'convection-warp',
  about: 'Sideways refraction in turbulent columns leaving a narrow heated surface.',
  params: { span: 1, height: 2, strength: 0.1, curls: 1, cells: 4, phase: 0 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  vec2 f = q / vec2(p_span, p_height);
  float mask = smoothstep(0.0, 0.14, f.y) * (1.0 - smoothstep(0.37, 1.0, f.y));
  mask *= 1.0 - smoothstep(0.44, 1.0, abs(f.x));
  float x = f.x * p_cells + PLAY * 12.0;
  float y = f.y * p_curls * 10.0;
  float wave = sin(y - 2.0 * p_phase + 2.4 * cos(x - p_phase));
  float fold = sin(2.7 * y + 1.4 * x - 3.0 * p_phase + wave);
  return vec2(wave + 0.42 * fold, 0.25 * fold) * mask * p_strength * UNIT * 0.5;
}`,
});
