// Surface fracture web shapes for destruction.crack-spread: a crushed impact star (`crackImpact`), jagged branching
// radial cracks (`crackBranches`) and concentric polygonal spiderweb rings (`crackRings`).
//
// All three share the exact same polar arm layout and zigzag formula driven by `p_branches`, `p_jagged` and `p_phase`,
// so radial cracks, forked side-branches and polygonal ring chords meet cleanly at every junction and never jump
// across loop boundaries.
import { defineShape } from '../core/define.ts';

const SHARED_CRACK = `
float crackSdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float crackArmAngle(float idx, float nArms, float phase) {
  float sec = 6.2831853 / nArms;
  float h = hash21(vec2(idx + 0.37, fract(phase) * 17.3 + 1.1));
  return -3.14159265 + (idx + 0.5 + (h - 0.5) * 0.42) * sec;
}

float crackArmFreq(float idx, float phase) {
  return hash21(vec2(idx + 5.13, fract(phase) * 29.7 + 3.1));
}

float crackArmLen(float idx, float radius, float dmg, float phase) {
  float h3 = hash21(vec2(idx + 11.7, fract(phase) * 41.1 + 5.7));
  return radius * (0.28 + 0.72 * dmg) * (0.76 + 0.24 * h3);
}

float crackZig(float idx, float along, float hFreq, float jagged, float phase) {
  float seg = along * (4.4 + 2.8 * hFreq);
  float s0 = floor(seg);
  float sf = fract(seg);
  float ph = fract(phase) * 19.1 + 2.3;
  float z0 = (hash21(vec2(idx * 13.0 + mod(s0, 32.0), ph)) - 0.5) * 2.0;
  float z1 = (hash21(vec2(idx * 13.0 + mod(s0 + 1.0, 32.0), ph)) - 0.5) * 2.0;
  return mix(z0, z1, sf) * jagged * 0.05 * smoothstep(0.0, 0.13, along);
}

vec2 crackArmPoint(float idx, float nArms, float along, float jagged, float phase) {
  float a0 = crackArmAngle(idx, nArms, phase);
  float hFreq = crackArmFreq(idx, phase);
  vec2 dir = vec2(cos(a0), sin(a0));
  vec2 perp = vec2(-dir.y, dir.x);
  return dir * along + perp * crackZig(idx, along, hFreq, jagged, phase);
}

float crackLineMask(float d, float w, float solidMode, float px) {
  float wClamped = mix(w, max(w, max(0.6 * px, 0.62 * PIXEL)), solidMode);
  float aa = max(fwidth(d) * 0.75, 1e-4);
  float solidHit = PIXEL > 0.0 ? stroke(d, wClamped) : 1.0 - smoothstep(wClamped - aa, wClamped + aa, d);
  float softHit = max(stroke(d, w), EDGE * 0.6 * halo(max(d - w * 0.5, 0.0), w * 2.2 + 0.012));
  return mix(softHit, solidHit, solidMode) * step(0.0008, w);
}
`;

/** Crushed polygonal impact star at the fracture origin, with sharp radiating stress splinters. */
export const crackImpact = defineShape({
  name: 'crack-impact',
  about: 'A sharp splintered impact star at the centre of a cracked surface: c0 main body, c1 hot core, c2 outer tint.',
  params: {
    radius: 0.17,
    branches: 7,
    damage: 0.85,
    stress: 0,
    phase: 0,
    solid: 0,
  },
  glsl: `${SHARED_CRACK}
vec4 shape(vec2 uv) {
  float solidMode = clamp(p_solid, 0.0, 1.0);
  float nArms = max(3.0, floor(p_branches + 0.5));
  float sec = 6.2831853 / nArms;
  float ang = atan(uv.y, uv.x);
  float r = length(uv);
  float armRad = p_radius * (0.64 + 0.36 * clamp(p_damage, 0.0, 1.0));
  float lobe = 0.5 + 0.5 * cos(nArms * (ang - fract(p_phase) * 6.2831853));
  float jitter = 0.8 + 0.2 * hash21(vec2(floor((ang + 3.14159265) / sec), fract(p_phase) * 23.7 + 0.7));
  // Sharp jagged star points so the impact point reads as a splintered fracture star in neon, toon and pixel alike.
  float starR = armRad * (0.24 + 0.76 * pow(lobe, 2.6)) * jitter;
  float dStar = r - starR;

  float maskStar = mix(max(fill(dStar), EDGE * (0.45 + 0.4 * p_stress) * halo(max(dStar, 0.0), armRad * 0.65)), fill(dStar), solidMode);
  float a = clamp(maskStar, 0.0, 1.0) * step(0.002, p_radius);
  float hotCore = smoothstep(armRad * 0.48, 0.0, r);
  vec3 col = mix(c0, c2, smoothstep(armRad * 0.35, armRad * 0.95, r) * 0.35);
  col = mix(col, c1, clamp(hotCore * (0.45 + 0.38 * p_stress), 0.0, 1.0));
  // Crisp thin ink trim strictly along the star points in toon, never swallowing the body.
  float inkScale = max(1.6, 0.14 / max(armRad, 0.001));
  vec3 outCol = mix(col, inked(col, dStar * inkScale), solidMode);
  float finalA = mix(a, step(0.5, a), solidMode);
  return vec4(outCol, finalA);
}`,
});

/** Jagged radial crack lines and forked side-branches racing outward as damage rises. */
export const crackBranches = defineShape({
  name: 'crack-branches',
  about: 'Jagged radial cracks (c0) and forked side-branches (c2 stress tips) spreading from the origin as damage rises.',
  params: {
    radius: 0.84,
    branches: 7,
    damage: 0.85,
    width: 0.019,
    jagged: 1,
    forks: 1,
    stress: 0,
    phase: 0,
    solid: 0,
  },
  glsl: `${SHARED_CRACK}
vec4 shape(vec2 uv) {
  float solidMode = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float nArms = max(3.0, floor(p_branches + 0.5));
  float sec = 6.2831853 / nArms;
  float ang = atan(uv.y, uv.x);
  float dmg = clamp(p_damage, 0.0, 1.0);
  float baseIdx = floor((ang + 3.14159265) / sec);
  float bestMain = 0.0;
  float bestFork = 0.0;
  float bestCore = 0.0;
  float bestStress = 0.0;

  for (int k = 0; k < 3; k++) {
    float dk = float(k) - 1.0;
    float idx = mod(baseIdx + dk + nArms, nArms);
    float a0 = crackArmAngle(idx, nArms, p_phase);
    float h2 = crackArmFreq(idx, p_phase);
    float h3 = hash21(vec2(idx + 11.7, fract(p_phase) * 41.1 + 5.7));
    vec2 dir = vec2(cos(a0), sin(a0));
    vec2 perp = vec2(-dir.y, dir.x);
    float along = dot(uv, dir);
    float across = dot(uv, perp);

    float armLen = crackArmLen(idx, p_radius, dmg, p_phase);
    float zig = crackZig(idx, max(along, 0.0), h2, p_jagged, p_phase);
    float clampedAlong = clamp(along, 0.0, armLen);
    float dMain = length(vec2(along - clampedAlong, across - zig));
    float tMain = clamp(clampedAlong / max(armLen, 0.001), 0.0, 1.0);
    float wMain = p_width * (1.25 - 0.78 * tMain);
    float hitMain = crackLineMask(dMain, wMain, solidMode, px);
    float coreMain = crackLineMask(dMain, wMain * (0.32 + 0.22 * p_stress), solidMode, px);
    float glowMain = (1.0 - solidMode) * EDGE * p_stress * 0.52 * halo(max(dMain - wMain * 0.5, 0.0), wMain * 4.2 + 0.035) * step(0.0008, p_width);
    bestMain = max(bestMain, hitMain);
    bestCore = max(bestCore, coreMain * (1.0 - 0.5 * tMain));
    bestStress = max(bestStress, glowMain);

    // Fork 1 splitting off mid-crack once damage passes 0.16.
    float fOn1 = smoothstep(0.16, 0.6, dmg) * clamp(p_forks, 0.0, 2.0);
    float fStart1 = armLen * (0.34 + 0.14 * h2);
    vec2 pF1 = dir * fStart1 + perp * crackZig(idx, fStart1, h2, p_jagged, p_phase);
    float side1 = h3 > 0.5 ? 1.0 : -1.0;
    float fAng1 = a0 + side1 * (0.46 + 0.22 * h2);
    vec2 fDir1 = vec2(cos(fAng1), sin(fAng1));
    float maxF1 = max(0.0, p_radius - fStart1) * 0.92;
    float fLen1 = min(maxF1, armLen * 0.44 * min(fOn1, 1.35));
    vec2 pMid1 = pF1 + fDir1 * (fLen1 * 0.52) + vec2(-fDir1.y, fDir1.x) * (side1 * 0.024 * p_jagged * fLen1 / max(p_radius, 0.01));
    vec2 pEnd1 = pF1 + fDir1 * fLen1;
    float dF1 = min(crackSdSeg(uv, pF1, pMid1), crackSdSeg(uv, pMid1, pEnd1));
    float tF1 = clamp(dot(uv - pF1, fDir1) / max(fLen1, 0.001), 0.0, 1.0);
    float wF1 = p_width * 0.78 * (1.0 - 0.62 * tF1) * step(0.01, fLen1);
    float hitF1 = crackLineMask(dF1, wF1, solidMode, px);
    bestFork = max(bestFork, hitF1);
    bestCore = max(bestCore, crackLineMask(dF1, wF1 * 0.34, solidMode, px) * 0.45);
    bestStress = max(bestStress, (1.0 - solidMode) * EDGE * p_stress * 0.42 * halo(max(dF1 - wF1 * 0.5, 0.0), wF1 * 3.5 + 0.025) * step(0.01, fLen1));

    // Fork 2 splitting off the opposite side further out once damage passes 0.44.
    float fOn2 = smoothstep(0.44, 0.88, dmg) * clamp(p_forks, 0.0, 2.0);
    float fStart2 = armLen * (0.58 + 0.12 * h3);
    vec2 pF2 = dir * fStart2 + perp * crackZig(idx, fStart2, h2, p_jagged, p_phase);
    float fAng2 = a0 - side1 * (0.44 + 0.2 * h3);
    vec2 fDir2 = vec2(cos(fAng2), sin(fAng2));
    float maxF2 = max(0.0, p_radius - fStart2) * 0.9;
    float fLen2 = min(maxF2, armLen * 0.36 * min(fOn2, 1.35));
    vec2 pEnd2 = pF2 + fDir2 * fLen2;
    float dF2 = crackSdSeg(uv, pF2, pEnd2);
    float tF2 = clamp(dot(uv - pF2, fDir2) / max(fLen2, 0.001), 0.0, 1.0);
    float wF2 = p_width * 0.68 * (1.0 - 0.62 * tF2) * step(0.01, fLen2);
    float hitF2 = crackLineMask(dF2, wF2, solidMode, px);
    bestFork = max(bestFork, hitF2);
    bestStress = max(bestStress, (1.0 - solidMode) * EDGE * p_stress * 0.38 * halo(max(dF2 - wF2 * 0.5, 0.0), wF2 * 3.2 + 0.022) * step(0.01, fLen2));
  }

  float bestHit = max(bestMain, bestFork);
  float forkShare = bestFork / max(bestMain + bestFork, 1e-4);
  // Keep a clean zero-alpha safety margin before the quad edge so nothing clips.
  float bound = 1.0 - smoothstep(0.92, 0.98, length(uv));
  float alpha = clamp(max(bestHit, bestStress), 0.0, 1.0) * bound;
  // Primary radial cracks take c0; forked offshoots shift toward accent (c2) so fresh stress tips read crisply.
  vec3 baseCol = mix(c0, c2, clamp(forkShare * 0.82 + p_stress * 0.3 * (1.0 - bestHit), 0.0, 1.0));
  vec3 col = mix(baseCol, c1, clamp(bestCore * (0.48 + 0.38 * p_stress), 0.0, 1.0));
  float finalA = mix(alpha, step(0.5, bestHit) * step(length(uv), 0.95), solidMode);
  return vec4(col, finalA);
}`,
});

/** Concentric polygonal spiderweb stress rings bridging adjacent radial crack arms as damage jumps. */
export const crackRings = defineShape({
  name: 'crack-rings',
  about: 'Concentric polygonal spiderweb crack rings joining radial fractures, unlocking ring by ring as damage rises.',
  params: {
    radius: 0.84,
    branches: 7,
    damage: 0.85,
    width: 0.015,
    jagged: 1,
    stress: 0,
    phase: 0,
    solid: 0,
  },
  glsl: `${SHARED_CRACK}
vec4 shape(vec2 uv) {
  float solidMode = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float nArms = max(3.0, floor(p_branches + 0.5));
  float sec = 6.2831853 / nArms;
  float ang = atan(uv.y, uv.x);
  float dmg = clamp(p_damage, 0.0, 1.0);
  float baseIdx = floor((ang + 3.14159265) / sec);
  float bestHit = 0.0;
  float bestCore = 0.0;
  float bestStress = 0.0;

  for (int ri = 0; ri < 3; ri++) {
    float rFrac = ri == 0 ? 0.27 : (ri == 1 ? 0.52 : 0.76);
    float needLo = ri == 0 ? 0.08 : (ri == 1 ? 0.36 : 0.66);
    float needHi = ri == 0 ? 0.24 : (ri == 1 ? 0.56 : 0.86);
    float ringVis = smoothstep(needLo, needHi, dmg);
    float ringR = p_radius * rFrac;
    float wRing = p_width * (ri == 0 ? 1.08 : (ri == 1 ? 0.94 : 0.8)) * ringVis;

    for (int k = 0; k < 3; k++) {
      float dk = float(k) - 1.0;
      float iL = mod(baseIdx + dk + nArms, nArms);
      float iR = mod(iL + 1.0, nArms);
      float gapHash = hash21(vec2(iL * 7.3 + float(ri) * 19.1, fract(p_phase) * 31.7 + 4.3));
      // Leave occasional natural unbroken panes on outer rings while keeping inner ring cohesive.
      float keep = ri == 0 ? 1.0 : step(0.14 * float(ri), gapHash);
      float jL = 1.0 + (hash21(vec2(iL * 5.1 + float(ri) * 11.3, fract(p_phase) * 13.7 + 1.9)) - 0.5) * 0.2 * p_jagged;
      float jR = 1.0 + (hash21(vec2(iR * 5.1 + float(ri) * 11.3, fract(p_phase) * 13.7 + 1.9)) - 0.5) * 0.2 * p_jagged;
      float maxL = crackArmLen(iL, p_radius, dmg, p_phase) * 0.95;
      float maxR = crackArmLen(iR, p_radius, dmg, p_phase) * 0.95;
      float rL = min(maxL, ringR * jL);
      float rR = min(maxR, ringR * jR);
      // Snap each chord endpoint directly onto the jagged radial crack arm so junctions meet cleanly.
      vec2 pL = crackArmPoint(iL, nArms, rL, p_jagged, p_phase);
      vec2 pR = crackArmPoint(iR, nArms, rR, p_jagged, p_phase);
      float bow = (hash21(vec2(iL * 17.0 + float(ri) * 3.7, fract(p_phase) * 27.1 + 0.5)) - 0.5) * 0.055 * p_jagged * ringR;
      vec2 mid = (pL + pR) * 0.5;
      vec2 midN = mid / max(length(mid), 1e-4);
      vec2 pM = mid + midN * bow;
      float dChord = min(crackSdSeg(uv, pL, pM), crackSdSeg(uv, pM, pR));
      float wEff = wRing * keep;
      float hit = crackLineMask(dChord, wEff, solidMode, px);
      bestHit = max(bestHit, hit);
      bestCore = max(bestCore, crackLineMask(dChord, wEff * (0.3 + 0.22 * p_stress), solidMode, px));
      bestStress = max(bestStress, (1.0 - solidMode) * EDGE * p_stress * 0.45 * halo(max(dChord - wEff * 0.5, 0.0), wEff * 3.8 + 0.03) * step(0.0008, wEff));
    }
  }

  float bound = 1.0 - smoothstep(0.92, 0.98, length(uv));
  float alpha = clamp(max(bestHit, bestStress), 0.0, 1.0) * bound;
  vec3 col = mix(c0, c2, clamp(p_stress * 0.32, 0.0, 1.0));
  col = mix(col, c1, clamp(bestCore * (0.4 + 0.42 * p_stress), 0.0, 1.0));
  float finalA = mix(alpha, step(0.5, bestHit) * step(length(uv), 0.95), solidMode);
  return vec4(col, finalA);
}`,
});
