// A dark hand thrown on a wall: a palm and five long fingers that can reach out, flutter, and curl back in.
import { defineShape } from '../core/define.ts';

/**
 * A hand's shadow pointing along +x, its palm on the left of the quad. `open` is 1 for fingers stretched out to
 * their full reach and 0 for fingers curled and slid back inside the palm's outline; between, they curl a joint at a
 * time and shorten. `reach` scales the finger length, `grip` the finger width, `spread` the fan of the fingers,
 * `flutter` how much they wave (a whole number of 2 waves per layer period, so a loop joins up) and `palm` the palm.
 * c0 is the body, c1 the lit edge and c2 the glints on the fingertips.
 */
export const shadowHand = defineShape({
  name: 'shadow-hand',
  about: 'A hand silhouette whose fingers reach out and curl back: c0 body, c1 lit edge, c2 fingertip glints. open 1 reaches, 0 curls shut.',
  params: { open: 1, reach: 1, grip: 1, spread: 1, flutter: 0.6, palm: 1, rim: 1, bloom: 1, dark: 0.5 },
  glsl: `float shSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

// One finger of three joints from base b along angle a. bend is the turn at every joint (clockwise is negative), so a
// shut hand has the finger rolled up on itself. tip gets the distance to the end of the finger.
float shFinger(vec2 p, vec2 b, float a, float len, float w, float bend, float joints, out float tip) {
  float d = 1e3;
  vec2 q = b;
  float ang = a;
  float r = w;
  tip = 1e3;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float on = step(fk + 0.5, joints);
    float frac = fk < 0.5 ? 0.42 : (fk < 1.5 ? 0.33 : 0.25);
    ang += bend * (fk < 0.5 ? 0.35 : 1.0);
    vec2 nq = q + on * len * frac * vec2(cos(ang), sin(ang));
    float r2 = r * (fk > 1.5 ? 0.6 : 0.84);
    d = min(d, mix(1e3, shSeg(p, q, nq, r, r2), on));
    q = nq;
    r = r2;
    tip = mix(tip, length(p - q), on);
  }
  return d;
}

vec4 shape(vec2 uv) {
  float open = clamp(p_open, 0.0, 1.0);
  float shut = 1.0 - open;
  vec2 pc = vec2(-0.56, 0.0);
  float pr = 0.2 * p_palm;
  float cycles = 2.0;
  // The palm and a short wrist that thins away to the left.
  vec2 pq = abs(uv - pc);
  vec2 pb = vec2(0.4, 0.62) * pr;
  float dPalm = length(max(pq - pb, 0.0)) + min(max(pq.x - pb.x, pq.y - pb.y), 0.0) - 0.6 * pr;
  float dWrist = shSeg(uv, pc, pc + vec2(-0.34, 0.0), pr * 0.62, 0.0);
  float d = min(dPalm, dWrist);
  float tipD = 1e3;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float lenK = fk < 0.5 ? 0.95 : (fk < 1.5 ? 1.0 : (fk < 2.5 ? 0.92 : 0.72));
    float ba = (1.5 - fk) * 0.34 * p_spread;
    float wave = p_flutter * 0.3 * open * sin(6.2831853 * cycles * U + 1.9 * fk + 0.7);
    vec2 dir = vec2(cos(ba), sin(ba));
    vec2 base = pc + vec2(dir.x * pr * 0.95, sin(ba * 1.15) * pr * 1.1) * mix(0.45, 0.95, open);
    float len = 0.78 * p_reach * lenK *mix(0.34, 1.0, open);
    float t;
    float df = shFinger(uv, base, ba * 0.85 + wave, len, 0.058 * p_grip, -shut * 1.7, 3.0, t);
    d = min(d, df);
    tipD = min(tipD, t);
  }
  // The thumb: two joints, from low on the palm.
  {
    float wave = p_flutter * 0.16 * open * sin(6.2831853 * cycles * U + 4.1);
    vec2 base = pc + vec2(0.5, -0.8) * pr * mix(0.5, 0.95, open);
    float t;
    float df = shFinger(uv, base, -0.62 + wave, 0.5 * p_reach * mix(0.34, 1.0, open), 0.064 * p_grip, -shut * 1.9, 2.0, t);
    d = min(d, df);
    tipD = min(tipD, t);
  }

  float cover = max(fill(d), EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.07));
  // The lit edge: a band just inside the outline, in the second colour; the body fades to the first.
  float off = uStyle.z * 0.22 * 0.5;
  float inside = -d - off;
  float lit = step(0.0, inside) * (1.0 - smoothstep(0.0, 0.025 + 0.02 * p_rim, inside));
  lit = max(lit, EDGE * (1.0 - smoothstep(0.0, 0.022 + 0.016 * p_rim, -d)));
  float glint = (1.0 - smoothstep(0.0, 0.05, tipD)) * step(d, 0.0);
  vec3 body = mix(mix(c0, c2, smoothstep(-0.5, 0.05, uv.x)) * p_dark, c1, clamp(lit * p_rim, 0.0, 1.0));
  body = mix(body, c2, glint * open);
  return vec4(inked(body, d * 2.0), cover);
}`,
});
