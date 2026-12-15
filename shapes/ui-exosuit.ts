// A pair of leg frames whose armour sleeves fold shut around the calf, one after another up the leg.
import { defineShape } from '../core/define.ts';

/**
 * Two legs side by side, each a stack of sleeves. A sleeve is two plates that stand open and slide together round the
 * calf as the light front `front` (0 at the ankles, 1 at the top of the stack) reaches it, ending in a latch that
 * settles as the light goes by. Sizes are in units from the middle of the quad, with the quad's own half-size in
 * `SIZE`, so the shape keeps its real size however large its quad is. The ankles are at y = -len / 2.
 */
export const legSleeves = defineShape({
  name: 'leg-sleeves',
  about: 'Two legs of stacked armour sleeves that fold shut as a front rises: c0 the plates, c1 the calf, c2 the plate stripe and the latches.',
  params: { len: 1.5, sep: 1, n: 3, front: -0.4, scale: 1, swing: 1 },
  thin: 'scale',
  glsl: `float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float k = SIZE.x;
  vec2 p = uv * k;
  float yy = p.y + p_len * 0.5;
  float lx = abs(p.x) - p_sep * 0.5;
  float n = max(p_n, 1.0);
  float h = p_len / n;
  float idx = clamp(floor(yy / h), 0.0, n - 1.0);
  float ly = yy - (idx + 0.5) * h;
  float hi = (idx + 0.5) / n;
  float c = clamp((p_front - hi + 0.35) / 0.35, 0.0, 1.0);
  float ce = c * c * (3.0 - 2.0 * c);
  float s = max(p_scale, 0.0);
  float cx = 0.14 + (1.0 - ce) * 0.22 * p_swing;
  float flare = 0.8 + 0.4 * clamp(yy / p_len, 0.0, 1.0);
  vec2 hb = vec2(0.13 * flare * (0.7 + 0.3 * ce), 0.5 * h - 0.035) * s;
  vec2 qq = vec2(abs(lx) - cx, ly);
  float dp = box(qq, hb, 0.035 * s);
  float limb = max(max(abs(lx) - 0.07 * s, -yy), yy - p_len);
  float stripe = abs(qq.x + hb.x - 0.06) - 0.028;
  float pop = 1.0 - clamp((p_front - hi) / 0.25, 0.0, 1.0);
  float here = step(0.95, c);
  vec2 lb = vec2(0.045, 0.03) * (1.0 + 0.9 * pop) * s;
  float dl = box(vec2(lx, ly), lb, 0.01) + (1.0 - here) * 10.0;
  float d = min(min(dp, limb), dl);
  vec3 plate = mix(c0, c2, step(dp, 0.0) * fillw(stripe / k, 0.06));
  vec3 rgb = mix(c1, plate, step(dp, 0.0));
  rgb = mix(rgb, c2, step(dl, 0.0));
  return vec4(inked(rgb, d / 0.6), fillw(d / k, 0.1));
}`,
});
