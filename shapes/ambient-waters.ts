// Shapes for water and liquid motion.
import { defineShape } from '../core/define.ts';

/**
 * A drop hanging from the lip of a tap, drawn in units below the lip (y measured downward from the lip, x across).
 * A lobe (an ellipse) hangs on a neck that runs from the lip and narrows toward it. The two blend smoothly, so the lobe
 * sags, stretches and pinches off as the effect moves their numbers. A thin bright stripe, the reflection of the sink,
 * runs down the lobe and thins as the lobe stretches. After the snap the lobe is gone and only the thread is left, its
 * end climbing back to the lip.
 */
export const tapDrop = defineShape({
  name: 'tap-drop',
  about: 'A drop hanging from a lip with a neck, a stretched reflection stripe and a thread. Numbers are in units below the lip: off (quad centre depth), a and b (lobe half width and height, 0 for no lobe), c (lobe centre depth), end (depth of the thread end, 0 for none), wl and wn (neck half width at the lip and at its thin end), st (stretch 0..1, thins the stripe), shine (stripe width).',
  params: { off: 0.5, a: 0.3, b: 0.3, c: 0.3, end: 0, wl: 0.3, wn: 0.1, st: 0, shine: 1, k: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float S = SIZE.y;
  vec2 q = vec2(uv.x * S, p_off - uv.y * S);
  float a = max(p_a, 0.0001);
  float b = max(p_b, 0.0001);
  vec2 e = vec2(q.x / a, (q.y - p_c) / b);
  float el = length(e);
  float dl = p_a > 0.001 ? (el - 1.0) * min(a, b) : 9.0;
  // The thread: a neck from the lip, widest at the lip and thinning to p_wn at its end, which is round.
  float dn = 9.0;
  if (p_end > 0.001) {
    float y = clamp(q.y, 0.0, p_end);
    float r = y / p_end;
    float w = p_wn + (p_wl - p_wn) * (1.0 - r) * (1.0 - r);
    float side = abs(q.x) - w;
    float tip = length(vec2(q.x, q.y - (p_end - p_wn))) - p_wn;
    dn = q.y > p_end - p_wn ? tip : side;
  }
  float k = max(p_k, 0.001);
  float h = clamp(0.5 + 0.5 * (dn - dl) / k, 0.0, 1.0);
  float d = mix(dn, dl, h) - k * h * (1.0 - h);
  d = max(d, -q.y);
  float dd = d / S;
  float cover = max(fill(dd), EDGE * 0.35 * halo(max(dd, 0.0), 0.1));
  // The body is c0, with a deeper c2 crescent on the lower right; the reflection stripe is c1.
  vec3 col = c0;
  float stripe = 0.0;
  if (p_a > 0.001) {
    vec2 n = e / max(el, 0.001);
    float rim = smoothstep(0.3, 0.95, el) * smoothstep(-0.2, 0.6, dot(n, vec2(0.55, 0.83)));
    col = mix(c0, c2, rim);
    float sw = max(p_a * mix(0.22, 0.07, p_st) * p_shine, 0.014);
    float hl = p_b * mix(0.5, 0.62, p_st);
    vec2 sp = vec2(q.x + 0.36 * p_a, q.y - p_c + 0.04 * p_b);
    float ds = length(vec2(sp.x, max(abs(sp.y) - hl, 0.0))) - sw;
    stripe = fillw(ds / S, 0.12) * clamp(-dd * 30.0, 0.0, 1.0);
  }
  col = mix(col, c1, stripe);
  // The ink outline is a share of the quad: on a hair-thin neck it would be all ink, so it is scaled up there.
  float inkD = dd * (1.0 + 5.0 * clamp(1.0 - (dl - dn) / 0.1, 0.0, 1.0) * step(dn, dl));
  return vec4(inked(col, inkD), cover);
}`,
});
