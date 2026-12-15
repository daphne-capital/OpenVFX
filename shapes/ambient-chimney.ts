// A row of stone chimneys on gabled roofs, in one quad, for rooftop scenes. Colour it with the layer's colours:
// c0 the stone, c1 the cap, mortar and roof line, c2 the sunlit side.
import { defineShape } from '../core/define.ts';

/**
 * The height of the top of chimney `k` above the roof line's base, in units. The effect's smoke starts at the same
 * heights, so this is written once here and used by both.
 */
export const stackTop = (k: number): number => 0.45 + 0.2 * Math.sin(k * 2.399 + 0.7);

/**
 * `n` chimney stacks seen from the side, `gap` units apart, the first at x = `x0`, each a tall stone body with courses
 * of mortar and a wider cap, standing on a gabled roof line that fades out past the row. The layer's quad is
 * [half-width, half-height] in units; make it a little wider than the row and 1 tall about its centre.
 */
export const chimneyRow = defineShape({
  name: 'chimney-row',
  about: 'A row of n stone chimneys, gap units apart from x0, on gabled roofs: c0 stone, c1 cap, mortar and roofs, c2 sunlit side; hx and hy must be the layer own half-width and half-height.',
  params: { n: 5, gap: 1.5, x0: -3, lit: 0.55, hx: 4, hy: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  // Measured from the layer's nominal half-size, so a layer that shrinks shuts the whole picture with it.
  vec2 w = uv * vec2(p_hx, p_hy);
  float k = clamp(floor((w.x - p_x0) / p_gap + 0.5), 0.0, max(p_n - 1.0, 0.0));
  float cx = p_x0 + k * p_gap;
  float top = 0.45 + 0.2 * sin(k * 2.399 + 0.7);
  vec2 q = w - vec2(cx, 0.0);
  vec2 b = abs(q - vec2(0.0, top - 0.525)) - vec2(0.2, 0.375);
  float dBody = max(b.x, b.y);
  vec2 c = abs(q - vec2(0.0, top - 0.075)) - vec2(0.28, 0.075);
  float dCap = max(c.x, c.y);
  float d = min(dBody, dCap);
  float course = abs(fract((q.y + 1.0) * 3.6) - 0.5);
  float mortar = (1.0 - step(0.0, dBody + 0.02)) * step(0.45, course) * EDGE;
  float sun = step(q.x, -0.04) * p_lit;
  vec3 rgb = mix(mix(c0, c2, sun), c1, mortar * 0.5);
  rgb = mix(rgb, c1, (1.0 - step(0.0, dCap)) * step(top - 0.15, q.y));
  float chim = fill(d);
  // The roof: a gable under every chimney, drawn thinner toward the ends of the row so it never meets the quad's edge.
  float tri = 1.0 - abs(2.0 * fract((w.x - p_x0) / max(p_gap, 0.2) + 0.5) - 1.0);
  float roofY = -0.36 - 0.5 * (1.0 - tri);
  float ends = clamp((p_hx * (1.0 - abs(uv.x)) - 0.2) / 0.5, 0.0, 1.0);
  float dRoof = abs(w.y - roofY) * 0.8 - 0.065 * ends;
  float roof = fill(dRoof) * step(0.001, ends);
  vec3 col = mix(c1, inked(rgb, d), chim);
  return vec4(col, max(chim, roof));
}`,
});
