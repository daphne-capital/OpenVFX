// Shapes for a surface being cleaned: a field of wedge marks that come up behind a brush, and the brush's front.
import { defineShape } from '../core/define.ts';

/**
 * A tablet of wedge marks, each one coming up when a brush front passes it. The tablet is `halfW` x `halfH` units, cut
 * into `cols` x `rows` cells with one or two wedges in each. Rows are cleaned by `passes` strokes taken in turn,
 * each over its share of `sweep` (a share of the layer's time), going left to right and back again; a mark pops up
 * sharp with a flash of c2, stays, and shrinks away between 0.9 and 1 of the layer's time (or by `fade`, 1 to 0).
 * c0 is the lit face of a wedge, c1 its shadow, c2 the raking-light edge and the flash. Sizes are in units: the quad
 * is sized to the tablet plus a margin, and `halfW` and `halfH` say where the tablet ends.
 */
export const wedgeField = defineShape({
  name: 'wedge-field',
  about: 'A field of cuneiform-like wedge marks that pop up, lit from one side, as a brush front passes: cols and rows of cells, passes strokes, sweep share of the time, rake how much of each wedge is in shadow.',
  params: { cols: 6, rows: 3, size: 1, rake: 0.5, passes: 2, sweep: 0.8, fade: 1, halfW: 2, halfH: 1.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = uv * SIZE;
  vec2 area = vec2(p_halfW, p_halfH);
  vec2 g = u / area * 0.5 + 0.5;
  float inside = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0);
  vec2 cellN = vec2(p_cols, p_rows);
  vec2 gc = clamp(g, 0.0, 0.9999) * cellN;
  vec2 id = floor(gc);
  vec2 local = (gc - id - 0.5) * (2.0 * area / cellN);
  float s = min(2.0 * area.x / cellN.x, 2.0 * area.y / cellN.y) * 0.5 * p_size;

  float h1 = hash21(id + 3.1);
  float h2 = hash21(id + 17.7);
  float h3 = hash21(id + 41.3);

  // When this cell is cleaned: its row belongs to one stroke, which runs left to right, or back right to left.
  float k = mod(id.y, p_passes);
  float xn = (id.x + 0.5) / p_cols;
  xn = mod(k, 2.0) < 0.5 ? xn : 1.0 - xn;
  float win = p_sweep / p_passes;
  float age = U - (k * win + win * (xn + 0.05) / 1.1);
  float pop = mix(0.3, 1.0, smoothstep(0.0, 0.02, age));
  float alive = 1.0 - smoothstep(0.9, 0.97, U);
  float scale = step(0.0, age) * pop * alive * p_fade;
  float flash = (1.0 - smoothstep(0.0, 0.07, age)) * step(0.0, age);

  // One wedge, or two small ones side by side, turned a quarter now and then.
  vec2 q = h1 < 0.4 ? vec2(local.y, -local.x) : local;
  float twin = step(h2, 0.45);
  float off = 0.55 * s * twin;
  vec2 qa = vec2(q.x - (q.x > 0.0 ? off : -off) * twin, q.y + (h3 - 0.5) * 0.2 * s);
  float sz = s * scale * mix(1.0, 0.62, twin);
  float w = 0.75 * sz;
  float h = 0.9 * sz;
  float L = sqrt(4.0 * h * h + w * w);
  float d1 = dot(qa - vec2(-w, h), vec2(-2.0 * h, -w) / L);
  float d2 = dot(qa - vec2(w, h), vec2(2.0 * h, -w) / L);
  float d3 = qa.y - h;
  float d = max(max(d1, d2), d3);
  float present = step(0.08, scale);
  float cover = fillw(d, 0.12 * p_size) * present * inside;

  // Raking light from the left: the face on the light side is c0, the rest in shadow c1, the lit edge a line of c2.
  float t = 0.7 * sz * (1.0 - 2.0 * p_rake);
  float shade = step(t, qa.x);
  float rim = (1.0 - smoothstep(0.0, 0.2 * sz + 0.001, abs(d1 + 0.1 * sz))) * (1.0 - shade);
  vec3 rgb = mix(c0, c1, shade);
  rgb = mix(rgb, c2, max(rim, flash * 0.9));
  return vec4(rgb, cover);
}`,
});

/**
 * The front of a brush: a tall pale band with a ragged edge of bristles. `width` is its half-width in units, `height`
 * its half-height in units. Thin it (width to 0) to take it away.
 */
export const brushFront = defineShape({
  name: 'brush-front',
  about: 'A tall pale band with a ragged bristle edge: width and height are half-sizes in units. c0 the body, c1 the soft edge.',
  params: { width: 0.3, height: 1.2 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = uv * SIZE;
  float row = floor((u.y + p_height) * 7.0);
  float bristle = 0.55 + 0.45 * hash21(vec2(row, 1.7));
  float w = p_width * bristle;
  float d = max(abs(u.x) - w, abs(u.y) - p_height);
  // A brush thinned to nothing leaves no hairline behind.
  float a = fill(d) * smoothstep(0.0, 0.03, p_width);
  float soft = EDGE * (1.0 - smoothstep(0.0, max(w, 0.001), abs(u.x))) * 0.6 * smoothstep(0.0, 0.03, p_width);
  return vec4(mix(c0, c1, smoothstep(0.0, max(w, 0.001), abs(u.x))), max(a * (1.0 - 0.25 * EDGE), a * soft));
}`,
});
