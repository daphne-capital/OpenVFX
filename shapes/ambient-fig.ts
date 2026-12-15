// Shapes for the fruit-bat effect: a ripe fig on its stalk that splits open along one seam, and a bat seen from
// the front with beating wings. Plain distance fields coloured only by c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/**
 * A ripe fig hanging by its stalk (the stalk's top is at uv (0, 1)). The skin splits from the top down along a
 * slightly curved seam: `tear` 0 is whole, 1 is torn open down most of its length, and `gap` is how wide it gapes.
 * c0 the skin, c1 the flesh inside with seeds in c2.
 */
export const fig = defineShape({
  name: 'fig',
  about: 'A fig on its stalk with a seam that tears open from the top. c0 skin, c1 flesh, c2 seeds. tear 0..1, gap the width.',
  params: { tear: 0, gap: 0.3 },
  glsl: `float smoothMinF(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  float dLow = length(uv - vec2(0.0, -0.12)) - 0.56;
  float dTop = length(uv - vec2(0.0, 0.4)) - 0.3;
  float dBody = smoothMinF(dLow, dTop, 0.28);
  // The stalk: a short bent stick from the neck to the top of the quad.
  vec2 sa = vec2(0.0, 0.62);
  vec2 sb = vec2(0.03, 1.0);
  vec2 pa = uv - sa;
  vec2 ba = sb - sa;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float dStalk = length(pa - ba * t) - 0.045;
  float d = min(dBody, dStalk);
  // The tear is a lens from the top of the fruit down to the tearing front.
  float yTop = 0.72;
  float yEnd = mix(yTop, -0.5, clamp(p_tear, 0.0, 1.0));
  float yc = 0.5 * (yTop + yEnd);
  float hl = max(0.5 * (yTop - yEnd), 0.001);
  float tt = clamp((uv.y - yc) / hl, -1.0, 1.0);
  float seam = 0.05 * sin(uv.y * 5.0);
  float hw = p_gap * sqrt(max(1.0 - tt * tt, 0.0)) * step(0.001, p_tear);
  float dGap = abs(uv.x - seam) - hw;
  float inGap = (1.0 - smoothstep(-0.012, 0.012, dGap)) * (1.0 - smoothstep(-0.03, -0.005, dBody));
  // The skin: a deeper tone toward the bottom and a bloom of light on its upper left.
  vec3 skin = c0 * (0.8 + 0.25 * smoothstep(-0.6, 0.4, uv.y));
  skin = mix(skin, c0 * 1.3, 0.35 * (1.0 - smoothstep(0.0, 0.3, length(uv - vec2(-0.25, 0.05)))));
  // The flesh with a scatter of seeds.
  vec2 cell = floor(uv * 14.0);
  vec2 f = fract(uv * 14.0) - 0.5;
  float seed = step(0.62, hash21(cell)) * (1.0 - smoothstep(0.1, 0.22, length(f)));
  vec3 flesh = mix(c1, c1 * 0.65, smoothstep(0.0, 0.4, abs(uv.x - seam)));
  flesh = mix(flesh, c2, seed * 0.85);
  vec3 col = mix(skin, flesh, inGap);
  col = mix(col, c1 * 0.5, (1.0 - smoothstep(-0.01, 0.01, dStalk)) * smoothstep(0.0, 0.02, dBody));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A bat from the front: body, head with ears, and two scalloped wings that beat with `flap` (-1 down, 1 up).
 * c0 is the bat's colour (drawn darker), c1 the inner ear and fang, c2 the eyes.
 */
export const bat = defineShape({
  name: 'bat',
  about: 'A bat from the front with beating wings. c0 body (darkened), c1 ears and fang, c2 eyes. flap -1..1.',
  params: { flap: 0 },
  glsl: `float sdTriB(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a;
  vec2 e1 = c - b;
  vec2 e2 = a - c;
  vec2 v0 = p - a;
  vec2 v1 = p - b;
  vec2 v2 = p - c;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
               vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
vec4 shape(vec2 uv) {
  float fl = clamp(p_flap, -1.0, 1.0);
  vec2 q = vec2(abs(uv.x), uv.y);
  // The wing: a triangle from the shoulder to two tips, with bites out of its lower edge.
  vec2 sh = vec2(0.1, 0.12);
  vec2 t1 = vec2(0.95, 0.12 + 0.3 * fl);
  vec2 t3 = vec2(0.42, -0.42 + 0.12 * fl);
  float dW = sdTriB(q, sh, t1, t3);
  vec2 edge = t3 - t1;
  vec2 nrm = normalize(vec2(-edge.y, edge.x));
  nrm = nrm * sign(dot(nrm, vec2(0.6, -0.6)));
  vec2 b1 = mix(t1, t3, 0.33) + nrm * 0.07;
  vec2 b2 = mix(t1, t3, 0.67) + nrm * 0.07;
  dW = max(dW, -(length(q - b1) - 0.15));
  dW = max(dW, -(length(q - b2) - 0.15));
  float dBody = (length((uv - vec2(0.0, -0.02)) / vec2(0.17, 0.3)) - 1.0) * 0.17;
  float dHead = length(uv - vec2(0.0, 0.34)) - 0.14;
  float dEar = sdTriB(q, vec2(0.04, 0.4), vec2(0.16, 0.62), vec2(0.15, 0.36));
  float d = min(min(dW, dBody), min(dHead, dEar));
  vec3 body = c0 * 0.7;
  vec3 wing = c0 * 0.95;
  vec3 col = mix(wing, body, 1.0 - smoothstep(-0.01, 0.01, min(dBody, dHead)));
  // Inner ear and fang.
  float dIn = sdTriB(q, vec2(0.07, 0.42), vec2(0.14, 0.56), vec2(0.14, 0.4));
  col = mix(col, c1, (1.0 - smoothstep(-0.006, 0.006, dIn)) * 0.9);
  float dFang = sdTriB(uv, vec2(-0.05, 0.25), vec2(0.0, 0.14), vec2(0.05, 0.25));
  col = mix(col, c1, 1.0 - smoothstep(-0.006, 0.006, dFang));
  float dEye = min(length(vec2(abs(uv.x) - 0.06, uv.y - 0.36)) - 0.035, 1.0);
  col = mix(col, c2, 1.0 - smoothstep(-0.006, 0.006, dEye));
  return vec4(inked(col, d), fill(d));
}`,
});
