// A zoning map: a land-use wash that floods outward from a brush point and stops sharply at the road edge of its
// lot, and the street grid that runs beneath it. Two shapes, drawn one over the other.
//
// Both are measured in units (they read SIZE, the quad's half-size in units; the quads are square). Every animated
// term reads U on a path that closes (a whole turn per period) or T for the one-time opening, never SEED.
import { defineShape } from '../core/define.ts';

export const zoningWash = defineShape({
  name: 'zoning-wash',
  about:
    'A tinted wash inside a square lot of half-size `half` (units): c0 the body, c1 the deeper flood front, c2 a thin line ' +
    'on the front. It spreads from the centre to `flood` (0 none, 1 about the whole lot), bleeds over `bleed` units, and is ' +
    'cut sharp at the lot edge. Soft styles tint; flat styles hatch, since they have no see-through paint.',
  params: { half: 2.5, flood: 0.85, bleed: 0.5, tint: 0.55, breath: 0.5, hatch: 0.3, cx: 0, cy: 0, wobble: 0.6, rise: 0.7 },
  glsl: `
float zoBox(vec2 q, float h) {
  vec2 d = abs(q) - vec2(h);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  vec2 q = uv * SIZE;
  float h = p_half;
  float dBox = zoBox(q, h) / SIZE.y;
  // Sharp at the road edge: one pixel of edge whatever the theme's softness.
  float aa = fwidth(dBox) * 0.75 + 0.0005;
  float clip = 1.0 - smoothstep(-aa, aa, dBox);
  // The opening: the flood runs out from the brush over the first rise seconds, then follows the live number.
  float opn = smoothstep(0.0, max(p_rise, 0.05), T);
  float F = p_flood * opn * h * 1.45;
  // A ragged, slowly moving edge: noise walked round a circle, so it is the same at every period's start.
  vec2 wob = vec2(cos(TURN * U), sin(TURN * U)) * p_wobble;
  float n = fbm(q * 0.9 + wob + vec2(PLAY * 17.0, PLAY * 5.0));
  float r = length(q - vec2(p_cx, p_cy)) + (n - 0.5) * p_bleed * 1.6;
  float w = (1.0 - smoothstep(F - max(p_bleed, 0.02), F, r)) * step(0.001, F);
  float breath = 1.0 - 0.18 * p_breath * (0.5 - 0.5 * cos(TURN * U));
  // The front: deeper colour and a thin line where the wash ends.
  float front = smoothstep(0.55, 1.0, r / max(F, 0.001));
  vec3 body = mix(c0, c1, 0.25 + 0.65 * front);
  float line = 1.0 - smoothstep(0.0, max(p_bleed * 0.35, 0.05), abs(r - (F - max(p_bleed, 0.02) * 0.45)));
  float isFlat = 1.0 - smoothstep(0.15, 0.25, EDGE);
  float a = clip * w * p_tint * breath;
  vec3 col = mix(body, c2, line * 0.7 * w);
  if (isFlat > 0.5) {
    // No see-through paint: diagonal hatching over the washed ground, a solid band along the front.
    float cell = max(p_hatch, 0.12);
    float hat = step(0.5, fract((q.x + q.y) / cell));
    float band = step(0.3, w) * (1.0 - step(0.55, w));
    float solidA = clip * step(0.3, w) * max(hat, band);
    return vec4(inked(mix(body, c2, band), dBox), solidA * step(0.15, p_tint));
  }
  return vec4(col, a);
}`,
});

export const zoningGrid = defineShape({
  name: 'zoning-grid',
  about:
    'The street grid under a zoning wash: thin lines every `cell` units in c0, brightest on the roads that ring a lot of ' +
    'half-size `lot` (the road is `road` units wide), faint under the lot, with c1 at the crossings. `half` is the half-size ' +
    'of the whole grid. Soft styles fade it out at the edge; flat styles cut it.',
  params: { half: 3.4, lot: 2.5, road: 0.5, cell: 0.8, line: 0.03, strength: 1, run: 0.2 },
  glsl: `
float zoBox2(vec2 q, float h) {
  vec2 d = abs(q) - vec2(h);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  vec2 q = uv * SIZE;
  float cell = max(p_cell, 0.1);
  vec2 g = abs(fract(q / cell + 0.5) - 0.5) * cell;
  float w = max(p_line, 0.012);
  float dl = min(g.x, g.y) / SIZE.y;
  float lines = stroke(dl, w / SIZE.y);
  float xing = fill(length(g) / SIZE.y - w * 1.6 / SIZE.y);
  float dBox = zoBox2(q, p_lot);
  // Bright on the road ring, faint under the lot, dying out past the road.
  float road = (1.0 - smoothstep(0.0, 0.08, dBox)) * (1.0 - smoothstep(p_road, p_road + 0.35, dBox));
  float under = 1.0 - smoothstep(-0.08, 0.0, dBox);
  float lvl = max(road, under * 0.5);
  // A pulse of light running along the lines: a whole number of cycles per period.
  float run = 1.0 - p_run + p_run * (0.5 + 0.5 * sin(TURN * (q.x + q.y) / (cell * 3.0) - TURN * U));
  float edge = 1.0 - smoothstep(p_half - 0.6, p_half, max(abs(q.x), abs(q.y)));
  float isFlat = 1.0 - smoothstep(0.15, 0.25, EDGE);
  float k = mix(edge, 1.0, isFlat) * lvl * run * p_strength;
  float a = lines * k;
  vec3 col = mix(c0, c1, xing);
  float alpha = max(a, xing * lvl * p_strength * mix(edge, 1.0, isFlat));
  return vec4(col, isFlat > 0.5 ? step(0.3, alpha) : alpha);
}`,
});
