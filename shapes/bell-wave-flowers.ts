import { defineShape } from '../core/define.ts';

export const gardenBell = defineShape({
  name: 'garden-bell',
  about: 'A cast bell with a hanging eye, polished shoulder and flared rolled lip.',
  params: { tongue: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float eye = abs(length(uv - vec2(0.0, 0.68)) - 0.144) - 0.057;
  float tongue = length(uv - vec2(p_tongue, -0.63)) - 0.165;
  float crown = length(vec2(x, max(0.0, y - 0.068))) - 0.485;
  float flare = pow(clamp((0.07 - y) / 0.6, 0.0, 1.0), 2.6);
  float body = max(crown - 0.284 * flare, -0.55 - y);
  float lip = length(vec2(max(x - 0.738, 0.0), y + 0.537)) - 0.085;
  float d = min(min(body, lip), min(eye, tongue));
  float side = uv.x / (0.485 + 0.284 * flare);
  vec3 metal = mix(c0, c1, smoothstep(-0.16, 0.66, side));
  float shine = 1.0 - smoothstep(0.05, 0.23, abs(side + 0.51 + y * 0.21));
  metal = mix(metal, c2, shine * smoothstep(-0.38, -0.15, y));
  metal = mix(metal, c1, 1.0 - smoothstep(0.024, 0.048, abs(y + 0.325)));
  if (lip < 0.0) metal = mix(c0, c2, smoothstep(-0.59, -0.47, y));
  if (tongue < 0.0 && lip > 0.0) metal = mix(c1, c0, smoothstep(-0.76, -0.66, y));
  return vec4(inked(metal, d), fill(d));
}`,
});

export const meadowBloom = defineShape({
  name: 'meadow-bloom',
  about: 'Six rounded petals surrounding a contrasting raised pollen disc.',
  params: { heart: 0.26 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float petal = mod(a + 0.523599, 1.047198) - 0.523599;
  vec2 q = vec2(r * cos(petal) - 0.49, r * sin(petal) * 1.47);
  float d = length(q) - 0.405;
  float seed = r - p_heart;
  vec3 petals = mix(c0, c2, smoothstep(0.42, 0.97, r) * 0.68);
  vec3 disk = mix(c1, c2, smoothstep(0.05, 0.26, uv.y - uv.x));
  vec3 paint = mix(petals, disk, fillw(seed, 0.23));
  float edge = min(d, seed);
  return vec4(inked(paint, edge), fillw(edge, 0.48));
}`,
});
