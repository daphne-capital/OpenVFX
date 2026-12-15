// Shapes for earth.fossils: a rib bone lying on a rock matrix, the matrix itself, and the stiff brush that sweeps it.
import { defineShape } from '../core/define.ts';

/**
 * A rib bone, side on: a long curved bar that tapers to rounded ends, lit from above. Measured in units: `len` its
 * half-length, `bow` how far its middle rises above its ends, `thick` its half-thickness at the middle, `base` the
 * height of its ends' centre line (the quad's own middle is y 0). c0 the bone, c1 the shadow under it and in its
 * cracks, c2 the lit top edge.
 */
export const ribBone = defineShape({
  name: 'rib-bone',
  about: 'A curved rib bone in units: len half-length, bow rise in the middle, thick half-thickness, base height of its ends; c0 bone, c1 shadow and cracks, c2 lit top edge.',
  params: { len: 2.6, bow: 0.3, thick: 0.17, base: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  vec2 q = uv * S;
  float L = max(p_len, 0.1);
  float k = clamp(abs(q.x) / L, 0.0, 1.0);
  float yc = p_base + p_bow * (1.0 - k * k);
  float ht = max(p_thick * (0.5 + 0.5 * sqrt(max(1.0 - k * k * k * k, 0.0))), 0.01);
  vec2 e = vec2(abs(q.x) - L, abs(q.y - yc) - ht);
  float d = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0)) / S.y;
  float t = clamp((q.y - yc) / ht, -1.0, 1.0);
  vec3 col = mix(c0, c1, 0.75 * smoothstep(-0.2, 1.0, -t));
  float lit = smoothstep(0.45, 0.7, t) * (1.0 - smoothstep(0.85, 1.0, t));
  col = mix(col, c2, 0.75 * lit);
  // Hairline cracks across the bone, in some of its cells and not others, each a little crooked.
  float cell = floor(q.x * 0.9);
  float on = step(0.55, hash21(vec2(cell, 4.0)));
  float crack = (1.0 - smoothstep(0.0, 0.05, abs(fract(q.x * 0.9) - 0.5 + 0.22 * sin(t * 3.0 + cell)))) * on;
  col = mix(col, c1, 0.8 * crack);
  col = inked(col, d);
  return vec4(col, fill(d));
}`,
});

/**
 * The rock the bone lies in, side on: its top at `top` (the quad's -1..1 up-down coordinate) with a rough edge, fine
 * strata and flecks below. It fills the middle 92% of the quad's width and stops 10% above its bottom edge, so the quad
 * never cuts it. c0 the rock (darkened toward the theme's ink), c1 and c2 the flecks and strata.
 */
export const fossilMatrix = defineShape({
  name: 'fossil-matrix',
  about: 'Side view of a block of rock with a rough top edge at `top`, strata and flecks: c0 rock, c1 strata, c2 flecks. rough is the edge\'s unevenness in units.',
  params: { top: 0.6, rough: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  vec2 q = uv * S;
  float s = p_top + p_rough * (vnoise(vec2(q.x * 1.6, 3.0)) - 0.5) * 2.0 / S.y;
  float d = uv.y - s;
  float dBox = max(d, max(abs(uv.x) - 0.92, -0.9 - uv.y));
  float v = clamp((s - uv.y) / max(s + 0.9, 0.001), 0.0, 1.0);
  vec3 col = mix(c0, INK, 0.3);
  float strata = smoothstep(0.82, 1.0, sin(v * 17.0 + 1.6 * vnoise(vec2(q.x * 0.8, v * 4.0))));
  col = mix(col, c1, 0.5 * strata);
  vec2 g = floor(q * 6.0);
  float h = hash21(g);
  vec2 f = fract(q * 6.0) - 0.5;
  float fleck = (1.0 - smoothstep(0.12, 0.2, length(f))) * step(0.9, h);
  col = mix(col, h > 0.95 ? c2 : c1, 0.85 * fleck);
  col = mix(col, c1, 0.18 * smoothstep(0.2, 0.6, vnoise(q * 2.0 + 5.0)));
  col = mix(col, INK, 0.35 * v);
  col = inked(col, dBox);
  return vec4(col, fill(dBox));
}`,
});

/**
 * A stiff brush, upright, drawn in the quad's own -1..1 coordinates: its tip is 0.75 of the quad's half-size below the
 * centre. A tuft of bristles c0, a ferrule c2, a handle c1. `splay` fans the bristles wider.
 */
export const stiffBrush = defineShape({
  name: 'stiff-brush',
  about: 'An upright brush: tuft c0 at the bottom, ferrule c2, handle c1. The tip is 0.75 of the quad half-size below its centre.',
  params: { splay: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float hw = mix(0.15, 0.22, smoothstep(-0.75, -0.4, q.y)) * p_splay;
  float d1 = max(abs(q.x) - hw, max(-0.75 - q.y, q.y + 0.4));
  float d2 = max(abs(q.x) - 0.25, max(-0.42 - q.y, q.y + 0.18));
  float hh = mix(0.15, 0.09, smoothstep(-0.18, 0.82, q.y));
  float d3 = max(abs(q.x) - hh, max(-0.2 - q.y, q.y - 0.82));
  float d = min(d1, min(d2, d3));
  vec3 tuft = mix(c0, c1, 0.3 * step(0.0, sin(q.x * 55.0)));
  vec3 col = d3 <= min(d1, d2) ? c1 : (d2 <= d1 ? c2 : tuft);
  col = inked(col, d);
  return vec4(col, fill(d));
}`,
});
