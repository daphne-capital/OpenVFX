import { defineShape } from '../core/define.ts';

// The internal reflection is strongest on the side facing the light. A second,
// thinner edge on the far side catches the next surface of the lens.
export const glareRing = defineShape({
  name: 'sliding-solar-reflection',
  about: 'A hollow lens reflection with a coloured lip and an opposing inner crescent.',
  params: { width: 0.12, echo: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float facing = 0.5 + 0.5 * uv.x / max(0.001, r);
  float lip = facing * facing * facing;
  float w = p_width * (0.71 + 0.94 * lip);
  float d = r - 0.77 + w * 0.28;
  float edge = stroke(d, w);
  float second = stroke(r - 0.59, 0.42 * p_width) * p_echo;
  float colour = smoothstep(-0.5, 0.46, d / max(w, 0.001));
  vec3 glass = mix(c1, c0, colour);
  glass = mix(glass, c2, lip * (1.0 - colour) * 0.88);
  if (EDGE <= 0.2) {
    second *= 1.0 - step(0.34, facing);
    return vec4(mix(glass, c2, second), max(edge, second));
  }
  float scatter = halo(abs(d), w + 0.054) * (0.35 + 0.37 * lip);
  float veil = halo(abs(r - 0.61), 0.21) * (0.12 + 0.14 * lip);
  second *= 0.78 * (1.0 - facing);
  float reflection = max(max(edge * (0.73 + 0.27 * lip), second), max(scatter, veil));
  return vec4(mix(glass, c2, second), reflection * (1.0 - smoothstep(0.84, 0.97, r)));
}`,
});

export const sunGlint = defineShape({
  name: 'sliding-solar-glint',
  about: 'Tapered diffraction rays in long and short pairs around a hot solar centre.',
  params: { pairs: 5, radius: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float angle = atan(uv.y, uv.x + 0.00001);
  float spoke = cos(angle * (2.0 * p_pairs));
  float tip = pow(max(0.0, 0.5 + 0.5 * spoke), 3.2);
  float reach = 0.68 + 0.22 * cos(angle * 2.0);
  float d = r - mix(p_radius, reach, tip);
  float a = fillw(d, 0.27);
  if (EDGE > 0.2) a = max(a, halo(max(0.0, r - p_radius), 0.31) * 0.78);
  vec3 tint = mix(c0, c1, smoothstep(p_radius, 0.72, r));
  return vec4(mix(c2, tint, smoothstep(0.0, p_radius, r)), a);
}`,
});
