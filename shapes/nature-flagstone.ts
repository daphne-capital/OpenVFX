// Shapes for ground that breaks open: a slab of paving and a star of cracks. Both draw with colour roles only.
import { defineShape } from '../core/define.ts';

/**
 * One paving slab seen a little from the side: a lit top face, a darker edge below it, a bevel along the top and a
 * hairline crack across it. `w` and `h` are the slab's half-size as shares of the quad; `depth` is how thick it is.
 * Every slab (every layer) has its own corners and its own crack, from the layer's seed.
 * c0 is the top, c1 the thickness, c2 the bevel light.
 */
export const flagstone = defineShape({
  name: 'nature-nature-magic-flagstone',
  about: 'A paving slab: top face (c0), thick edge (c1), bevel light (c2) and a crack, each slab a little different.',
  params: { w: 0.78, h: 0.5, round: 0.1, depth: 0.2, crack: 1 },
  thin: '',
  glsl: `float slabBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float k1 = fract(SEED * 17.31);
  float k2 = fract(SEED * 53.77 + 0.3);
  float k3 = fract(SEED * 91.13 + 0.7);
  vec2 q = uv;
  // Crooked corners: the slab leans a little from rectangle to quadrilateral.
  q.x += q.y * (k1 - 0.5) * 0.35;
  q.y += q.x * (k2 - 0.5) * 0.2;
  vec2 b = vec2(p_w, p_h);
  float lift = p_depth * 0.5;
  float dTop = slabBox(q - vec2(0.0, lift), b, p_round);
  float dSide = slabBox(q + vec2(0.0, lift), b, p_round);
  float d = min(dTop, dSide);
  bool top = dTop <= 0.0;
  // A lit bevel just inside the top face's upper edge.
  float bevel = (1.0 - smoothstep(0.0, 0.1, -dTop)) * smoothstep(-0.4, 0.3, q.y - lift);
  // A crack wandering across the top face.
  float ca = 0.3 + k3 * 1.2;
  float along = dot(q, vec2(cos(ca), sin(ca)));
  float across = dot(q, vec2(-sin(ca), cos(ca))) + 0.06 * sin(along * 7.0 + k1 * 6.0) + (k2 - 0.5) * 0.4;
  float crackLine = (1.0 - smoothstep(0.012, 0.035, abs(across))) * step(abs(along), 0.8 * p_w * p_crack);
  vec3 col = top ? mix(c0, c2, bevel * 0.7) : c1;
  col = mix(col, c1, crackLine * float(top) * 0.85);
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A star of cracks in the ground: jagged lines that run out of the centre, each a different length, glowing from
 * inside. `reach` is how far the longest crack runs, as a share of the quad. c0 is the crack's edge, c1 its light.
 */
export const crackStar = defineShape({
  name: 'crack-star',
  about: 'Jagged cracks running out of the centre, lit from inside: c0 the edge, c1 the light in the gap.',
  params: { reach: 0.9, width: 0.07, arms: 9, wander: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = max(p_arms, 3.0);
  float turn = atan(uv.y, uv.x) / 6.2831853 * n + 0.5;
  float base = floor(turn);
  float best = 1.0;
  float lit = 0.0;
  for (int j = -1; j <= 1; j++) {
    float cell = base + float(j);
    float jit = hash21(vec2(cell, floor(SEED * 61.0))) - 0.5;
    float ang = (cell + jit * 0.55) * 6.2831853 / n;
    vec2 dir = vec2(cos(ang), sin(ang));
    float len = p_reach * (0.55 + 0.45 * hash21(vec2(cell + 7.0, floor(SEED * 61.0))));
    float along = dot(uv, dir);
    float side = dot(uv, vec2(-dir.y, dir.x))
      + p_wander * 0.12 * sin(along * 11.0 + cell * 2.3) * smoothstep(0.0, 0.4, along);
    float w = p_width * 0.5 * (1.0 - clamp(along / max(len, 0.001), 0.0, 1.0) * 0.85);
    float dd = max(abs(side) - w, max(along - len, -along - 0.02));
    if (dd < best) { best = dd; lit = clamp(1.0 - abs(side) / max(w, 0.001), 0.0, 1.0); }
  }
  float d = best;
  return vec4(inked(mix(c0, c1, smoothstep(0.1, 0.8, lit)), d), fill(d));
}`,
});
