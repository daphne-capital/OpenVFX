// Shapes for the dawn feeding round: a row of feed buckets that tip in turn, and the rings each spill leaves on the
// ground. Each draws a whole row in one quad (a quad is a draw item, and a row of eight must stay cheap), so the row's
// own numbers arrive as parameters: how far each bucket is tipped, how far each ring has spread.
import { defineShape } from '../core/define.ts';

/**
 * Up to three of a row of up to eight buckets (the ones at positions m, m+3, m+6) standing on the line y = ground. t0..t2 is how far each is tipped over its bottom right corner,
 * in radians, clockwise (toward +x). The sign says whether it is still full: a negative value is an emptied bucket
 * (negative zero cannot be told from zero, so an emptied upright one is given as -0.0001).
 */
export const bucketRow = defineShape({
  name: 'bucket-row',
  about: 'A row of feed buckets that tip over toward +x one after another: c0 body, c1 rim and handle, c2 the feed heaped in it.',
  params: { n: 5, m: 0, gap: 1.65, bs: 0.9, ground: 0, t0: 0, t1: 0, t2: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float scale = max(SIZE.x, SIZE.y);
  float best = 9.0;
  vec3 bestCol = c0;
  for (int j = 0; j < 3; j++) {
    float idx = p_m + 3.0 * float(j);
    float tl = j == 0 ? p_t0 : (j == 1 ? p_t1 : p_t2);
    float on = step(idx + 0.5, p_n);
    float ang = abs(tl);
    float bs = p_bs;
    float x = (idx - (p_n - 1.0) * 0.5) * p_gap;
    vec2 piv = vec2(x + 0.25 * bs, p_ground + 0.9 * bs * smoothstep(0.0, 1.4, ang));
    vec2 dd = p - piv;
    float ca = cos(ang);
    float sa = sin(ang);
    vec2 l = vec2(ca * dd.x - sa * dd.y, sa * dd.x + ca * dd.y);
    float H = 0.7 * bs;
    float hw = mix(0.25 * bs, 0.32 * bs, clamp(l.y / H, 0.0, 1.0));
    float cx = -0.25 * bs;
    float body = max(abs(l.x - cx) - hw, max(-l.y, l.y - H));
    float handle = max(abs(length(l - vec2(cx, H)) - 0.31 * bs) - 0.03 * bs, -(l.y - H));
    float full = tl < 0.0 ? 0.0 : 1.0 - smoothstep(0.5, 1.1, ang);
    float mound = (length((l - vec2(cx, H + 0.02 * bs)) / vec2(0.3 * bs, 0.15 * bs)) - 1.0) * 0.15 * bs + (1.0 - full) * 9.0;
    float d = min(body, min(handle, mound));
    vec3 col = c0;
    col = mix(col, c1, step(H - 0.13 * bs, l.y) * step(body, 0.0));
    col = mix(col, c1, step(handle, 0.0));
    col = mix(col, c2, step(mound, 0.0) * step(0.0, l.y - H + 0.001));
    d = mix(9.0, d, on);
    if (d < best) { best = d; bestCol = col; }
  }
  float du = best / scale;
  return vec4(inked(bestCol, best * 1.17), fillw(du, 0.2));
}`,
});

/** Up to eight rings spreading over the ground, ring k centred at x_k + off. r0..r7 is how far each has spread, 0 to 1 (-1: not yet). */
export const spillRings = defineShape({
  name: 'spill-rings',
  about: 'Pale rings spreading and thinning on the ground: c0 the ring, c1 its outer edge. Soft themes fade them, flat ones thin them.',
  params: { n: 5, gap: 1.65, off: 0.9, reach: 0.9, r0: -1, r1: -1, r2: -1, r3: -1, r4: -1, r5: -1, r6: -1, r7: -1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float scale = max(SIZE.x, SIZE.y);
  float soft = step(0.2, EDGE);
  vec3 col = c0;
  float acc = 0.0;
  for (int j = 0; j < 8; j++) {
    float idx = float(j);
    float rho = j == 0 ? p_r0 : j == 1 ? p_r1 : j == 2 ? p_r2 : j == 3 ? p_r3 : j == 4 ? p_r4 : j == 5 ? p_r5 : j == 6 ? p_r6 : p_r7;
    float on = step(idx + 0.5, p_n) * step(0.0, rho) * step(rho, 1.0);
    float x = (idx - (p_n - 1.0) * 0.5) * p_gap + p_off;
    float e = 1.0 - pow(1.0 - clamp(rho, 0.0, 1.0), 3.0);
    float rad = max(0.01, p_reach * e);
    float wd = 0.13 * (1.0 - 0.7 * rho);
    float d = abs(length(p - vec2(x, 0.0)) - rad) - wd * 0.5;
    float a = stroke(d / scale, wd * 0.5 / scale);
    float fadeA = mix(1.0, pow(1.0 - clamp(rho, 0.0, 1.0), 1.3), soft);
    a *= on * fadeA;
    vec3 c = mix(c0, c1, smoothstep(0.0, 1.0, rho));
    col = mix(col, c, step(acc, a));
    acc = max(acc, a);
  }
  return vec4(col, acc);
}`,
});
