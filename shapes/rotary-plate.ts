import { defineShape } from '../core/define.ts';

// Fold the circumference into a single socket. Leave the index socket solid.
export const rotaryPlate = defineShape({
  name: 'rotary-plate',
  about: 'A perforated annulus with rolled rims and a solid socket for the return pin.',
  params: { count: 10, width: 0.28, bore: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float pitch = 6.2831853 / p_count;
  float sector = floor(a / pitch + 0.5);
  float da = a - sector * pitch;
  float h = p_width * 0.5;
  float rail = abs(r - 0.71) - h;
  float bore = length(vec2(r*cos(da) - 0.71, r*sin(da))) - h*p_bore;
  float d = abs(sector) < 0.5 ? rail : max(rail, -bore);
  float rim = smoothstep(0.0, 0.24*h, -d);
  float bevel = smoothstep(-h, h, r - 0.71);
  vec3 metal = mix(c1, c0, 0.18 + 0.82*bevel);
  vec3 face = mix(c2, metal, rim);
  if (abs(sector) < 0.5) face = mix(c2, c0, rim * 0.24);
  return vec4(inked(face, d*3.0), fillw(d, 0.14));
}`,
});
