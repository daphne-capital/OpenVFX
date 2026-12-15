// Kilnstone knee-lift glow shapes: a sculpted bent-leg thermal body (thigh -> knee -> shin -> arched foot)
// and a ground-plane kilnstone hearth ring with heated stone seams where the glow settles under the foot.
import { defineShape } from '../core/define.ts';

/**
 * A fighter's bent rear leg glowing like a kiln stone warming in the dusk:
 * sculpted thigh (hip -> raised knee), muscular shin (knee -> ankle), and tucked foot (ankle -> toe),
 * with a travelling kiln-heat wave that climbs the thigh, runs down the shin and settles into the foot.
 * c0 is the warm primary body, c1 the deeper secondary kilnstone crust/bands, c2 the hot inner core and wave crest.
 */
export const kilnLimbGlow = defineShape({
  name: 'kiln-limb-glow',
  about:
    'Sculpted bent-leg kiln glow (hip -> knee -> ankle -> foot) with travelling thermal waves and kilnstone banding.',
  thin: 'thick',
  params: {
    hipX: -0.52,
    hipY: 0.14,
    kneeX: 0.42,
    kneeY: 0.58,
    ankleX: -0.06,
    ankleY: -0.46,
    toeX: 0.28,
    toeY: -0.62,
    thick: 0.16,
    gain: 1,
    cycles: 2,
    heatShift: 0,
    open: 1.25,
    calm: 0,
  },
  glsl: `vec2 kilnSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}

vec4 shape(vec2 uv) {
  vec2 hip = vec2(p_hipX, p_hipY);
  vec2 knee = vec2(p_kneeX, p_kneeY);
  vec2 ankle = vec2(p_ankleX, p_ankleY);
  vec2 toe = vec2(p_toeX, p_toeY);

  float thick = max(p_thick, 0.85 * PIXEL);

  // Opening windup: reveal the limb continuously from hip -> knee -> ankle -> toe
  // by clipping the active endpoints cleanly (no diagonal bisector artifacts in the halo).
  float openT = clamp(p_open, 0.05, 1.0);
  float tThighEnd = clamp(openT / 0.45, 0.08, 1.0);
  vec2 activeKnee = mix(hip, knee, tThighEnd);

  vec2 sThigh = kilnSeg(uv, hip, activeKnee);
  float thighU = sThigh.y * tThighEnd;
  float rThigh = thick * (mix(1.22, 0.88, thighU) + 0.12 * sin(thighU * 3.14159));
  float dThigh = sThigh.x - rThigh;

  // 2. Shin & calf (knee -> ankle), growing down as openT passes 0.45.
  float tShinEnd = clamp((openT - 0.42) / 0.42, 0.0, 1.0);
  vec2 activeAnkle = mix(knee, ankle, tShinEnd);
  vec2 sShin = kilnSeg(uv, knee, activeAnkle);
  float shinU = sShin.y * tShinEnd;
  float calfSwell = sin(pow(max(shinU, 1e-4), 0.75) * 3.14159) * 0.16;
  float rShin = thick * (mix(0.88, 0.52, shinU) + calfSwell) * smoothstep(0.0, 0.12, tShinEnd);
  float dShin = tShinEnd > 0.005 ? (sShin.x - rShin) : 2.0;

  // 3. Arched fighter foot (ankle -> toe), forming as the glow settles into the foot.
  float tFootEnd = clamp((openT - 0.80) / 0.20, 0.0, 1.0);
  vec2 activeToe = mix(ankle, toe, tFootEnd);
  vec2 sFoot = kilnSeg(uv, ankle, activeToe);
  float footU = sFoot.y * tFootEnd;
  float rFoot = thick * (mix(0.56, 0.42, footU) + 0.14 * sin(footU * 3.14159)) * smoothstep(0.0, 0.18, tFootEnd);
  float dFoot = tFootEnd > 0.005 ? (sFoot.x - rFoot) : 2.0;

  // Smooth unions across knee and ankle joints so the whole leg reads as one fluid martial form.
  float kKnee = thick * 0.52;
  float hKnee = clamp(0.5 + 0.5 * (dShin - dThigh) / max(kKnee, 1e-4), 0.0, 1.0);
  float dUpper = mix(dShin, dThigh, hKnee) - kKnee * hKnee * (1.0 - hKnee);
  float sUpper = mix(0.45 + 0.37 * shinU, 0.45 * thighU, hKnee);

  float kAnkle = thick * 0.36;
  float hAnkle = clamp(0.5 + 0.5 * (dFoot - dUpper) / max(kAnkle, 1e-4), 0.0, 1.0);
  float d = mix(dFoot, dUpper, hAnkle) - kAnkle * hAnkle * (1.0 - hAnkle);
  float s = mix(0.82 + 0.18 * footU, sUpper, hAnkle);

  // Travelling kiln-heat wave sweeping from thigh (0) -> knee (0.45) -> shin (0.7) -> foot (1.0).
  float cyc = max(0.0, floor(p_cycles + 0.5));
  float phase = p_calm > 0.5 ? 0.68 : fract(U * cyc + p_heatShift);
  float wDist = abs(s - phase);
  float wrapDist = min(wDist, 1.0 - wDist);
  float surge = exp(-wrapDist * wrapDist * 11.0);
  // Warmth settles and pools into the foot as each wave reaches the bottom.
  float footSettle = smoothstep(0.62, 1.0, s) * (0.42 + 0.58 * smoothstep(0.35, 0.92, phase));

  // Organic heated kiln-stone striations along the limb (bounded inputs for GPU hash precision).
  float grain = vnoise(uv * 3.8 + vec2(fract(PLAY * 5.7) * 4.0, fract(PLAY * 11.3) * 4.0));
  float kilnBands = 0.5 + 0.5 * sin(s * 16.0 - phase * 6.2831853 + grain * 1.5);

  // Layered three-role kiln shading: c1 outer kilnstone crust/dusk warmth, c0 warm body, c2 incandescent core & wave crest.
  float inner = clamp(-d / max(thick, 0.005), 0.0, 1.0);
  float flatSoft = smoothstep(0.05, 0.25, EDGE);
  float bodyGrad = smoothstep(0.3, 0.78, inner + 0.16 * kilnBands);
  float bodyMix = mix(step(0.42, inner + 0.14 * kilnBands), bodyGrad, flatSoft);
  vec3 baseRgb = mix(c1, c0, bodyMix);

  float hotRaw = clamp((inner * 0.66 + 0.56 * surge + 0.32 * footSettle - 0.38) * (0.68 + 0.42 * p_gain), 0.0, 1.0);
  float hotMix = mix(step(0.5, hotRaw), smoothstep(0.18, 0.86, hotRaw), flatSoft);
  vec3 limbRgb = mix(baseRgb, c2, hotMix);

  float bodyA = fill(d);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloR = thick * (1.15 + 0.55 * p_gain) + 0.04;
  float haloA = EDGE * clamp(0.46 * p_gain, 0.0, 0.82) * halo(max(d, 0.0), haloR) * edgeFade;
  float a = max(bodyA, haloA);

  float inkScale = max(1.0, 0.1 / max(thick, 1e-4));
  vec3 inkedLimb = inked(limbRgb, d * inkScale);
  vec3 haloRgb = mix(c1, mix(c0, c2, 0.45 * surge), clamp(0.28 + 0.52 * surge + 0.2 * footSettle, 0.0, 1.0));
  vec3 outRgb = mix(haloRgb, inkedLimb, clamp(bodyA / max(a, 1e-4), 0.0, 1.0));

  return vec4(outRgb, a);
}`,
});

/**
 * Ground-plane kilnstone hearth beneath the fighter's foot: clean rounded kilnstone slab arcs,
 * straight radial heat fissures, and a warm inner foot-settle pad.
 * c0 is accent (heated stone arcs & glowing floor seams), c1 primary (inner foot-settle pad),
 * c2 secondary (outer kilnstone rim & seam edges).
 */
export const kilnHearth = defineShape({
  name: 'kiln-hearth',
  about:
    'Ground kilnstone hearth with rounded stone-heat slab arcs, straight radial fissures and a settling foot pad.',
  thin: 'width',
  params: {
    radius: 0.76,
    width: 0.1,
    seams: 5,
    gain: 1,
    turn: 1,
    heat: 0.78,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float seams = max(3.0, floor(p_seams + 0.5));
  float cell = 6.2831853 / seams;
  float spin = U * cell * floor(p_turn + 0.5);

  float aRel = ang - spin;
  float sector = floor((aRel + cell * 0.5) / cell);
  float localA = mod(aRel + cell * 0.5, cell) - cell * 0.5;

  // Subtle per-stone variation in radius and arc length (no spiral twist).
  float hSec = hash21(vec2(mod(sector + 16.0, seams), floor(PLAY * 37.0)));
  float arcSpan = cell * (0.31 + 0.05 * hSec);
  float arcR = p_radius * (0.95 + 0.06 * hSec);
  float w = max(p_width * 0.5, 0.85 * PIXEL);

  // Rounded-end outer kilnstone slab arcs (true Euclidean rounded arc SDF).
  float clampedA = clamp(localA, -arcSpan, arcSpan);
  vec2 arcPt = vec2(cos(clampedA), sin(clampedA)) * arcR;
  vec2 pLocal = vec2(cos(localA), sin(localA)) * r;
  float dArc = length(pLocal - arcPt) - w;

  // Warm inner foot-settle collar where the shin glow pools into the ground.
  float padR = p_radius * 0.36;
  float padW = max(w * 0.9, 0.85 * PIXEL);
  float dPad = abs(r - padR) - padW;

  // Straight radial kilnstone heat fissures radiating cleanly from the foot pad to the outer stone ring.
  float seamStart = padR * 0.88;
  float seamEnd = arcR - w * 0.7;
  float seamMid = (seamStart + seamEnd) * 0.5;
  float seamHalfL = max((seamEnd - seamStart) * 0.5, 0.02);
  float tSeam = clamp((r - seamStart) / max(seamEnd - seamStart, 0.05), 0.0, 1.0);
  float seamHalfW = max(w * mix(0.52, 0.2, tSeam), 0.78 * PIXEL);
  vec2 seamQ = vec2(abs(pLocal.x - seamMid) - seamHalfL, abs(pLocal.y) - seamHalfW);
  float dSeam = length(max(seamQ, 0.0)) + min(max(seamQ.x, seamQ.y), 0.0);

  float dAll = min(dArc, min(dPad, dSeam));
  float solidA = fill(dAll);

  // Soft hearth ember glow on glowing themes only; flat themes stay completely crisp and opaque.
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float poolA = EDGE * 0.25 * p_heat * p_gain * fill(r - p_radius * 0.92) * (1.0 - smoothstep(0.0, p_radius, r) * 0.55);
  float bloomA = EDGE * clamp(0.46 * p_gain, 0.0, 0.82) * halo(max(dAll, 0.0), w * 2.0 + 0.05) * edgeFade;
  float a = max(solidA, max(poolA, bloomA));

  // Three-role colouring: c0 accent (bright inner arcs & fissures), c1 primary (foot-settle pad), c2 secondary (kilnstone outer slabs & dusk glow).
  float isArc = step(dArc, min(dPad, dSeam) + 0.005);
  float isPad = step(dPad, min(dArc, dSeam) + 0.005);
  float outerEdge = smoothstep(arcR - w * 0.45, arcR + w * 0.65, r);

  vec3 arcRgb = mix(c0, c2, clamp(0.32 + 0.58 * outerEdge, 0.0, 1.0));
  vec3 seamRgb = mix(c1, c0, smoothstep(0.12, 0.88, tSeam));
  vec3 padRgb = mix(c1, c0, 0.42 * p_heat);

  vec3 rgb = mix(seamRgb, arcRgb, isArc);
  rgb = mix(rgb, padRgb, isPad);

  float inkScale = max(1.0, 0.085 / max(w, 1e-4));
  vec3 inkedRgb = inked(rgb, dAll * inkScale);
  vec3 glowRgb = mix(c2, c0, 0.48);
  vec3 outRgb = mix(glowRgb, inkedRgb, clamp(solidA / max(a, 1e-4), 0.0, 1.0));

  return vec4(outRgb, a);
}`,
});
