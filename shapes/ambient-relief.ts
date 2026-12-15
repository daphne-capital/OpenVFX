// A carved panel field seen in raking light: shadow slivers, lit edges and a sweeping wash of sun.
// Three modes share one grid of raised panels, so the three layers of the effect always line up.
import { defineShape } from '../core/define.ts';

export const reliefRake = defineShape({
  name: 'relief-rake',
  about:
    'A grid of raised panels in raking light. mode 0: the shadow each panel throws into its groove (c0); mode 1: the ' +
    'lit edge each panel turns to the sun (c1); mode 2: a band of sunlight sweeping across the grid (c2), stripes in flat styles.',
  params: {
    /** 0 shadow, 1 lit edge, 2 sun wash. */
    mode: 0,
    cols: 2,
    rows: 4,
    /** Groove width, as a share of the smaller half-cell. */
    gap: 0.2,
    /** Direction the shadows fall, in radians (the sun is the other way). */
    ang: -0.7,
    /** Shadow length as a share of the groove: 1 fills the groove. */
    len: 0.7,
    /** Lit edge width as a share of the groove. */
    edge: 0.6,
    /** Centre of the sun band along the sun's direction, -1..1 across the quad. */
    sweep: 0,
    /** Half width of the sun band, in quad half-size. */
    wide: 0.4,
    /** Everything above scaled together, 0..1: a flat style thins a fading layer by this. */
    grow: 1,
  },
  thin: 'grow',
  glsl: `
float reliefBox(vec2 p, vec2 hs) {
  vec2 d = abs(p) - hs;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 cells = vec2(max(p_cols, 1.0), max(p_rows, 1.0));
  vec2 cs = 2.0 / cells;
  vec2 q = (uv * 0.5 + 0.5) * cells;
  vec2 f = (fract(q) - 0.5) * cs;
  float gap = p_gap * 0.5 * min(cs.x, cs.y);
  vec2 hs = cs * 0.5 - vec2(gap);
  vec2 dir = vec2(cos(p_ang), sin(p_ang));
  float m = max(abs(uv.x), abs(uv.y));
  float inside = step(m, 0.999);
  // The sun band fades out before the quad's edge, so it is never cut off by it (hard in flat styles).
  float washFade = mix(step(m, 0.96), 1.0 - smoothstep(0.78, 0.98, m), step(0.2, EDGE));
  float dp = reliefBox(f, hs);
  float len = p_len * p_grow;
  float edge = p_edge * p_grow;
  float wide = p_wide * p_grow;
  if (p_mode < 0.5) {
    float ds = reliefBox(f - dir * gap * len, hs);
    // A zero length draws nothing: the two soft edges would otherwise leave a hairline where they overlap.
    float a = fill(ds) * (1.0 - fill(dp)) * inside * smoothstep(0.0, 0.04, len);
    return vec4(c0, a);
  }
  if (p_mode < 1.5) {
    float w = max(gap * edge, 1.5 * PIXEL * step(0.0001, edge));
    float lit = fill(dp) * (1.0 - fill(reliefBox(f - dir * w, hs))) * inside * smoothstep(0.0, 0.04, edge);
    return vec4(c1, lit);
  }
  vec2 sun = -dir;
  float along = dot(uv, sun);
  float across = dot(uv, vec2(-sun.y, sun.x));
  float band = abs(along - p_sweep) / max(wide, 0.02);
  float soft = exp(-band * band * 2.2) * 0.38;
  float stripe = step(band, 1.0) * step(fract(across * 2.2 + 0.25), 0.2);
  float a = mix(stripe, soft, step(0.2, EDGE)) * washFade;
  return vec4(c2, a);
}`,
});
