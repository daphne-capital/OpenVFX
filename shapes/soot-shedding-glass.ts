import { defineShape } from '../core/define.ts';

export const clearedPane = defineShape({
  name: 'soot-cleared-pane',
  about: 'A transparent pane with bevels and a pair of travelling reflections.',
  params: { height: 0.7, shine: 0, band: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = abs(uv) - vec2(0.87, p_height - 0.045);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.045;
  float edge = fillw(abs(d + 0.026) - max(0.025, 0.57 * PIXEL), 0.06);
  float bevel = fillw(abs(d + 0.067) - 0.009, 0.035);
  float x = uv.x - uv.y * 0.51;
  float line = x - p_shine;
  float reflection = min(abs(line) - p_band, abs(line - 1.65*p_band) - 0.22*p_band);
  float band = fillw(reflection, 0.12) * fillw(d + 0.08, 0.04);
  float slant = smoothstep(-0.55, 0.66, uv.y - 0.45*uv.x);
  vec3 rim = mix(c1, c0, slant);
  rim = mix(rim, c2, fillw(abs(d + 0.014) - 0.009, 0.04));
  vec3 tint = mix(c0, c2, smoothstep(-p_band, p_band, line));
  float wash = EDGE > 0.2 ? 0.13 * fillw(d, 0.07) : 0.0;
  float alpha = max(max(edge, bevel), max(wash, band * (EDGE > 0.2 ? 0.58 : 1.0)));
  return vec4(mix(tint, rim, max(edge, bevel)), alpha);
}`,
});

export const sootCrust = defineShape({
  name: 'soot-crust',
  about: 'A porous coat of soot with a crumbling upper lip and vertical tracks of loose powder.',
  params: { height: 0.7, phase: 0, progress: 0, rough: 0.1, grain: 12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.81) * p_grain + vec2(p_phase, 2.1);
  float clods = vnoise(q * 0.47);
  float grit = vnoise(q * 2.4);
  float dust = hash21(floor(q * 5.0));
  float lanes = 0.61*sin(uv.x*6.4 + p_phase) + 0.39*sin(uv.x*15.0 - p_phase);
  float depth = 0.5 - uv.y / (2.0 * (p_height - 0.077));
  float front = p_progress - depth - p_rough * (lanes + 0.64*(clods - 0.5) + 0.39*(grit - 0.5));
  float border = max(abs(uv.x) - 0.836, abs(uv.y) - p_height + 0.077);
  float holes = (0.38*clods + 0.44*grit + 0.18*dust - 0.82) * 0.4;
  float d = max(border, max(holes, front));
  float ash = smoothstep(0.32, 0.82, 0.57*clods + 0.28*grit + 0.15*dust);
  vec3 carbon = mix(c2, c1, 0.12 + ash * 0.62);
  vec3 rgb = mix(carbon, c0, (0.22 + 0.62*dust) * smoothstep(-0.064, 0.0, front));
  return vec4(inked(rgb, d * 3.5), fillw(d, 0.045));
}`,
});
