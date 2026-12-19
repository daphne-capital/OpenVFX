import { defineShape } from '../core/define.ts';

export const millingStone = defineShape({
  name: 'milling-stone-ledge',
  about: 'A worn stone shelf with a polished top, broken corners and seams along the cut face.',
  params: { grain: 0, tone: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv;
  vec2 q = vec2(p.x * 2.2, p.y) + vec2(p_grain, 0.0);
  float chips = vnoise(q * 14.0) - 0.5;
  float front = 0.18 + 0.038 * chips;
  float side = max(p.x - 0.89 + 0.13 * max(0.0, 0.12 - p.y), -p.x - 0.91);
  float bottom = -0.73 - p.y + 0.15 * vnoise(q * 4.0);
  float corner = max(p.x - 0.45 * p.y - 1.0, -p.x - 0.54 * p.y - 1.02);
  float back = max(p.y - 0.82, max(p.x + 0.44 * p.y - 1.12, -p.x + 0.42 * p.y - 1.09));
  float d = max(max(side, bottom), max(corner, back)) + chips * 0.037;
  float strata = p.y + 0.083 * vnoise(q * vec2(3.5, 8.0)) + 0.11 * p.x;
  float seam = abs(strata + 0.26) - 0.021;
  float fleck = vnoise(q * vec2(9.0, 12.0));
  vec3 face = mix(c1, c0, 0.20 + 0.22 * step(-0.26, strata) + chips * 0.14);
  face *= 0.36 + 0.13 * fleck - 0.2 * fillw(seam, 0.04);
  float plane = step(0.68, p.x - 0.32 * p.y + 0.05 * chips);
  face = mix(face, c1 * 0.62, plane * 0.73);
  vec3 top = mix(c0, c2, 0.23 + 0.16 * fleck) * (0.53 + 0.1 * fleck);
  vec3 col = mix(face, top, fillw(front - p.y, 0.08));
  col = mix(col, c2, fillw(abs(p.y - front) - 0.059, 0.08) * 0.92);
  col *= 1.0 - 0.29 * step(0.75, fleck);
  float grey = max(col.r, max(col.g, col.b));
  col = mix(col, vec3(grey), p_tone);
  return vec4(inked(col, d), fillw(d, 0.24));
}`,
});
