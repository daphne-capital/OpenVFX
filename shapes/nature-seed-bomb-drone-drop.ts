// Quadrotor seed-bomb drone shape for nature.seed-bomb-drone-drop.
// 3/4 side silhouette: four clearly separated spinning rotors on booms, a compact seed hopper fuselage,
// landing skids, and an animated belly hatch that swings open to reveal a bright pod bay on each drop beat.
import { defineShape } from '../core/define.ts';

export const seedBombQuadrotor = defineShape({
  name: 'seed-bomb-quadrotor',
  about:
    'A compact 3/4-view quadrotor drone with four spinning rotor discs (c1), a central seed-hopper hull and booms (c0), ' +
    'and an openable belly hatch and nose beacon (c2). Pass solid = 1 in flat themes.',
  params: {
    /** Rotor turns per layer period; rounded to an integer in GLSL for seamless looping. 0 holds blades still. */
    spin: 6,
    /** Belly hatch opening 0..1: 0 closed, 1 wide open with a glowing seed bay. */
    hatch: 0,
    /** Forward nose pitch in radians (negative tips the nose slightly down toward +x). */
    tilt: -0.1,
    /** 1 for flat themes (no see-through paint or soft halo), 0 for soft glowing themes. */
    solid: 0,
    /** Constant phase offset 0..1 for rotor spin per drone. */
    phase: 0,
  },
  thin: '',
  glsl: `
float sbBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sbSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
float sbEllipse(vec2 p, vec2 r) {
  vec2 k = p / max(r, vec2(1e-4));
  float len = length(k);
  return (len - 1.0) * min(r.x, r.y);
}
vec4 sbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float H = clamp(p_hatch, 0.0, 1.0);
  // Keep a generous margin inside the [-1, 1] quad so soft rotor halos and ink outlines never touch the border.
  const float FIT = 1.24;
  vec2 p = rot2(p_tilt) * (uv * FIT);
  float spinTurns = floor(p_spin + 0.5);
  float rotAng = TURN * (U * spinTurns + p_phase);

  vec4 col = vec4(0.0);

  // 1. Rear pair of rotors (upper-inner for clear 3/4 quadrotor silhouette) in c1 with c2 blade glint.
  float rBackL = sbEllipse(p - vec2(-0.30, 0.46), vec2(0.22, 0.075)) / FIT;
  float rBackR = sbEllipse(p - vec2(0.30, 0.46), vec2(0.22, 0.075)) / FIT;
  float dRearRotor = min(rBackL, rBackR);
  float rearStrut = min(
    sbSeg(p, vec2(-0.16, 0.16), vec2(-0.30, 0.40)) - 0.04,
    sbSeg(p, vec2(0.16, 0.16), vec2(0.30, 0.40)) - 0.04
  ) / FIT;
  float rearBlade = 0.5 + 0.5 * cos(p.x * 16.0 - rotAng);
  float rearAlpha = max(fillw(dRearRotor, 0.22), (1.0 - S) * EDGE * 0.45 * halo(max(dRearRotor, 0.0), 0.07));
  vec3 rearRgb = mix(c1, c2, 0.22 + 0.4 * rearBlade);
  col = sbOver(vec4(inked(rearRgb, dRearRotor * 1.4), rearAlpha * mix(0.86, 1.0, S)), col);
  col = sbOver(vec4(inked(c0, rearStrut * 1.3), fillw(rearStrut, 0.2)), col);

  // 2. Landing skids framing the belly hatch in c1.
  float skidL = min(
    sbSeg(p, vec2(-0.24, -0.15), vec2(-0.34, -0.38)) - 0.042,
    sbSeg(p, vec2(-0.42, -0.38), vec2(-0.24, -0.38)) - 0.038
  ) / FIT;
  float skidR = min(
    sbSeg(p, vec2(0.24, -0.15), vec2(0.34, -0.38)) - 0.042,
    sbSeg(p, vec2(0.24, -0.38), vec2(0.42, -0.38)) - 0.038
  ) / FIT;
  float dSkids = min(skidL, skidR);
  col = sbOver(vec4(inked(c1, dSkids * 1.3), fillw(dSkids, 0.2)), col);

  // 3. Open belly hatch glow bay (c2 core + c1 rim) when hatch opens on a drop beat.
  float bayW = 0.12 + 0.09 * H;
  float bayH = 0.08 + 0.09 * H;
  float dBay = sbBox(p - vec2(0.0, -0.25 - 0.02 * H), vec2(bayW, bayH), 0.045) / FIT;
  float bayOn = smoothstep(0.04, 0.25, H);
  float bayA = max(fillw(dBay, 0.2), (1.0 - S) * EDGE * 0.75 * halo(max(dBay, 0.0), 0.11)) * bayOn;
  vec3 bayRgb = mix(c2, c1, smoothstep(0.0, 0.2, length(p - vec2(0.0, -0.25))) * 0.35);
  col = sbOver(vec4(bayRgb, clamp(bayA, 0.0, 1.0)), col);

  // Twin hatch doors swinging outward as H rises.
  float doorAng = H * 1.0;
  vec2 dlTip = vec2(-0.16, -0.20) + rot2(-doorAng) * vec2(0.14, -0.02);
  vec2 drTip = vec2(0.16, -0.20) + rot2(doorAng) * vec2(-0.14, -0.02);
  float dDoor = min(
    sbSeg(p, vec2(-0.16, -0.20), dlTip) - 0.04,
    sbSeg(p, vec2(0.16, -0.20), drTip) - 0.04
  ) / FIT;
  col = sbOver(vec4(inked(c1, dDoor * 1.4), fillw(dDoor, 0.2)), col);

  // 4. Main chassis seed-hopper hull + twin horizontal booms + outer motor pods in c0.
  float dHull = sbBox(p - vec2(0.0, -0.02), vec2(0.27, 0.16), 0.08);
  float dBoom = sbBox(p - vec2(0.0, 0.11), vec2(0.58, 0.055), 0.032);
  float dPodL = sbBox(p - vec2(-0.58, 0.15), vec2(0.07, 0.09), 0.038);
  float dPodR = sbBox(p - vec2(0.58, 0.15), vec2(0.07, 0.09), 0.038);
  float dBody = min(min(dHull, dBoom), min(dPodL, dPodR)) / FIT;
  float band = smoothstep(-0.1, 0.14, p.y);
  vec3 hullRgb = mix(c0, c1, 0.16 * (1.0 - band));
  float bodyA = max(fill(dBody), (1.0 - S) * EDGE * 0.38 * halo(max(dBody, 0.0), 0.07));
  col = sbOver(vec4(inked(hullRgb, dBody), bodyA), col);

  // 5. Forward canopy / navigation sensor eye on the +x nose in c2.
  float dEye = sbEllipse(p - vec2(0.20, 0.0), vec2(0.10, 0.07)) / FIT;
  float eyeA = max(fillw(dEye, 0.18), (1.0 - S) * EDGE * 0.55 * halo(max(dEye, 0.0), 0.07));
  col = sbOver(vec4(c2, eyeA), col);

  // 6. Front/outer pair of spinning rotor discs in c1 with bright c2 blade sweep.
  float rFrontL = sbEllipse(p - vec2(-0.58, 0.29), vec2(0.26, 0.085)) / FIT;
  float rFrontR = sbEllipse(p - vec2(0.58, 0.29), vec2(0.26, 0.085)) / FIT;
  float dFrontRotor = min(rFrontL, rFrontR);
  float bladeL = 0.5 + 0.5 * cos((p.x + 0.58) * 14.0 + rotAng);
  float bladeR = 0.5 + 0.5 * cos((p.x - 0.58) * 14.0 - rotAng);
  float blade = p.x < 0.0 ? bladeL : bladeR;
  float frontA = max(fillw(dFrontRotor, 0.22), (1.0 - S) * EDGE * 0.55 * halo(max(dFrontRotor, 0.0), 0.08));
  vec3 frontRgb = mix(c1, c2, 0.28 + 0.48 * blade);
  col = sbOver(vec4(inked(frontRgb, dFrontRotor * 1.4), frontA), col);

  return col;
}`,
});
