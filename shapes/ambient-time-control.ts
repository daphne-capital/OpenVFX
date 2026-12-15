// Shapes for the milk-returns-to-the-jug effect: a pitcher that tilts about its mouth, and a strip of counter tiles.
import { defineShape } from '../core/define.ts';

/**
 * A pitcher held by its mouth. The quad is the jug's frame: the mouth sits at (0.12, 0.4) and the body hangs from it,
 * swinging about that point by `tilt` radians (clockwise, so a positive tilt lowers the spout side). Milk fills the
 * hollow up to the world height `level` (in uv units, the surface stays level however the jug tilts) and sloshes a
 * little by `slosh`. c0 is the milk, c1 the jug's wall and c2 its handle.
 */
export const pitcher = defineShape({
  name: 'pitcher',
  about: 'An open pitcher with a handle and a lip, held by its mouth: tilts about it, and fills with level milk. c0 milk, c1 wall, c2 handle.',
  params: { tilt: 0, level: -0.5, slosh: 0, wall: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 mouth = vec2(0.12, 0.4);
  float cs = cos(p_tilt);
  float sn = sin(p_tilt);
  vec2 d0 = uv - mouth;
  vec2 q = vec2(d0.x * cs - d0.y * sn, d0.x * sn + d0.y * cs) + mouth;
  q.x -= 0.12;

  // Body: a rounded box that is wider at the belly than at the neck.
  float hw = mix(0.31, 0.21, clamp((q.y + 0.4) / 0.8, 0.0, 1.0));
  float wall = max(p_wall, 1.5 * PIXEL);
  vec2 e = vec2(abs(q.x) - hw, abs(q.y) - 0.4) + 0.06;
  float db = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.06;
  // The hollow: open at the top, closed below.
  float dc = max(max(abs(q.x) - (hw - wall), (wall - 0.4) - q.y), q.y - 0.43);
  float dWall = max(db, -dc);

  // The lip: a short bar leaning out of the right side of the mouth.
  vec2 pa = vec2(0.19, 0.36);
  vec2 pb = vec2(0.36, 0.47);
  vec2 pq = q - pa;
  vec2 ab = pb - pa;
  float h = clamp(dot(pq, ab) / dot(ab, ab), 0.0, 1.0);
  float dLip = length(pq - ab * h) - max(0.034, 1.2 * PIXEL);
  float dAll = min(dWall, dLip);

  // The handle: a loop on the left, drawn behind the body.
  vec2 hc = vec2(-hw - 0.02, 0.02);
  float dHandle = abs(length((q - hc) * vec2(1.0, 0.9)) - 0.15) - max(0.032, 1.2 * PIXEL);
  dHandle = max(dHandle, q.x - (hc.x + 0.1));

  // The milk: inside the hollow and under the level surface, which stays level in the world.
  float ripple = 0.018 * p_slosh * sin(uv.x * 15.0 + T * 7.0);
  float dm = max(dc + 0.004, uv.y - (p_level + ripple));

  float aH = fillw(dHandle, 0.1);
  float aW = fillw(dAll, 0.1);
  float aM = fill(dm);
  float aC = EDGE * 0.16 * fill(dc);

  vec3 col = inked(c2, dHandle);
  float a = aH;
  col = mix(col, c1, aC);
  a = max(a, aC);
  col = mix(col, inked(c0, dm), aM);
  a = max(a, aM);
  col = mix(col, inked(c1, dAll), aW);
  a = max(a, aW);
  return vec4(col, a);
}`,
});

/**
 * A strip of two rows of ceramic tiles, the lower row shifted half a tile, with grout between. c0 is the upper row's
 * face and c1 the lower row's. `cols` is how many tiles span the quad; the quad should be as high as two tiles.
 */
export const counterTiles = defineShape({
  name: 'counter-tiles',
  about: 'Two rows of tiles in a brick bond across the quad. c0 upper row, c1 lower row; cols tiles across.',
  params: { cols: 6, gap: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float v = (1.0 - uv.y) * 0.5 * 2.0;
  float row = floor(clamp(v, 0.0, 1.999));
  float fy = v - row;
  float cell = 2.0 / p_cols;
  float u = uv.x / cell + 0.5 * row;
  float fx = u - floor(u);
  // Distances in uv units: a cell is 'cell' wide and 1 high.
  float gx = max(p_gap, 1.5 * PIXEL) * 0.5;
  float dx = abs(fx - 0.5) * cell - (0.5 * cell - gx);
  float dy = abs(fy - 0.5) - (0.5 - gx);
  float d = max(dx, dy);
  // Keep the strip's own ends straight: whatever hangs past the quad is cut by its edge.
  float edgeCut = max(abs(uv.x) - 0.94, abs(uv.y) - 0.9);
  d = max(d, edgeCut);
  return vec4(inked(mix(c0, c1, row), d), fill(d));
}`,
});
