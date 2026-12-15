// A tapered body of mottled colour for skin flushes: blotches that bloom along it behind a travelling front.
import { defineShape } from '../core/define.ts';

/**
 * A long, tapering body (wide at the left, the shoulder, narrowing to the right, the tail) laid with round blotches.
 * `f1` is where the colour has reached along the body (0 at the shoulder, 1 at the tail's tip) and `f2` where it has
 * drained away again: a blotch swells to full size once `f1` has passed it and shrinks to nothing once `f2` has.
 * Nothing here fades: blotches grow and shrink, so a flat theme draws the same solid marks. c0 is the blotches' main
 * colour, c1 their deep centres and edges, c2 the second family of blotches (a share `spread` of them) and the pale
 * rim light that runs ahead of the front.
 */
export const mottleWave = defineShape({
  name: 'mottle-wave',
  about: 'A tapering body of round blotches that bloom behind a front f1 and shrink after f2; c0 main, c1 deep, c2 second family and rim. cells is blotches per quad half-height.',
  params: { f1: 0, f2: 0, spread: 0.5, contrast: 0.6, cells: 3, spots: 1, rim: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float t = (p.x + ASPECT) / (2.0 * ASPECT);
  float taper = 0.7 * (1.0 - 0.7 * clamp(t, 0.0, 1.0));
  float dBody = max(abs(p.y) - taper, abs(p.x) - ASPECT * 0.93);

  vec2 cs = p * p_cells;
  vec2 base = floor(cs);
  float best = 1e3;
  float pick = 0.0;
  float rad = 0.0;
  for (int iy = -1; iy <= 1; iy++) {
    for (int ix = -1; ix <= 1; ix++) {
      vec2 cell = base + vec2(float(ix), float(iy));
      float j1 = hash21(cell);
      float j2 = hash21(cell + 17.3);
      float j3 = hash21(cell + 41.7);
      float j4 = hash21(cell + 7.9);
      vec2 c = (cell + 0.2 + 0.6 * vec2(j1, j2)) / p_cells;
      float ti = (c.x + ASPECT) / (2.0 * ASPECT);
      float grow = smoothstep(0.0, 0.1, p_f1 - ti) * (1.0 - smoothstep(0.0, 0.1, p_f2 - ti));
      float r = (0.3 + 0.2 * j3) / p_cells * p_spots * grow;
      float d = length(p - c) - r;
      if (r > 0.0005 && d < best) {
        best = d;
        pick = step(j4, p_spread);
        rad = r;
      }
    }
  }
  float dSpot = max(best, dBody);
  float depth = clamp(-best / max(rad, 0.0001), 0.0, 1.0);
  vec3 body = mix(mix(c0, c2, pick), c1, clamp(p_contrast * 1.6, 0.0, 1.0) * smoothstep(0.2, 0.45, depth));

  // The rim light: the body's outline, lit for a stretch round the front and thinning away from it.
  float lit = p_rim * (1.0 - smoothstep(0.0, 0.25, abs(t - p_f1)));
  float cover = stroke(dBody, 0.035 * lit) * step(0.03, lit);
  float spotCover = fillw(dSpot, 0.3);
  vec3 rgb = mix(c2, inked(body, dSpot), step(0.5, spotCover));
  return vec4(rgb, max(cover, spotCover));
}`,
});
