import { defineShape } from '../core/define.ts';

export const lunarFace = defineShape({
  name: 'lunar-face',
  about: 'A sidelit sphere with recessed impact bowls and a thin reflected rim.',
  params: { relief: 1, libration: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.86;
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  vec3 sun = normalize(vec3(-0.7, 0.65, 0.48));
  float light = dot(vec3(q, z), sun);
  vec2 land = q + vec2(z * p_libration, 0.0);
  float bowl = min(length(land - vec2(-0.42, 0.32)) - 0.20,
                   length(land - vec2(-0.11, 0.51)) - 0.085);
  bowl = min(bowl, length(land - vec2(0.36, 0.29)) - 0.13);
  bowl = min(bowl, length(land - vec2(-0.32, -0.47)) - 0.105);
  bowl = min(bowl, length(land - vec2(0.18, -0.53)) - 0.17);
  bowl = min(bowl, length(land - vec2(-0.67, -0.08)) - 0.063);
  float pit = fillw(bowl, 0.15) * p_relief;
  float lip = fillw(abs(bowl - 0.012) - 0.024, 0.08) * p_relief;
  float diffuse = smoothstep(-0.42, 0.88, light);
  if (EDGE < 0.2) diffuse = floor(diffuse * 3.99) / 3.0;
  vec3 stone = mix(c1 * 0.68, c0, diffuse * diffuse);
  stone = mix(stone, c2, 0.88 * smoothstep(0.35, 1.0, diffuse));
  stone = mix(stone, c1 * 0.57, pit * 0.75);
  stone = mix(stone, c2, lip * 0.6 + 0.5 * (1.0 - smoothstep(0.0, 0.4, z)));
  float d = length(uv) - 0.86;
  return vec4(inked(stone, d), fillw(d, 0.32));
}`,
});

export const lunarBands = defineShape({
  name: 'lunar-bands',
  about: 'Half an elliptical belt with a sunlit edge and moving grains.',
  params: { opening: 0.26, width: 0.05, side: 1, phase: 0, shade: 1, grains: 0, count: 6, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_tilt);
  float sn = sin(p_tilt);
  uv = vec2(cs * uv.x + sn * uv.y, cs * uv.y - sn * uv.x);
  vec2 q = vec2(uv.x, uv.y / p_opening);
  float r = max(length(q), 0.0001);
  vec2 unit = q / r;
  float d = (r - 0.84) / max(length(vec2(unit.x, unit.y / p_opening)), 1.0);
  float side = step(0.0, uv.y) == step(0.0, p_side) ? 1.0 : 0.0;
  float arc = atan(unit.y, unit.x + 0.00001) - p_phase;
  float sparkle = pow(max(0.0, cos(p_count * arc)), 4.0);
  float w = max(p_width, PIXEL * 1.25);
  if (p_grains > 0.5) {
    float a = (floor(arc * p_count / 6.2831853 + 0.5) * 6.2831853 / p_count) + p_phase;
    vec2 pos = 0.84 * vec2(cos(a), p_opening * sin(a));
    float bead = length(uv - pos) - max(PIXEL * 0.76, w * (0.57 + 0.22 * cos(a - p_phase)));
    return vec4(mix(c0, c1, 0.55), side * fillw(bead, w));
  }
  vec3 band = mix(c0, c1, smoothstep(-0.55, 0.45, d / w));
  band *= p_shade + 0.11 * sparkle;
  float edge = smoothstep(-0.14 + w * 2.0, 0.34, d / w);
  band = mix(band, c2, edge * 0.88);
  return vec4(band, side * stroke(d, w));
}`,
});
