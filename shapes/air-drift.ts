import { defineShape } from '../core/define.ts';

export const airFolds = defineShape({
  name: 'air-drift-folds',
  about: 'Sliding crescents of reflected light stand in for displaced detail on a plain backdrop.',
  params: { phase: 0, curl: 1, strength: 1, count: 5, width: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y + 0.14*p_curl*sin(4.2*uv.x - p_phase + 2.1*uv.y);
  float band = y*p_count*0.62 + 0.055*p_strength*sin(9.0*uv.x - p_phase*3.0);
  float row = floor(band + 0.5);
  float x = uv.x - 0.38*sin(row*4.0 + p_phase);
  float mask = max(0.0, 1.0 - x*x*3.1 - y*y*1.85);
  float d = abs(band - row) / (0.62*p_count) - p_width*mask;
  float a = fillw(d, 0.08) * smoothstep(0.0, 0.14, mask);
  vec3 hue = mix(c0, c1, smoothstep(-0.3, 0.32, x));
  return vec4(mix(hue, c2, 0.5 + 0.5*sin(3.2*row + x*5.0)), a);
}`,
});

// Horizontal shear at different depths. All time terms are periodic so that the
// displaced picture and its drawn substitute return to the same place together.
export const airDrift = defineShape({
  name: 'air-drift',
  about: 'A floating pocket of air with fine ripples inside a slower cross current.',
  warp: true,
  params: { span: 1.5, height: 1, offset: 0, lift: 0, phase: 0, curl: 1, strength: 0.1, count: 5 },
  glsl: `vec2 warp(vec2 uv) {
  vec2 local = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  vec2 q = (local - vec2(p_offset, p_lift)) / vec2(p_span, p_height);
  float crossWind = sin(4.2*q.x - p_phase + 2.1*q.y);
  float y = q.y + 0.14*p_curl*crossWind;
  float envelope = 1.0 - smoothstep(0.18, 1.0, length(vec2(q.x, y)));
  float wave = y*p_count*3.14159 + 1.4*sin(3.1*q.x - p_phase) + p_phase*2.0;
  float detail = sin(wave*2.0 + 5.0*q.x - p_phase*3.0 + sin(7.0*y + p_phase));
  vec2 push = vec2(sin(wave) + 0.34*detail, 0.48*cos(wave + crossWind) + 0.21*detail);
  return push * (p_strength * envelope * UNIT * 0.5);
}`,
});
