import { defineShape } from '../core/define.ts';

/** An upholstered swivel seat, seen slightly from above. The back rotates around the seat's lip. */
export const swivelSeat = defineShape({
  name: 'swivel-seat',
  about: 'A round cushion and a curved, diamond-tufted back on a flared pedestal.',
  params: { turn: 0 },
  glsl: `float seatOval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float seatPad(vec2 q, vec2 r, float bevel) {
  vec2 k = abs(q) - r + bevel;
  return length(max(k, vec2(0.0))) + min(max(k.x, k.y), 0.0) - bevel;
}
vec4 shape(vec2 uv) {
  float sn = sin(p_turn);
  float cs = cos(p_turn);
  float foot = seatOval(uv + vec2(0.0, 0.67), vec2(0.43, 0.105));
  float stem = seatPad(uv + vec2(0.0, 0.39), vec2(0.088 + 0.66 * pow(max(0.0, -uv.y - 0.34), 2.0), 0.29), 0.04);
  float stand = min(foot, stem);
  vec3 metal = mix(c1, c0, 0.18 + 0.72 * fillw(abs(uv.x + 0.025) - 0.029, 0.05));
  metal = mix(metal, c2, fillw(abs(uv.y + 0.34) - 0.035, 0.08));
  vec3 col = inked(metal, stand * 1.8);
  float top = seatOval(uv - vec2(0.0, 0.055), vec2(0.66, 0.205));
  float lip = seatOval(uv + vec2(0.0, 0.067), vec2(0.66, 0.205));
  float seat = min(top, lip);
  float welt = seatOval(uv + vec2(0.0, 0.015), vec2(0.66, 0.201));
  vec3 upholstery = mix(c1, c2, fillw(abs(welt) - 0.021, 0.05));
  upholstery = mix(upholstery, mix(c0, c2, 0.28 * fillw(top + 0.057, 0.13)), fillw(top, 0.18));
  vec2 joint = vec2(0.54 * sn, 0.052 + 0.16 * cs);
  vec2 q = uv - joint;
  q.x -= 0.14 * sn * q.y;
  float rails = seatPad(vec2(abs(q.x) - 0.29 * abs(cs), q.y - 0.15), vec2(0.046, 0.19), 0.035);
  float width = 0.095 + 0.44 * abs(cs);
  vec2 b = vec2(q.x, q.y - 0.435 + 0.18 * q.x * q.x * cs);
  float pad = seatPad(b, vec2(width, 0.232), min(width, 0.135));
  float back = min(rails, pad);
  vec3 leather = mix(c1, c0, 0.38 + 0.45 * cs);
  leather = mix(leather, c2, fillw(abs(pad + 0.06) - 0.017, 0.045));
  float badge = abs(b.x) / width + abs(b.y) * 2.1 - 0.24;
  leather = mix(leather, c2, fillw(badge, 0.12));
  vec3 rest = inked(mix(c1, leather, fillw(pad, 0.1)), back * 1.8);
  if (cs > 0.0) col = mix(col, rest, fillw(back, 0.18));
  col = mix(col, inked(upholstery, seat * 1.7), fillw(seat, 0.18));
  if (cs <= 0.0) col = mix(col, rest, fillw(back, 0.18));
  return vec4(col, fillw(min(min(stand, seat), back), 0.18));
}`,
});
