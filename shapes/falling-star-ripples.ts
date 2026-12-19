import { defineShape } from '../core/define.ts';

export const wishStar = defineShape({
  name: 'wish-star-facet',
  about: 'A five-pointed star with alternating cut faces and a bright inset.',
  params: { notch: 0.41 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.x, uv.y + 0.00001);
  float wedge = fract(a / 1.25663706 + 0.5) - 0.5;
  float t = abs(wedge) * 1.25663706;
  vec2 q = 1.35 * length(uv) * vec2(cos(t), sin(t));
  vec2 side = p_notch * vec2(0.809017, 0.587785) - vec2(0.85, 0.0);
  float d = dot(q - vec2(0.85, 0.0), normalize(vec2(side.y, -side.x)));
  vec3 face = mix(c1, c0, 0.28 + 0.65 * step(0.0, wedge));
  face = mix(face, c2, 1.0 - smoothstep(-0.15, -0.09, d));
  return vec4(inked(face, d), max(fillw(d, 0.36), EDGE * 0.45 * halo(max(0.0, d), 0.12)));
}`,
});

export const starlitCrest = defineShape({
  name: 'starlit-crest',
  about: 'A gently uneven water crest with a luminous lip and trailing reflected light.',
  params: { width: 0.06, phase: 0, ebb: 0, span: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float wave = sin(5.0*a + p_phase + 2.0*U) + 0.55*cos(9.0*a - 3.0*U);
  float glint = 0.5 + 0.5*sin(3.0*a + p_phase + 3.0*U + wave);
  float r = length(uv) - p_span*(0.755 + 0.009*wave);
  float w = max(0.001, min(0.235, max(1.25*PIXEL, p_span*p_width * (0.93 + 0.52*glint) * (EDGE < 0.2 ? 1.45 : 1.12))));
  float d = abs(r) - 0.5*w;
  float coverage = fillw(d, 0.15);
  float reflection = halo(abs(r + w*0.6), w*1.8) * (1.0 - smoothstep(0.86, 0.99, length(uv)));
  vec3 crest = mix(c0, c2, smoothstep(0.2, 1.0, glint) * smoothstep(-w, 0.2*w, r));
  vec3 col = mix(c1, crest, smoothstep(-0.48*w, 0.04*w, r));
  float keep = 1.0 - smoothstep(0.0, 0.12, p_ebb - glint);
  return vec4(inked(col, d * max(1.0, 0.23/w)), max(coverage, EDGE*0.61*reflection)*keep);
}`,
});
