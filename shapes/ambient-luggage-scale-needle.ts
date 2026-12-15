// Custom shapes for ambient.luggage-scale-needle: a round vintage hanging luggage check-in scale dial with
// top bail ring, sturdy bottom J-hook, bold graduated weight divisions and overweight warning sector; a tapered
// brass indicator needle with counterweight tail and pivot jewel; and a target reading lock-on index marker.
// Every shader uses only c0/c1/c2 for colour, keeps generous quad margins against clipping, and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

export const luggageDialFace = defineShape({
  name: 'luggage-dial-face',
  about:
    'A round hanging check-in luggage scale housing with top bail loop, bottom J-hook, recessed dial face, ' +
    'crisp graduated radial weight divisions, overweight arc sector and warm dial backlight.',
  params: {
    /** Outer dial bezel radius in UV units (kept <= 0.60 so top bail & bottom hook stay well inside the quad). */
    radius: 0.57,
    /** Number of radial graduation tick marks around the 270-degree weighing arc. */
    ticks: 12.0,
    /** Warm dial backlight glow strength (0.2..1.8). */
    glow: 1.0,
    /** Current needle angle in radians for subtle backlight tracking. */
    needle: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float R = p_radius;

  // Main round scale casing, recessed face well, and raised outer brass bezel.
  float dCase = r - R;
  float dFace = r - R * 0.84;
  float dBezel = abs(r - R * 0.92) - R * 0.08;
  float dInnerTrack = abs(r - R * 0.52) - R * 0.022;

  // Top hanging bail loop and sturdy bottom hook stem + J-hook so the silhouette reads as a hanging luggage scale.
  vec2 bailP = uv - vec2(0.0, R * 1.15);
  float dBail = abs(length(bailP) - R * 0.19) - R * 0.062;
  vec2 stemP = uv - vec2(0.0, -R * 1.07);
  float dStem = max(abs(stemP.x) - R * 0.09, abs(stemP.y) - R * 0.13);
  vec2 hookP = uv - vec2(0.0, -R * 1.24);
  float dHookRing = abs(length(hookP) - R * 0.12) - R * 0.048;
  // Smoothly open the upper-right quadrant of the ring to form a clean continuous J-hook SDF.
  float dGapBox = max(R * 0.02 - hookP.x, -R * 0.01 - hookP.y);
  float dHook = max(dHookRing, -dGapBox);
  float dBody = min(min(dCase, dBail), min(dStem, dHook));

  // Graduated weighing arc spanning 270 degrees clockwise: zero at lower-left (225 deg) through top to lower-right (-45 deg).
  float ang = atan(uv.y, uv.x);
  float shifted = mod(3.9269908 - ang + 6.2831853, 6.2831853);
  float inArc = step(shifted, 4.712389);
  float cw = clamp(shifted / 4.712389, 0.0, 1.0);

  // Bold overweight warning sector along the upper-right third of the dial (cw in 0.65..1.0).
  float dWarnBand = max(abs(r - R * 0.72) - R * 0.085, (0.65 - cw) * R * 2.5);
  float warnMask = inArc * step(0.65, cw);

  // Crisp, bold radial weight graduation ticks around the 270-degree weighing arc (analytic, zero loops).
  float nTicks = clamp(floor(p_ticks + 0.5), 6.0, 20.0);
  float tickStep = 4.712389 / nTicks;
  float tickIdx = floor(shifted / tickStep + 0.5);
  float tickAng = tickIdx * tickStep;
  float dAng = abs(shifted - tickAng) * r;
  float isMajor = step(0.5, 1.0 - mod(tickIdx, 2.0));
  float tickInner = R * (isMajor > 0.5 ? 0.52 : 0.62);
  float tickOuter = R * 0.80;
  float tickHalfW = R * (isMajor > 0.5 ? 0.036 : 0.020);
  float dTick = max(dAng - tickHalfW, max(tickInner - r, r - tickOuter));
  float tickMask = inArc * step(tickIdx, nTicks + 0.1);

  // Warm dial backlight concentrated softly near the needle sweep angle.
  vec2 nDir = vec2(cos(p_needle), sin(p_needle));
  float nearNeedle = 0.5 + 0.5 * dot(normalize(uv + vec2(1e-4)), nDir);
  float dialLamp = (0.30 + 0.70 * nearNeedle) * clamp(p_glow, 0.2, 1.8) * (1.0 - smoothstep(0.0, R * 0.84, r));

  float bodyA = fillw(dBody, 0.20);
  float faceA = fillw(dFace, 0.16);
  float bezelA = fillw(dBezel, 0.16);
  float trackA = fillw(dInnerTrack, 0.10) * inArc;
  float tickA = fillw(dTick, 0.08) * tickMask;
  float warnA = fillw(dWarnBand, 0.12) * warnMask;

  float edgeGuard = (1.0 - smoothstep(0.80, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.97, abs(uv.y)));
  float haloA = EDGE * (0.30 + 0.36 * clamp(p_glow, 0.2, 1.8)) * halo(max(dCase, 0.0), 0.14) * edgeGuard;
  float a = max(bodyA, haloA);

  // Three-role dial palette with crisp contrast in every theme:
  // c1 = deep recessed dial face well, c0 = brass bezel, bail, hook & graduation ticks, c2 = overweight band, major tick accents & dial lamp.
  vec3 faceBase = c1 * (0.76 + 0.24 * (1.0 - smoothstep(0.0, R * 0.82, r)));
  vec3 col = mix(c0, faceBase, clamp(faceA * 0.94, 0.0, 1.0));
  col = mix(col, c2, clamp(faceA * dialLamp * 0.32, 0.0, 0.45));
  col = mix(col, c2, clamp(warnA * 0.92, 0.0, 1.0));
  col = mix(col, mix(c0, c2, 0.35), clamp(trackA * 0.82, 0.0, 1.0));
  col = mix(col, mix(c0, c2, isMajor * 0.42), clamp(tickA * 0.98, 0.0, 1.0));
  col = mix(col, c0, clamp(bezelA * 0.95, 0.0, 1.0));
  vec3 finalRgb = mix(c2, inked(col, dBody), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const scaleBrassPointer = defineShape({
  name: 'scale-brass-pointer',
  about:
    'A tapered brass luggage-scale indicator needle pointing along +x, with a circular counterweight tail and central pivot jewel.',
  params: {
    /** Pointer tip length in UV units (kept <= 0.72 so tip and halo stay well inside the quad). */
    length: 0.70,
    /** Half-width of the pointer blade base in UV units. */
    thick: 0.088,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Sleek tapered pointer lance from x = -0.10 to +p_length.
  float t = clamp((uv.x + 0.10) / max(p_length + 0.10, 0.2), 0.0, 1.0);
  float bladeW = p_thick * (1.0 - 0.86 * pow(t, 0.9));
  float dBlade = max(abs(uv.y) - bladeW, max(-0.10 - uv.x, uv.x - p_length));

  // Counterweight stem and open brass tail ring behind the pivot (-x).
  float dTailStem = max(abs(uv.y) - p_thick * 0.38, max(-0.24 - uv.x, uv.x + 0.06));
  float dTailRing = abs(length(uv - vec2(-0.30, 0.0)) - 0.095) - 0.034;

  // Central pivot boss and gleaming ruby/core jewel cap.
  float dPivot = length(uv) - p_thick * 1.48;
  float dJewel = length(uv) - p_thick * 0.74;

  float dNeedle = min(min(dBlade, dPivot), min(dTailStem, dTailRing));

  float needleA = fillw(dNeedle, 0.18);
  float jewelA = fillw(dJewel, 0.14);
  float tailA = fillw(dTailRing, 0.14);
  float edgeGuard = 1.0 - smoothstep(0.78, 0.96, length(uv));
  float haloA = EDGE * 0.56 * halo(max(dNeedle, 0.0), 0.12) * edgeGuard;
  float a = max(needleA, haloA);

  float spineHot = 1.0 - smoothstep(0.0, max(bladeW * 0.75, 0.02), abs(uv.y));
  vec3 col = mix(c1, c0, clamp(0.18 + 0.55 * spineHot, 0.0, 1.0));
  col = mix(col, c2, clamp(tailA * 0.82 + smoothstep(0.66, 1.0, t) * 0.65, 0.0, 1.0));
  col = mix(col, c0, clamp(jewelA * 0.95, 0.0, 1.0));
  vec3 finalRgb = mix(c1, inked(col, dNeedle), clamp(needleA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const dialTargetNotch = defineShape({
  name: 'dial-target-notch',
  about:
    'A glowing triangular index notch and lock-on ring on the dial rim marking the bag weight reading.',
  params: {
    /** Index marker size in UV units (kept <= 0.44 so burst stays cleanly inside the quad). */
    size: 0.36,
    /** Expanding lock-on flash ring radius in UV units. */
    ring: 0.45,
    /** Ring half-width in UV units; 0 hides cleanly on flat themes. */
    ringW: 0.055,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Crisp diamond-chevron target index bead at centre.
  vec2 q = abs(uv);
  float dBead = (q.x + q.y * 1.15) - p_size;
  float dRing = abs(length(uv) - p_ring) - p_ringW;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float ringVis = step(0.55 * px, p_ringW);

  float beadA = fillw(dBead, 0.20);
  float ringA = fillw(dRing, 0.18) * ringVis;
  float edgeGuard = 1.0 - smoothstep(0.76, 0.95, length(uv));
  float haloA = EDGE * 0.75 * halo(max(dBead, 0.0), 0.28) * edgeGuard;

  float solidA = max(beadA, ringA);
  float a = max(solidA, haloA);
  vec3 beadCol = mix(c1, c0, clamp(1.0 - (q.x + q.y) / max(p_size, 0.02), 0.0, 1.0));
  vec3 rgb = mix(c2, inked(beadCol, dBead), clamp(beadA / max(a, 1e-4), 0.0, 1.0));
  rgb = mix(rgb, mix(c1, c0, 0.6), clamp(ringA * (1.0 - beadA * 0.6), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
