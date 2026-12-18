import { defineShape } from '../core/index.ts';

export const trickSleeve = defineShape({
  name: 'trick-sleeve',
  about: 'Gathered fabric, two cuff buttons and the elliptical opening at the wrist.',
  params: { width: 1, bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Positive x runs up the arm; y is across the opening.
  float x = dot(uv, vec2(-0.8, 0.6));
  float y = dot(uv, vec2(0.6, 0.8)) / p_width - p_bend * x * x;
  float fold = sin(19.0*x + 3.0*y);
  float breadth = 0.196 + 0.138*x + 0.017*fold + 0.029*sin(8.0*x);
  float cloth = max(abs(y) - breadth, max(0.1 - x, x - 0.81 + 0.46*y*y));
  float seam = x + 0.63*y*y;
  float band = max(max(abs(y)-0.235, seam-0.242), -x);
  float rim = length(vec2(x*2.28, y)) - 0.235;
  float d = min(cloth, min(band, rim));
  float crease = abs(y + 0.095 + 0.13*(x-0.4) + 0.03*fold) - 0.032;
  vec3 fabric = mix(c0, c1, 0.36 + 0.32*y/breadth);
  fabric = mix(fabric, c0, fillw(crease, 0.05));
  fabric = mix(fabric, c1, fillw(abs(y-0.16+0.065*fold)-0.023, 0.06));
  vec3 trim = mix(c1, c2, fillw(abs(seam-0.205)-0.016, 0.04));
  float button = min(length(vec2(seam-0.3,y-0.075)),length(vec2(seam-0.405,y-0.089)));
  fabric = mix(fabric, c0*0.4, fillw(button-0.047, 0.05));
  fabric = mix(fabric, c2, fillw(button-0.034, 0.04));
  vec3 col = mix(fabric, trim, fillw(band, 0.15));
  col = mix(col, c2, fillw(rim, 0.18));
  col = mix(col, c0*0.28, fillw(rim+0.032, 0.12));
  return vec4(inked(col, d), fillw(d, 0.22));
}`,
});
