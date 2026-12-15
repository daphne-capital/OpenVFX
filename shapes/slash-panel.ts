// Shapes for a painted-cover panel: a field of halftone dots and a flat colour block, both cut to the same ellipse so
// they sit inside an inked keyline drawn round it. In both, uv is the quad's -1..1 and the ellipse is given by its
// half-axes `rx` and `ry` as fractions of the quad's half-size (the quad is turned by the layer's `rot`).
import { defineShape } from '../core/define.ts';

/** A field of halftone dots inside an ellipse, bigger toward its rim. c0 is the dots. */
export const panelDots = defineShape({
  name: 'panel-dots',
  about:
    'Halftone dots on a turned grid inside an ellipse (rx, ry), in c0. `cells` is the dots across the quad; `depth` ' +
    'swells the dots near the rim and shrinks them toward the middle (0 is even dots); `grow` scales every dot (0 none).',
  params: { rx: 0.85, ry: 0.65, cells: 12, depth: 0.6, grow: 1, angle: 0.785 },
  glsl: `vec4 shape(vec2 uv) {
  float rmin = min(p_rx, p_ry);
  float ed = (length(vec2(uv.x / p_rx, uv.y / p_ry)) - 1.0) * rmin;
  vec2 g = rot2(p_angle) * uv * p_cells * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 cuv = rot2(-p_angle) * ((id + 0.5) * 2.0 / p_cells);
  float rc = clamp(length(vec2(cuv.x / p_rx, cuv.y / p_ry)), 0.0, 1.0);
  float r = p_grow * min(0.52, mix(0.36, 0.52 * pow(rc, 1.1), p_depth));
  float dd = (length(f) - r) * 2.0 / p_cells;
  float d = max(dd, ed);
  return vec4(c0, fill(d));
}`,
});

/** A flat slanted band, cut to an inset ellipse. c0 is the block. */
export const panelBlock = defineShape({
  name: 'panel-block',
  about:
    'A flat slanted band across an ellipse (rx, ry shrunk by `inset`), in c0. `cy` is its middle and `hh` its half-' +
    'height across the ellipse, `skew` slants its edges and `off` slides it along y (a block dropping in).',
  params: { rx: 0.85, ry: 0.65, inset: 0.8, cy: 0, hh: 0.2, skew: 0.3, off: 0, grow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float sg = clamp(p_grow * 2.0, 0.0, 1.0);
  float ax = p_rx * p_inset * sg;
  float ay = p_ry * p_inset * sg;
  float e = (length(vec2(uv.x / ax, uv.y / ay)) - 1.0) * min(ax, ay);
  float yb = uv.y - p_skew * uv.x - (p_cy + p_off);
  float db = (abs(yb) - p_hh * p_grow) * 0.92;
  float d = max(e, db);
  return vec4(c0, fill(d));
}`,
});
