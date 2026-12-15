// Two shapes for a leaping marsupial: its side-on silhouette in a crouch, a stretch and a flight, and a rail fence.
import { defineShape } from '../core/define.ts';

/**
 * A kangaroo seen from the side, facing +x, its feet at the bottom of the quad. `crouch` (0..1) drops it low on bent
 * legs with its tail pressed flat on the ground; `air` (0..1) stretches it out, legs trailing and tail flung back as a
 * counterweight; `tail` scales the tail's length. c0 is the body, c1 the legs and tail, c2 the ears, snout and arm.
 */
export const kangaroo = defineShape({
  name: 'kangaroo',
  about: 'A kangaroo in profile that crouches (crouch), stretches into a leap (air) and swings its tail (tail).',
  params: { crouch: 0, air: 0, tail: 1 },
  glsl: `float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float c = clamp(p_crouch, 0.0, 1.0);
  float a = clamp(p_air, 0.0, 1.0);
  vec2 hip = mix(mix(vec2(-0.12, -0.05), vec2(-0.22, -0.42), c), vec2(-0.3, 0.0), a);
  vec2 chest = mix(mix(vec2(0.10, 0.42), vec2(0.10, -0.02), c), vec2(0.22, 0.14), a);
  vec2 head = mix(mix(vec2(0.18, 0.64), vec2(0.24, 0.16), c), vec2(0.38, 0.2), a);
  vec2 knee = mix(mix(vec2(0.10, -0.32), vec2(0.14, -0.5), c), vec2(-0.5, -0.12), a);
  vec2 ankle = mix(mix(vec2(-0.12, -0.64), vec2(-0.12, -0.66), c), vec2(-0.74, -0.3), a);
  vec2 toe = mix(mix(vec2(0.2, -0.68), vec2(0.24, -0.68), c), vec2(-0.58, -0.38), a);
  vec2 tailMid = mix(mix(vec2(-0.45, -0.4), vec2(-0.55, -0.58), c), vec2(-0.55, 0.04), a);
  vec2 tailTip = mix(mix(vec2(-0.7, -0.64), vec2(-0.78, -0.68), c), vec2(-0.78, -0.02 + 0.1 * (p_tail - 1.0)), a);
  // The tail's length scales away from the hip; it never goes under the ground the feet stand on.
  tailMid = hip + (tailMid - hip) * p_tail;
  tailTip = hip + (tailTip - hip) * p_tail;
  tailMid.y = max(tailMid.y, -0.67);
  tailTip.y = max(tailTip.y, -0.67);

  float dTorso = seg(uv, hip, chest) - 0.2;
  float dHead = seg(uv, chest + (head - chest) * 0.55, head) - 0.12;
  float dSnout = seg(uv, head, head + vec2(0.17, -0.05)) - 0.055;
  float dEar = min(seg(uv, head + vec2(-0.03, 0.08), head + vec2(-0.1, 0.19)) - 0.05, seg(uv, head + vec2(0.03, 0.08), head + vec2(0.02, 0.2)) - 0.05);
  float dArm = seg(uv, chest + vec2(0.06, -0.1), chest + vec2(0.22, -0.24)) - 0.045;
  float dThigh = seg(uv, hip, knee) - 0.14;
  float dLeg = min(dThigh, min(seg(uv, knee, ankle) - 0.07, seg(uv, ankle, toe) - 0.06));
  float dTail = min(seg(uv, hip, tailMid) - 0.14, seg(uv, tailMid, tailTip) - 0.05);
  float dBody = min(dTorso, dHead);
  float dLight = min(dEar, min(dSnout, dArm));
  float dAll = min(min(dBody, dLight), min(dLeg, dTail));

  vec3 col = c0;
  col = mix(col, c1, step(min(dLeg, dTail), 0.0));
  col = mix(col, c2, step(dLight, 0.0) * step(0.0, min(dLeg, dTail)));
  return vec4(inked(col, dAll), fill(dAll));
}`,
});

/** A rail fence: posts and two rails, as wide and high as its quad, with posts and rails of a fixed thickness. */
export const railFence = defineShape({
  name: 'rail-fence',
  about: 'A fence of posts joined by two rails. Draws in true units, so its quad is as wide and high as the fence.',
  params: { posts: 4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  vec2 hs = SIZE - vec2(0.12, 0.1);
  float n = clamp(floor(p_posts + 0.5), 2.0, 8.0);
  float pitch = 2.0 * hs.x / (n - 1.0);
  float px = -hs.x + clamp(floor((q.x + hs.x) / pitch + 0.5), 0.0, n - 1.0) * pitch;
  float dPost = max(abs(q.x - px) - 0.075, abs(q.y) - hs.y);
  float railY = abs(abs(q.y) - 0.5 * hs.y);
  float dRail = max(abs(q.x) - hs.x, railY - 0.055);
  float d = min(dPost, dRail) / min(hs.x, hs.y);
  vec3 col = mix(c0, c1, step(0.0, dPost));
  return vec4(inked(col, d), fillw(d, 0.15));
}`,
});
