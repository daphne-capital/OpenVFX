import { defineShape } from '../core/define.ts';

// Draw the far side first. The near half of the coping hides the pail and the ends of the drops.
export const wellMouth = defineShape({
  name: 'well-bucket-mouth',
  about: 'A cut stone curb with a recessed elliptical opening and staggered courses.',
  params: { front: 0, blocks: 12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv * vec2(1.0, 0.61) * 1.16;
  float x = abs(v.x);
  float top = 0.235 * sqrt(max(0.0, 1.0 - pow(min(x / 0.94, 1.0), 2.0)));
  float lip = 0.155 * sqrt(max(0.0, 1.0 - pow(min(x / 0.72, 1.0), 2.0)));
  float course = -v.y - top;
  float radius = length(vec2(v.x, 4.0 * v.y));
  float base = max(x - 0.88, course - 0.31);
  float curb = max(x - 0.94, course - 0.125);
  float d = max(min(base, curb), v.y - top);
  float inward = max(0.72 - x, 0.0);
  if (p_front > 0.5) d = max(d, min(v.y + lip, v.y + inward));
  float segment = atan(v.y * 4.0, v.x + 0.00001) / 6.2831853;
  float azimuth = asin(clamp(v.x / 0.94, -1.0, 1.0)) / 6.2831853;
  float brick = (course < 0.0 ? segment : azimuth + 0.25) * p_blocks;
  float row = floor((course - 0.13) / 0.092);
  if (course > 0.125) brick += 0.5 * row + 0.27;
  float face = hash21(vec2(floor(brick), max(-1.0, row)) + PLAY);
  vec3 stone = mix(c1, c0, 0.26 + 0.35 * face - 0.13 * v.x);
  if (course > 0.125) stone = mix(c1, stone, 0.57);
  if (course < 0.0) stone = mix(c0, c2, 0.22 + 0.38 * face);
  float mortar = abs(fract(brick + 0.5) - 0.5);
  float joint = min(abs(course - 0.125), abs(course - 0.222));
  if (mortar < 0.035 || joint < 0.009) stone = c1 * 0.54;
  if (abs(course) < 0.014 && mortar > 0.035) stone = c2;
  if (radius < 0.72 && p_front < 0.5) {
    stone = c1 * (0.28 + 0.32 * smoothstep(0.49, 0.72, radius));
    if (length(vec2(v.x, (v.y + 0.081) * 5.8)) < 0.65) stone = mix(c1, c0, 0.11) * 0.67;
  }
  return vec4(inked(stone, d * 2.6), fillw(d, 0.12));
}`,
});

export const wellPail = defineShape({
  name: 'well-bucket-pail',
  about: 'Tapered staves, two hoops and a brimming waterline below a bowed bail.',
  params: { tilt: 0, staves: 7 },
  glsl: `vec4 shape(vec2 v) {
  float x = abs(v.x);
  float h = -v.y - 0.132 * sqrt(max(0.0, 1.0 - min(1.0, (v.x * v.x) / 0.66)));
  float w = 0.82 - 0.17 * clamp(h, 0.0, 0.79);
  float shell = max(max(x - w, h - 0.79), v.y);
  float rim = length(vec2(v.x, v.y * 4.45));
  float d = min(shell, (rim - 0.835) * 0.36);
  float board = (v.x / w * 0.5 + 0.5) * p_staves;
  float shade = smoothstep(-0.97, 0.95, -v.x / w);
  vec3 col = mix(c1, c0, 0.12 + 0.64 * shade + 0.18 * hash21(vec2(floor(board), PLAY)));
  if (abs(fract(board + 0.5) - 0.5) < 0.047) col = c1 * 0.52;
  float hoop = min(abs(h - 0.16), abs(h - 0.695));
  if (hoop < 0.061) col = mix(c1, c2, 0.35 + 0.62 * shade);
  if (abs(hoop - 0.061) < 0.012 || h > 0.76) col = c1 * 0.55;
  if (rim < 0.835) {
    col = mix(c0, c2, 0.67);
    if (rim < 0.745) col = c1 * 0.6;
    float level = v.y + 0.037 + p_tilt * v.x;
    if (rim < 0.714 && level < 0.067) col = mix(c0, c2, 0.43 + 0.35 * sin(7.0 * v.x + 8.0 * T));
    if (abs(level - 0.01) < 0.02 && abs(v.x + 0.235) < 0.22) col = c2;
  }
  float bail = abs(length(vec2(v.x, max(0.0, v.y + 0.13) * 0.88)) - 0.756) - 0.047;
  bail = max(bail, -0.175 - v.y);
  float pin = length(vec2(x - 0.753, v.y + 0.138)) - 0.096;
  if (bail < 0.0 && (v.y > 0.07 || x > 0.69)) col = mix(c1, c2, 0.66);
  if (pin < 0.0) col = pin < -0.04 ? c2 : c1;
  d = min(d, min(bail, pin));
  return vec4(inked(col, 1.8 * d), fillw(d, 0.13));
}`,
});
