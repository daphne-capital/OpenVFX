// Shapes for a sky over a flat sea: bands of colour stacked above a horizon, a sun that sits on it and a sea of
// broken wave lines with the sun's reflection. All three are centred on the horizon: the quad's middle is the horizon
// line, so a layer that shrinks or grows draws in toward the horizon, and heights are in effect units above it.
import { defineShape } from '../core/define.ts';

/**
 * Bands of sky in the shape of a dome standing on the horizon. c0 is the top band, c1 the middle and c2 the one at
 * the horizon; between them the bands step through the three. In a soft theme each band blurs into the next.
 */
export const horizonSky = defineShape({
  name: 'horizon-sky',
  about: 'A dome of stacked colour bands standing on the horizon (the middle of the quad): c0 top, c1 middle, c2 at the horizon.',
  params: { grow: 1, bands: 4, blur: 0.7, curve: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float h = SIZE.y * max(p_grow, 0.02) * 0.94;
  float t = q.y / h;
  float e = length(vec2(q.x / (SIZE.x * 0.97), t));
  float dDome = (e - 1.0) * 0.5;
  float cover = fillw(dDome, 0.4) * fillw(-q.y / SIZE.y, 0.15);
  float n = max(p_bands, 1.0);
  float pos = min((1.0 - pow(clamp(t, 0.0, 1.0), max(p_curve, 0.2))) * n, n - 0.001);
  float k = floor(pos);
  float bl = p_blur * EDGE * 0.5;
  float toNext = step(0.001, bl) * smoothstep(1.0 - max(bl, 0.001), 1.0, fract(pos));
  float last = max(n - 1.0, 1.0);
  float m0 = k / last;
  float m1 = min(k + 1.0, n - 1.0) / last;
  vec3 a = mix(mix(c0, c1, clamp(m0 * 2.0, 0.0, 1.0)), c2, clamp(m0 * 2.0 - 1.0, 0.0, 1.0));
  vec3 b = mix(mix(c0, c1, clamp(m1 * 2.0, 0.0, 1.0)), c2, clamp(m1 * 2.0 - 1.0, 0.0, 1.0));
  vec3 rgb = mix(a, b, toNext);
  return vec4(inked(rgb, dDome), cover);
}`,
});

/**
 * A sun on the horizon: a disc with a hot centre, a soft halo and a fan of rays, all cut off by the horizon so it sinks
 * into the sea. x, h and r are in units; h is the height of the sun's centre above the horizon.
 */
export const horizonSun = defineShape({
  name: 'horizon-sun',
  about: 'A sun disc (c1 centre, c0 rim) with halo and rays, cut by the horizon in the middle of the quad. x, h, r in units; rays is a whole number, 0 for none.',
  params: { x: 0, h: 0.6, r: 0.5, rays: 8, rayLen: 1, rayWidth: 0.3, halo: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 v = q - vec2(p_x, p_h);
  float r = max(p_r, 0.05);
  float rr = length(v);
  float dDisc = (rr - r) / r;
  float dHor = -q.y / r;
  float body = fill(max(dDisc, dHor));
  float above = fillw(dHor, 0.3);
  float bloom = EDGE * 0.6 * p_halo * halo(max(dDisc, 0.0), 2.4) * above;
  float cells = max(p_rays, 1.0);
  float w = abs(fract(atan(v.y, v.x) / 6.2831853 * cells) - 0.5) * 2.0;
  float dRay = (w - p_rayWidth) * 3.1415927 / cells * rr / r;
  float dSpan = max(1.12 - rr / r, rr / r - (1.12 + p_rayLen));
  float rays = fillw(max(dRay, dSpan), 0.3) * above * step(0.5, p_rays) * mix(1.0, 0.5, EDGE);
  float cover = max(body, max(bloom, rays));
  vec3 disc = inked(mix(c1, c0, smoothstep(0.0, 1.0, rr / r)), max(dDisc, dHor));
  return vec4(mix(c0, disc, clamp(body / max(cover, 0.0001), 0.0, 1.0)), cover);
}`,
});

/**
 * A flat sea seen from low down: rows of broken wave lines, closer and bolder toward the bottom, and a column of
 * lines in c2 under the sun. The lower half of an ellipse; the middle of the quad is the horizon.
 */
export const horizonSea = defineShape({
  name: 'horizon-sea',
  about: 'Rows of broken wave lines below the horizon (the middle of the quad): c0 far water to c1 near water, c2 in the sun\'s reflection under x.',
  params: { lines: 7, dash: 0.7, col: 1, colw: 0.5, x: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float depth = SIZE.y * 0.97;
  float s = clamp(-q.y / depth, 0.0, 1.0);
  float e = length(vec2(q.x / (SIZE.x * 0.97), -q.y / depth));
  float cover = fillw((e - 1.0) * 0.5, 0.4) * fillw(q.y / SIZE.y, 0.15);
  float n = max(p_lines, 1.0);
  float z = min(pow(s, 0.75) * n, n - 0.001);
  float k = floor(z);
  float f = fract(z);
  float sk = pow((k + 0.5) / n, 1.3333);
  float thick = mix(0.24, 0.46, sk) + PIXEL * n / max(depth, 0.1) * 0.5;
  float cx = q.x * mix(1.8, 0.8, sk) + (mod(k, 2.0) * 2.0 - 1.0) * U + k * 3.7;
  float dash = step(hash21(vec2(floor(cx), k)), p_dash);
  float cw = p_colw * mix(0.45, 1.0, sk) * (0.6 + 0.4 * hash21(vec2(k, 3.1)));
  float inCol = clamp(p_col, 0.0, 1.0) * fillw((abs(q.x - p_x) - cw) / SIZE.x, 0.3);
  float line = fillw((abs(f - 0.5) - thick - 0.16 * inCol) / n * 0.5, 0.2);
  float vis = max(dash, inCol);
  vec3 rgb = mix(mix(c0, c1, sqrt(s)), c2, inCol);
  return vec4(rgb, cover * line * vis);
}`,
});
