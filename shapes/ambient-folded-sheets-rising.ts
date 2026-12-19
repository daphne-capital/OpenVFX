import { defineShape } from '../core/define.ts';

// Oblique view: the upper surface recedes to the right. Below its lip the
// cloth doubles back twice, with the return tucked short of the outer fold.
export const foldedLinen = defineShape({
  name: 'ambient-folded-sheets-rising',
  about: 'A softly bowed bundle of folded linen with a turned-in edge and twin woven selvedge stripes.',
  params: { bow: 0, phase: 0, trim: 0.05, linen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y + p_bow * (0.38 - uv.x * uv.x)
    + 0.028 * sin(6.0 * uv.x + p_phase) + 0.11 * uv.x;
  float depth = smoothstep(-0.27, 0.65, y);
  float x = uv.x - 0.36 * (depth - 0.5) + 0.018 * sin(5.0*y + p_phase);
  float lip = -0.105 + 0.035 * sin(x * 5.0 + p_phase);
  float f = y - lip;
  float inset = 0.048 * smoothstep(0.28, 0.39, -f);
  float endFold = 0.044 * exp(-200.0 * (f + 0.22) * (f + 0.22));
  vec2 q = vec2(abs(x) - 0.72 + inset + endFold, abs(y + 0.025) - 0.695) + vec2(0.082);
  float d = length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.082;
  float corner = smoothstep(0.49,0.74,abs(x));
  float crease = f + 0.23 + 0.038 * x + 0.04 * sin(3.2*x + p_phase);
  float seam = 1.0 - smoothstep(0.012,0.065,abs(crease));
  float top = smoothstep(-0.11,0.075,f);
  float ridge = 0.5 + 0.5 * cos(15.0 * x + 1.6 * y + p_phase);
  float tuck = smoothstep(-0.55,-0.31,f) * (1.0 - smoothstep(-0.27,-0.12,f));
  // Diffuse reflection on undyed fabric; dyed cloth keeps the supplied hue.
  float highlight = max(c0.r,max(c0.g,c0.b));
  vec3 fibre = mix(c0,vec3(highlight),p_linen * 0.82) / mix(1.0,max(0.12,highlight),p_linen);
  vec3 cloth = mix(fibre, c2, 0.08 + 0.12 * ridge * ridge + 0.17 * corner);
  vec3 edge = mix(c2, c1, 0.23 + 0.39 * tuck + 0.26 * corner);
  edge = mix(edge, fibre, 0.78 * exp(-84.0 * (f+0.095)*(f+0.095)) + 0.72 * exp(-85.0 * (f+0.39)*(f+0.39)));
  vec3 col = mix(edge, cloth, top);
  col = mix(col, c1 * 0.55, 0.85 * seam + 0.13 * smoothstep(0.52,0.68,y));
  col *= 1.0 - 0.23 * smoothstep(0.42,0.71,-y);
  float a = x - 0.48 - 0.025 * sin(f * 6.0 + p_phase);
  float line = min(abs(a) - p_trim * 0.5, abs(a + p_trim + 0.026) - p_trim * 0.19);
  col = mix(col, mix(c1,c2,0.38 * top), 0.84 * fillw(line,0.08));
  return vec4(inked(col, d * 1.6), fillw(d, 0.3));
}`,
});
