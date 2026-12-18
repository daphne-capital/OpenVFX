import { defineShape } from '../core/define.ts';

/** A curved back and a forked, flexible tail. The narrow highlight crosses the scales as the sling turns. */
export const deckFish = defineShape({
  name: 'deck-fish',
  about: 'A wet fish in profile with a forked tail, striped flank, gill and rolling highlight.',
  params: { bend: 0, glint: 0, facing: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_facing;
  float y = uv.y - p_bend * pow(max(0.0, 0.4 - x), 2.0);
  float a = abs(y);
  float barrel = length(vec2((x - 0.165) * 0.49, y)) - 0.337;
  float tail = max(max(a - 0.075 + (x + 0.47) * 0.64, -0.73 - a * 0.57 - x), x + 0.35);
  float fin = max(max(y + 0.42 * x - 0.38, y - 1.12 * x - 0.63), 0.24 - y);
  float d = min(min(barrel, tail), max(fin, y - 0.46));
  float flank = smoothstep(-0.19, 0.21, y + 0.09 * x * x);
  vec3 body = mix(c2, c0, smoothstep(-0.22, -0.09, y));
  body = mix(body, c1, flank * 0.91);
  float bars = smoothstep(0.3, 0.7, sin(27.0 * x + 3.5 * y));
  body = mix(body, c1, 0.6 * bars * smoothstep(-0.015, 0.13, y) * (1.0 - smoothstep(0.22, 0.33, x)));
  body = mix(body, c1, smoothstep(-0.02, 0.025, barrel));
  float gill = abs(x - 0.39 - 1.65 * y * y) - 0.019;
  body = mix(body, c1 * 0.46, fillw(max(gill, a - 0.205), 0.04));
  float shine = abs(y - 0.048 + 0.12 * (x - 0.16) * (x - 0.16)) - 0.027;
  body = mix(body, c2, fillw(max(shine, abs(x - p_glint) - 0.21), 0.06));
  float eye = length(vec2(x - 0.586, y - 0.065));
  body = mix(body, c2, fillw(eye - 0.111, 0.16));
  body = mix(body, c1 * 0.12, fillw(eye - 0.067, 0.08));
  return vec4(inked(body, d), fillw(d, 0.35));
}`,
});

export const landingBoards = defineShape({
  name: 'landing-boards',
  about: 'Three foreshortened deck planks with caulked seams, staggered joints and paired rivets.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float row = floor(uv.y * 1.65 + 0.5);
  float edge = 0.86 - 0.105 * uv.y;
  float x = uv.x / edge;
  float y = uv.y * 1.65 - row;
  float joint = x + 0.48 - 0.76 * abs(row);
  float d = max(max(abs(x) - 1.0, abs(uv.y) - 0.88), max((abs(y) - 0.46) * 0.32, 0.014 - abs(joint)));
  float grain = sin(23.0 * uv.y + 1.8 * sin(x * 7.0 + row * 2.0));
  vec3 board = mix(c0, c1, 0.25 + 0.09 * grain + 0.11 * row);
  board *= 0.5 + 0.28 * smoothstep(-0.42, -0.26, y);
  float pin = length(vec2(abs(joint) - 0.064, (y - 0.12) * 0.16)) - 0.023;
  board = mix(board, c2, fillw(pin, 0.045));
  board = mix(board, c1, 0.7 * smoothstep(0.34, 0.41, y));
  return vec4(inked(board, 1.8 * d), fillw(d, 0.2));
}`,
});
