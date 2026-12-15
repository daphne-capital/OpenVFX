// A chalk sigil for the floor: an outer ring, an inner ring and a star of straight lines between them.
import { defineShape } from '../core/define.ts';

/**
 * A caller's sigil. `radius` is the outer ring's radius and `width` the rings' line (the star's is a little finer), both as shares of
 * the quad's half-size. `points` is the number of star points (3 or more), `dip` how far the star's inner corners sit from the
 * centre as a share of the radius, `inner` the radius of the inner ring (0 for none) and `turn` the star's turn in radians.
 * c0 is the outer ring and c2 the star. c1 is the hot centre of every line in soft light and, in a flat style, the inner ring.
 */
export const sigil = defineShape({
  name: 'sigil',
  about: 'A chalk sigil: two rings with a star of straight lines between them. Lay it on the floor with space ground.',
  params: { radius: 0.85, width: 0.05, points: 5, dip: 0.42, inner: 0.55, turn: 1.5708, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dOuter = abs(r - p_radius);
  float dInner = p_inner > 0.01 ? abs(r - p_radius * p_inner) : 1.0;
  // Fold the plane into one half of one star point, then measure to the straight line from the tip to the next corner in.
  float n = max(p_points, 3.0);
  float sector = 6.2831853 / n;
  float a = atan(uv.y, uv.x) - p_turn;
  a = abs(mod(a + 0.5 * sector, sector) - 0.5 * sector);
  vec2 q = r * vec2(cos(a), sin(a));
  vec2 tip = vec2(p_radius * 0.97, 0.0);
  vec2 dent = p_radius * p_dip * vec2(cos(0.5 * sector), sin(0.5 * sector));
  vec2 ab = dent - tip;
  float h = clamp(dot(q - tip, ab) / dot(ab, ab), 0.0, 1.0);
  float dStar = length(q - tip - ab * h);
  float wr = p_width * 0.5;
  float wl = p_width * 0.42;
  float cover = max(stroke(dOuter, wr), max(stroke(dInner, wr * 0.8), stroke(dStar, wl)));
  float edge = min(dOuter - wr, min(dInner - wr * 0.8, dStar - wl));
  float soft = EDGE * 0.5 * p_bloom * halo(max(edge, 0.0), 0.12 + p_width * 2.0) * (1.0 - smoothstep(0.88, 1.0, r));
  float onStar = step(dStar - wl, min(dOuter - wr, dInner - wr * 0.8));
  // In a flat style, with no hot centre line to paint, the inner ring takes c1 so the shape shows all three colours.
  float onInner = step(dInner - wr * 0.8, dOuter - wr) * (1.0 - step(0.2, EDGE));
  vec3 base = mix(mix(c0, c1, onInner), c2, onStar);
  float hot = EDGE * 0.75 * (1.0 - clamp(min(dOuter / max(wr, 0.001), min(dInner / max(wr, 0.001), dStar / max(wl, 0.001))), 0.0, 1.0));
  vec3 rgb = inked(mix(base, c1, hot), edge * max(1.0, 0.1 / max(wl, 0.0001)));
  return vec4(rgb, max(cover, soft));
}`,
});
