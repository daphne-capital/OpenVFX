import { defineShape } from '../core/index.ts';

// The heel of the brush is the pivot. Each strand bends a little more at its free end.
export const strawBroom = defineShape({
  name: 'straw-broom',
  about: 'Bound straw fan with split tips, a wrapped neck and a long polished handle.',
  params: { lean: 0.4, fan: 0.32, bend: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = vec2(sin(p_lean), cos(p_lean));
  vec2 b = vec2(a.y, -a.x);
  vec2 base = uv - vec2(-0.29, -0.74);
  vec2 v = vec2(dot(base, b), dot(base, a));
  float shaft = length(vec2(v.x, v.y-clamp(v.y, 0.53, 1.65))) - 0.055;
  float grip = length(vec2(v.x, v.y-clamp(v.y, 1.47, 1.64))) - 0.07;
  vec3 wood = mix(c1, c0, smoothstep(-0.049, 0.04, v.x));
  wood = mix(wood, c2, fillw(grip, 0.08));
  float t = clamp(1.0-v.y/0.60, 0.0, 1.0);
  float halfFan = mix(0.087, p_fan, t * t * (1.7-0.7*t));
  float across = (v.x + p_bend*t*t) / halfFan;
  float strand = fract(5.5*across+0.5);
  float split = 0.085 * (1.0-smoothstep(0.0, 0.18, min(strand, 1.0-strand)));
  float ends = 0.055*across*across + split + 0.012*sin(13.0*across);
  float straw = max((abs(across)-1.0)*halfFan, max(ends-v.y, v.y-0.60));
  vec3 strawCol = mix(c0, c2, smoothstep(-0.9, 0.7, across)*0.78);
  strawCol = mix(strawCol, c1, 0.48*smoothstep(0.71, 0.98, strand)*t);
  float tie = max(abs(v.x)-halfFan-0.016, abs(v.y-0.49)-0.073);
  vec3 twine = mix(c1, c2, 1.0-smoothstep(0.008, 0.022, abs(v.y-0.49)));
  vec3 col = mix(wood, strawCol, fillw(straw, 0.2));
  col = mix(col, twine, fillw(tie, 0.10));
  float d = min(min(straw, tie), min(shaft, grip));
  return vec4(inked(col, d*1.8), fillw(d, 0.12));
}`,
});
