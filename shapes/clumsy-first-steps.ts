import { defineShape } from '../core/define.ts';

export const learnerBoot = defineShape({
  name: 'learner-boot',
  about: 'High ankle, padded toe, two lace bands and a contrasting rubber sole.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv - vec2(-0.39, 0.14)) - vec2(0.23, 0.43);
  float cuff = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.19;
  vec2 b = abs(uv - vec2(0.02, -0.23)) - vec2(0.57, 0.19);
  float toe = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.26;
  float d = min(cuff, toe);
  vec2 sole = abs(uv - vec2(0.02, -0.61)) - vec2(0.76, 0.075);
  float tread = length(max(sole, 0.0)) + min(max(sole.x, sole.y), 0.0) - 0.095;
  vec3 col = mix(c0, c1, fillw(0.52 - uv.y, 0.18));
  col = mix(col, c2, fillw(0.46 - uv.x + uv.y * 0.12, 0.25));
  float lace = max(abs(abs(uv.x + 0.01 + uv.y * 0.32) - 0.14) - 0.047, abs(uv.y - 0.1) - 0.14);
  col = mix(col, c2, fillw(lace, 0.1));
  col = mix(col, c1, fillw(tread, 0.25));
  d = min(d, tread);
  return vec4(inked(col, d), fill(d));
}`,
});

export const learnerCab = defineShape({
  name: 'learner-cab',
  about: 'Rounded balance pod with a wraparound visor and two watchful eyes.',
  params: { gaze: 0, blink: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) - vec2(0.52, 0.42);
  float d = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.37;
  vec2 q = uv - vec2(0.14, 0.03);
  vec2 b = abs(q) - vec2(0.39, 0.12);
  float visor = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.32;
  vec3 col = mix(c0, c1, fillw(visor, 0.5));
  vec2 eye = vec2(abs(abs(q.x - 0.08) - 0.26), max(0.0, abs(q.y - p_gaze) - p_blink * 0.12));
  col = mix(col, c2, fillw(length(eye) - (0.05 + p_blink * 0.055), 0.13));
  col = mix(col, c2, fillw(length(uv - vec2(-0.71, 0.02)) - 0.083, 0.1));
  return vec4(inked(col, d), fill(d));
}`,
});

export const learnerStrut = defineShape({
  name: 'learner-strut',
  about: 'A rounded piston with a sliding collar at one end.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.64, 0.36);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.27;
  vec3 col = mix(c0, c1, fillw(uv.x + 0.12, 0.35));
  col = mix(col, c2, fillw(abs(uv.x + 0.24) - 0.07, 0.13));
  return vec4(inked(col, d), fill(d));
}`,
});
