import { defineShape } from '../core/define.ts';

/** A brilliant cut seen from the side. The girdle joins the crown to the pointed pavilion. */
export const cutJewel = defineShape({
  name: 'crawl-cut-jewel',
  about: 'Triangular crown and pavilion facets with a narrow polished girdle.',
  params: { table: 0.54, seam: 0.36, light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float h = clamp((y - 0.20) / 0.44, 0.0, 1.0);
  float t = clamp((y + 0.87) / 1.07, 0.0, 1.0);
  float crown = (x - 0.90) * 0.44 + (y - 0.20) * (0.90 - p_table);
  float d = max(y - 0.64, max(crown / length(vec2(0.44, 0.90 - p_table)), (x * 1.07 - (y + 0.87) * 0.90) / 1.398));
  float side = step(0.0, uv.x);
  float lower = p_seam * t;
  float inner = p_seam * (1.0 - h);
  float outer = inner + p_table * h;
  vec3 col;
  if (y > 0.20) {
    col = mix(c0, c1, 0.24 + 0.22 * h);
    if (x > inner) col = mix(c0, c2, 0.19 + 0.48 * side);
    if (x > outer) col = mix(c1, c0, 0.20 + 0.48 * side);
    col *= 0.64 + 0.32 * h;
    col = mix(col, c0, 0.72 * stroke(min(abs(x - inner), abs(x - outer)), 0.014));
  } else {
    col = mix(c1, c0, 0.18 + 0.21 * t);
    if (x > lower) col = mix(c1, c2, 0.64 - 0.53 * side);
    if (x > mix(lower, 0.90 * t, t)) col = mix(c0, c1, 0.16 + 0.54 * side);
    if (x < p_seam * min(t, 1.0 - t)) col = mix(c1, c0, 0.55 + 0.25 * side);
    col *= 0.31 + 0.43 * t;
    col = mix(col, c0, 0.58 * stroke(x - lower, 0.014));
  }
  col = mix(col, c0, 0.72 * stroke(y - 0.20, 0.025));
  col = mix(col, c2, 0.64 * stroke(d + 0.036, 0.023));
  float glint = max(0.0, 1.0 - abs(uv.x - 0.32 * y - p_light) * 5.5);
  col = mix(col, c0, glint * glint * (0.15 + 0.35 * h));
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});

export const jewelSpark = defineShape({
  name: 'crawl-jewel-spark',
  about: 'Four tapered rays around a white-hot point with a coloured shoulder.',
  params: { pinch: 0.17 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float a = max(q.x, q.y);
  float b = min(q.x, q.y);
  float d = max(a - 0.92, b - p_pinch * pow(max(0.0, 1.0 - a / 0.92), 2.0));
  d = min(d, length(q) - 0.21);
  vec3 col = mix(c1, c0, smoothstep(0.065, 0.22, a));
  float mist = 0.48 * EDGE * halo(length(q), 0.88);
  return vec4(inked(col, 1.8 * d), max(fillw(d, 0.12), mist));
}`,
});
