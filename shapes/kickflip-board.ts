import { defineShape } from '../core/define.ts';

export const kickflipBoard = defineShape({
  name: 'kickflip-board',
  about: 'Rolled double-kick deck with striped grip, a chevron base, trucks and four hubbed wheels.',
  params: { roll: 0, wheel: 0.091, kick: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  // Mirror the wheelbase about the middle, but carry the artwork across it.
  float x = abs(uv.x);
  float cs = cos(p_roll);
  float sn = sin(p_roll);
  float face = abs(sn);
  float endLift = smoothstep(0.63, 0.97, x) * p_kick;
  float h = 0.042 + 0.223 * face;
  float y = uv.y - cs * endLift;
  float tip = max(0.0, x - 0.738) / 0.205;
  float deck = length(vec2(tip, y / h)) - 1.0;
  deck *= mix(h, 0.205, min(tip, 1.0));
  float lane = (y + 0.031 * cs) / h;
  float zig = abs(uv.x - 0.16 * abs(lane) + 0.05);
  vec3 grip = mix(c1, c0, 0.23 + 0.13 * lane);
  grip = mix(grip, c2, fillw(abs(x - 0.69) - 0.028, 0.045));
  float bolts = length(vec2(abs(x - 0.566) - 0.048, abs(y) - 0.091 * face));
  grip = mix(grip, c2, fillw(bolts - 0.022, 0.026) * smoothstep(0.25, 0.64, face));
  vec3 base = mix(c0, c1, fillw(zig - 0.251, 0.16));
  base = mix(base, c2, fillw(abs(zig - 0.146) - 0.053, 0.07));
  vec3 paint = mix(grip, base, smoothstep(-0.08, 0.08, sn));
  float rail = y * sign(cs) + h;
  paint = mix(paint, c0, fillw(rail - 0.065 * abs(cs), 0.05));
  paint = mix(paint, c2, fillw(abs(rail - 0.045 * abs(cs)) - 0.014, 0.025));
  paint = mix(paint, c2, fillw(abs(deck + 0.029) - 0.013, 0.024) * face);
  float axleY = uv.y + cs * (0.098 + 0.64 * p_wheel);
  float dx = x - 0.566;
  float truck = max(abs(dx) - 0.047, abs(axleY) - 0.159 * face - 0.027);
  float strut = max(abs(dx) - 0.065, abs(uv.y + cs * 0.077) - 0.078 * abs(cs));
  float metal = min(truck, strut);
  float side = max(0.62, abs(cs));
  float r = length(vec2(dx, (abs(axleY) - 0.156 * face) / side));
  float wheel = r - p_wheel;
  vec3 rubber = mix(c2, c1, fillw(r - p_wheel * 0.61, 0.07));
  rubber = mix(rubber, c0, fillw(r - p_wheel * 0.27, 0.035));
  vec3 gear = mix(inked(c1, metal * 2.8), inked(rubber, wheel * 2.9), fillw(wheel, 0.08));
  float gearD = min(wheel, metal);
  vec3 board = inked(paint, deck * 2.4);
  float front = sn > 0.0 ? fillw(gearD, 0.08) : 1.0 - fillw(deck, 0.18);
  return vec4(mix(board, gear, front), fillw(min(gearD, deck), 0.14));
}`,
});
