import { defineShape } from '../core/define.ts';

/** A small convex patch of imbricated skin. The upper row overlaps the shoulders of the next. */
export const lizardScutes = defineShape({
  name: 'lizard-scutes',
  about: 'Staggered shield scales with raised keels and a travelling flex.',
  params: { crest: 0, flex: 0.14, lean: 0.2, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.18, 0.8);
  float wave = (q.x - p_crest) / 0.34;
  float lift = exp(-wave * wave);
  q.y -= p_flex * lift - 0.19 * q.x * q.x + 0.08 * q.x;
  q.x += p_lean * q.y;
  vec3 body = c1;
  float skin = 1.0;
  for (int j = 0; j < 3; j++) {
    float row = float(j) - 1.0;
    float stagger = 0.5 * abs(row);
    float cell = clamp(floor(q.x / 0.36 - stagger + 0.5) + stagger, -2.0 + stagger, 2.0 - stagger);
    float fleck = hash21(vec2(cell + p_grain, row + 4.0));
    float taper = 1.0 - 0.055 * abs(cell) + 0.06 * (fleck - 0.5);
    vec2 a = (q - vec2(cell * 0.36, row * 0.245)) / (vec2(0.212, 0.251) * taper);
    a.y += 0.05 * (fleck - 0.5);
    float x = abs(a.x);
    float shoulder = length(vec2(x, max(a.y, 0.0) * 1.24)) - 0.96;
    float tip = 0.67 * x - 0.82 * a.y - 0.82;
    float bevel = max(0.93 * x - 0.28 * a.y - 0.93, tip);
    float d = max(shoulder, bevel) + 0.027 * x * x;
    float keel = a.x + 0.1 * (a.y + 0.8);
    float plane = 0.22 + 0.46 * smoothstep(-0.07, 0.05, -keel) + 0.12 * fleck;
    vec3 plate = mix(c1, c0, plane * (1.0 - 0.42 * x));
    float ridge = abs(keel) + 0.17 * abs(a.y + 0.15);
    float shine = 1.0 - smoothstep(0.12, 0.21, ridge);
    float lip = (1.0 - smoothstep(0.035, 0.115, abs(tip + 0.17))) * step(a.x, 0.0);
    plate = mix(plate, c2, max(lip, shine) * (0.63 + 0.37 * lift));
    plate = mix(plate, c1, 0.82 * smoothstep(-0.15, -0.055, d));
    float edge = d * 0.21;
    body = mix(body, inked(plate, edge * 2.2), fillw(edge, 0.16));
    skin = min(skin, edge);
  }
  return vec4(body, fillw(skin, 0.18));
}`,
});
