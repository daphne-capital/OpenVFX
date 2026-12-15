// Shapes for vehicle.sidecar-racing-lean: a stretched wet-bank lean shadow wedge (`space: 'ground'`) and a banked
// sidecar pod rim with a leaning counterweight silhouette and gloved-hand grip highlight.
import { defineShape } from '../core/define.ts';

/**
 * The passenger and sidecar shadow stretching out across the wet grass bank (`space: 'ground'`). Sweeps outward
 * along +x as `p_stretch` increases and banks with `p_lean`, carrying a wet-slope rim sheen (c0) and edge contour (c2)
 * around a deep shadow body (c1).
 */
export const bankShadow = defineShape({
  name: 'bank-shadow',
  about: 'A stretched wet-bank shadow wedge and cornering sheen sweeping out across the slope from a leaning sidecar.',
  params: {
    stretch: 0.72,
    width: 0.34,
    lean: 0.55,
    bloom: 0.72,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Long asymmetric wet-bank shadow sweeping from beneath the pod (-0.52, 0.04) far out toward +x across the wet slope.
  float len = clamp(p_stretch, 0.18, 0.82);
  vec2 start = vec2(-0.52, 0.05);
  vec2 tip = start + vec2(len * 1.52, -0.22 * p_lean * len);
  vec2 pa = uv - start;
  vec2 ba = tip - start;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  // Wide pod shadow near root, flaring outward for the hanging passenger torso, narrowing to helmet shadow at tip.
  float wLocal = p_width * (0.64 + 0.42 * sin(h * 3.14159265)) * (1.0 - 0.36 * h * h);
  float d = length(pa - ba * h) - wLocal;
  float bodyA = fill(d);

  // Sweeping wet-slope grip contour line along the outer edge of the stretched shadow.
  float rimD = abs(d + wLocal * 0.2) - wLocal * 0.16;
  float rimA = fill(rimD / max(wLocal * 1.5, 0.05)) * bodyA;
  // Moving wet-bank rain streaks racing past underneath the shadow along -x.
  float streak = 0.5 + 0.5 * sin(uv.x * 11.0 + U * 6.2831853 * 2.0 + uv.y * 4.0);
  float sheenA = bodyA * smoothstep(0.42, 0.92, streak) * (0.3 + 0.7 * h);

  float edgeFade = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.8, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.46 * halo(max(d, 0.0), 0.16) * edgeFade;
  float cover = max(bodyA, glowA);

  vec3 baseCol = mix(c1, c0, EDGE < 0.2 ? step(0.62, sheenA) * 0.85 : sheenA * 0.72);
  vec3 withRim = mix(baseCol, c2, rimA * (0.6 + 0.4 * h));
  vec3 solidRgb = inked(withRim, d * 1.15);
  vec3 rgb = mix(c0, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * The banked sidecar pod fairing, dual racing wheel discs, tubular grab rim, braced hand-grip glow, and a leaning
 * passenger silhouette that hangs further out over the pod rim as `p_lean` increases.
 */
export const leanPod = defineShape({
  name: 'lean-pod',
  about: 'A banked aerodynamic sidecar racing pod with wheels, grab rim, braced grip glow and leaning passenger silhouette.',
  params: {
    length: 0.66,
    height: 0.24,
    lean: 0.55,
    grip: 0.85,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Sleek aerodynamic racing sidecar fairing pointing along +x: rounded tail cowl on left, tapered bullet nose on right.
  float hl = clamp(p_length, 0.22, 0.72);
  float hh = clamp(p_height, 0.1, 0.3);
  float leanN = clamp(p_lean, 0.0, 1.0);

  vec2 hullA_pt = vec2(-hl * 0.72, -0.02);
  vec2 hullB_pt = vec2(hl * 0.68, -0.06);
  vec2 hpa = uv - hullA_pt;
  vec2 hba = hullB_pt - hullA_pt;
  float hhT = clamp(dot(hpa, hba) / max(dot(hba, hba), 0.0001), 0.0, 1.0);
  // Thick rounded rear cowl arching into a sleek tapered bullet nose.
  float hullR = hh * (0.76 + 0.34 * sin(hhT * 3.14159265) - 0.36 * hhT * hhT);
  float dHullRaw = length(hpa - hba * hhT) - hullR;
  // Flatten the belly slightly so it sits like a low-slung racing floorpan above the tarmac.
  float dBelly = -(uv.y - (-hh * 0.68));
  float dHull = max(dHullRaw, dBelly * 0.85);

  // Rear drive wheel and forward sidecar wheel tucked cleanly under the floorpan.
  vec2 rearW = vec2(-hl * 0.56, -hh * 0.72);
  vec2 frontW = vec2(hl * 0.38, -hh * 0.74);
  float dRearW = length(uv - rearW) - 0.145;
  float dFrontW = length(uv - frontW) - 0.125;
  float dWheel = min(dRearW, dFrontW);
  float dHub = min(length(uv - rearW) - 0.058, length(uv - frontW) - 0.05);

  // Braced arm gripping the upper steel pod rim rail + leaning passenger torso & racing helmet extending out over +x.
  vec2 gripC = vec2(hl * 0.02, hh * 0.58);
  vec2 hipC = vec2(-hl * 0.24, hh * 0.52);
  vec2 shoulder = vec2(hl * (0.14 + 0.34 * leanN), hh * (1.28 - 0.24 * leanN));
  vec2 helmetC = shoulder + vec2(0.11 + 0.1 * leanN, 0.12 - 0.04 * leanN);

  vec2 tpa = uv - hipC;
  vec2 tba = shoulder - hipC;
  float th = clamp(dot(tpa, tba) / max(dot(tba, tba), 0.0001), 0.0, 1.0);
  float dTorso = length(tpa - tba * th) - mix(0.095, 0.125, th);

  vec2 apa = uv - gripC;
  vec2 aba = shoulder - gripC;
  float ah = clamp(dot(apa, aba) / max(dot(aba, aba), 0.0001), 0.0, 1.0);
  float dArm = length(apa - aba * ah) - 0.048;

  float dHelmet = length(uv - helmetC) - 0.128;
  float dVisor = length((uv - (helmetC + vec2(0.06, 0.01))) * vec2(1.0, 1.8)) - 0.062;

  // Racing stripe / upper chrome grab rail along the fairing top edge + braced hand-grip glow.
  float railY = hh * (0.58 - 0.28 * clamp((uv.x / hl + 0.6) * 0.75, 0.0, 1.0));
  float dRim = abs(uv.y - railY) - 0.036;
  float inRimX = fill(abs(uv.x + hl * 0.08) - hl * 0.62);
  float dGrip = length(uv - gripC) - 0.085;

  float hullA = fill(dHull);
  float wheelA = fill(dWheel);
  float torsoA = fill(min(dTorso, dArm));
  float helmetA = fill(dHelmet);
  float rimA = fill(dRim / 0.11) * inRimX * hullA;
  float gripA = fill(dGrip / 0.15);
  float solidA = max(max(max(hullA, wheelA), max(torsoA, helmetA)), gripA);

  float dAll = min(min(dHull, dWheel), min(min(dTorso, dArm), dHelmet));
  float edgeFade = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.54 * halo(max(dAll, 0.0), 0.15) * edgeFade;
  float cover = max(solidA, glowA);

  vec3 wheelCol = inked(mix(c1, c2, fill(dHub / 0.11)), dWheel * 1.15);
  vec3 hullCol = inked(mix(c1, c0, smoothstep(-0.35, 0.72, uv.y / max(hh, 0.05)) * 0.78), dHull * 1.15);
  vec3 torsoCol = inked(mix(c0, c2, 0.35 + 0.55 * th), min(dTorso, dArm) * 1.15);
  vec3 helmetCol = inked(mix(c2, c0, fill(dVisor / 0.11) * 0.85), dHelmet * 1.15);

  vec3 col = mix(wheelCol, hullCol, step(dHull, dWheel));
  float dBase = min(dHull, dWheel);
  float dBody = min(dTorso, dArm);
  col = mix(col, torsoCol, step(dBody, dBase));
  float dRider = min(dBase, dBody);
  col = mix(col, helmetCol, step(dHelmet, dRider));
  col = mix(col, c0, rimA * 0.7);
  vec3 solidRgb = mix(col, c2, clamp(gripA * (0.72 + 0.28 * p_grip), 0.0, 1.0));
  vec3 rgb = mix(c0, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
