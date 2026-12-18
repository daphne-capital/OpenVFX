import { defineShape } from '../core/define.ts';

export const waterLock = defineShape({
  name: 'water-lock',
  about: 'A tapered lock of fibres with a loose filament pulling away from its edge.',
  params: { width: 0.1, bend: 0.4, phase: 0, turns: 4, motion: 1, shade: 0.2, split: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float t = 6.2831853 * U;
  float a = y * p_turns + p_phase;
  float wave = mix(sin(a), sin(a - t), p_motion);
  float twist = mix(cos(1.73 * a), cos(1.73 * a - 2.0 * t), p_motion);
  float x = uv.x - p_bend * (0.77 * wave + 0.23 * twist);
  float tip = max(0.0, 1.0 - y * y * 1.12);
  float radius = p_width * sqrt(tip) * (0.88 + 0.19 * twist + 0.14 * y);
  float fork = p_split * tip * (wave - 0.35) * (1.0 - 0.52 * abs(uv.x - x));
  float body = abs(x) - radius;
  float fine = abs(x - fork) - radius * 0.32;
  float d = max(abs(y) - 0.94, min(body, fine));
  float rim = smoothstep(-0.24, 0.58, -x / max(radius, 0.001));
  vec3 fibre = mix(c0, c1, 0.5 + 0.5 * wave);
  vec3 sheen = mix(c0, c2, 0.55 + 0.4 * twist);
  float shine = fine < body ? 0.69 : rim * (0.8 + 0.18 * wave);
  vec3 col = mix(fibre * p_shade, sheen, shine);
  return vec4(inked(col, d * 2.8), fillw(d, p_width));
}`,
});
