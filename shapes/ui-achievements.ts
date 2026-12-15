// A banner for an unlock: a rounded panel with a rim, two bars where its text goes and a sweep of shine.
import { defineShape } from '../core/define.ts';

/**
 * A rounded banner. c0 is the body, c1 the rim and the bars, c2 the shine. Everything is laid out in the quad's own
 * 0..1 shares of its width, so a banner squashed sideways (folded shut) stays whole until it is gone.
 */
export const banner = defineShape({
  name: 'banner',
  about: 'A rounded panel: c0 body, c1 rim and text bars, c2 a diagonal shine. shine is where the shine crosses (0 to 1 across, below 0 or over 1 none), lead the share of the width left clear for a badge, and bars how strong the two text bars are.',
  params: { round: 0.5, rim: 0.1, shine: -1, lead: 0.2, bars: 0.55, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 hs = vec2(SIZE.x * 0.85, SIZE.y * 0.7);
  float r = p_round * hs.y;
  vec2 e = abs(q) - (hs - vec2(r));
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
  float rimW = p_rim * hs.y;
  float onRim = smoothstep(-rimW - 0.01, -rimW + 0.01, d);
  vec3 col = mix(c0, c1, onRim);
  // Two bars where the game's own words go: the long one and a shorter one under it, in shares of the width.
  float x0 = -0.85 + 1.7 * p_lead;
  float bar1 = max(max(x0 - uv.x, uv.x - 0.72), abs(q.y - 0.2 * hs.y) - 0.1 * hs.y);
  float bar2 = max(max(x0 - uv.x, uv.x - 0.3), abs(q.y + 0.22 * hs.y) - 0.08 * hs.y);
  float bars = max(1.0 - smoothstep(-0.01, 0.01, min(bar1, bar2)), 0.0);
  col = mix(col, c1, bars * p_bars * (1.0 - onRim));
  // The shine: a slanted band that crosses the panel and brightens what it covers.
  float at = mix(-1.3, 1.3, p_shine);
  float band = (1.0 - smoothstep(0.0, 0.16, abs(uv.x + uv.y * 0.25 - at))) * step(0.0, p_shine) * step(p_shine, 1.0);
  col = mix(col, c2, band * 0.8);
  // Edge softness and ink are shares of the quad, so the distance is measured in the banner's half-heights.
  float dn = d / SIZE.y;
  float a = max(fill(dn), EDGE * 0.35 * p_bloom * halo(max(dn, 0.0), 0.25));
  return vec4(inked(col, dn), a);
}`,
});
