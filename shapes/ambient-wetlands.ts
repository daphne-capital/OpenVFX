// Shapes for the wetlands effect: a gas bubble (a full circle in the water, a half dome at the surface) and the
// squashed rings that spread over the water where one breaks.
import { defineShape } from '../core/define.ts';

/**
 * A gas bubble: a thin rim in c0, a faint film in c2 inside it (soft themes only), a small glint in c1, and an arc
 * of bent light just outside the rim, also c1. `cut` keeps only what is above that height, so a bubble at the
 * surface is a dome. radius, rim and cut are in the quad's uv units (the quad is 2 high).
 */
export const bubbleFilm = defineShape({
  name: 'bubble-film',
  about:
    'A bubble: rim c0, faint film c2, glint c1, and a bend of light c1 outside the rim. cut keeps only the part above ' +
    'that height (-1 is a whole bubble, 0 a dome). bend 0 hides the arc of light; 1 shows it.',
  params: { radius: 0.55, rim: 0.12, cut: -1, tint: 1, spec: 1, bend: 0 },
  thin: 'rim',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float below = p_cut - uv.y;
  float d = max(abs(r - p_radius) - p_rim * 0.5, below);
  float ar = fill(d);
  // Faint film inside the rim: only where a theme has soft edges.
  float inside = (1.0 - smoothstep(p_radius - 0.03, p_radius, r)) * smoothstep(0.0, 0.04, -below);
  float ia = EDGE * 0.3 * p_tint * inside;
  float a = ar + ia * (1.0 - ar);
  vec3 col = (inked(c0, d) * ar + c2 * ia * (1.0 - ar)) / max(a, 1e-4);
  // A small bright glint, upper left, inside the rim.
  vec2 hp = (uv - p_radius * vec2(-0.36, 0.4)) * vec2(1.0, 1.8);
  float hd = length(hp) - p_radius * 0.17;
  float ah = fillw(hd, 0.2) * p_spec * (1.0 - smoothstep(p_radius * 0.78, p_radius * 0.9, r)) * smoothstep(0.0, 0.03, -below);
  float a2 = ah + a * (1.0 - ah);
  col = (c1 * ah + col * a * (1.0 - ah)) / max(a2, 1e-4);
  a = a2;
  // Light bending round the bubble: an arc just outside the rim, brightest at the top, thinner at the sides.
  float top = clamp(uv.y / max(r, 1e-3) * 0.5 + 0.5, 0.0, 1.0);
  float bw = 0.03 * p_bend * (0.3 + 0.7 * top);
  float bd = max(abs(r - (p_radius + p_rim * 0.5 + 0.08)) - bw, below);
  float ab = fill(bd) * min(p_bend, 1.0) * (0.45 + 0.55 * top) * step(0.02, p_bend);
  float a3 = ab + a * (1.0 - ab);
  col = (c1 * ab + col * a * (1.0 - ab)) / max(a3, 1e-4);
  return vec4(col, a3);
}`,
});

/**
 * Rings spreading over water seen from a little above: circles squashed to an ellipse, with a line of one even
 * thickness all round. Up to three rings, each smaller and thinner than the one outside it.
 */
export const bubbleRipple = defineShape({
  name: 'bubble-ripple',
  about:
    'Concentric rings squashed into ellipses, as a ripple on water seen from the side: the outer ring c0, the inner ones ' +
    'c1. radius and width are fractions of the quad half-width; squash is the height of the ellipse over its width; rings ' +
    'is how many (rounded, up to 3); gap is how much smaller each inner ring is.',
  params: { radius: 0.5, width: 0.1, rings: 3, gap: 0.22, squash: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float sq = max(p_squash, 0.05);
  vec2 q = vec2(uv.x, uv.y / sq);
  float rq = max(length(q), 1e-4);
  // Distance to the ellipse in uv units: the circle's distance over the size of its gradient there.
  float grad = length(vec2(q.x, q.y / sq)) / rq;
  float alpha = 0.0;
  vec3 col = c0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_rings);
    float R = p_radius * (1.0 - fi * p_gap);
    float w = p_width * (1.0 - 0.28 * fi);
    float d = abs(rq - R) / grad - w * 0.5;
    float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
    float ai = fill(d) * on * (1.0 - 0.28 * fi);
    float take = step(alpha, ai);
    col = mix(col, inked(mix(c0, c1, min(fi, 1.0)), inkD), take);
    alpha = max(alpha, ai);
  }
  return vec4(col, alpha);
}`,
});
