import { defineShape } from '../core/define.ts';

/** The same torn edge in both halves, mirrored only along the stick. */
export const crayonPiece = defineShape({
  name: 'crayon-piece',
  about: 'A broken wax stick with a striped paper cuff and a worn point on the right half.',
  params: { side: 1, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  float y = uv.y;
  float tooth = abs(fract(y * 1.6 + 0.28) - 0.5) * 0.32 - 0.08;
  float crack = -0.78 - x + p_side * (tooth + y * 0.055) - (1.0 - p_open) * 0.08;
  float tip = step(0.0, p_side);
  float endX = mix(0.77, 0.9, tip);
  float taper = tip * max(0.0, x - 0.38);
  float rim = x - mix(0.57, 0.27, tip) + y * y * 0.065;
  float paper = 1.0 - smoothstep(-0.015, 0.015, rim);
  float wall = abs(y) - 0.7 + taper - paper * 0.07;
  float d = max(max(crack, x - endX), wall * 0.42);
  float stripes = min(abs(rim + 0.13) - 0.052, abs(rim + 0.28) - 0.025);
  vec3 sleeve = mix(c0, c1, 1.0 - smoothstep(-0.01, 0.01, stripes));
  vec3 paint = mix(c2, sleeve, paper);
  paint = mix(paint, c1, 0.62 * (1.0 - smoothstep(-0.42, -0.35, y)));
  float shine = abs(y - 0.41 + taper * 0.7) - 0.065;
  paint = mix(paint, c2, 0.65 * (1.0 - smoothstep(-0.015, 0.015, shine)));
  paint = mix(paint, c2, p_open * 0.78 * smoothstep(-0.14, -0.08, crack));
  return vec4(inked(paint, d * 1.6), fillw(d, 0.35));
}`,
});
