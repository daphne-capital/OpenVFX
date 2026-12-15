// A stepped temple seen from the front: terraces, a stair up the middle and a small shrine on top. A band of
// shadow can climb it one terrace at a time and then drain away again, so one loop of light is a dusk and a dawn.
import { defineShape } from '../core/define.ts';

/**
 * A stepped temple. c0 is the lit stone, c1 the stone in shadow, c2 the light caught on each terrace's edge.
 * `dusk` runs 0 to 1 while shadow climbs the terraces one after another from the foot (the crest terrace and the
 * shrine never darken); `dawn` runs 0 to 1 while the light comes back, terrace by terrace, in the same order.
 * Both fronts sweep across a terrace from left to right on a slight slant.
 */
export const steppedTemple = defineShape({
  name: 'stepped-temple',
  about: 'A front view of a terraced temple with a stair and a shrine. Shadow climbs it with dusk and leaves with dawn.',
  params: { tiers: 5, depth: 0.7, dusk: 0, dawn: 0, lip: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = clamp(floor(p_tiers + 0.5), 2.0, 8.0);
  float base = -0.72;
  float top = 0.5;
  float h = (top - base) / n;
  float wBase = 0.92;
  float wTop = wBase - 0.56 * clamp(p_depth, 0.0, 1.0);
  // The terraces: the silhouette is the union of one box per terrace, each narrower than the one under it.
  float dSil = 1e3;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float w = mix(wBase, wTop, fi / (n - 1.0));
    vec2 q = abs(uv - vec2(0.0, base + (fi + 0.5) * h)) - vec2(w, h * 0.5);
    dSil = min(dSil, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) + 1e3 * step(n, fi + 0.5));
  }
  // The shrine on the crest: a block, a roof comb above it and a dark doorway in it.
  float sw = wTop * 0.55;
  vec2 qs = abs(uv - vec2(0.0, top + 0.1)) - vec2(sw, 0.1);
  float dShrine = length(max(qs, 0.0)) + min(max(qs.x, qs.y), 0.0);
  vec2 qc = abs(uv - vec2(0.0, top + 0.25)) - vec2(sw * 0.62, 0.05);
  float dComb = length(max(qc, 0.0)) + min(max(qc.x, qc.y), 0.0);
  float dAll = min(dSil, min(dShrine, dComb));

  // Which terrace this point is on, and how far across and up it.
  float ti = clamp(floor((uv.y - base) / h), 0.0, n - 1.0);
  float w = mix(wBase, wTop, ti / (n - 1.0));
  float yl = clamp((uv.y - base) / h - ti, 0.0, 1.0);
  float xn = uv.x / w;
  float xs = xn + (yl - 0.5) * 0.4;
  // Each terrace darkens in its own share of dusk, then lights again in its own share of dawn.
  float m = n - 1.0;
  float f = clamp(p_dusk * m - ti, 0.0, 1.0);
  float g = clamp(p_dawn * m - ti, 0.0, 1.0);
  float xd = mix(-1.15, 1.15, f);
  float xr = mix(-1.15, 1.15, g);
  float dShade = max(xs - xd, xr - xs) * w;
  float shade = fillw(dShade, 0.3) * step(ti, m - 1.0 + 0.5);

  vec3 stone = mix(c0, c1, shade);
  // The lit lip of each terrace, and the stair up the middle with its treads.
  float lipH = (0.05 + 0.035 * p_depth) * p_lip;
  float lip = step(1.0 - lipH / h, yl) * step(uv.y, top + 0.001);
  vec3 lipCol = mix(c2, mix(c2, c1, 0.82), shade);
  stone = mix(stone, lipCol, lip);
  float stairW = 0.1 + 0.02 * p_depth;
  float onStair = step(abs(uv.x), stairW) * step(uv.y, top) * step(base, uv.y);
  float tread = step(0.5, fract((uv.y - base) / h * 3.0));
  vec3 stairCol = mix(mix(c0, c2, 0.55 + 0.25 * tread), mix(c1, c2, 0.1 * tread), shade);
  stone = mix(stone, stairCol, onStair);
  // The shrine is always in the last light, its doorway dark.
  float inShrine = step(top - 0.001, uv.y) * step(dShrine, 0.0);
  vec3 shrineCol = mix(c0, c2, 0.35);
  float door = step(abs(uv.x), sw * 0.32) * step(uv.y, top + 0.15) * step(top + 0.0, uv.y);
  shrineCol = mix(shrineCol, c1, door);
  stone = mix(stone, shrineCol, inShrine);
  stone = mix(stone, mix(c2, c0, 0.4), step(dComb, 0.0) * step(top + 0.2, uv.y));
  return vec4(inked(stone, dAll), fillw(dAll, 0.12));
}`,
});
