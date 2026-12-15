// A six-sided die seen face on: a rounded square with pips. Used by tumbling and settling dice.
import { defineShape } from '../core/define.ts';

/**
 * A die face. `face` is the number of pips (1 to 6, rounded); `blur` (0 to 1) lays a second face over the first, the way
 * a tumbling die's pips flicker into each other; `half` is the half-size of the body and `round` its corner radius, `hold` the
 * spacing of the pips and `pip` their radius, all in uv. c0 the body, c1 the pips, c2 the shaded edge along the lower right.
 */
export const dieFace = defineShape({
  name: 'celebration-party-games-die-face',
  about: 'A die face on a rounded square: pips by number, a flicker between two faces, a shaded edge. c0 body, c1 pips, c2 shaded edge.',
  params: { face: 1, blur: 0, half: 0.7, round: 0.16, hold: 0.4, pip: 0.13 },
  glsl: `float pipOn(int f, int ix, int iy) {
  int corner = (ix != 0 && iy != 0) ? 1 : 0;
  int centre = (ix == 0 && iy == 0) ? 1 : 0;
  int side = (ix != 0 && iy == 0) ? 1 : 0;
  float on = 0.0;
  if (centre == 1 && (f == 1 || f == 3 || f == 5)) on = 1.0;
  if (corner == 1 && f >= 2 && ix == -iy) on = 1.0;
  if (corner == 1 && f >= 4 && ix == iy) on = 1.0;
  if (side == 1 && f == 6) on = 1.0;
  return on;
}

float pipsAt(vec2 uv, int f) {
  vec2 cell = clamp(floor(uv / p_hold + 0.5), vec2(-1.0), vec2(1.0));
  float on = pipOn(f, int(cell.x), int(cell.y));
  float d = length(uv - cell * p_hold) - p_pip;
  return on * fillw(d, 0.05);
}

vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half - p_round);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  int f = int(clamp(floor(p_face + 0.5), 1.0, 6.0));
  int g = int(mod(float(f) + 2.0, 6.0)) + 1;
  float pips = max(pipsAt(uv, f), pipsAt(uv, g) * 0.6 * step(0.001, p_blur)) * (1.0 - 0.35 * p_blur);
  float lower = smoothstep(0.0, 0.12, uv.x - uv.y) * smoothstep(-0.12, -0.04, d);
  vec3 body = mix(c0, c2, 0.55 * lower);
  vec3 col = mix(body, c1, pips);
  return vec4(inked(col, d), fill(d));
}`,
});
