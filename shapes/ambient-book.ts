// Book shapes. The quad is square (uv -1..1 on both axes), so distances here are in the same units on both axes.
import { defineShape } from '../core/define.ts';

/**
 * A thick paperback seen from the open fore-edge side: a block of pages with its edges ruled, a cover under it, a
 * darker spine down its left side and a bookmark ribbon hanging out below. w and h are the block's half-width and
 * half-height in the quad, cover the thickness of the cover and spine, lines how many page rules show.
 */
export const bookBlock = defineShape({
  name: 'book-block',
  about: 'A thick book seen from the page-edge side: ruled block of pages, a cover under it, a spine on the left and a hanging bookmark ribbon.',
  params: { w: 0.8, h: 0.2, cover: 0.05, lines: 14, ribbon: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float dBlock = max(q.x - p_w, q.y - p_h);
  // The ribbon hangs from under the cover, a little right of the middle, and ends in a notch.
  vec2 r = uv - vec2(0.3 * p_w, -p_h - 0.11 * p_ribbon);
  float dRibbon = max(abs(r.x) - 0.035, abs(r.y) - 0.11 * p_ribbon + 0.02);
  float d = min(dBlock, dRibbon);
  float coverBand = step(uv.y, -p_h + p_cover * 2.0);
  float spineBand = step(uv.x, -p_w + p_cover * 2.4);
  float span = max(2.0 * p_h - 2.0 * p_cover, 0.001);
  float band = step(0.5, fract((uv.y + p_h - 2.0 * p_cover) / span * p_lines));
  vec3 pages = mix(c1, c0, 0.5 * band);
  vec3 col = mix(pages, c0, max(coverBand, spineBand));
  col = mix(col, c2, spineBand);
  col = mix(col, c2, step(0.0001, dBlock));
  return vec4(inked(col, d), fill(d));
}`,
});
