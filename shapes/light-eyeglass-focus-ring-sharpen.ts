// Shapes for light.eyeglass-focus-ring-sharpen:
// 1. eyeglassStreet: blurred-to-sharp street shop signs, mullioned window frames and streetlight bokeh inside a blinking round lens.
// 2. eyeglassLens: curved optical glass tint wash, peripheral meniscus sheen and gliding specular highlight.
// 3. eyeglassFrame: classic round spectacle rim with temple hinge lug, nose-bridge arch and sweeping iris rim glint.
// 4. focusReticle: converging optical focus ring with segmented arc brackets and crisp corner ticks that draw inward and lock.
import { defineShape } from '../core/define.ts';

const SHARED = `
vec4 egOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float egBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float egRoundBox(vec2 p, vec2 b, float r) {
  float rr = min(r, min(b.x, b.y));
  vec2 q = abs(p) - max(b - rr, 0.0);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
}
float egAperture(vec2 q, float blink) {
  float dCircle = length(q) - 0.96;
  float openY = mix(1.08, 0.03, clamp(blink, 0.0, 1.0));
  float curve = 0.25 * q.x * q.x * clamp(blink * 1.4, 0.0, 1.0);
  float dLid = abs(q.y) - max(0.0, openY - curve);
  return max(dCircle, dLid);
}
`;

export const eyeglassStreet = defineShape({
  name: 'eyeglass-street',
  about:
    'A street canyon of stepped shopfronts, hanging signs, mullioned window frames and streetlights seen inside a round lens: ' +
    'c0 building facades and mullions, c1 lit windows and shop signs, c2 crisp window frames, sign lettering and lantern stars. ' +
    'Animate blur down to 0 so swollen swimming bokeh draws inward and hardens into razor-sharp edges.',
  params: {
    radius: 0.72,
    /** Defocus blur amount: 0 is razor sharp, 1..2 is wide swimming bokeh. */
    blur: 1,
    /** Blink closure 0..1: 0 open round lens, 1 eyelids pinched shut. */
    blink: 0,
    /** Number of street signs and window assemblies visible inside the lens (2..6). */
    signs: 4,
    /** Liquid optical swim amplitude (0 for reduced motion). */
    swim: 1,
    /** 1 for flat themes (opaque shapes that bloat and snap sharp without hazy alpha). */
    solid: 0,
    /** Overall aperture reveal 0..1, shrinks cleanly to 0 on exit. */
    reveal: 1,
  },
  glsl: `${SHARED}
float egFeat(float d, float R, float blurAmt, float S) {
  float b01 = clamp(blurAmt * 0.6, 0.0, 1.0);
  float bloat = (0.055 + 0.025 * S) * b01;
  float dd = d - bloat;
  if (S > 0.5) {
    return fillw(dd * R, 0.12);
  }
  float sharp = fillw(dd * R, 0.14);
  float softW = max(0.016, 0.21 * clamp(blurAmt, 0.0, 2.0));
  float fuzzy = 1.0 - smoothstep(-softW * 0.45, softW, dd);
  return mix(sharp, fuzzy, smoothstep(0.02, 0.28, b01));
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius * clamp(p_reveal, 0.0, 1.0), 1e-4);
  if (p_reveal <= 0.01) return vec4(c0, 0.0);
  vec2 q = uv / R;
  float dAp = egAperture(q, p_blink);
  float ap = S > 0.5 ? fillw(dAp * R, 0.14) : fillw(dAp * R, 0.22);
  if (ap <= 0.001) return vec4(c0, 0.0);

  float b = max(0.0, p_blur);
  float b01 = clamp(b * 0.6, 0.0, 1.0);
  // Detail crispness snaps in strongly as blur clears below 0.45.
  float crisp = 1.0 - smoothstep(0.02, 0.36, b01);

  // Shapes start magnified outward and swimming behind the glass, then draw inward cleanly into sharp focus.
  vec2 p = q * mix(1.0, 0.68, b01);
  float sw = p_swim * b01;
  p += sw * 0.095 * vec2(sin(q.y * 4.2 + T * 5.2 + PLAY * 6.2831), cos(q.x * 4.2 - T * 4.5 + PLAY * 6.2831));
  p += sw * 0.05 * q * dot(q, q);

  float roundR = 0.008 + 0.16 * b01;
  float lineMin = max(0.016, 0.8 * PIXEL / R);
  vec4 col = vec4(c0, 0.0);

  // ---- Stepped shopfront buildings flanking an open central street sky (negative space makes the silhouette read!).
  float dLeftBldg = egRoundBox(p - vec2(-0.62, -0.34), vec2(0.38, 0.60), roundR);
  float dRightBldg = egRoundBox(p - vec2(0.62, -0.26), vec2(0.38, 0.68), roundR);
  // Lower distant arcade roofline & street curb across the bottom.
  float dCurb = egRoundBox(p - vec2(0.0, -0.78), vec2(1.05, 0.26), roundR * 0.5);
  float dFacades = min(min(dLeftBldg, dRightBldg), dCurb);
  float facA = egFeat(dFacades, R, b, S) * mix(0.84, 1.0, S);
  col = egOver(vec4(c0, facA), col);

  // Crisp roofline & street curb edge highlights in c2 (core) once edges harden.
  float dCurbLine = abs(p.y + 0.52) - lineMin * 0.9;
  float dLeftRoof = max(abs(p.y - 0.26) - lineMin * 0.9, abs(p.x + 0.62) - 0.38);
  float dRightRoof = max(abs(p.y - 0.42) - lineMin * 0.9, abs(p.x - 0.62) - 0.38);
  float dArchLines = min(dCurbLine, min(dLeftRoof, dRightRoof));
  col = egOver(vec4(c2, fillw(dArchLines * R, 0.12) * crisp * mix(0.75, 1.0, S)), col);

  // ---- Assembly 1 (always): Left shopfront four-pane window frame.
  vec2 lwP = p - vec2(-0.52, -0.22);
  float dLWin = egRoundBox(lwP, vec2(0.18, 0.22), roundR * 0.9);
  col = egOver(vec4(c1, egFeat(dLWin, R, b, S) * mix(0.92, 1.0, S)), col);
  float dLBorder = abs(egBox(lwP, vec2(0.18, 0.22))) - lineMin;
  col = egOver(vec4(c2, fillw(dLBorder * R, 0.12) * crisp), col);
  float dLMull = max(dLWin + 0.012, min(abs(lwP.x), abs(lwP.y)) - lineMin);
  col = egOver(vec4(c0, fillw(dLMull * R, 0.12) * crisp), col);

  // ---- Assembly 2 (always): Right hanging shop signboard protruding into the open street sky.
  vec2 rsP = p - vec2(0.14, 0.22);
  // Thin iron bracket connecting sign to right building wall (visible once sharp).
  float dRBracket = egBox(p - vec2(0.28, 0.29), vec2(0.10, lineMin * 0.8));
  col = egOver(vec4(c2, fillw(dRBracket * R, 0.12) * crisp), col);
  float dRSign = egRoundBox(rsP, vec2(0.22, 0.115), roundR);
  col = egOver(vec4(c1, egFeat(dRSign, R, b, S) * mix(0.94, 1.0, S)), col);
  float dRInner = egRoundBox(rsP, vec2(0.175, 0.072), roundR * 0.45);
  col = egOver(vec4(c0, fillw(dRInner * R, 0.12) * crisp), col);
  float dRText = min(
    egBox(rsP - vec2(-0.015, 0.025), vec2(0.115, lineMin * 0.9)),
    egBox(rsP - vec2(-0.035, -0.025), vec2(0.08, lineMin * 0.9))
  );
  col = egOver(vec4(c2, fillw(dRText * R, 0.12) * crisp), col);

  // ---- Assembly 3 (signs >= 3): Right shopfront twin-pane display window.
  if (p_signs >= 2.5) {
    vec2 rwP = p - vec2(0.52, -0.22);
    float dRWin = egRoundBox(rwP, vec2(0.18, 0.20), roundR * 0.9);
    col = egOver(vec4(c1, egFeat(dRWin, R, b, S) * mix(0.92, 1.0, S)), col);
    float dRWBord = abs(egBox(rwP, vec2(0.18, 0.20))) - lineMin;
    col = egOver(vec4(c2, fillw(dRWBord * R, 0.12) * crisp), col);
    float dRWMull = max(dRWin + 0.012, min(abs(rwP.x), abs(rwP.y + 0.03)) - lineMin);
    col = egOver(vec4(c0, fillw(dRWMull * R, 0.12) * crisp), col);
  }

  // ---- Assembly 4 (signs >= 4): Left hanging signboard extending into the street sky.
  if (p_signs >= 3.5) {
    vec2 lsP = p - vec2(-0.24, 0.04);
    float dLBracket = egBox(p - vec2(-0.34, 0.10), vec2(0.09, lineMin * 0.8));
    col = egOver(vec4(c2, fillw(dLBracket * R, 0.12) * crisp), col);
    float dLSign = egRoundBox(lsP, vec2(0.18, 0.095), roundR);
    col = egOver(vec4(c1, egFeat(dLSign, R, b, S) * mix(0.92, 1.0, S)), col);
    float dLSIn = egRoundBox(lsP, vec2(0.138, 0.058), roundR * 0.45);
    col = egOver(vec4(c0, fillw(dLSIn * R, 0.12) * crisp), col);
    float dDia = (abs(lsP.x + 0.055) + abs(lsP.y)) * 0.7071 - 0.032;
    float dBar = egBox(lsP - vec2(0.045, 0.0), vec2(0.055, lineMin * 0.9));
    col = egOver(vec4(c2, fillw(min(dDia, dBar) * R, 0.12) * crisp), col);
  }

  // ---- Assembly 5 (signs >= 5): Distant center-street illuminated shop tower sign.
  if (p_signs >= 4.5) {
    vec2 csP = p - vec2(-0.04, -0.34);
    float dCSign = egRoundBox(csP, vec2(0.11, 0.15), roundR * 0.8);
    col = egOver(vec4(c1, egFeat(dCSign, R, b, S) * mix(0.9, 1.0, S)), col);
    float dCSBord = abs(egBox(csP, vec2(0.11, 0.15))) - lineMin;
    col = egOver(vec4(c2, fillw(dCSBord * R, 0.12) * crisp), col);
    float dCSMull = max(dCSign + 0.012, abs(csP.y - 0.02) - lineMin);
    col = egOver(vec4(c0, fillw(dCSMull * R, 0.12) * crisp), col);
  }

  // ---- Assembly 6 (signs >= 6): Upper right attic window glowing above the shop sign.
  if (p_signs >= 5.5) {
    vec2 uwP = p - vec2(0.56, 0.18);
    float dUWin = egRoundBox(uwP, vec2(0.11, 0.12), roundR * 0.8);
    col = egOver(vec4(c1, egFeat(dUWin, R, b, S) * mix(0.9, 1.0, S)), col);
    float dUWBord = abs(egBox(uwP, vec2(0.11, 0.12))) - lineMin;
    col = egOver(vec4(c2, fillw(dUWBord * R, 0.12) * crisp), col);
    float dUWMull = max(dUWin + 0.012, abs(uwP.x) - lineMin);
    col = egOver(vec4(c0, fillw(dUWMull * R, 0.12) * crisp), col);
  }

  // ---- Distant streetlight bokeh discs in the open sky that draw inward into pinpoint lanterns with crisp star flares.
  float bokR = mix(0.042, 0.21, b01);
  vec2 lp1 = vec2(-0.22, 0.56);
  vec2 lp2 = vec2(0.18, 0.62);
  vec2 lp3 = vec2(-0.02, 0.34);
  float dLamps = min(length(p - lp1), min(length(p - lp2), length(p - lp3))) - bokR;
  float lampA = egFeat(dLamps, R, b, S) * mix(0.78, 1.0, S);
  col = egOver(vec4(c1, lampA), col);

  float coreR = mix(0.032, 0.095, b01);
  float dLCores = min(length(p - lp1), min(length(p - lp2), length(p - lp3))) - coreR;
  col = egOver(vec4(c2, egFeat(dLCores, R, b * 0.7, S)), col);

  // Tiny 4-point optical star cross on the brightest streetlamp once sharp.
  vec2 stP = p - lp1;
  float dStar = min(egBox(stP, vec2(0.09, lineMin * 0.7)), egBox(stP, vec2(lineMin * 0.7, 0.09)));
  col = egOver(vec4(c2, fillw(dStar * R, 0.12) * crisp * mix(0.85, 1.0, S)), col);

  return vec4(col.rgb, col.a * ap);
}`,
});

export const eyeglassLens = defineShape({
  name: 'eyeglass-lens',
  about:
    'Tinted round spectacle glass with concave tint wash, peripheral curved meniscus band and sweeping specular highlight: ' +
    'c0 lens tint, c1 crisp specular catchlight, c2 inner bevel depth.',
  params: {
    radius: 0.72,
    /** Strength of the optical lens tint wash and curved meniscus band (0.15..1.4). */
    tint: 0.65,
    /** Blink closure 0..1 matching eyeglassStreet. */
    blink: 0,
    /** Sweeping specular sheen phase 0..1 that glides across the glass on focus lock. */
    sweep: 0.2,
    /** Visibility of the gliding sweep 0..1 (peaks at lock, clears so the center stays crisp). */
    sweepVis: 0,
    /** Focus-lock crispness boost 0..1. */
    sharp: 0,
    /** 1 for flat themes (opaque curved meniscus & catchlight, zero hazy alpha). */
    solid: 0,
    /** Overall reveal 0..1. */
    reveal: 1,
  },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius * clamp(p_reveal, 0.0, 1.0), 1e-4);
  if (p_reveal <= 0.01) return vec4(c0, 0.0);
  vec2 q = uv / R;
  float len = length(q);
  float dAp = egAperture(q, p_blink);
  float ap = fillw(dAp * R, 0.18);
  if (ap <= 0.001) return vec4(c0, 0.0);

  float t = clamp(p_tint, 0.0, 1.6);
  vec4 col = vec4(c0, 0.0);

  // Soft themes: clear centre with concave Fresnel-tinted glass rising toward the circular rim.
  // Flat themes: crisp opaque curved meniscus tint band hugging the lower-right glass rim (never occludes center signs!).
  if (S < 0.5) {
    float rimGrad = smoothstep(0.22, 0.98, len);
    float washA = clamp(t * (0.10 + 0.44 * rimGrad * rimGrad), 0.0, 0.78);
    vec3 washC = mix(c0, c2, 0.45 * rimGrad);
    col = egOver(vec4(washC, washA), col);
  } else {
    float cresW = mix(0.06, 0.24, clamp(t / 1.4, 0.0, 1.0));
    float dCres = max(len - 0.94, -(length(q - vec2(-cresW * 0.7, cresW * 0.7)) - 0.91));
    col = egOver(vec4(c0, fillw(dCres * R, 0.12)), col);
    // Crisp inner glass rim bevel in c2 on the upper-left curve.
    float dBevel = abs(len - 0.89) - max(0.018 + 0.018 * t, 0.8 * PIXEL / R);
    float bMask = step(0.2, dot(normalize(q + vec2(1e-4)), vec2(-0.65, 0.76)));
    col = egOver(vec4(c2, fillw(dBevel * R, 0.12) * bMask), col);
  }

  // Transient diagonal glass sheen sweep that passes cleanly across the lens at focus lock.
  float sv = clamp(p_sweepVis, 0.0, 1.0);
  if (sv > 0.02) {
    vec2 rq = rot2(-0.65) * q;
    float swPos = mix(-1.05, 1.05, clamp(p_sweep, 0.0, 1.0));
    float w1 = (0.028 + 0.016 * t) * (S > 0.5 ? sv : 1.0);
    float dSlash = max(abs(rq.x - swPos) - max(w1, 0.75 * PIXEL / R), len - 0.90);
    float slashA = S > 0.5
      ? fillw(dSlash * R, 0.12) * step(0.22, sv)
      : max(fillw(dSlash * R, 0.2), EDGE * 0.45 * halo(max(dSlash, 0.0), 0.09)) * sv * 0.7;
    col = egOver(vec4(c1, clamp(slashA, 0.0, 1.0)), col);
  }

  // Upper-left crisp curved spectacle catchlight arc (stays clear of central street signs).
  float ang = atan(q.y, q.x);
  float arcA = abs(ang - 2.32);
  float dCatchArc = max(abs(len - 0.79) - max(0.026, 0.85 * PIXEL / R), (arcA - 0.42) * 0.79);
  float catchA = S > 0.5
    ? fillw(dCatchArc * R, 0.12)
    : max(fillw(dCatchArc * R, 0.18), EDGE * 0.5 * halo(max(dCatchArc, 0.0), 0.08)) * (0.55 + 0.4 * p_sharp);
  col = egOver(vec4(c1, clamp(catchA, 0.0, 1.0)), col);

  // Small companion catchlight dot beside the arc.
  float dDot = length(q - vec2(-0.34, 0.71)) - max(0.032, 0.9 * PIXEL / R);
  float dotA = S > 0.5 ? fillw(dDot * R, 0.12) : fillw(dDot * R, 0.18) * (0.6 + 0.35 * p_sharp);
  col = egOver(vec4(c1, clamp(dotA, 0.0, 1.0)), col);

  return vec4(col.rgb, col.a * ap);
}`,
});

export const eyeglassFrame = defineShape({
  name: 'eyeglass-frame',
  about:
    'Classic round eyeglass spectacle rim with horizontal temple hinge lug, curved nose-bridge arch and sweeping iris glint: ' +
    'c0 main frame rim, c1 bright iris glint and inner bevel, c2 outer rim depth.',
  params: {
    radius: 0.72,
    /** Rim half-thickness in uv units. */
    width: 0.048,
    /** Angle in turns (0..1) of the bright iris glint sweeping around the rim. */
    glint: 0.25,
    /** Strength of the iris rim glint and focus-lock flash (0..1.5). */
    flare: 1,
    /** 1 for flat themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 1e-4);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (step(mix(1e-4, 0.55 * px, S), w) < 0.5) return vec4(c0, 0.0);

  float len = length(uv);
  float dRing = abs(len - R) - w;

  // Classic eyeglass silhouette: sleek temple hinge lug on the right (+x) and arched nose-bridge stub on the left (-x).
  vec2 hingeP = vec2(uv.x - (R + w * 1.15), uv.y - R * 0.14);
  float dHinge = egRoundBox(hingeP, vec2(w * 1.45, w * 0.78), w * 0.28);
  vec2 bridgeP = vec2(uv.x + (R + w * 1.05), uv.y - R * 0.18);
  float dBridge = egRoundBox(bridgeP, vec2(w * 1.25, w * 0.65), w * 0.35);

  float dFrame = min(dRing, min(dHinge, dBridge));
  float frameA = max(fill(dFrame), (1.0 - S) * EDGE * 0.55 * halo(max(dFrame, 0.0), w * 2.2 + 0.025));

  // Inner metallic bevel (c1) and outer deep edge (c2).
  float bevel = max(stroke(len - (R - w * 0.45), max(w * 0.28, 0.7 * PIXEL)), (1.0 - S) * EDGE * 0.5 * halo(abs(len - (R - w * 0.45)), w * 1.1));
  float outer = stroke(len - (R + w * 0.45), max(w * 0.26, 0.7 * PIXEL));

  // Sweeping iris glint circling the round lens rim.
  float ang = atan(uv.y, uv.x);
  float gCos = max(0.0, cos(ang - TURN * p_glint));
  float gSpot = pow(gCos, 9.0) * clamp(p_flare, 0.0, 1.5);
  float gBand = max(stroke(len - R, max(w * 0.75, 0.85 * PIXEL)), (1.0 - S) * EDGE * halo(abs(len - R), w * 2.4));
  float glintA = gSpot * gBand;

  vec3 col = mix(c0, c2, clamp(outer * 0.75, 0.0, 1.0));
  col = mix(col, c1, clamp(bevel * 0.5 + glintA * 0.95, 0.0, 1.0));

  float a = clamp(max(frameA, glintA * (1.0 - S) * 0.9), 0.0, 1.0);
  float inkD = dFrame * max(1.0, 0.085 / max(w, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

export const focusReticle = defineShape({
  name: 'focus-reticle',
  about:
    'Converging optical focus ring of four sleek curved bracket arcs that draw inward onto the lens rim and lock sharp: ' +
    'c0 focus ring arcs, c1 hot lock highlight, c2 outer diagonal bracket notches.',
  params: {
    radius: 0.72,
    /** Arc half-thickness in uv units. */
    width: 0.032,
    /** Rotation in radians as the ring dials into focus. */
    turn: 0,
    /** Lock intensity 0..1: closes the four curved arcs into a seamless glowing ring at focus lock. */
    lock: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 1e-4);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (step(mix(1e-4, 0.55 * px, S), w) < 0.5) return vec4(c0, 0.0);

  vec2 p = rot2(p_turn) * uv;
  float len = length(p);
  float wSafe = max(w, 0.9 * PIXEL);
  float dRing = abs(len - R) - wSafe;

  // Four clean curved optical focus-bracket arcs centred on the diagonals so they never fight horizontal spectacle hinges.
  float ang = atan(p.y, p.x);
  float seg = abs(sin(ang * 2.0));
  float gap = mix(0.42, 0.0, clamp(p_lock, 0.0, 1.0));
  float dGap = (gap - seg) * R * 0.55;
  float dArcs = max(dRing, dGap);

  // Subtle diagonal focus-bracket corner tips that retract flush with the ring on lock.
  vec2 dp = abs(rot2(0.785398) * p);
  float tipLen = wSafe * mix(1.9, 0.0, clamp(p_lock, 0.0, 1.0));
  float dTipH = egBox(vec2(dp.x - (R + wSafe + tipLen * 0.5), dp.y), vec2(max(tipLen * 0.5, 0.001), wSafe * 0.65));
  float dTipV = egBox(vec2(dp.x, dp.y - (R + wSafe + tipLen * 0.5)), vec2(wSafe * 0.65, max(tipLen * 0.5, 0.001)));
  float dTips = tipLen > 0.004 ? min(dTipH, dTipV) : 1.0;

  float arcA = max(fill(dArcs), (1.0 - S) * EDGE * 0.65 * halo(max(dArcs, 0.0), wSafe * 2.5 + 0.025));
  float tipA = tipLen > 0.004 ? max(fill(dTips), (1.0 - S) * EDGE * 0.45 * halo(max(dTips, 0.0), wSafe * 1.6 + 0.015)) : 0.0;

  vec4 col = vec4(c2, tipA);
  vec3 arcRgb = mix(c0, c1, clamp(0.2 + 0.72 * p_lock, 0.0, 1.0));
  col = egOver(vec4(arcRgb, arcA), col);

  float dAll = min(dArcs, dTips);
  float inkD = dAll * max(1.0, 0.08 / max(wSafe, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});
