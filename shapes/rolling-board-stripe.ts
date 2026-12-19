import { defineShape } from '../core/define.ts';

// Both the grip tape and the inlay follow the same kick at the ends of the deck.
const deckCurve = `
float kick(float x) {
  float t = max(0.0, (abs(x) - 0.64) / 0.31);
  return t * t * 0.30;
}`;

export const skateDeck = defineShape({
  name: 'rolling-board-deck',
  about: 'Curved skateboard deck with a laminated edge, grip panels and paired truck bolts.',
  params: { depth: 0.4 },
  glsl: `${deckCurve}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y - kick(x);
  vec2 end = vec2(max(0.0, x - 0.79) * 2.65, y);
  float top = length(end) - p_depth;
  float side = length(vec2(end.x, max(0.0, abs(y + 0.08) - 0.08))) - p_depth;
  float seam = abs(y + p_depth + 0.095) - 0.024;
  vec3 ply = mix(c1, c2, fillw(seam, 0.06));
  float pad = max(0.59 - x, top + 0.045);
  vec3 face = mix(c0, c0 * 0.52, fillw(pad, 0.12));
  face = mix(face, c1, fillw(abs(top + 0.052) - 0.018, 0.06));
  vec2 pin = vec2((abs(x - 0.63) - 0.043) * 2.65, abs(y) - p_depth * 0.67);
  face = mix(face, c2, fillw(length(pin) - 0.034, 0.055));
  vec3 rgb = mix(ply, face, fillw(top, 0.14));
  return vec4(inked(rgb, side), fillw(side, 0.25));
}`,
});

export const skateWheel = defineShape({
  name: 'rolling-board-wheel',
  about: 'Urethane wheel with a turning sidewall stripe and a recessed bearing.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.89;
  vec2 axis = vec2(cos(p_turn), sin(p_turn));
  float mark = max(abs(dot(uv, axis) - 0.48) - 0.13, abs(r - 0.65) - 0.145);
  vec3 tire = mix(c0, c1, fillw(mark, 0.15));
  tire = mix(tire, c1 * 0.55, fillw(r - 0.48, 0.3));
  tire = mix(tire, c2, fillw(r - 0.265, 0.2));
  return vec4(inked(tire, d), fill(d));
}`,
});

export const skateInlay = defineShape({
  name: 'rolling-board-inlay',
  about: 'A stripe that charges along a curved deck and holds a bright filament behind the leading point.',
  params: { band: 0.115, front: 0, power: 1 },
  glsl: `${deckCurve}
vec4 shape(vec2 uv) {
  float y = abs(uv.y - kick(uv.x));
  float tip = abs(uv.x) - 0.84;
  float w = max(p_band + min(0.07, PIXEL * 0.48), min(0.22, PIXEL * 0.95));
  float edge = length(vec2(max(tip, 0.0) * 2.65, y)) - w;
  float dx = (uv.x - p_front) * 2.65;
  float on = 1.0 - smoothstep(-0.15, 0.08, dx + y * 0.9);
  float hot = on * p_power;
  float body = fillw(edge + w * (0.64 - hot * 0.64), 0.08);
  float wire = fillw(edge + w * 0.48, 0.07);
  vec3 paint = mix(c0 * 0.54, mix(c2, c1, wire), hot);
  float gleam = abs(dx) * 0.65 + y * 0.43 - w * 0.94;
  float star = fillw(gleam, 0.08) * p_power * (1.0 - smoothstep(0.78, 0.92, abs(p_front)));
  float bloom = EDGE * hot * halo(max(0.0, edge), w * 1.7);
  return vec4(mix(paint, c1, star), max(max(body, star), bloom * 0.68));
}`,
});
