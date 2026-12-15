// Shapes for the dust holster: a pale hand whose fingers crumble away, and a column of dust that hardens into a
// revolver grip. Both are drawn in uv -1..1 with the fingers or the grip pointing down.
import { defineShape } from '../core/define.ts';

/**
 * A reaching hand, fingers pointing down, with a sleeve that trails off upward. `melt` (0 whole, 1 gone) crumbles the
 * fingertips first, then the thumb, then the palm and the arm. `rag` roughens the edge as it goes. c0 is the hand's
 * edge, c1 its lit middle, c2 the sleeve.
 */
export const dustHand = defineShape({
  name: 'dust-hand',
  about: 'A pale hand with four fingers and a thumb pointing down; melt crumbles it away from the fingertips up.',
  params: { melt: 0, rag: 1 },
  glsl: `float dhCap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float dhMin(float a, float b) {
  float h = clamp(0.5 + 0.5 * (b - a) / 0.05, 0.0, 1.0);
  return mix(b, a, h) - 0.05 * h * (1.0 - h);
}
float dhFinger(vec2 p, float x, float len, float m, float lag) {
  float k = clamp((m - lag) * 2.2, 0.0, 1.0);
  float r = 0.075 * (1.0 - 0.5 * k);
  float l = max(len * (1.0 - k), 0.001);
  return dhCap(p, vec2(x, 0.1), vec2(x * 1.12, 0.1 - l), r);
}
vec4 shape(vec2 uv) {
  float m = clamp(p_melt, 0.0, 1.0);
  float mp = smoothstep(0.45, 1.0, m);
  vec2 q = uv;
  // Palm: a rounded block that shrinks as the hand goes.
  float pr = 0.1 * (1.0 - 0.8 * mp);
  vec2 ph = vec2(0.36, 0.26) * (1.0 - 0.85 * mp) - pr;
  vec2 pq = abs(q - vec2(0.0, 0.3 - 0.1 * mp)) - ph;
  float d = length(max(pq, 0.0)) + min(max(pq.x, pq.y), 0.0) - pr;
  d = dhMin(d, dhFinger(q, -0.27, 0.46, m, 0.0));
  d = dhMin(d, dhFinger(q, -0.09, 0.6, m, 0.03));
  d = dhMin(d, dhFinger(q, 0.09, 0.56, m, 0.06));
  d = dhMin(d, dhFinger(q, 0.27, 0.42, m, 0.09));
  // Thumb, out to the side.
  float kt = clamp((m - 0.12) * 2.0, 0.0, 1.0);
  d = dhMin(d, dhCap(q, vec2(0.3, 0.34), mix(vec2(0.6, 0.02), vec2(0.34, 0.3), kt), 0.085 * (1.0 - 0.5 * kt)));
  // Sleeve: tapers up and away, the revenant trailing off.
  float arm = abs(q.x) - 0.21 * (1.0 - clamp((q.y - 0.4) / 0.45, 0.0, 1.0)) * (1.0 - mp);
  arm = max(arm, max(0.4 - q.y, q.y - 0.85));
  d = dhMin(d, arm);
  // Crumbling edge, rougher as it melts.
  float n = vnoise(q * 8.0 + vec2(PLAY * 30.0, T * 0.6));
  d += (n - 0.5) * 0.13 * p_rag * (0.15 + m);
  vec3 body = mix(c1, c0, smoothstep(-0.07, -0.005, d));
  body = mix(body, c2, step(0.0, q.y - 0.52) * 0.8);
  float a = max(fill(d), EDGE * 0.35 * halo(max(d, 0.0), 0.1));
  return vec4(inked(body, d), a);
}`,
});

/**
 * A column of dust that hardens into a revolver grip, pointing down. `solid` runs from 0 (loose dust, ragged,
 * swirling) to 1 (the grip: wood with grain, a back strap and a screw). `rag` crumbles its edge. c0 is the wood,
 * c1 the pale dust and the metal, c2 the dust streaks and the grain.
 */
export const dustGrip = defineShape({
  name: 'dust-grip',
  about: 'A pale column of dust that hardens into a revolver grip; solid 0 is dust, 1 is the grip.',
  params: { solid: 0, rag: 0.5, swirl: 0.6, bend: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float s = clamp(p_solid, 0.0, 1.0);
  float ss = smoothstep(0.0, 1.0, s);
  // The dust: a column that swirls and is wider near the top, where the fingers fell into it.
  float xs = uv.x + p_swirl * 0.1 * sin(uv.y * 5.0 - T * 5.0 + PLAY * 6.0);
  float wc = 0.2 + 0.1 * smoothstep(-0.8, 0.5, uv.y) + 0.04 * p_swirl * sin(uv.y * 9.0 - T * 4.0);
  vec2 cq = vec2(abs(xs) - wc + 0.1, abs(uv.y) - 0.86 + 0.1);
  float dDust = length(max(cq, 0.0)) + min(max(cq.x, cq.y), 0.0) - 0.1;
  // The grip: a bent bar, narrow at the neck and flared at the butt, with a tang on top.
  float t = clamp((0.56 - uv.y) / 1.4, 0.0, 1.0);
  float xc = 0.1 - 0.3 * t - p_bend * 0.3 * t * t;
  float w = 0.17 + 0.14 * pow(t, 1.4);
  vec2 gq = vec2(abs(uv.x - xc) - w + 0.1, abs(uv.y + 0.14) - 0.7 + 0.1);
  float dGrip = length(max(gq, 0.0)) + min(max(gq.x, gq.y), 0.0) - 0.1;
  // The frame the grip hangs from, with the hammer's spur behind it.
  vec2 tq = abs(uv - vec2(0.13, 0.7)) - vec2(0.17, 0.11) + 0.04;
  float dTang = length(max(tq, 0.0)) + min(max(tq.x, tq.y), 0.0) - 0.04;
  vec2 ha = vec2(0.0, 0.76);
  vec2 hb = vec2(-0.24, 0.9);
  vec2 hp = uv - ha;
  vec2 hv = hb - ha;
  float dHammer = length(hp - hv * clamp(dot(hp, hv) / dot(hv, hv), 0.0, 1.0)) - 0.045;
  dGrip = min(dGrip, min(dTang, dHammer));
  float d = mix(dDust, dGrip, ss);
  float n = vnoise(vec2(uv.x * 7.0 + PLAY * 20.0, uv.y * 4.0 - T * 1.5));
  d += (n - 0.5) * 0.4 * p_rag * (1.0 - 0.85 * ss);
  // Colour: pale dust with darker streaks, then wood with grain, a bright back strap and a screw.
  float streak = vnoise(vec2(uv.x * 10.0, uv.y * 2.5 - T * 2.0));
  vec3 dust = mix(c1, c2, smoothstep(0.35, 0.8, streak) * 0.75);
  float g = 0.5 + 0.5 * sin(((uv.x - xc) / w) * 9.0 + vnoise(uv * 3.0) * 4.0);
  vec3 wood = mix(c0, c2, 0.35 * smoothstep(0.6, 0.95, g));
  // An inset panel line round the wood.
  wood = mix(wood, c2, 0.6 * (1.0 - smoothstep(0.012, 0.03, abs(dGrip + 0.075))) * step(uv.y, 0.52));
  float strap = smoothstep(w - 0.1, w - 0.07, uv.x - xc);
  wood = mix(wood, c1, strap * 0.85);
  float screw = 1.0 - smoothstep(0.035, 0.05, length(uv - vec2(xc - 0.01, -0.1)));
  wood = mix(wood, c1, screw);
  vec3 col = mix(dust, wood, smoothstep(0.3, 0.8, s));
  float see = mix(1.0, mix(0.65, 1.0, ss), EDGE);
  float a = fill(d) * see;
  a = max(a, EDGE * 0.3 * (1.0 - 0.6 * ss) * halo(max(d, 0.0), 0.12));
  return vec4(inked(col, d), a);
}`,
});
