// Shapes for inventory and menu effects: a rounded cell outline and a cut gem.
import { defineShape } from '../core/define.ts';

/**
 * A rounded square outline, the edge of an inventory cell. half, corner and width are fractions of the quad's
 * half-size. c0 is the outer half of the line and c1 the inner half; pool lights the inside of the cell along its edge
 * in c1 (soft styles only). A line thinner than about one pixel is gone, so a flat style can thin it away instead of
 * fading it.
 */
export const cellFrame = defineShape({
  name: 'ui-inventory-cell-frame',
  about: 'A rounded square line: c0 outer half, c1 inner half. half, corner and width are fractions of the quad half-size; pool lights the inside edge (soft styles).',
  params: { half: 0.5, corner: 0.1, width: 0.06, pool: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = abs(uv) - vec2(p_half - p_corner);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_corner;
  float w = max(p_width * 0.5, 0.75 * PIXEL);
  float d = abs(sd) - w;
  float line = max(fill(d), EDGE * 0.55 * p_bloom * halo(max(d, 0.0), p_width * 1.5 + 0.02));
  float lit = EDGE * p_pool * (1.0 - smoothstep(0.0, 0.32 * p_half, -sd)) * step(sd, 0.0);
  float a = max(line, lit) * mix(step(0.75 * px, w), 1.0, step(0.2, EDGE));
  // The ink outline is a fixed share of the quad: on a thin line it would be all ink, so it follows the line's width.
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(mix(c0, c1, clamp(0.5 - sd / max(p_width, 0.001), 0.0, 1.0)), inkD), a);
}`,
});

/**
 * A cut gem seen from the front: a faceted rim of alternating c0 and c2 wedges round a lighter table, with a glint in
 * c1. radius is the distance to the flat sides, as a fraction of the quad half-size.
 */
export const gemCut = defineShape({
  name: 'gem-cut',
  about: 'A faceted gem: c0 body, c2 alternate facets, c1 table and glint. radius is a fraction of the quad half-size; sides is the number of flat sides.',
  params: { radius: 0.85, sides: 6, table: 0.52 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y) + 3.14159265;
  float b = 6.2831853 / p_sides;
  float k = floor(0.5 + a / b);
  float poly = cos(k * b - a) * r;
  float d = poly - p_radius;
  float dt = poly - p_radius * p_table;
  float wedge = mod(floor(a / b), 2.0);
  vec3 crown = mix(c0, c2, wedge);
  float lit = clamp(0.5 + 0.55 * (uv.y - uv.x), 0.0, 1.0);
  vec3 top = mix(c0, c1, 0.3 + 0.5 * lit);
  vec3 col = mix(top, crown, step(0.0, dt));
  // A bright seam where the table meets the crown, and a glint near the upper left.
  float seam = 1.0 - smoothstep(0.0, 0.045, abs(dt));
  col = mix(col, c1, seam * 0.75);
  float glint = 1.0 - smoothstep(0.0, 0.11, length(uv - vec2(-0.24, 0.27)));
  col = mix(col, c1, glint);
  return vec4(inked(col, d), fill(d));
}`,
});
