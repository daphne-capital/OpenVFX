import { defineShape } from '../core/define.ts';

// Each course shares its fracture profile with the one below it.
export const asphaltCourse = defineShape({
  name: 'asphalt-course',
  about: 'Broken blacktop with a chipped double centre stripe, aggregate and a sheared front edge.',
  params: { row: 0, fracture: 1, paint: 0.04, tint: 0, grit: 1 },
  glsl: `float fault(float x, float row) {
  vec2 p = vec2((x + 1.0) * 5.0, row * 3.0 + PLAY * 6.0);
  vec2 i = floor(p);
  float t = fract(p.x);
  float ledge = mix(hash21(i), hash21(i + vec2(1.0,0.0)),t);
  return p_fracture * (0.42 * (ledge - 0.5) + 0.17 * (vnoise(p * 4.1) - 0.5));
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float upper = 0.56 + fault(x,p_row + 1.0);
  float lower = -0.56 + fault(x,p_row);
  vec2 cell = vec2(x * 38.0, y * 16.0) + SEED * 8.0;
  float stone = hash21(floor(cell));
  float pits = vnoise(cell * 1.4);
  float edge = abs(x) - 0.86 + 0.1 * (vnoise(vec2(y * 5.5,SEED * 9.0)) - 0.5) + 0.045 * (pits - 0.5);
  float top = max(edge, max(y - upper, lower - y));
  float d = max(edge, max(y - upper, lower - y - 0.145));
  float grain = (stone - 0.5) * 0.09 + max(0.0, pits - 0.68) * 0.64;
  float value = 0.145 + grain * p_grit + 0.05 * y;
  vec3 tar = mix(vec3(max(max(c0.r,c0.g),c0.b)) * value, c0 * value, 0.13);
  vec3 rock = mix(vec3(max(max(c1.r,c1.g),c1.b)), c1, 0.18);
  vec3 road = mix(tar, c0 * (0.72 + grain), p_tint);
  vec3 lip = mix(rock * (0.22 + grain), c1, p_tint);
  vec3 fleck = mix(rock * 0.85, c1, p_tint);
  float centre = abs(abs(x) - 0.058) - max(p_paint * 0.5, PIXEL * 0.48);
  float shoulder = abs(abs(x) - 0.735) - p_paint * 0.43;
  float wear = max(0.0,0.33 - pits) * 0.095;
  float exposed = smoothstep(0.63, 0.94, stone) * (0.44 + 0.4 * pits);
  vec3 mineral = mix(fleck * 0.47, c2, p_tint);
  road = mix(road, mineral, exposed);
  road = mix(road, c2, fillw(centre + wear, 0.028));
  road = mix(road, mix(fleck, c2, p_tint), fillw(shoulder + wear, 0.025));
  road = mix(road, fleck, (1.0 - fillw(top + 0.036,0.03)) * 0.77);
  vec3 rgb = mix(lip, road, fillw(top,0.04));
  return vec4(inked(rgb,d * 1.8),fillw(d,0.18));
}`,
});
