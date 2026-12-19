import { defineShape } from '../core/define.ts';

// The two passes pull back to the same flat piece of fabric. The stitches and
// the advancing stain then follow the creases rather than sliding over them.
export const midairCloth = defineShape({
  name: 'midair-cloth',
  about: 'A hemmed silk square with a rippling edge and a wash of dye along the weave.',
  params: { phase: 0, curl: 1, dyed: 0, front: 0, seam: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.075 * uv.y - 0.055 * sin(3.2 * uv.y + p_phase * 0.71);
  float roll = 4.8 * x - p_phase;
  float breadth = 0.624 + 0.054 * cos(roll + 0.75) - 0.043 * cos(3.7 * x);
  float y = (uv.y - p_curl * (0.135 * sin(roll) + 0.036 * sin(roll * 1.86 + 0.7))) / breadth;
  float s = x / 0.793;
  vec2 edge = (abs(vec2(s, y)) - 1.0) * vec2(0.793, breadth);
  vec2 corner = edge + 0.035;
  float d = min(max(corner.x, corner.y), 0.0) + length(max(corner, vec2(0.0))) - 0.035;
  float crease = roll * 1.64 + 0.97 * y + 0.52 * sin(3.2 * y + x);
  float ridge = cos(crease) + 0.33 * sin(crease * 2.0 + 0.5) + 0.23 * sin(roll - 1.7 * y);
  float shade = smoothstep(-1.23, 0.94, ridge);
  float satin = smoothstep(0.73, 1.26, ridge);
  vec3 dry = mix(c1, c2, 0.54 + 0.46 * shade);
  vec3 wet = mix(c1, c0, 0.22 + 0.78 * shade);
  vec3 cloth = mix(dry, wet, p_dyed) * (0.79 + 0.21 * shade);
  cloth = mix(cloth, c2, 0.32 * satin);
  float hem = stroke(d + p_seam, 0.037);
  float thread = edge.x > edge.y ? y : s;
  float stitch = stroke(d + 0.49 * p_seam, 0.021) * smoothstep(-0.4, 0.15, cos(thread * 48.0));
  cloth = mix(cloth, mix(c1, c2, p_dyed), max(hem * 0.94, stitch));
  float wick = s + y * 0.24 + 0.063 * sin(y * 8.2 + s * 3.7) + 0.035 * cos(y * 21.0 - s * 8.0);
  float stain = wick - p_front;
  cloth = mix(cloth, c2, p_dyed * 0.74 * stroke(stain + 0.047, 0.048));
  float coverage = mix(1.0, fillw(stain, 0.24), p_dyed);
  return vec4(inked(cloth, d), fillw(d, 0.3) * coverage);
}`,
});
