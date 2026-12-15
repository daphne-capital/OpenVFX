// A stone chamber that a torch lights up while a veil of dust drains off it. The quad is the chamber seen head on
// (-1 left, 1 right, -1 floor edge, 1 top); the torch sits at (tx, ty). Everything that appears does so by place: the
// nearer a stone or a patch of veil is to the torch, the sooner it is lit or cleared, with a per-stone jitter. Colours
// come from the layer's c0, c1 and c2; none is written here. Flat styles (EDGE under 0.2) get solid blobs and solid
// stones, never see-through paint.
import { defineShape } from '../core/define.ts';

/** Rows of stones in a band of the quad: the far wall (tall rows) and the flagstones (broad slabs) are both this. */
export const stoneCourses = defineShape({
  name: 'stone-courses',
  about: 'Staggered rows of rounded stones in a band of the quad. Each grows into place when `reveal` passes it (nearest the torch first), shrinks away in a random order as `retire` passes it, and is lit warmer the nearer the torch.',
  params: {
    cols: 9, rows: 7, y0: -0.22, y1: 0.95, gap: 0.12, round: 0.3, tx: -0.6, ty: 0.2, reach: 1.2, reveal: 0, retire: -0.3, flare: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (uv.y < p_y0 || uv.y > p_y1) return vec4(0.0);
  float rh = (p_y1 - p_y0) / p_rows;
  float ry = (uv.y - p_y0) / rh;
  float row = floor(ry);
  float bw = 2.0 / p_cols;
  float off = mod(row, 2.0) * 0.5 * bw;
  float cx = (uv.x + 1.0 + off) / bw;
  float col = floor(cx);
  vec2 cell = vec2(fract(cx) - 0.5, fract(ry) - 0.5) * vec2(bw, rh);
  vec2 id = vec2(col, row);
  float h1 = hash21(id + 3.1);
  float h2 = hash21(id + 17.7);
  float h3 = hash21(id + 41.3);
  vec2 centre = vec2((col + 0.5) * bw - off - 1.0, p_y0 + (row + 0.5) * rh);
  vec2 torch = vec2(p_tx, p_ty);
  float dist = length(centre - torch);
  float tb = dist / 2.4 * 0.65 + h1 * 0.3;
  float grow = smoothstep(tb, tb + 0.14, p_reveal);
  float tr = 0.1 + h2 * 0.8;
  float shrink = 1.0 - smoothstep(tr, tr + 0.18, p_retire);
  float side = 1.0 - smoothstep(0.55, 0.86, abs(centre.x));
  float top = 1.0 - smoothstep(0.7, 0.9, centre.y);
  float low = smoothstep(-0.99, -0.86, centre.y);
  float f = grow * shrink * side * top * low;
  if (f < 0.08) return vec4(0.0);
  vec2 hs = vec2(bw, rh) * 0.5 * (1.0 - p_gap) * f;
  float r = p_round * min(hs.x, hs.y);
  vec2 q = abs(cell) - hs + r;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float lit = clamp(exp(-dist / (p_reach * 0.9)) * p_flare, 0.0, 1.4);
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  vec3 body = mix(c0, c1, clamp(lit * 1.1 + 0.3 * soft, 0.0, 1.0));
  body = mix(body, c2, 0.3 * soft) * (0.8 + 0.3 * h3);
  float strip = smoothstep(hs.y * 0.45, hs.y * 0.7, cell.y);
  body = mix(body, c2, strip * (0.3 + 0.5 * clamp(lit, 0.0, 1.0)));
  float a = fillw(d, clamp(hs.y * 2.0, 0.05, 1.0)) * mix(1.0, 0.75 + 0.25 * clamp(lit, 0.0, 1.0), soft);
  return vec4(inked(body, d), a);
}`,
});

/** The veil of dust: drifting cloud that clears outward from the torch while it slides sideways. */
export const dustVeil = defineShape({
  name: 'dust-veil',
  about: 'A veil of dust over the whole quad that clears outward from the torch as `drain` goes from 0 to about 1 while its cloud slides sideways. Soft in soft styles, solid blobs in flat ones.',
  params: { tx: -0.6, ty: 0.2, drain: 0, slide: 0.6, soft: 1, density: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 2.0 - vec2(p_slide * p_drain, 0.0) + vec2(PLAY * 7.0, 0.0);
  float n = fbm(q);
  float n2 = fbm(q * 2.3 + 5.0);
  float dist = length(uv - vec2(p_tx, p_ty)) / 2.4;
  float tc = dist * 0.85 + (n - 0.5) * 0.4;
  float soft = clamp(EDGE * 2.0, 0.0, 1.0);
  float width = mix(0.04, 0.1 + 0.3 * p_soft, soft);
  float cover = smoothstep(0.0, width, tc + 0.05 - p_drain);
  float inside = 1.0 - smoothstep(0.35, 0.95, length(uv) * 0.9);
  float body = cover * inside * p_density * (0.4 + 0.6 * n2);
  float blob = step(0.62 - 0.15 * p_density, n2) * step(0.5, cover * inside);
  float a = mix(blob, min(body * 0.8, 0.75), soft);
  return vec4(mix(c0, c1, 0.4 * n2), a);
}`,
});
