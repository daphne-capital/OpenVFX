// A dead tree standing in a clearing: a tapering trunk with a few bare branches. Used by the parrot-flock effect, where
// the flock splits around it, but it draws whatever is asked of it.
import { defineShape } from '../core/define.ts';

export const deadSnag = defineShape({
  name: 'dead-snag',
  about: 'A bare, dead trunk with branches, standing just above the quad\'s bottom edge: c0 the wood, c1 its lit side. lean is how far the top leans, in units; branches (0 to 4) is how many bare branches it has.',
  params: { lean: 0.15, branches: 4, thick: 1 },
  glsl: `float capsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float tall = 2.0 * SIZE.y;
  float yb = w.y + SIZE.y;
  float f = clamp(yb / tall, 0.0, 1.0);
  float cx = p_lean * f * f;
  float hw = mix(0.22, 0.06, f) * p_thick;
  float dTrunk = max(max(abs(w.x - cx) - hw, 0.12 - yb), yb - (tall - 0.1));
  float d = dTrunk;
  float lit = smoothstep(-0.3 * hw, 0.5 * hw, w.x - cx);
  float count = clamp(p_branches, 0.0, 4.0);
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float on = step(fk + 0.5, count);
    float hk = 0.38 + 0.15 * fk;
    float side = mod(fk, 2.0) < 0.5 ? -1.0 : 1.0;
    float ang = 1.0 + 0.16 * fk;
    vec2 a = vec2(p_lean * hk * hk, hk * tall);
    float len = (0.7 - 0.1 * fk) * SIZE.y * 0.5 * (1.0 - 0.3 * fk * 0.5);
    vec2 b = a + vec2(side * sin(ang), cos(ang) * 0.9 + 0.35) * len;
    float r = mix(0.07, 0.03, f) * p_thick;
    vec2 q = vec2(w.x, yb);
    float dk = capsule(q, a, b, r);
    // A short twig off the branch's end.
    vec2 c = a + (b - a) * 0.6;
    vec2 e = c + vec2(side * 0.28, 0.3) * len * 0.5;
    float dt = capsule(q, c, e, r * 0.6);
    d = min(d, mix(1.0, min(dk, dt), on));
  }
  float dn = d / SIZE.y;
  float cover = fillw(dn, 0.06);
  vec3 rgb = mix(c0, c1, lit * 0.8 * step(dTrunk, 0.0));
  return vec4(inked(rgb, dn), cover);
}`,
});
