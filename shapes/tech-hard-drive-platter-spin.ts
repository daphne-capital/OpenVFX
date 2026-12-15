// Shapes for tech.hard-drive-platter-spin:
// 1. platterDisc: brushed metallic magnetic platter with central 6-screw spindle hub, concentric tracks, sector ticks and speed smear.
// 2. platterReadArm: tapered triangular hard-drive read/write actuator arm pivoting from its bearing across the spinning tracks.
// 3. platterRimSheen: metallic rim sheen sweeping round the platter bevel at motor kick and streaking into speed-blur arcs.
import { defineShape } from '../core/define.ts';

const OVER_GLSL = `
vec4 hddOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float hddSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

export const platterDisc = defineShape({
  name: 'platter-disc',
  about:
    'A precision magnetic hard-drive platter with spindle hub, 6 clamp screws, concentric ring tracks and speed-smearing sector marks: c0 platter body, c1 metallic sheen and tracks, c2 accent sector ticks and clamp bolts.',
  params: {
    /** Outer platter radius as a fraction of the quad half-size. */
    radius: 0.78,
    /** Current platter rotation angle in turns (continuous, stepped then accelerating). */
    angle: 0,
    /** Track & screw rotational smear amount, 0 (crisp resting marks) .. 1.8 (blurred concentric speed rings). */
    smear: 0,
    /** Number of concentric magnetic ring tracks, 3..10. */
    tracks: 6,
    /** 1 for opaque cel-shaded graphic (flat themes), 0 for brushed metallic sheen. */
    solid: 0,
    /** Per-play phase offset, 0..1. */
    phase: 0,
  },
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float len = length(uv);
  float rNorm = len / max(R, 1e-4);
  float dDisc = len - R;
  float body = fill(dDisc);
  if (body < 0.002 && EDGE < 0.05) return vec4(0.0);

  float turn = 6.2831853;
  float rotRad = turn * (p_angle + p_phase);
  float angWorld = atan(uv.y, uv.x);
  float angLocal = angWorld - rotRad;
  float smear = clamp(p_smear, 0.0, 2.0);
  float smear01 = clamp(smear / 1.2, 0.0, 1.0);

  // Anisotropic brushed-metal bowtie sheen across the magnetic platter surface.
  float bow1 = pow(abs(cos(angWorld - 0.55 - 0.18 * sin(rotRad))), 3.5);
  float bow2 = pow(abs(cos(angWorld + 0.95)), 5.0);
  vec3 discSoft = mix(c0 * 0.86, c1, clamp(0.14 + 0.44 * bow1 + 0.18 * bow2 + 0.12 * smear01, 0.0, 1.0));
  float flatBow = step(0.48, bow1);
  vec3 discFlat = mix(c0 * 0.68, c0 * 0.92, step(0.45, rNorm));
  discFlat = mix(discFlat, c1, flatBow * 0.58);
  vec4 col = vec4(mix(discSoft, discFlat, S), max(body, (1.0 - S) * EDGE * 0.35 * halo(max(dDisc, 0.0), 0.1)));

  // Concentric magnetic ring tracks between hub (rNorm = 0.32) and outer bevel (rNorm = 0.92).
  // At low RPM (smear ~ 0), tracks show crisp discrete sector dashes; as RPM climbs (smear -> 1), dashes smear into
  // continuous glowing concentric speed rings!
  float trCount = max(3.0, floor(p_tracks + 0.5));
  float inTracks = step(0.33, rNorm) * step(rNorm, 0.92) * body;
  float trPos = (rNorm - 0.33) / 0.59 * trCount;
  float trFrac = abs(fract(trPos) - 0.5) * 2.0; // 1 at ring boundaries, 0 in track center
  float trIdx = floor(trPos);
  float trBandW = mix(0.2, 0.56, smear01);
  float trRing = smoothstep(1.0 - trBandW - 0.12, 1.0 - trBandW * 0.3, trFrac) * inTracks;
  float trFlat = step(1.0 - max(trBandW * 0.72, 0.22), trFrac) * inTracks;

  float sectorFreq = 5.0 + mod(trIdx, 3.0) * 2.0;
  float sectorWave = 0.5 + 0.5 * cos(angLocal * sectorFreq + trIdx * 1.7);
  // Crisp isolated sector marks when still/stepping, smearing smoothly into full luminous rings at peak RPM.
  float tickSharp = mix(smoothstep(0.72, 0.9, sectorWave), 0.84 + 0.16 * sectorWave, smear01);
  float tickFlat = mix(step(0.74, sectorWave), step(0.18 - 0.18 * smear01, sectorWave), smear01);
  float trackCov = mix(trRing * (0.14 + 0.86 * tickSharp), trFlat * (0.15 + 0.85 * tickFlat), S);
  vec3 trackCol = mix(c1, c2, clamp(0.45 + 0.4 * tickSharp + 0.15 * smear01, 0.0, 1.0));
  col = hddOver(vec4(trackCol, clamp(trackCov * mix(0.9, 1.0, S), 0.0, 1.0)), col);

  // Outer polished metallic platter rim bevel.
  float rimW = max(0.042, 1.15 * PIXEL * S);
  float dRim = abs(dDisc + rimW * 0.5) - rimW * 0.5;
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * 0.5 * halo(max(dRim, 0.0), 0.08));
  col = hddOver(vec4(mix(c1, c2, 0.32 + 0.38 * bow1), clamp(rimA, 0.0, 1.0)), col);

  // Central spindle hub clamp (radius 0.30 * R) with recessed center bore and 6 rotating Torx clamp screws.
  float hubR = R * 0.3;
  float dHub = len - hubR;
  float hubA = fillw(dHub, 0.45);
  float boreR = R * 0.1;
  float dBore = len - boreR;
  vec3 hubCol = mix(c0 * 0.85, c1, smoothstep(boreR, hubR, len) * 0.65 + 0.25 * bow1);
  hubCol = mix(hubCol, c0 * 0.42, fillw(dBore, 0.35));
  col = hddOver(vec4(hubCol, hubA), col);

  // Hub clamp perimeter ring.
  float dHubRim = abs(dHub) - max(0.018, 0.8 * PIXEL * S);
  col = hddOver(vec4(c1, clamp(fillw(dHubRim, 0.35), 0.0, 1.0)), col);

  // 6 rotating clamp screws on the hub (at r = 0.2 * R) — smear into a glowing ring as RPM climbs!
  float screwRingR = R * 0.2;
  float screwSector = 1.04719755; // pi / 3 (6 screws)
  float sAng = mod(angLocal + screwSector * 0.5, screwSector) - screwSector * 0.5;
  vec2 sp = vec2(len * cos(sAng) - screwRingR, len * sin(sAng));
  float dScrew = length(sp) - max(0.028, 1.05 * PIXEL * S);
  float screwCrisp = fillw(dScrew, 0.3);
  float screwBlur = stroke(len - screwRingR, max(0.022, 0.85 * PIXEL * S)) * (0.45 + 0.55 * (0.5 + 0.5 * cos(angLocal * 6.0)));
  float screwA = mix(screwCrisp, max(screwCrisp * 0.4, screwBlur), smear01 * 0.85);
  col = hddOver(vec4(c2, clamp(screwA, 0.0, 1.0)), col);

  float inkD = min(dDisc, max(dHub, -dHub - 0.03));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});

export const platterReadArm = defineShape({
  name: 'platter-read-arm',
  about:
    'A tapered hard-drive read/write actuator arm pivoting from its lower-right bearing across the platter: c0 pivot hub and arm body, c1 metallic blade edge, c2 glowing read-head tip.',
  params: {
    /** Pivot swing angle offset in radians (0 parked near outer rim, positive swings inward over the tracks). */
    swing: 0.4,
    /** Read-head activity glow, 0..1. */
    tipLit: 1,
    /** 1 for opaque flat-theme graphic, 0 for soft metallic highlight. */
    solid: 0,
  },
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  // Bearing pivot sits neatly at the lower-right corner outside the platter rim (with safe quad margin).
  vec2 pivot = vec2(0.66, -0.58);
  // Parked neatly along the right outer rim (~1.72 rad), swinging smoothly inward over the active tracks (+p_swing).
  float baseAngle = 1.72 + p_swing;
  vec2 dir = vec2(cos(baseAngle), sin(baseAngle));
  vec2 head = pivot + dir * 0.94;

  // Tapered actuator arm segment from pivot to read head.
  vec2 pa = uv - pivot;
  vec2 ba = head - pivot;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  float dist = length(pa - ba * h);
  float wBase = max(0.105, 1.5 * PIXEL * S);
  float wTip = max(0.024, 0.9 * PIXEL * S);
  float halfW = mix(wBase, wTip, pow(h, 0.78));
  float dArm = dist - halfW;

  // Weight-saving circular cutout hole inside the wider actuator arm body.
  float dHole = length(pa - ba * 0.36) - 0.036;
  float dArmCut = max(dArm, -dHole);

  // Pivot bearing disc at the base of the arm.
  float dPivot = length(uv - pivot) - 0.13;
  float dPivotCore = length(uv - pivot) - 0.05;
  float dAll = min(dArmCut, dPivot);

  float armA = max(fillw(dAll, 0.35), (1.0 - S) * EDGE * 0.45 * halo(max(dAll, 0.0), 0.05));
  vec2 perp = vec2(-dir.y, dir.x);
  float edgeSpec = smoothstep(-halfW * 0.2, halfW * 0.65, dot(pa - ba * h, perp));
  vec3 armCol = mix(c0 * mix(0.85, 0.72, S), c1, clamp(0.28 + 0.58 * edgeSpec, 0.0, 1.0));
  // Pivot bearing inner cap.
  armCol = mix(armCol, c1, fillw(dPivotCore, 0.3) * 0.85);
  vec4 col = vec4(armCol, clamp(armA, 0.0, 1.0));

  // Glowing magnetic read-head slider & track glint at the arm tip.
  float dTip = length(uv - head) - max(0.042, 1.1 * PIXEL * S);
  float tipA = max(fillw(dTip, 0.3), (1.0 - S) * EDGE * 0.9 * halo(max(dTip, 0.0), 0.12 * (0.5 + 0.5 * p_tipLit))) * clamp(0.35 + 0.65 * p_tipLit, 0.0, 1.0);
  col = hddOver(vec4(c2, clamp(tipA, 0.0, 1.0)), col);

  float inkD = dAll * max(1.0, 0.08 / max(halfW, 0.025));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});

export const platterRimSheen = defineShape({
  name: 'platter-rim-sheen',
  about:
    'A metallic sheen sweeping round the platter rim at motor kick and lengthening into speed-blur arcs: c0 accent sheen arc, c1 hot crest, c2 trailing speed blur.',
  params: {
    /** Platter rim radius inside quad. */
    radius: 0.78,
    /** Sweep head angle in turns. */
    head: 0,
    /** Arc length as a fraction of a full turn, 0.05..0.95. */
    arcLen: 0.25,
    /** Band thickness in uv units; animate to 0 to vanish cleanly. */
    width: 0.06,
    /** 1 for opaque solid cel arc (flat themes), 0 for soft luminous rim sheen. */
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_width;
  float minW = mix(0.002, 0.024, S);
  if (w < minW || p_arcLen < 0.01) return vec4(0.0);

  float len = length(uv);
  float ang = atan(uv.y, uv.x) / 6.2831853; // -0.5..0.5
  // Distance behind the sweep head along the rim, wrapped to 0..1.
  float behind = fract(p_head - ang);
  float inArc = 1.0 - smoothstep(p_arcLen * 0.72, p_arcLen, behind);
  float inArcFlat = step(behind, p_arcLen);
  float arcMask = mix(inArc, inArcFlat, S);
  if (arcMask < 0.004) return vec4(0.0);

  // Taper width gracefully from head to tail.
  float taper = 1.0 - clamp(behind / max(p_arcLen, 0.01), 0.0, 1.0);
  float hw = w * 0.5 * (0.35 + 0.65 * taper);
  float rDist = len - p_radius;
  float dRing = abs(rDist) - hw;
  float ringA = max(fill(dRing), (1.0 - S) * EDGE * 0.85 * halo(max(dRing, 0.0), w * 1.6 + 0.02));
  float hotHead = pow(taper, 2.5);
  vec3 rgb = mix(c2, c0, smoothstep(0.1, 0.65, taper));
  rgb = mix(rgb, c1, clamp(hotHead * 0.85, 0.0, 1.0));
  return vec4(rgb, clamp(ringA * arcMask, 0.0, 1.0));
}`,
});
