import { defineShape } from '../core/define.ts';

export const beanTable = defineShape({
  name: 'bean-table',
  about: 'Three joined planks with bowed grain around knots and a rounded front lip.',
  params: { grain: 1, offset: 0, board: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float board = p_board;
  float height = uv.y * 0.45 + (board - 1.0) * 0.54 + 0.07;
  vec2 q = vec2(uv.x * (1.0 + 0.055 * height), height);
  vec2 box = abs(q) - vec2(0.832, 0.815);
  float outer = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.068;
  float y = uv.y * (0.45 / 0.54);
  float cut = max(y - 0.527, (board < 0.5 ? -0.74 : -0.513) - y);
  float d = max(outer, cut * 0.54);
  float x = q.x + 0.51 * sin(board * 4.1 + p_offset);
  vec2 knot = vec2(2.8 * x, y + 0.1 * cos(board * 3.2));
  float r = length(knot);
  float bent = y + 0.16 * knot.y / (0.08 + r*r) + 0.045 * sin(7.5*x + board) + 0.02 * sin(13.0*x + 8.0*y);
  float lines = sin(31.0 * p_grain * bent + 2.5 * sin(8.0*bent + x));
  float vein = smoothstep(0.5, 0.94, lines) * (0.6 + 0.4 * sin(5.0*x + 12.0*y));
  float joint = smoothstep(0.477, 0.5, abs(y));
  float eye = 1.0 - smoothstep(0.065, 0.1, r);
  vec3 wood = mix(c0, c1, 0.19 + 0.09 * sin(board * 2.8) + 0.23 * vein);
  wood = mix(wood, c2, 0.12 + 0.09 * sin(11.0 * bent + x));
  wood *= (0.61 + 0.07 * q.y - 0.12 * vein) * (1.0 - 0.57 * max(joint, eye));
  wood += c2 * 0.20 * (1.0 - smoothstep(0.004, 0.024, abs(y + 0.45)));
  float lip = 1.0 - smoothstep(-0.765, -0.737, q.y);
  wood = mix(wood, 0.25 * c1 + 0.085 * c0, lip);
  wood += c2 * 0.32 * (1.0 - smoothstep(0.006, 0.028, abs(q.y + 0.732)));
  return vec4(inked(wood, d), fillw(d, 0.2));
}`,
});

export const beanShadow = defineShape({
  name: 'bean-contact',
  about: 'A compressed shadow at the contact point of a rolling seed.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.82;
  vec3 shade = mix(c0, c1, 0.45) * (0.13 + 0.12 * length(uv));
  return vec4(shade, fillw(d, 0.65));
}`,
});

export const rollingBean = defineShape({
  name: 'rolling-bean',
  about: 'A curved seed with a turning cleft and a polished shoulder under a stationary light.',
  params: { angle: 0, side: 1, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_angle), sn = sin(p_angle);
  vec2 q = vec2(dot(uv, vec2(cs, sn)), dot(uv, vec2(-sn, cs))) / vec2(0.86, 0.61);
  q.y += p_side * (0.25 * q.x * q.x - 0.1);
  q.y *= 1.0 + 0.14 * q.x + 0.19 * exp(-11.0*q.x*q.x) * max(0.0, -q.y * p_side);
  float d = (length(q) - 1.0) * 0.68;
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  float key = clamp(0.2 + 0.57*z + 0.58*uv.y - 0.42*uv.x, 0.0, 1.0);
  vec3 skin = mix(c1 * 0.25, c0, key);
  float line = q.y - 0.19 * sin(q.x*3.6) - 0.52 * sin(p_turn) * z;
  float groove = (1.0 - smoothstep(0.66, 0.87, abs(q.x))) * (0.58 + 0.42 * cos(p_turn));
  skin = mix(skin, c2, groove * (1.0 - smoothstep(0.075, 0.155, abs(line + 0.062))));
  skin *= 1.0 - 0.86 * groove * (1.0 - smoothstep(0.04, 0.11, abs(line)));
  float fleck = length((uv - vec2(-0.22, 0.28)) * vec2(0.76, 1.45));
  skin = mix(skin, c2, 0.82 * (1.0 - smoothstep(0.04, 0.18, fleck)));
  skin *= 0.35 + 0.65 * (1.0 - smoothstep(-0.11, -0.035, d));
  return vec4(inked(skin, d), fillw(d, 0.36));
}`,
});
