import { defineShape } from '../core/define.ts';

/** A single length of fabric doubled back on itself, seen just above the folded edge. */
export const foldedLinen = defineShape({
  name: 'folded-linen',
  about: 'A padded fold with a tucked lip, a woven border and two narrow selvedge stripes.',
  params: { side: 1, dip: 0.075, hem: 0.085, twist: 0, depth: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  float y = uv.y + p_dip * (1.0 - x*x) - p_twist * x * x * x;
  y += 0.038 * sin(7.0*x + p_side) + 0.022 * sin(13.0*x + 3.0*y);
  // Measure the rounded end in the same units as the face, despite the wide quad.
  float top = smoothstep(0.02, 0.71, y);
  x = (x - top * p_side * 0.048) * (1.0 + 0.055 * top);
  vec2 q = abs(vec2(x * 4.0, y)) - vec2(3.03, 0.24);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.48;
  float face = y - (0.68 - p_depth) + 0.05*x;
  float ridge = smoothstep(-0.22, 0.035, face);
  float seam = y + 0.13 + 0.14 * x - 0.105 * smoothstep(0.43, 0.84, x);
  float pocket = smoothstep(-0.69, 0.38, x) * fillw(abs(seam) - 0.112, 0.07);
  float curl = smoothstep(0.41, 0.83, x) * fillw(abs(seam) - 0.215, 0.12);
  float shade = 0.62 + 0.29 * smoothstep(-0.69, -0.12, y) - 0.24 * pow(abs(x), 4.0);
  vec3 fabric = mix(c0 * shade, mix(c0, c2, 0.31), ridge);
  fabric = mix(fabric, c0 * 0.26, max(pocket, curl));
  fabric = mix(fabric, c2, 0.28 * fillw(abs(seam - 0.155) - 0.044, 0.05) * smoothstep(-0.46, 0.33, x));
  // The border wraps over the shoulder and turns under the bottom edge.
  float band = x + 0.6 - 0.045 * ridge + 0.024 * y * y;
  float stripe = min(abs(band) - p_hem * 0.52, abs(band - p_hem * 1.14) - p_hem * 0.16);
  fabric = mix(fabric, c1 * shade, 0.88 * fillw(stripe * 4.0, 0.09));
  float stitch = fillw(abs(y + 0.48) - 0.031, 0.036) * smoothstep(0.18, 0.36, abs(fract(x*15.0)-0.5));
  fabric = mix(fabric, c2, 0.43 * stitch);
  return vec4(inked(fabric, d * 0.52), fillw(d, 0.24));
}`,
});
