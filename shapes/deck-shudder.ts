import { defineShape } from '../core/define.ts';

/** The deck is seen obliquely; the floor joints lift independently of their neighbours. */
export const shudderBoards = defineShape({
  name: 'shudder-boards',
  about: 'A run of bolted planks with a kick and a smaller rebound travelling from the centre.',
  params: { travel: 0.42, kick: 0.2, reveal: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float across = uv.x * 6.0 - 0.5 * uv.y;
  float board = floor(across + 0.5);
  float x = across - board;
  float noise = hash21(vec2(board + 6.0, p_phase));
  float age = max(0.0, T - p_travel * abs(board) * 0.2);
  float lift = sin(age * 29.0) * exp(-age * 8.0) * p_kick;
  float y = uv.y + 0.065 - lift * (1.0 + 0.27 * x * sign(board)) + 0.012 * (noise - 0.5);
  float edge = 0.47 * p_reveal;
  float halfDepth = 0.45 * p_reveal;
  float side = abs(x) - edge;
  float top = abs(y) - halfDepth;
  float body = max(side, max(top, abs(board) - 5.2));
  float front = max(side, abs(y + halfDepth) - 0.115 * p_reveal);
  float d = max(min(body, front), abs(board) - 5.2);
  float vein = sin(34.0 * x + 6.0 * noise + sin(9.0 * y + noise * 5.0));
  vec3 wood = mix(c1, c0, 0.27 + 0.19 * noise + 0.08 * vein);
  wood = mix(wood, c2, 0.62 * fillw(y + halfDepth - 0.035, 0.04));
  float pin = length(vec2(x * 0.48, abs(y) - halfDepth * 0.72));
  wood = mix(wood, c1, fillw(pin - 0.057, 0.05));
  wood = mix(wood, c2, fillw(pin - 0.031, 0.03));
  vec3 paint = mix(c1, wood, fillw(top, 0.12));
  float beam = max(abs(across) - 5.28, abs(uv.y + halfDepth + 0.17) - 0.10 * p_reveal);
  paint = mix(c1 * 0.7, inked(paint, d * 1.7), fillw(d, 0.09));
  return vec4(paint, fillw(min(beam, d), 0.11));
}`,
});
