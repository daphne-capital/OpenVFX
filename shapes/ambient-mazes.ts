// A clipped hedge maze seen from straight above, drawn in four modes so one maze can be split into named parts.
import { defineShape } from '../core/define.ts';

/**
 * A square hedge maze: a grid of `cells` by `cells` with walls on the grid lines, an outer wall, and a clear courtyard
 * in the middle. `mode` picks what is drawn: 0 the gravel floor, 1 the hedge walls, 2 the shadows the walls throw
 * toward the centre (`sun` is how long they are, in cells), 3 a spiral topiary in the courtyard. `open` is the share
 * of inner walls left out, `thick` how thick the hedges are in cells and `layout` a number that picks the pattern.
 * c0 and c1 are the two colours of whatever the mode draws; c2 a small accent on it.
 */
export const hedgeMaze = defineShape({
  name: 'hedge-maze',
  about: 'A hedge maze from above in four modes: floor, hedges, shadows toward the centre, and a spiral topiary.',
  params: { mode: 0, cells: 6, open: 0.5, thick: 0.3, sun: 1.2, layout: 3, topiary: 1, bloom: 1 },
  glsl: `float N() { return max(floor(p_cells + 0.5), 3.0); }
// Is there a wall segment on the vertical grid line x = i, from y = j to j + 1?
bool vseg(float i, float j) {
  float n = N();
  if (j < 0.0 || j >= n || i < 0.0 || i > n) return false;
  if (i < 0.5 || i > n - 0.5) return true;
  vec2 m = vec2(i, j + 0.5) - 0.5 * n;
  if (length(m) < 1.05) return false;
  return hash21(vec2(i * 1.7 + 3.1, j + 7.7 + p_layout * 11.3)) > p_open;
}
// The same on the horizontal grid line y = j, from x = i to i + 1.
bool hseg(float i, float j) {
  float n = N();
  if (i < 0.0 || i >= n || j < 0.0 || j > n) return false;
  if (j < 0.5 || j > n - 0.5) return true;
  vec2 m = vec2(i + 0.5, j) - 0.5 * n;
  if (length(m) < 1.05) return false;
  return hash21(vec2(j * 2.3 + 9.2, i + 1.3 + p_layout * 5.9)) > p_open;
}
float boxd(vec2 q, vec2 h) {
  float r = 0.3 * p_thick;
  vec2 e = abs(q) - h + r;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
}
// Distance, in cells, to the nearest hedge: negative inside one.
float wallD(vec2 g) {
  vec2 c = floor(g);
  float d = 1e3;
  float t = p_thick;
  for (int a = 0; a < 2; a++) {
    for (int b = -1; b <= 1; b++) {
      float i = c.x + float(a);
      float j = c.y + float(b);
      if (vseg(i, j)) d = min(d, boxd(g - vec2(i, j + 0.5), vec2(0.5 * t, 0.5 + 0.5 * t)));
    }
  }
  for (int a = -1; a <= 1; a++) {
    for (int b = 0; b < 2; b++) {
      float i = c.x + float(a);
      float j = c.y + float(b);
      if (hseg(i, j)) d = min(d, boxd(g - vec2(i + 0.5, j), vec2(0.5 + 0.5 * t, 0.5 * t)));
    }
  }
  return d;
}
vec4 shape(vec2 uv) {
  float n = N();
  float R = 0.9;
  vec2 g = (uv / R * 0.5 + 0.5) * n;
  float cell = 2.0 * R / n;
  float dW = wallD(g) * cell;
  vec2 gc = vec2(0.5 * n);
  vec2 inBox = abs(g - gc) - 0.5 * n - 0.5 * p_thick;
  float dFloor = (max(inBox.x, inBox.y)) * cell;
  if (p_mode < 0.5) {
    // gravel with a few lighter pebbles
    float peb = step(0.6, hash21(floor(g * 5.0) + 3.0)) * fillw(length(fract(g * 5.0) - 0.5) - 0.22, 0.04);
    float tile = 0.62 + 0.1 * vnoise(g * 2.0);
    vec3 col = mix(c0 * tile, c1 * 0.8, peb * 0.8);
    float a = max(fill(dFloor), EDGE * 0.3 * p_bloom * halo(max(dFloor, 0.0), 0.1));
    return vec4(inked(col, dFloor), a);
  }
  if (p_mode < 1.5) {
    // the clipped hedge: a dark leafy body with a lit crown along the top of each wall
    float crown = fillw(dW + 0.2 * p_thick * cell, 0.1);
    float leaf = 0.85 + 0.25 * vnoise(g * 6.0 + 1.7);
    vec3 col = mix(c0 * leaf, c1, 0.6 * crown);
    float a = max(fill(dW), EDGE * 0.35 * p_bloom * halo(max(dW, 0.0), 0.08));
    return vec4(inked(col, dW), a);
  }
  if (p_mode < 2.5) {
    // each point looks toward the sun, which is out past the rim, and is in shadow when a hedge stands in the way
    vec2 dir = normalize(g - gc + vec2(1e-4, 2e-4));
    float sh = 0.0;
    for (int s = 1; s <= 6; s++) {
      float d = wallD(g + dir * (float(s) / 6.0) * p_sun);
      sh = max(sh, 1.0 - smoothstep(-0.04, 0.04 + 0.1 * EDGE, d));
    }
    // shadows fall on the floor, never on top of a hedge
    sh *= smoothstep(-0.02, 0.06, dW / cell) * (1.0 - step(0.0, dFloor));
    float a = sh * mix(0.6, 0.35, smoothstep(0.2, 0.6, EDGE));
    return vec4(c0 * 0.5, a);
  }
  // the topiary: a round cone seen from above, a spiral band winding out from its tip
  vec2 q = (g - gc) / max(0.9 * p_topiary, 0.05);
  float r = length(q);
  float d = (r - 1.0) * 0.9 * p_topiary * cell;
  float swirl = fract(atan(q.y, q.x) / 6.2831853 + r * 1.6);
  vec3 col = mix(c0, c1, step(0.5, swirl));
  col = mix(col, c2, fillw(r - 0.14, 0.2));
  float a = max(fill(d), EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.1));
  return vec4(inked(col, d), a);
}`,
});
