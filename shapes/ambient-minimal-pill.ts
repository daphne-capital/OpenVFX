// Flat-design shapes: a rounded bar (a pill) that can close into a circle, as a solid fill and as a thin outline round it.
// Both work in the layer's own units (the quad's half-width and half-height, SIZE), so a pill keeps its proportions
// however the quad is shaped. a and b are the bar's half-width and half-height, r its corner radius and k a scale.
import { defineShape } from '../core/define.ts';

const BAR = `
float pillSdf(vec2 p, vec2 h, float r) {
  vec2 q = abs(p) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

/** A solid pill: c0 is the fill, shading toward c1 at its foot. Its corner radius never passes half its height, so it ends as a circle. */
export const pillFill = defineShape({
  name: 'pill-fill',
  about: 'A solid rounded bar in units: half-width a, half-height b, corner radius r, scale k. With a = b and r = b it is a circle.',
  params: { a: 2, b: 0.7, r: 0.7, k: 1 },
  glsl: `${BAR}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float k = max(p_k, 0.0001);
  float d = pillSdf(p, vec2(p_a, p_b) * k, min(p_r, p_b) * k) / SIZE.y;
  vec3 col = mix(c0, c1, 0.75 * smoothstep(-0.2, 1.0, 0.5 - 0.5 * p.y / max(p_b * k, 0.0001)));
  return vec4(inked(col, d), fillw(d, 0.3) * step(0.002, p_k));
}`,
});

/** A thin outline round a pill, gap units outside its edge and lw units thick (half-width of the line). */
export const pillLine = defineShape({
  name: 'pill-line',
  about: 'A thin outline following a pill gap units outside its edge. Same a, b, r, k as pill-fill; lw is the line half-width in units.',
  params: { a: 2, b: 0.7, r: 0.7, k: 1, gap: 0.12, lw: 0.05 },
  glsl: `${BAR}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float k = max(p_k, 0.0001);
  float d = pillSdf(p, vec2(p_a, p_b) * k, min(p_r, p_b) * k);
  float dl = (abs(d - p_gap * k) - p_lw) / SIZE.y;
  return vec4(c0, fillw(dl, 0.12) * step(0.002, p_k));
}`,
});
