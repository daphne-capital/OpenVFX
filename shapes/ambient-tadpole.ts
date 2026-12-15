// A tadpole seen from above, drawn in three parts that share one quad: the body, the feathery external gills and the tail
// fins. Each part is its own layer so a game can recolour, resize or switch off any of them.
import { defineShape } from '../core/define.ts';

/**
 * A tadpole swimming toward +x, seen from above, filling a quad of half-size 1 (its head at x = 0.42, the tip of its
 * tail at x = -0.2 - `tail`). `part` picks what this layer draws: 0 the body (with eyes, a wet sheen and the tail's
 * muscle), 1 the external gills, 2 the tail fins. `drain` (0..1) runs the metamorphosis: the body turns from c0 to the
 * pale c1 (with a wet sheen of c2) and the fins from c0 to a pale c1 mixed with c2. `gill` (0..1) is how much of its
 * gills are left and `gills` how many fronds each side has (0 to 3). `wag` swings the tail, `fin` is the fins' width.
 * The tail and the gill fronds sway with the layer's time T, so a stepped theme steps them.
 */
export const tadpole = defineShape({
  name: 'tadpole',
  about: 'A tadpole from above in three layers (body, feathery gills, tail fins) that can drain from vivid colour to a pale wet green and lose its gills.',
  params: { part: 0, drain: 0, gill: 1, gills: 3, glen: 1, tail: 0.62, wag: 1, fin: 1, bloom: 1 },
  glsl: `float tdEll(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
vec2 tdRot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
}
// One feathery gill frond leaving 'base' at angle 'ang' with length 'lg': a stem and V-shaped barbs inside a pointed
// envelope. x is the distance, y how far along it (0 at the root, 1 at the tip).
vec2 tdGill(vec2 p, vec2 base, float ang, float lg, float phase) {
  if (lg < 0.012) return vec2(1.0, 0.0);
  vec2 q = tdRot(p - base, ang);
  float t = clamp(q.x / lg, 0.0, 1.0);
  float s = q.y - lg * 0.12 * t * t - lg * 0.1 * sin(T * 5.0 + phase) * t * t;
  float dx = max(-q.x, q.x - lg);
  float env = 0.42 * lg * pow(1.0 - t, 0.8) * smoothstep(0.0, 0.12, t);
  float v = abs(fract(t * 9.0 - abs(s) / lg * 5.0) - 0.5);
  float dBarbs = max(max((v - mix(0.42, 0.3, EDGE)) * lg * 0.06, abs(s) - env), dx);
  float dStem = max(abs(s) - lg * (0.02 + 0.045 * (1.0 - t)), dx);
  return vec2(min(dStem, dBarbs), t);
}
vec4 shape(vec2 uv) {
  float drain = clamp(p_drain, 0.0, 1.0);
  // The tail: a wave along a centre line, with a muscle and a fin either side of it.
  float xs = -0.2;
  float sT = clamp((xs - uv.x) / p_tail, 0.0, 1.0);
  float yc = p_wag * 0.1 * (0.25 + 0.75 * sT) * sin(sT * 11.0 - T * 9.0);
  float dxT = max(uv.x - xs, (xs - p_tail) - uv.x);
  float ay = abs(uv.y - yc);
  float fw = p_fin * 0.2 * smoothstep(0.0, 0.18, sT) * (1.0 - pow(sT, 1.6)) * (1.0 - 0.25 * drain);
  float dFin = max(ay - fw, dxT);
  float dMus = max(ay - (0.075 * (1.0 - sT) + 0.012), dxT);

  vec2 m = vec2(uv.x, abs(uv.y));
  float dBody = tdEll(uv - vec2(0.12, 0.0), vec2(0.36, 0.27));

  if (p_part < 0.5) {
    float d = min(dBody, dMus);
    vec3 base = mix(c0, c1, drain);
    base = mix(base, c2, 0.3 * drain);
    float sheen = fillw(tdEll(m - vec2(0.2, 0.1), vec2(0.15, 0.055)), 0.05);
    vec3 col = mix(base, c2, sheen * (0.15 + 0.6 * drain));
    col = inked(col, d);
    float eye = fillw(length(m - vec2(0.33, 0.13)) - 0.045, 0.05);
    col = mix(col, INK, eye);
    float a = max(fill(d), EDGE * 0.3 * p_bloom * halo(max(d, 0.0), 0.08));
    return vec4(col, a);
  }
  if (p_part < 1.5) {
    float best = 1.0;
    float bt = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float g = clamp(p_gill * 1.25 - 0.12 * fi, 0.0, 1.0);
      vec2 gd = tdGill(m, vec2(0.3 - 0.1 * fi, 0.22 + 0.022 * fi), 1.25 + 0.3 * fi, 0.4 * p_glen * g, fi * 2.1);
      gd.x = mix(1.0, gd.x, step(fi + 0.5, p_gills));
      bt = mix(bt, gd.y, step(gd.x, best));
      best = min(best, gd.x);
    }
    float a = fillw(best, 0.035);
    float bloom = EDGE * 0.35 * p_bloom * halo(max(best, 0.0), 0.06);
    return vec4(mix(c0, c1, smoothstep(0.0, 1.0, bt)), max(a, bloom));
  }
  vec3 col = mix(c0, mix(c1, c2, 0.3), drain);
  col = inked(col, dFin * max(1.0, 0.1 / max(fw, 1e-3)));
  float a = max(fillw(dFin, 0.05), EDGE * 0.25 * p_bloom * halo(max(dFin, 0.0), 0.06));
  return vec4(col, a);
}`,
});
