import { defineShape } from '../core/define.ts';

/** Orthographic projection of a short cylinder with a different stamp on each face. */
export const flipToken = defineShape({
  name: 'flip-token',
  about: 'A milled token turning from a diamond stamp to a four-point star.',
  params: { turn: 0, depth: 0.13 },
  glsl: `vec4 shape(vec2 uv) {
  float facing = cos(p_turn);
  float span = max(abs(facing), 0.008);
  float side = p_depth * sin(p_turn);
  vec2 face = vec2((uv.x - side) / span, uv.y);
  vec2 barrel = vec2(max(abs(uv.x) - abs(side), 0.0) / span, uv.y);
  float d = (length(barrel) - 0.84) * span;
  float r = length(face);
  float reeding = smoothstep(-0.3, 0.3, cos(uv.y * 54.0));
  vec3 metal = mix(c1, c0, 0.16 + 0.40 * reeding + 0.22 * uv.y);
  float key = clamp(0.5 + 0.42 * (face.y - face.x), 0.0, 1.0);
  vec3 bevel = mix(c1, c0, 0.24 + 0.76 * key);
  vec3 field = mix(c1, c0, 0.25 + 0.44 * (1.0 - key));
  vec3 paint = mix(bevel, field, fillw(r - 0.68, 0.15));
  paint = mix(paint, c2, stroke(r - 0.73, 0.065));
  vec2 q = abs(face);
  float diamond = q.x * 1.25 + q.y - 0.50;
  float star = max(q.x, q.y) + 2.5 * min(q.x, q.y) - 0.55;
  float stamp = facing > 0.0 ? diamond : star;
  paint = mix(paint, c2, fillw(stamp, 0.24));
  paint = mix(paint, c0, fillw(stamp + 0.17, 0.12));
  float reflection = face.x + 0.45 * face.y + sin(p_turn * 2.0);
  paint = mix(paint, c2, 0.44 * stroke(reflection, 0.12));
  vec3 coin = mix(metal, paint, fillw((r - 0.84) * span, 0.1) * smoothstep(0.02, 0.14, span));
  return vec4(inked(coin, d), fillw(d, 0.18));
}`,
});
