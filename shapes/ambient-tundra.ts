// Frost-crack polygons on flat ground: the body of ambient.tundra.
import { defineShape } from '../core/define.ts';

/**
 * A patch of frozen ground seen from above, cut by dark seams that meet at right angles (rows of blocks, some split
 * across) and edged inside by a thin line of rime. The seams run out from the centre: `front` (0..1.1, a share of
 * the quad's half-size) is how far they have reached and `rime` how far the rime has followed. `cells` is how many
 * blocks fit across the quad, `width` the half-width of a seam and `rimew` the width of the rime beside it, both in
 * the quad's own units (the quad is 2 wide). `tone` (0..1) is how much each block's soil differs from the next and
 * `patch` how solid the soil under the seams is. c0 is the frost on the soil, c1 the soil and the seams, c2 the rime.
 */
export const frostCracks = defineShape({
  name: 'frost-cracks',
  about: 'Right-angled frost seams spreading across ground, each block edged with a line of rime and tinted a little apart.',
  thin: '',
  params: { front: 0, rime: 0, cells: 8, width: 0.012, rimew: 0.022, tone: 0.5, patch: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float seed = floor(PLAY * 60.0);
  vec2 q = uv * p_cells * 0.5;
  // The seams wander a little, so no run is ruler-straight.
  q += 0.14 * vec2(vnoise(q * 0.8 + seed), vnoise(q * 0.8 + seed + 9.0)) - 0.07;
  float row = floor(q.y);
  float off = hash21(vec2(row, seed + 3.0));
  float cx = q.x + off;
  vec2 id = vec2(floor(cx), row);
  float h = hash21(id + seed);
  float fx = fract(cx);
  float fy = fract(q.y);
  float split = step(0.45, h);
  float sy = 0.3 + 0.4 * fract(h * 7.3);
  float dv = min(fx, 1.0 - fx);
  float dh = min(fy, 1.0 - fy);
  float ds = mix(10.0, abs(fy - sy), split);
  float line = min(dv, min(dh, ds)) / (p_cells * 0.5);
  float side = step(sy, fy) * split;
  float tint = hash21(id * 1.7 + side * 3.1 + seed);

  // Each seam is reached when the front gets to it, a little earlier or later by block.
  float lag = 0.12 * hash21(id + 5.0 + side);
  float reachC = 1.0 - smoothstep(p_front - 0.04, p_front, r + lag);
  float reachR = 1.0 - smoothstep(p_rime - 0.04, p_rime, r + lag);

  float w = max(p_width, PIXEL > 0.0 ? PIXEL : 0.0);
  float crack = fillw(line - w, 0.02) * reachC;
  float rw = max(p_rimew, PIXEL > 0.0 ? PIXEL : 0.0);
  float rimeLine = fillw(line - w - rw, 0.02) * (1.0 - fillw(line - w, 0.02)) * reachR;

  vec3 soil = mix(c1, c0, 0.25 + p_tone * 0.5 * tint);
  float soilA = p_patch * (1.0 - smoothstep(p_front - 0.03, p_front, r));
  vec3 rgb = soil;
  rgb = mix(rgb, mix(c1, INK, 0.65), crack);
  rgb = mix(rgb, c2, rimeLine);
  float a = max(soilA, max(crack, rimeLine));
  return vec4(rgb, a);
}`,
});
