// The faint hull line of signature.gravity-of-sparks in flat themes.
import { defineShape } from '../core/define.ts';

/**
 * A thin circle line in c0 darkened toward the theme's ink by `dim`: a faint outline that still follows the effect's
 * colours. No ink outline of its own, so a thin line keeps its colour in themes that ink every edge. radius and width
 * are fractions of the quad's half-size; drawn small, the line keeps at least a pixel and a half of width (one art pixel
 * in pixel themes), so it stays one unbroken circle instead of breaking into dashes or loose dots.
 */
export const hullLine = defineShape({
  name: 'hull-line',
  about: 'A thin circle line in c0 pushed toward the theme\'s ink by dim: a faint outline that keeps the effect\'s colour.',
  params: { radius: 0.7, width: 0.05, dim: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  // One screen pixel in the quad's coordinates (one art pixel in pixel themes, where uv is snapped to art pixels).
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width > 0.0 ? max(p_width, PIXEL > 0.0 ? PIXEL : 1.5 * px) : 0.0;
  float d = abs(r - p_radius) - w * 0.5;
  return vec4(mix(c0, INK, p_dim), fill(d));
}`,
});
