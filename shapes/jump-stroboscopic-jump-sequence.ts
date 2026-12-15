// Shapes for jump.stroboscopic-jump-sequence: a bold athletic leaping jumper afterimage silhouette whose pose
// progresses from takeoff launch to soaring flight, and a ground takeoff plank stamp. Only c0, c1, c2 and INK are used.
import { defineShape } from '../core/define.ts';

/**
 * A bold, unmistakable leaping jumper figure silhouette built from continuous analytic capsule segments + head disc.
 * `phase` (0..1) shifts the pose from crouch-launch (0) through high knee drive (0.5) to forward midair reach (1).
 * `shrink` (0..1) cleanly shrinks the copy away without faint grey ghosts in flat themes.
 * `hollow` (0..1) shifts older copies toward a luminous chronophotography rim-echo look on soft themes.
 * Kept strictly inside 0.82 of the quad so halo never clips the border.
 */
export const strobePose = defineShape({
  name: 'jump-strobe-pose',
  about: 'A bold stylized leaping jumper silhouette whose pose progresses from takeoff push-off to midair reach.',
  params: { phase: 0.5, lean: 0.14, shrink: 1, hollow: 0, px: 0 },
  thin: 'shrink',
  glsl: `float capDist(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(c0, 0.0);
  float sc = 1.0 / max(p_shrink, 0.15);
  vec2 p = rot2(-p_lean) * (uv * 1.24 * sc);
  float ph = clamp(p_phase, 0.0, 1.0);

  // Upright, chunky athletic leaping silhouette: unmistakable head, arched torso, high front knee, trailing launch leg.
  vec2 hip = vec2(-0.04, -0.1);
  vec2 shoulder = vec2(0.08 + 0.06 * ph, 0.25 - 0.03 * ph);
  vec2 head = shoulder + vec2(0.06 + 0.04 * ph, 0.27);

  // Leading leg: drives knee high forward at launch/apex, reaches ahead toward landing.
  vec2 fKnee = hip + vec2(0.28 + 0.08 * ph, 0.06 + 0.1 * sin(ph * 3.1415926));
  vec2 fFoot = fKnee + vec2(0.14 + 0.16 * ph, -0.3 + 0.08 * ph);

  // Trailing launch leg: extends back and down on takeoff, tucks cleanly in midair.
  vec2 bKnee = hip + vec2(-0.24 - 0.04 * ph, -0.2 + 0.14 * ph);
  vec2 bFoot = bKnee + vec2(-0.2 + 0.08 * ph, -0.22 + 0.16 * ph);

  // Leading reaching arm and trailing balance arm.
  vec2 fHand = shoulder + vec2(0.32 + 0.06 * ph, 0.16 - 0.08 * ph);
  vec2 bHand = shoulder + vec2(-0.32, -0.06 + 0.06 * ph);

  float dHead = length(p - head) - 0.175;
  float dTorso = capDist(p, hip, shoulder, 0.165);
  float dFLeg = min(capDist(p, hip, fKnee, 0.115), capDist(p, fKnee, fFoot, 0.095));
  float dBLeg = min(capDist(p, hip, bKnee, 0.11), capDist(p, bKnee, bFoot, 0.09));
  float dArms = min(capDist(p, shoulder, fHand, 0.09), capDist(p, shoulder, bHand, 0.085));

  float dBody = min(min(dHead, dTorso), min(min(dFLeg, dBLeg), dArms)) / (1.24 * sc);
  // Inner kinetic core highlight along torso and driving knee (bold accent contour).
  float dStripe = min(capDist(p, hip, shoulder, 0.095), capDist(p, hip, fKnee, 0.072)) / (1.24 * sc);

  float hard = step(0.5, p_px);
  float bodyA = mix(fillw(dBody, 0.24), step(dBody, 0.0), hard);
  float stripeA = mix(fillw(dStripe, 0.2), step(dStripe, 0.0), hard) * bodyA;
  float rimW = max(0.052 * p_shrink, hard * max(PIXEL * 1.15, 0.018));
  float rimA = mix(stroke(dBody, rimW), step(abs(dBody), rimW), hard) * bodyA;

  // On soft themes, older copies shift subtly toward a chronophotography rim-echo while staying bold and solid on flat themes.
  float soft = smoothstep(0.15, 0.4, EDGE);
  float fillWeight = mix(1.0, mix(1.0, 0.48, clamp(p_hollow, 0.0, 1.0)), soft);
  float aCore = max(bodyA * fillWeight, rimA);

  vec3 col = inked(mix(c0, c1, stripeA * 0.9), dBody);
  col = mix(col, mix(c1, c2, 0.35), rimA * 0.88);

  float glowA = soft * EDGE * 0.46 * p_shrink * halo(max(dBody, 0.0), 0.13);
  vec3 outCol = mix(mix(c0, c1, 0.5), col, aCore);
  return vec4(outCol, max(aCore, glowA));
}`,
});

/**
 * A crisp ground takeoff plank & chalk push-off chevron ring at the jump origin (0, 0).
 * Paint with color 'primary', color2 'secondary', color3 'accent'.
 */
export const takeoffStamp = defineShape({
  name: 'jump-takeoff-stamp',
  about: 'A ground takeoff plank bar and expanding push-off ring marking the start of a jump sequence.',
  params: { radius: 0.6, width: 0.1, shrink: 1, px: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.001 || p_shrink <= 0.04) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float w = max(p_width, hard * max(PIXEL * 1.1, 0.018));

  // Crisp compact takeoff plank bar oriented across the jump direction.
  vec2 bp = abs(uv);
  float dPlank = max(bp.x - 0.085 * p_shrink, bp.y - 0.36 * p_shrink);
  // Expanding push-off shock ring around the plank.
  float dRing = abs(length(uv) - p_radius) - w * 0.5;
  // Forward chalk launch chevron pointing along +x.
  vec2 cp = vec2(uv.x - 0.18 * p_shrink, abs(uv.y));
  float dChev = abs((cp.x + cp.y * 0.85) - 0.16 * p_shrink) - w * 0.44;
  dChev = max(dChev, max(-cp.x - 0.04, cp.y - 0.32 * p_shrink));

  float fPlank = mix(fillw(dPlank, 0.24), step(dPlank, 0.0), hard);
  float fRing = mix(fillw(dRing, 0.24), step(dRing, 0.0), hard);
  float fChev = mix(fillw(dChev, 0.22), step(dChev, 0.0), hard);

  float inkScale = max(1.0, 0.12 / max(w, 0.005));
  vec3 col = inked(c1, dRing * inkScale);
  float a = fRing;
  col = mix(col, inked(c0, dPlank), fPlank);
  a = max(a, fPlank);
  col = mix(col, inked(c2, dChev * inkScale), fChev);
  a = max(a, fChev);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(min(dPlank, dRing), dChev);
  float glowA = soft * EDGE * 0.42 * p_shrink * halo(max(dAll, 0.0), 0.13);
  vec3 outCol = mix(mix(c0, c2, 0.4), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});
