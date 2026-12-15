// Shapes for light.solar-powered-wing-glide:
// 1. solarWingFrame: slender swept solar glider wing shell, forward nose canopy, tail boom/stabilizer and carbon leading spar.
// 2. solarCellArray: tiled photovoltaic cells across the wing skin taking turns catching the sun, separated by crisp fine dark gaps.
// 3. solarSunWave: soft sweeping wave of sunlight gliding from wing root to tips while leaving every cell-gap seam dark and crisp.
// 4. solarTipWake: graceful aerodynamic glide ribbons streaming behind both tapered wingtips in cadence with the solar ripple.
import { defineShape } from '../core/define.ts';

const WING_SHARED = `
vec4 swOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float swSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
// Signed distance to a slender swept solar glider wing spanning x in [-span, +span].
// Returns vec3(signedDist, spanT 0..1 from root to tip, chordT 0..1 from trailing to leading edge).
vec3 swWingField(vec2 uv, float span, float dih) {
  float ax = abs(uv.x);
  float t = clamp(ax / max(span, 0.1), 0.0, 1.0);
  // Graceful glider wing: gentle rearward sweep paired with smooth upward dihedral arch.
  float centerY = 0.04 + dih * pow(t, 1.45) - 0.11 * t;
  // Generous root chord tapering smoothly into sleek glider wingtips so photovoltaic cells read clearly.
  float halfChord = mix(0.215, 0.072, pow(t, 1.15));
  float dy = uv.y - centerY;
  float dxTip = ax - span;
  float dyEdge = abs(dy) - halfChord;
  float dWing = length(max(vec2(dxTip, dyEdge), 0.0)) + min(max(dxTip, dyEdge), 0.0) - 0.015;
  float chordT = clamp((dy + halfChord) / max(2.0 * halfChord, 1e-4), 0.0, 1.0);
  return vec3(dWing, t, chordT);
}
`;

export const solarWingFrame = defineShape({
  name: 'solar-wing-frame',
  about:
    'Slender swept solar glider silhouette with forward cockpit nose, tail boom, T-tail stabilizer and leading-edge spar: ' +
    'c0 deep wing skin and cell-gap backing, c1 leading-edge carbon spar gleam, c2 fuselage canopy and tail trim.',
  params: {
    /** Half-wingspan in uv units (default 0.74). */
    span: 0.74,
    /** Upward dihedral curve height in uv units. */
    dihedral: 0.16,
    /** Gentle vertical glide bob offset in uv units. */
    bob: 0,
    /** Leading-edge sun pulse 0..1. */
    pulse: 0.5,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${WING_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = uv - vec2(0.0, p_bob);
  vec3 wf = swWingField(q, p_span, p_dihedral);
  float dWing = wf.x;
  float t = wf.y;
  float chordT = wf.z;

  // Sleek glider fuselage: forward nose extending ahead (+y) of the wing + slender tail boom & T-tail behind (-y).
  vec2 noseP = q - vec2(0.0, 0.12);
  float dNose = (length(noseP / vec2(0.068, 0.25)) - 1.0) * 0.068;
  float dBoom = swSegment(q, vec2(0.0, -0.05), vec2(0.0, -0.44)) - max(0.030, 0.85 * PIXEL);
  float dTail = swSegment(q, vec2(-0.18, -0.43), vec2(0.18, -0.43)) - max(0.026, 0.85 * PIXEL);

  // Subtle upward winglet fins at both wingtips.
  vec2 tipPt = vec2(p_span, 0.04 + p_dihedral - 0.11);
  vec2 tipTop = tipPt + vec2(0.032, 0.095);
  float dWinglet = swSegment(vec2(abs(q.x), q.y), tipPt, tipTop) - max(0.02, 0.8 * PIXEL);

  float dFuse = min(dNose, min(dBoom, dTail));
  float dShell = min(min(dWing, dWinglet), dFuse);
  float shellA = max(fillw(dShell, 0.35), (1.0 - S) * EDGE * 0.42 * halo(max(dShell, 0.0), 0.06));

  // Leading-edge spar highlight along the upper wing rim (c1).
  float leadBand = smoothstep(0.76, 0.96, chordT) * fillw(dWing, 0.24);

  // Forward cockpit canopy glass & tail trim in c2/c1.
  float dCanopy = (length((q - vec2(0.0, 0.22)) / vec2(0.042, 0.11)) - 1.0) * 0.042;
  float canopyA = fillw(dCanopy, 0.22);
  float dTailTrim = swSegment(q, vec2(-0.14, -0.43), vec2(0.14, -0.43)) - max(0.014, 0.75 * PIXEL);
  float tailTrimA = fillw(dTailTrim, 0.2);

  // Deep wing substrate so fine dark cell seams stand out crisply beneath every sunlit pulse.
  vec3 baseRgb = mix(c0 * mix(0.68, 0.84, S), c2, clamp(0.16 + 0.28 * (1.0 - t) * (1.0 - chordT), 0.0, 1.0));
  vec4 col = vec4(baseRgb, shellA);
  col = swOver(vec4(c2, clamp(max(canopyA, tailTrimA * 0.85), 0.0, 1.0)), col);
  col = swOver(vec4(c1, clamp(max(leadBand * (0.45 + 0.48 * p_pulse), canopyA * 0.45), 0.0, 1.0)), col);

  float inkD = dShell * max(1.0, 0.1 / max(0.06, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

export const solarCellArray = defineShape({
  name: 'solar-cell-array',
  about:
    'Tiled photovoltaic cells on the wing skin that take turns catching the sun in a root-to-tip wave, ' +
    'with crisp fine dark cell-gap seams visible in every pulse: c0 resting cell tile, c1 sunlit accent cell, c2 peak core gleam.',
  params: {
    span: 0.74,
    dihedral: 0.16,
    bob: 0,
    /** Number of cell columns per wing half (3..10). */
    cols: 6,
    /** Fine gap seam width multiplier (0.4..2.2). */
    gap: 1,
    /** Integer waves per period (1..4). */
    waves: 2,
    /** Sheen lift intensity (0.35..1.85). */
    sheen: 1,
    /** 1 for reduced motion (gentle stationary breath instead of moving wave). */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${WING_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = uv - vec2(0.0, p_bob);
  vec3 wf = swWingField(q, p_span, p_dihedral);
  // Inset cell array cleanly inside the wing rims and clear of the central fuselage pod.
  float dInset = max(wf.x + 0.022, 0.066 - abs(q.x));
  float mask = fillw(dInset, 0.2);
  if (mask <= 0.001) return vec4(c0, 0.0);

  float t = wf.y;
  float chordT = wf.z;
  float cols = max(3.0, floor(p_cols + 0.5));
  float rows = 2.0;

  float uCol = clamp((abs(q.x) - 0.066) / max(p_span - 0.088, 0.1), 0.0, 0.999) * cols;
  float uRow = clamp((chordT - 0.09) / 0.82, 0.0, 0.999) * rows;
  float colIdx = floor(uCol);
  float rowIdx = floor(uRow);
  float fx = fract(uCol) - 0.5;
  float fy = fract(uRow) - 0.5;

  // Fine dark gap between cells, guaranteed at least 1 art pixel wide in pixel themes.
  float colSpan = (p_span - 0.088) / cols;
  float rowSpan = mix(0.35, 0.115, pow(t, 1.15)) / rows;
  float pxW = max(PIXEL, 0.008);
  float gapX = clamp((0.012 * p_gap + 0.55 * pxW) / max(colSpan, 0.03), 0.055, 0.34);
  float gapY = clamp((0.013 * p_gap + 0.65 * pxW) / max(rowSpan, 0.025), 0.08, 0.34);

  float dxCell = (abs(fx) - (0.5 - gapX)) * colSpan;
  float dyCell = (abs(fy) - (0.5 - gapY)) * rowSpan;
  float dCell = max(dxCell, dyCell);
  float cellCov = fillw(dCell, 0.14);
  if (cellCov <= 0.001) return vec4(c0, 0.0);

  // Each discrete cell takes turns catching the sun as the soft wave rolls from root to tips.
  float cellCenter = (colIdx + 0.5) / cols;
  float stagger = cellCenter - 0.05 * rowIdx;
  float waves = max(1.0, floor(p_waves + 0.5));
  float phase = p_calm > 0.5
    ? 0.5 + 0.5 * cos(U * TURN + cellCenter * 2.4)
    : 0.5 + 0.5 * cos((U * waves - stagger * 1.05) * TURN);
  float pulse = pow(clamp(phase, 0.0, 1.0), mix(1.65, 1.2, clamp(p_sheen * 0.5, 0.0, 1.0)));
  float lift = clamp(pulse * clamp(p_sheen, 0.3, 2.0), 0.0, 1.0);

  // Diagonal micro-glint across each cell face at peak sun catch.
  float faceDiag = 1.0 - smoothstep(0.0, 0.48, abs(fx + fy * 0.6));
  float flatStep = S > 0.5 ? step(0.30, lift) : lift;
  float hotStep = S > 0.5 ? step(0.82, lift) : smoothstep(0.55, 1.0, lift) * (0.55 + 0.45 * faceDiag);

  vec3 cellRgb = mix(c0, c1, clamp(flatStep * 0.94, 0.0, 1.0));
  cellRgb = mix(cellRgb, c2, clamp(hotStep * 0.88, 0.0, 1.0));

  float a = mask * cellCov * mix(0.86 + 0.14 * lift, 1.0, S);
  return vec4(cellRgb, clamp(a, 0.0, 1.0));
}`,
});

export const solarSunWave = defineShape({
  name: 'solar-sun-wave',
  about:
    'Soft sweeping wave of sunlight gliding from wing root to tips across the photovoltaic skin, ' +
    'carving both column and row cell gaps cleanly through each pulse: c0 sunlit wave crest, c1 bright core sheen, c2 outer halo.',
  params: {
    span: 0.74,
    dihedral: 0.16,
    bob: 0,
    /** Integer waves per period (1..4). */
    waves: 2,
    /** Sheen brightness and width multiplier (0.35..1.85). */
    sheen: 1,
    /** Cell column count so fine dark gaps stay crisp right through each pulse. */
    cols: 6,
    /** Cell gap width multiplier. */
    gap: 1,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${WING_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = uv - vec2(0.0, p_bob);
  vec3 wf = swWingField(q, p_span, p_dihedral);
  float dWing = wf.x;
  float t = wf.y;
  float chordT = wf.z;

  float waves = max(1.0, floor(p_waves + 0.5));
  float sh = clamp(p_sheen, 0.25, 2.0);
  float wavePos = fract(U * waves);
  float distToFront = abs(t - (wavePos * 1.32 - 0.16) - (chordT - 0.5) * 0.10);
  float bandW = (0.12 + 0.06 * sh) * (p_calm > 0.5 ? 1.8 : 1.0);
  float band = p_calm > 0.5
    ? (0.35 + 0.35 * cos(U * TURN)) * (1.0 - 0.35 * abs(t - 0.5))
    : 1.0 - smoothstep(0.0, bandW, distToFront);

  // Carve BOTH column AND chordwise row gaps cleanly through the sun-wave pulse so seams stay dark and sharp.
  float cols = max(3.0, floor(p_cols + 0.5));
  float uCol = clamp((abs(q.x) - 0.066) / max(p_span - 0.088, 0.1), 0.0, 0.999) * cols;
  float uRow = clamp((chordT - 0.09) / 0.82, 0.0, 0.999) * 2.0;
  float fx = abs(fract(uCol) - 0.5);
  float fy = abs(fract(uRow) - 0.5);
  float colSpan = (p_span - 0.088) / cols;
  float rowSpan = mix(0.35, 0.115, pow(t, 1.15)) * 0.5;
  float pxW = max(PIXEL, 0.008);
  float gapX = clamp((0.012 * p_gap + 0.55 * pxW) / max(colSpan, 0.03), 0.055, 0.34);
  float gapY = clamp((0.013 * p_gap + 0.65 * pxW) / max(rowSpan, 0.025), 0.08, 0.34);
  float seamCut = fillw(max((fx - (0.5 - gapX)) * colSpan, (fy - (0.5 - gapY)) * rowSpan), 0.14);

  float inWing = fillw(dWing + 0.012, 0.2);
  float edgeAura = (1.0 - S) * EDGE * 0.68 * band * min(sh, 1.55) * halo(max(dWing, 0.0), 0.10);

  float sheenA;
  if (S > 0.5) {
    float leadSlash = step(0.45, band) * step(0.58, chordT) * inWing * seamCut;
    float midSlash = step(0.72, band) * inWing * seamCut * step(0.066, abs(q.x));
    sheenA = clamp(max(leadSlash, midSlash), 0.0, 1.0);
  } else {
    sheenA = clamp(max(inWing * seamCut * band * (0.52 * sh), edgeAura), 0.0, 1.0);
  }

  vec3 rgb = mix(c2, c0, clamp(band, 0.0, 1.0));
  rgb = mix(rgb, c1, clamp(smoothstep(0.42, 0.94, band) * (0.65 + 0.35 * chordT), 0.0, 1.0));
  return vec4(rgb, sheenA);
}`,
});

export const solarTipWake = defineShape({
  name: 'solar-tip-wake',
  about:
    'Graceful aerodynamic glide wake ribbons streaming smoothly behind both tapered wingtips, pulsing as each solar ripple arrives: ' +
    'c0 outer glide ribbon, c1 bright wingtip glint star, c2 trailing air-stream tail.',
  params: {
    span: 0.74,
    dihedral: 0.16,
    bob: 0,
    /** Wake ribbon length multiplier (0.35..1.8). */
    wake: 1,
    /** Integer waves per period (1..4). */
    waves: 2,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${WING_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = uv - vec2(0.0, p_bob);
  vec2 p = vec2(abs(q.x), q.y);
  vec2 tip = vec2(p_span, 0.04 + p_dihedral - 0.11);

  // Graceful trailing air-stream ribbon curving smoothly backward (-y) behind each wingtip.
  float len = 0.42 * clamp(p_wake, 0.25, 1.85);
  float dy = tip.y - p.y;
  float s = clamp(dy / max(len, 0.05), 0.0, 1.0);
  float waves = max(1.0, floor(p_waves + 0.5));
  float sway = p_calm > 0.5 ? 0.0 : 0.026 * sin(s * 5.2 - U * waves * TURN) * s;
  float curveX = tip.x + 0.065 * pow(s, 1.25) + sway;
  float dist = abs(p.x - curveX);

  float inLen = step(0.0, dy) * step(dy, len);
  float tipPulse = p_calm > 0.5 ? 0.65 : 0.45 + 0.55 * pow(0.5 + 0.5 * cos((U * waves - 0.85) * TURN), 2.0);
  float w = max(mix(0.032, 0.008, s) * (0.85 + 0.28 * tipPulse), 0.9 * PIXEL);
  float dRibbon = max(dist - w, max(-dy, dy - len));

  float ribA = max(fillw(dRibbon, 0.2), (1.0 - S) * EDGE * 0.72 * halo(max(dRibbon, 0.0), 0.055)) * inLen;
  ribA *= mix((1.0 - s * 0.85) * (0.72 + 0.28 * tipPulse), step(s, 0.92), S);

  // Crisp 4-point wingtip pilot glint star right at each wingtip.
  vec2 tp = p - tip;
  float starR = (0.055 + 0.036 * tipPulse) * (S > 0.5 ? 0.92 : 1.0);
  float dStar = min(
    length(tp) - max(starR * 0.46, 0.85 * PIXEL),
    min(
      max(abs(tp.x) - starR, abs(tp.y) - max(0.013, 0.8 * PIXEL)),
      max(abs(tp.y) - starR, abs(tp.x) - max(0.013, 0.8 * PIXEL))
    )
  );
  float starA = max(fillw(dStar, 0.16), (1.0 - S) * EDGE * 0.85 * tipPulse * halo(max(length(tp) - 0.015, 0.0), starR * 1.9));

  vec3 ribRgb = mix(c0, c2, s * 0.65);
  vec4 col = vec4(ribRgb, clamp(ribA, 0.0, 1.0));
  col = swOver(vec4(c1, clamp(starA, 0.0, 1.0)), col);
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
