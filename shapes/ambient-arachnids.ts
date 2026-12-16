// A small spider seen from above, for ambient effects. It faces +x; turn it with the layer's `rot`.
import { defineShape } from '../core/define.ts';

/**
 * A spider from above: a round abdomen with a marking, a smaller thorax and head, and eight two-jointed legs. The legs
 * step by `walk` (whole gait cycles run so far) and only move as far as `gait` says (0 standing still, 1 walking);
 * `lift` raises and fattens the abdomen, as when it spins. c0 is the body and legs, c1 the marking on the abdomen.
 * The legs are drawn without the theme's ink outline (a thin line would be all ink) and never thinner than one art
 * pixel.
 */
export const spider = defineShape({
  name: 'spider',
  about: 'A spider from above: abdomen with a marking, thorax, head and eight stepping legs. c0 legs, thorax, head and marking, c1 the abdomen.',
  params: { walk: 0, gait: 0, lift: 0, leg: 0.05 },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
  return length(pa - ba * h);
}
float ellipseDist(vec2 p, vec2 c, vec2 r) {
  return (length((p - c) / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  float side = uv.y < 0.0 ? 1.0 : 0.0;
  vec2 q = vec2(uv.x, abs(uv.y));
  float w = max(p_leg, 0.8 * PIXEL);

  // Legs: four pairs, each two segments, the feet stepping in a ring as the gait runs round.
  float legD = 10.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float spread = 1.5 - fi;
    float ph = (p_walk + mod(fi, 2.0) * 0.5 + side * 0.5) * 6.2831853;
    vec2 swing = vec2(cos(ph), max(sin(ph), 0.0)) * p_gait;
    vec2 root = vec2(0.34 - 0.1 * fi, 0.09);
    vec2 knee = root + vec2(spread * 0.17, 0.2);
    vec2 foot = knee + vec2(spread * 0.14 + swing.x * 0.1, 0.16 + swing.y * 0.07);
    legD = min(legD, min(segDist(q, root, knee), segDist(q, knee, foot)) - w);
  }

  // Body: abdomen behind, thorax, head in front. Lifting swells the abdomen and draws it back.
  float lf = clamp(p_lift, 0.0, 1.0);
  vec2 abC = vec2(-0.3 - 0.07 * lf, 0.0);
  vec2 abR = vec2(0.36 + 0.06 * lf, 0.27 + 0.05 * lf);
  float dAb = ellipseDist(q, abC, abR);
  float dTh = ellipseDist(q, vec2(0.24, 0.0), vec2(0.24, 0.2));
  float dHd = length(q - vec2(0.5, 0.0)) - 0.09;
  float body = min(dAb, min(dTh, dHd));

  // The marking: a spot and a bar on the abdomen.
  float dMark = min(ellipseDist(q, abC + vec2(0.05, 0.0), vec2(0.15, 0.1)), length(q - (abC + vec2(-0.2, 0.0))) - 0.05);

  float cover = max(fillw(body, 0.25), fillw(legD, 0.08));
  vec3 rgb = c0;
  rgb = mix(rgb, c1, step(dAb, 0.0) * step(0.0, dTh));
  rgb = mix(rgb, c0, fillw(dMark, 0.2) * step(dAb, 0.0));
  vec3 bodyRgb = inked(rgb, body);
  rgb = mix(c0, bodyRgb, clamp(fillw(body, 0.25) / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
