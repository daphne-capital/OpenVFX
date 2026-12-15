// Shapes for tech.clamp-meter-jaws-close: two symmetrical hinged clamp-meter jaws swinging shut around a wire,
// and the warm glowing pivot-pin light bead + mating-seam lock flare.
import { defineShape } from '../core/define.ts';

/**
 * Two hinged, curved clamp-meter jaws pivoting around a lower hinge pin.
 * When p_angle > 0 they open symmetrically outward into a wide mechanical V; at p_angle = 0 they lock into a
 * closed oval clamp ring with a crisp top mating seam. Painted with c0 (primary) insulated outer housing,
 * c2 (secondary) inner ferrite lamination core & lower hinge collar, and c1 (core) metallic edge bevel.
 */
export const clampJaws = defineShape({
  name: 'clamp-jaws',
  about:
    'Symmetrical hinged clamp-meter jaws swinging from an open V to a closed ring around a wire: c0 outer casing, c1 metallic bevel, c2 inner ferrite core.',
  params: {
    /** Opening half-angle of each jaw in radians (0 = locked shut, ~0.55 = wide V). */
    angle: 0.45,
    /** Thickness multiplier of the curved jaw arms (0.55..1.65). */
    thick: 1.0,
    /** Overall scale 0..1 for crisp solid open/close transitions. */
    scale: 1.0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp on edges rather than muddying the casing. */
    onLight: 0,
  },
  glsl: `float sdJawHalf(vec2 p, float side, float thick, out float coreBand) {
  // Aperture centre sits above the pivot so the two closed halves form a classic clamp-meter ring.
  vec2 c = vec2(0.0, 0.14);
  vec2 q = p - c;
  // Mirror into +x half-space for one jaw arm.
  float sx = q.x * side;
  float sy = q.y;

  // Slightly taller teardrop-oval ring (tapered gently near the top mating nose).
  vec2 oq = vec2(sx, sy * 0.86);
  float r = length(oq);
  float midR = 0.45;
  // Taper the insulated outer wall slightly toward the top mating tip like real clamp-meter jaws.
  float topTaper = 1.0 - 0.18 * clamp((sy - 0.15) / 0.45, 0.0, 1.0);
  float halfW = 0.11 * clamp(thick, 0.55, 1.65) * topTaper;

  // Curved jaw arm lives strictly on the +sx side (sx >= 0.01) from the lower hinge up to the vertical mating face.
  float dArc = abs(r - midR) - halfW;
  float dSide = 0.01 - sx;
  float dBottom = -0.45 - sy;
  float dJaw = max(dArc, max(dSide, dBottom));

  // Sturdy insulated shoulder lugs flanking the hinge collar.
  vec2 gripP = vec2(sx - 0.15, sy + 0.50);
  float dGrip = length(max(abs(gripP) - vec2(0.11 * thick, 0.095), vec2(0.0))) - 0.04;
  float dAll = min(dJaw, dGrip);

  // Inner laminated ferrite core occupies the inner 45% of the curved jaw face.
  coreBand = smoothstep(midR + halfW * 0.18, midR - halfW * 0.52, r) * step(-0.36, sy);
  return dAll;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  vec2 pivot = vec2(0.0, -0.44);
  float ang = clamp(p_angle, 0.0, 0.85);
  // GLSL mat2(c, -s, s, c) is column-major (CW by +a): rotating sample p by +ang moves the left jaw CCW (outward left),
  // and rotating sample p by -ang moves the right jaw CW (outward right) -> clean mechanical V opening!
  vec2 pL = rot2(ang) * (p - pivot) + pivot;
  vec2 pR = rot2(-ang) * (p - pivot) + pivot;

  float coreL = 0.0;
  float coreR = 0.0;
  float dL = sdJawHalf(pL, -1.0, p_thick, coreL);
  float dR = sdJawHalf(pR, 1.0, p_thick, coreR);

  float dJaws = min(dL, dR);
  float isFerrite = dL < dR ? coreL : coreR;

  // Mechanical hinge collar cylinder uniting the two jaw halves at the pivot pin.
  float dCollar = length(p - pivot) - (0.155 * (0.82 + 0.18 * p_thick));
  float d = min(dJaws, dCollar);
  float inCollar = step(dCollar, dJaws);

  float bevel = smoothstep(-0.045, -0.005, d) * (1.0 - smoothstep(-0.005, 0.015, d));

  if (p_solid > 0.5) {
    float cov = fillw(d, 0.30);
    if (cov < 0.002) return vec4(0.0);
    vec3 col = mix(c0, c2, clamp(step(0.42, isFerrite) * 0.88 + inCollar * 0.72, 0.0, 1.0));
    col = mix(col, c1, bevel * 0.45);
    return vec4(inked(col, d), cov);
  }

  float bodyCov = fillw(d, 0.24);
  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));
  float aura = EDGE * 0.36 * halo(max(d, 0.0), 0.13) * quadGuard;
  float alpha = clamp(max(bodyCov * 0.94, aura), 0.0, 1.0);

  vec3 casing = mix(c0, c2, clamp(isFerrite * 0.88 + inCollar * 0.75, 0.0, 1.0));
  float hiAmt = mix(0.68, 0.28, step(0.5, p_onLight));
  casing = mix(casing, c1, clamp(bevel * hiAmt, 0.0, 1.0));
  vec3 col = mix(mix(c0, c2, 0.4), casing, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * The warm glowing bead of light running along the pivot pin and the bright mating-seam lock flash where the two
 * clamp jaw tips meet. Painted in c0 (accent), c1 (core), c2 (secondary).
 */
export const pivotBead = defineShape({
  name: 'pivot-bead',
  about:
    'A warm glowing bead of light travelling around the clamp pivot pin plus a crisp mating-seam flare at the top jaw tips.',
  params: {
    /** Strength and radius multiplier of the pivot pin glow & travelling bead (0..2). */
    pinGlow: 1.0,
    /** Travelling bead angle along the pivot pin ring, in radians. */
    beadAngle: 0.0,
    /** Intensity of the top mating-seam flash as the jaws snap together (0..1.5). */
    seamFlash: 0.0,
    /** Overall scale 0..1.1. */
    scale: 1.0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.2);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float g = clamp(p_pinGlow, 0.0, 2.0);
  vec2 pivot = vec2(0.0, -0.44);
  vec2 dp = p - pivot;
  float rPin = length(dp);

  // Pivot pin ring + bright travelling light bead gliding around the pin rim as the halves meet.
  float pinR = 0.115 * (0.78 + 0.22 * g);
  float pinW = max(0.034 * (0.72 + 0.28 * g), 0.78 * PIXEL);
  float dPinRing = abs(rPin - pinR) - pinW;
  vec2 beadPos = pivot + vec2(cos(p_beadAngle), sin(p_beadAngle)) * pinR;
  float beadR = max(0.068 * (0.68 + 0.32 * g), 0.9 * PIXEL);
  float dBead = length(p - beadPos) - beadR;
  float dPinCore = rPin - pinR * 0.48;

  // Top mating seam flash + crisp cross-flare where the jaw tips lock at [0, 0.66].
  float sf = clamp(p_seamFlash, 0.0, 1.5);
  vec2 seamPos = vec2(0.0, 0.66);
  vec2 sp = p - seamPos;
  float seamH = 0.18 * sf;
  float seamW = max(0.036 * sf, 0.72 * PIXEL);
  float dSeamV = max(abs(sp.x) - seamW, abs(sp.y) - seamH);
  float dSeamH = max(abs(sp.y) - seamW * 0.85, abs(sp.x) - seamH * 1.5);
  float dSeam = sf > 0.02 ? min(dSeamV, dSeamH) : 10.0;

  // Central sensor wire cross-section dot glowing inside the aperture [0, 0.14].
  vec2 wirePos = vec2(0.0, 0.14);
  float wireR = max(0.068 * (0.6 + 0.4 * sf) * (0.75 + 0.25 * g), 0.8 * PIXEL);
  float dWire = length(p - wirePos) - wireR;

  float dPinAll = min(min(dPinRing, dBead), dPinCore);
  float dAll = min(min(dPinAll, dSeam), dWire);

  if (p_solid > 0.5) {
    float cov = fillw(dAll, 0.22);
    if (cov < 0.002) return vec4(0.0);
    float inBead = fillw(min(dBead, dSeam), 0.18);
    float inPin = fillw(dPinRing, 0.2);
    vec3 col = mix(c0, c2, inPin * 0.28);
    col = mix(col, c1, inBead * 0.68);
    float inkD = dAll * max(1.0, 0.10 / max(pinW, 0.01));
    return vec4(inked(col, inkD), cov);
  }

  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));
  float pinCov = max(fillw(dPinAll, 0.18), EDGE * 0.8 * halo(max(dPinAll, 0.0), 0.15 * (0.7 + 0.3 * g)));
  float beadCov = max(fillw(dBead, 0.16), EDGE * 0.88 * halo(max(dBead, 0.0), 0.18 * (0.7 + 0.3 * g)));
  float seamCov = sf > 0.02 ? max(fillw(dSeam, 0.16), EDGE * 0.9 * halo(max(dSeam, 0.0), 0.22 * sf)) : 0.0;
  float wireCov = max(fillw(dWire, 0.18), EDGE * 0.72 * halo(max(dWire, 0.0), 0.16));

  float alpha = clamp(max(max(pinCov * 0.94, beadCov), max(seamCov, wireCov * 0.88)) * quadGuard, 0.0, 1.0);
  vec3 col = mix(c0, c2, clamp(pinCov * 0.26 * (1.0 - beadCov), 0.0, 0.35));
  float coreW = mix(clamp(beadCov * 0.7 + seamCov * 0.76 + wireCov * 0.45, 0.0, 1.0), clamp(beadCov * 0.3 + seamCov * 0.35, 0.0, 0.38), step(0.5, p_onLight));
  col = mix(col, c1, coreW);
  return vec4(col, alpha);
}`,
});
