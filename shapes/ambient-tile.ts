// A video-call tile: a rounded rectangle with a rim and the outline of a person in it. The quad is the tile, so it is
// stretched to any width and height, and the corner stays round because it is worked out in units, not in the quad.
import { defineShape } from '../core/define.ts';

/**
 * A call tile. c0 is the rim, c1 the tile's fill, c2 the person. `round` is the corner radius as a share of the
 * tile's shorter half; `rim` the rim's width as a share of it; `person` how big the person is (0 for an empty tile);
 * `who` varies the person from tile to tile.
 */
export const callTile = defineShape({
  name: 'call-tile',
  about: 'A rounded video-call tile with a rim and a head-and-shoulders person: c0 rim, c1 fill, c2 person. round is the corner share, person 0 leaves it empty.',
  params: { round: 0.25, rim: 0.07, person: 1, who: 0, inner: 0.9 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float soft = clamp(EDGE * 1.25, 0.0, 1.0);
  vec2 sz = SIZE;
  float m = min(sz.x, sz.y);
  vec2 pu = uv * sz;
  vec2 hb = sz * p_inner;
  float r = clamp(p_round, 0.0, 1.0) * min(hb.x, hb.y);
  vec2 qd = abs(pu) - (hb - r);
  float dBox = (length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - r) / m;
  // The person: a head and the shoulders, a little different for each tile.
  float k = 0.85 + 0.3 * fract(p_who * 0.618);
  float side = (fract(p_who * 0.37) - 0.5) * 0.3 * hb.x;
  float head = (length(pu - vec2(side, 0.16 * m)) - 0.26 * m * k * p_person) / m;
  float shoulders = (length((pu - vec2(side, -0.62 * m)) * vec2(1.0, 1.35)) - 0.55 * m * k * p_person) / m;
  float person = p_person > 0.01 ? min(head, shoulders) : 1.0;
  float body = fill(dBox);
  float rimW = p_rim;
  float rimMask = smoothstep(-rimW - 0.02, -rimW + 0.02, dBox);
  rimMask = mix(step(-rimW, dBox), rimMask, soft);
  vec3 rgb = mix(c1, c2, fill(person) * step(dBox, -rimW * 0.5));
  rgb = mix(rgb, c0, rimMask);
  float bloom = EDGE * 0.35 * halo(max(dBox, 0.0), 0.04);
  float a = max(body * mix(1.0, 0.88, soft), bloom);
  return vec4(inked(rgb, dBox), a);
}`,
});
