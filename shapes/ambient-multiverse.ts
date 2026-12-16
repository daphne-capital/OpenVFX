// A branching bolt: a jagged channel from the top of the quad to the ground that splits at every node into thin
// forks, drawn by one fragment program so the whole tree shares one random shape (each shape layer has its own SEED,
// so a second layer could not line up with this one; PLAY is the same for every layer of a play).
import { defineShape } from '../core/define.ts';

/**
 * A tree of lightning limbs standing on its origin. Level 0 is the trunk from (lean, len) down to a node; at each
 * node the route continues (child 0) and `forks` more limbs leave at wider angles, `depth` times over. Every limb of
 * the last level runs on to the ground (y = 0), and the route, the chain of child 0 from the top, lands exactly on
 * the origin. Place the quad at [0, mid] with size [hw, hh] and pass the same hw, hh, mid and len.
 * `grow` 0..1 extends the limbs level by level from the top; `fade` 1..0 dims every limb that is not on the route
 * (the route is the brightest and keeps its white core). c0 is the route's hot core, c1 the body, c2 the rim and glow.
 */
export const branching = defineShape({
  name: 'branching',
  about: 'A lightning tree that splits at every node, grows from the top level by level, then dims all but one route.',
  params: {
    hw: 3, hh: 3, mid: 2.5, len: 5, width: 0.08, jag: 0.35, lean: 0, spread: 0.8, forks: 1, depth: 3,
    grow: 1, fade: 1, halo: 0.5, glow: 1,
  },
  glsl: `float brKink(float t, float id, float s) {
  float x = t * 3.0;
  float i = floor(x);
  float k = mix(hash21(vec2(i + id * 7.0, s)), hash21(vec2(i + 1.0 + id * 7.0, s)), x - i) * 2.0 - 1.0;
  return k * min(1.0, 6.0 * t) * min(1.0, 6.0 * (1.0 - t));
}
vec2 brPt(vec2 a, vec2 b, float t, float id, float s) {
  vec2 d = b - a;
  return a + d * t + vec2(-d.y, d.x) * (p_jag * 0.3 * brKink(t, id, s));
}
float brSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
// The nodes the route passes through, from the top (k = 0) to the origin (k = depth + 1).
vec2 brRoute(float k) {
  float t = k / (p_depth + 1.0);
  float h = hash21(vec2(k * 11.0 + 1.0, PLAY * 53.0 + 4.0)) * 2.0 - 1.0;
  float inner = step(0.5, k) * step(k, p_depth + 0.5);
  return vec2(p_lean * (1.0 - t) + inner * h * p_jag * p_len * 0.1, p_len * (1.0 - t));
}
// Where a limb leaving node n at level lvl ends. Child 0 of the route heads for the next route node; the other
// children fan out to either side; the last level runs on down to the ground.
vec2 brChild(vec2 n, float a, float lvl, float i, float id, float rt, vec2 tgt, out float aOut) {
  float h = hash21(vec2(id * 7.0 + 3.0, PLAY * 53.0));
  float g = hash21(vec2(id * 7.0 + 5.0, PLAY * 53.0 + 9.0));
  float sd = mod(i + floor(h * 2.0), 2.0) < 0.5 ? 1.0 : -1.0;
  float fork = step(0.5, i);
  float steer = (h - 0.5) * 0.5 * p_spread;
  float side = sd * (0.45 + 0.5 * g) * p_spread;
  aOut = clamp(mix(a * 0.7 + steer, a * 0.4 + side, fork), -0.9, 0.9);
  float left = max(p_depth - lvl + 1.0, 1.0);
  float last = step(p_depth - 0.5, lvl);
  float drop = n.y / left * mix(0.75 + 0.5 * g, 1.0, last);
  vec2 e = n + vec2(tan(aOut) * drop, -drop);
  float onRoute = rt;
  e = mix(e, tgt, onRoute);
  aOut = mix(aOut, atan(tgt.x - n.x, max(n.y - tgt.y, 0.01)), onRoute);
  return e;
}
const float BR_K = 4.0;
void brLimb(vec2 p, vec2 s0, vec2 e0, float id, float lvl, float rt, float live, inout vec4 acc, inout vec4 edge) {
  float seed = 3.0 + PLAY * 61.0;
  float rev = clamp(p_grow * (p_depth + 1.0) - lvl, 0.0, 1.0);
  float h = hash21(vec2(id * 7.0 + 1.0, PLAY * 53.0 + 2.0));
  float bn = clamp((p_fade - 0.35 * h) / 0.65, 0.0, 1.0);
  float sv = mix(bn, 1.0, rt) * live * step(0.001, rev);
  // The trunk's top end fades into the sky.
  sv *= lvl < 0.5 ? 1.0 - smoothstep(0.86 * p_len, p_len, p.y) : 1.0;
  // Hard-edged themes draw no see-through paint: what dims there thins to nothing at full strength.
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float gone = mix(0.02, 0.3, hard);
  float thin = mix(1.0, sv, hard);
  float keep = mix(sv, step(gone, sv), hard);
  float cut = (1.0 - step(gone, sv)) * 9.0;
  float w = p_width * (1.0 - 0.14 * lvl) * mix(0.85, 1.0, rt) * thin;
  vec2 q1 = brPt(s0, e0, rev / 3.0, id, seed);
  vec2 q2 = brPt(s0, e0, rev * 2.0 / 3.0, id, seed);
  vec2 q3 = brPt(s0, e0, rev, id, seed);
  float d = min(min(brSeg(p, s0, q1), brSeg(p, q1, q2)), brSeg(p, q2, q3));
  float bandW = p_width * 0.45 * p_glow;
  acc.x = max(acc.x, fill((d - w) * BR_K) * keep);
  acc.y = max(acc.y, fill((d - w * 0.7) * BR_K) * keep);
  acc.z = max(acc.z, fill((d - w * 0.38) * BR_K) * keep * rt);
  acc.w = max(acc.w, halo(max(d - w, 0.0), p_halo) * keep * (0.5 + 0.5 * rt));
  float r = d - w + cut;
  edge.y = r < edge.x ? w : edge.y;
  edge.x = min(edge.x, r);
  edge.z = min(edge.z, d - w - bandW * thin + cut);
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_hw, uv.y * p_hh + p_mid);
  vec4 acc = vec4(0.0);
  vec4 edge = vec4(1e3, 0.0, 1e3, 0.0);
  vec2 r0 = brRoute(0.0);
  vec2 r1 = brRoute(1.0);
  brLimb(p, r0, r1, 1.0, 0.0, 1.0, 1.0, acc, edge);
  float a0 = atan(r1.x - r0.x, r0.y - r1.y);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float live1 = step(fi, p_forks) * step(1.0, p_depth);
    float rt1 = 1.0 - step(0.5, fi);
    float id1 = 2.0 + fi;
    float a1;
    vec2 e1 = brChild(r1, a0, 1.0, fi, id1, rt1, brRoute(2.0), a1);
    brLimb(p, r1, e1, id1, 1.0, rt1, live1, acc, edge);
    for (int j = 0; j < 3; j++) {
      float fj = float(j);
      float live2 = live1 * step(fj, p_forks) * step(2.0, p_depth);
      float rt2 = rt1 * (1.0 - step(0.5, fj));
      float id2 = id1 * 3.0 + fj;
      float a2;
      vec2 e2 = brChild(e1, a1, 2.0, fj, id2, rt2, brRoute(3.0), a2);
      brLimb(p, e1, e2, id2, 2.0, rt2, live2, acc, edge);
      for (int k = 0; k < 3; k++) {
        float fk = float(k);
        float live3 = live2 * step(fk, p_forks) * step(3.0, p_depth);
        float rt3 = rt2 * (1.0 - step(0.5, fk));
        float id3 = id2 * 3.0 + fk;
        float a3;
        vec2 e3 = brChild(e2, a2, 3.0, fk, id3, rt3, brRoute(4.0), a3);
        brLimb(p, e2, e3, id3, 3.0, rt3, live3, acc, edge);
      }
    }
  }
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float body = acc.x;
  float b = max(body, 1e-4);
  vec3 hot = mix(c2, mix(c1, c0, clamp(acc.z / b, 0.0, 1.0)), clamp(acc.y / b, 0.0, 1.0));
  hot = inked(hot, edge.x * max(0.6, 0.08 / max(edge.y, 1e-3)));
  float soft = EDGE * acc.w * p_glow;
  float band = (1.0 - EDGE) * mix(0.45 * p_glow * fill((edge.x - p_width * 1.1) * BR_K), fill(edge.z * BR_K), hard);
  float outA = max(soft, band);
  vec3 outRgb = mix(c2, c1, clamp(acc.w * 1.4, 0.0, 1.0));
  float a = body + outA * (1.0 - body);
  vec3 rgb = (hot * body + outRgb * outA * (1.0 - body)) / max(a, 1e-4);
  return vec4(rgb, a);
}`,
});
