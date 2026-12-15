// A running figure in side view, for afterimage trails. It faces +x, hip near the middle of the quad.
import { defineShape } from '../core/define.ts';

/**
 * One frozen stride of a runner, drawn as a flat silhouette: torso, head, two legs and two arms. The near limbs are
 * c0, the far limbs c1 and the smear of motion behind it c2; `tone` and `steps` walk the body through those colours
 * in whole steps. It is smeared backwards by `stretch` and wiped away from its tail forwards by `cut`, in ragged
 * rows, so it never fades by transparency: a flat theme draws the same solid shape all the way to nothing.
 */
export const runnerCopy = defineShape({
  name: 'runner-copy',
  about: 'A running silhouette frozen mid stride: c0 near limbs, c1 far limbs, c2 the motion smear. phase is the stride 0..1, cut wipes it away tail first.',
  params: { phase: 0, lean: 0.3, swing: 0.8, tone: 0, steps: 3, stretch: 0.5, cut: 0, rows: 9 },
  glsl: `float seg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float leg(vec2 p, vec2 hip, float a) {
  float th = p_swing * sin(a);
  float flex = 0.25 + 1.2 * max(0.0, cos(a)) * p_swing;
  vec2 knee = hip + 0.36 * vec2(sin(th), -cos(th));
  float t2 = th - flex;
  vec2 foot = knee + 0.36 * vec2(sin(t2), -cos(t2));
  return min(seg(p, hip, knee, 0.085), seg(p, knee, foot, 0.068));
}

float arm(vec2 p, vec2 sh, float a) {
  float ta = 1.1 * p_swing * sin(a);
  float t2 = ta + 1.25;
  vec2 elbow = sh + 0.27 * vec2(sin(ta), -cos(ta));
  vec2 hand = elbow + 0.25 * vec2(sin(t2), -cos(t2));
  return min(seg(p, sh, elbow, 0.062), seg(p, elbow, hand, 0.052));
}

// x: the near limbs, torso and head; y: the far limbs.
vec2 body(vec2 p, float a) {
  vec2 up = vec2(sin(p_lean), cos(p_lean));
  vec2 hip = vec2(-0.04, -0.1);
  vec2 sh = hip + up * 0.5;
  vec2 hd = sh + up * 0.2;
  vec2 neck = sh - up * 0.06;
  float dn = min(seg(p, hip, sh, 0.105), length(p - hd) - 0.115);
  dn = min(dn, leg(p, hip, a));
  dn = min(dn, arm(p, neck, a + 3.14159));
  float df = min(leg(p, hip, a + 3.14159), arm(p, neck, a));
  return vec2(dn, df);
}

vec4 shape(vec2 uv) {
  const float K = 0.78;
  vec2 f = uv / K;
  float a = 6.2831853 * p_phase;
  float len = 0.5 * p_stretch * (1.0 + 0.4 * p_cut);

  vec2 b0 = body(f, a);
  float dSmear = 1e3;
  for (int k = 1; k <= 6; k++) {
    float s = float(k) / 6.0;
    vec2 bk = body(vec2(f.x + len * s, f.y * (1.0 + 0.2 * s)), a);
    dSmear = min(dSmear, min(bk.x, bk.y));
  }

  // The wipe: every row of the body is cut away from its tail forward at a time of its own.
  float row = floor((f.y + 1.0) * p_rows);
  float h = hash21(vec2(row, floor(PLAY * 97.0)));
  float thr = mix(-1.6, 1.0, p_cut) + (h - 0.5) * 0.9 * sin(3.14159 * p_cut);
  float wipe = thr - f.x;

  float dAll = max(min(min(b0.x, b0.y), dSmear), wipe) * K;

  float s = min(floor(p_tone * p_steps), p_steps - 1.0);
  float stage = s / max(p_steps - 1.0, 1.0);
  vec3 near = mix(c0, c1, stage);
  vec3 far = mix(c1, c2, stage * 0.8);
  vec3 col = mix(c2, far, fillw(max(b0.y, wipe) * K, 0.2));
  col = mix(col, near, fillw(max(b0.x, wipe) * K, 0.2));
  return vec4(inked(col, dAll), fillw(dAll, 0.2));
}`,
});
