// A window pane for tech.windows: a rounded frame with a faint diagonal sheen across the glass.
import { defineShape } from '../core/define.ts';

/**
 * A rounded rectangle line, with a soft slanted band of light that sweeps across its inside in themes with a soft
 * edge (EDGE over 0.2). halfW, halfH and round are fractions of the quad's half-size; c0 is the outer half of the line,
 * c1 the inner half and the sheen. A line is never thinner than a pixel and a half, and is gone when width is 0.
 */
export const paneFrame = defineShape({
  name: 'pane-frame',
  about: 'A rounded window frame line with a sweeping glass sheen: c0 outer half, c1 inner half and the sheen.',
  params: { halfW: 0.6, halfH: 0.8, round: 0.08, width: 0.05, sheen: 0, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rr = min(p_round, min(p_halfW, p_halfH));
  vec2 b = vec2(p_halfW, p_halfH) - rr;
  vec2 e = abs(uv) - b;
  float s = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr;
  float w = max(p_width * 0.5, 0.75 * px);
  float d = abs(s) - w;
  float line = max(fill(d), EDGE * 0.4 * halo(max(d, 0.0), w * 1.6 + 0.02)) * step(0.0005, p_width);
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  vec3 col = inked(mix(c1, c0, step(0.0, s)), inkD);
  // The sheen: a slanted band, wider than a line, that slides over the glass and fades at its ends.
  float diag = (uv.x * 0.8 + uv.y * 0.6) - mix(-1.3, 1.3, p_sweep);
  float band = exp(-diag * diag * 40.0) * step(s, -w) * smoothstep(0.0, 0.1, -s - w) * step(0.2, EDGE);
  float sheenA = band * 0.2 * p_sheen;
  float a = max(line, sheenA);
  return vec4(mix(c1, col, step(sheenA, line)), a);
}`,
});
