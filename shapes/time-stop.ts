// Shapes for arcane.time-stop: the cold screen tint, the expanding/contracting clock-tick wave, the arcane clock dial,
// and the interlocking clockwork gears and hands. All four are pure functions of uv, U, T and PLAY, with crisp opaque
// geometry for flat/pixel themes (p_solid > 0.5) and luminous glows for soft themes.
import { defineShape } from '../core/define.ts';

/**
 * Whole-screen cold freeze wash expanding outward behind the clock-tick wave and pulling back to the origin on stop.
 * Paint with color 'accent' (inner cold wash), color2 'light' (frosty veil) and color3 'secondary' (outer vignette).
 */
export const timeStopTint = defineShape({
  name: 'time-stop-tint',
  about:
    'A cold screen-wide time-freeze wash expanding radially from the origin: c0 and c1 wash the view with a frosty ' +
    'tone, deepening toward c2 near the edges. Animate reach from 0 to 1.25 to sweep across the screen.',
  params: {
    /** Radial frontier as a fraction of distance to the farthest screen corner (0 is off, 1.25 covers everything). */
    reach: 1.25,
    /** Feather width of the radial frontier, in normalized screen-reach units. */
    soft: 0.14,
    /** Overall opacity of the wash. */
    strength: 0.26,
    /** How much stronger the wash is near the screen edges than at the origin, 0..1. */
    vignette: 0.65,
    /** Set to fx.look.theme.pixel so pixel themes step the moving frontier on whole art pixels. */
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float maxR = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float r = length(q) / max(maxR, 0.001);
  float hard = step(0.5, p_px);
  float sweep = 1.0 - smoothstep(max(0.0, p_reach - p_soft), p_reach + 0.001, r);
  sweep = mix(sweep, step(r, p_reach), hard) * step(0.001, p_reach);
  float vig = smoothstep(0.08, 1.0, r);
  vec3 frost = mix(c0, c1, 0.34 * (1.0 - 0.5 * vig));
  vec3 col = mix(frost, c2, 0.52 * vig);
  float a = clamp(p_strength * sweep * mix(1.0, 0.42 + 0.78 * vig, p_vignette), 0.0, 0.85);
  return vec4(col, a);
}`,
});

/**
 * Whole-screen expanding/contracting ring of clock-like tick marks that sweeps across the view on freeze and pulls
 * back to the origin on stop. Paint with color 'primary', color2 'core', color3 'accent'.
 */
export const timeStopWave = defineShape({
  name: 'time-stop-wave',
  about:
    'A screen-spanning ring lined with radial clock tick marks that expands from the origin and contracts back: c0 ' +
    'main ring, c1 hot major ticks, c2 minor ticks and shimmer.',
  params: {
    /** Ring radius as a fraction of distance to the farthest screen corner. */
    radius: 0.5,
    /** Ring thickness in screen-height share at default scale. */
    width: 0.024,
    /** Number of radial tick marks round the ring; rounded to a whole number. */
    ticks: 24,
    /** Length of major tick marks, in screen-height share at default scale. */
    tickLen: 0.072,
    /** Effect units filling half the screen at preview framing, so UNIT scales the line with play scale. */
    units: 2.6,
    /** Set to fx.look.theme.pixel for pixel-snapped edges. */
    px: 0,
    /** 1 for opaque flat themes, 0 for glowing soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float maxR = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float rad = p_radius * maxR;
  float len = length(q);
  float scaleU = UNIT > 0.0 ? UNIT * p_units : 1.0;
  float w = max(p_width * scaleU, 0.005);
  float tLen = max(p_tickLen * scaleU, 0.012);
  float hard = step(0.5, p_px);
  float opaque = clamp(p_solid, 0.0, 1.0);

  // Main ring distance.
  float dRing = abs(len - rad) - w * 0.5;
  float ringA = mix(max(fillw(dRing, 0.16), (1.0 - opaque) * EDGE * 0.78 * halo(max(dRing, 0.0), w * 2.4)), step(dRing, 0.0), hard);

  // Radial clock tick marks around the expanding ring, every 3rd tick longer and brighter.
  float nTicks = max(6.0, floor(p_ticks + 0.5));
  float sector = 6.2831853 / nTicks;
  float ang = atan(q.y, q.x + 1e-6);
  float idx = floor(ang / sector + 0.5);
  float localA = ang - idx * sector;
  float m3 = abs(fract(idx / 3.0 + 0.16667) - 0.16667);
  float major = 1.0 - step(0.1, m3);
  float hLen = tLen * mix(0.52, 1.08, major);
  float tickW = w * mix(0.48, 0.78, major);
  float tang = abs(localA) * max(len, 0.04);
  float dTick = max(abs(len - rad) - hLen, tang - tickW);
  float tickA = mix(max(fillw(dTick, 0.12), (1.0 - opaque) * EDGE * 0.62 * halo(max(dTick, 0.0), w * 1.8)), step(dTick, 0.0), hard);
  tickA *= smoothstep(0.03, 0.14, rad);

  // Hide cleanly when collapsed at origin or past the farthest corner.
  vec2 corner = vec2(ASPECT * (q.x < 0.0 ? 1.0 + ANCHOR.x : 1.0 - ANCHOR.x), q.y < 0.0 ? 1.0 + ANCHOR.y : 1.0 - ANCHOR.y);
  float pastCorner = length(corner) - rad;
  float vis = step(0.01, p_radius) * smoothstep(-tLen, tLen * 1.6, pastCorner);

  float cov = clamp(max(ringA, tickA), 0.0, 1.0) * vis;
  float isTick = clamp((tickA - ringA * 0.35) / max(cov, 0.001), 0.0, 1.0);
  vec3 tickCol = mix(c2, c1, major);
  vec3 ringCol = mix(c0, c1, (1.0 - opaque) * EDGE * 0.45 * (1.0 - clamp(abs(len - rad) / max(w, 0.001), 0.0, 1.0)));
  vec3 col = mix(ringCol, tickCol, isTick * 0.85);
  float dMin = min(dRing, dTick);
  float inkD = dMin * max(1.0, 0.08 / max(w * 0.5, 0.001));
  return vec4(mix(col, inked(col, inkD), opaque * (1.0 - hard)), cov);
}`,
});

/**
 * The standing arcane clock dial around the origin: outer bezel ring, inner reticle ring, cardinal diamonds, and
 * crisp clock tick marks. Paint with color 'primary' (outer ring & ticks), color2 'core' (major highlights),
 * color3 'secondary' (inner ring & subtle face veil).
 */
export const timeStopDial = defineShape({
  name: 'time-stop-dial',
  about:
    'An arcane clock face circle: c0 outer rim and radial tick marks, c1 bright hour-mark and cardinal diamond ' +
    'highlights, c2 inner concentric circle and bezel accent.',
  params: {
    /** Outer clock circle radius in uv units; leave generous margin for cardinal diamonds and glow. */
    radius: 0.78,
    /** Line weight multiplier. */
    weight: 1,
    /** Number of clock ticks around the circle; rounded to a whole number. */
    ticks: 24,
    /** Subtle breathing pulse strength in soft themes. */
    breath: 1,
    /** 1 for opaque flat/pixel themes, 0 for luminous soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float R = p_radius;
  float len = length(uv);
  float opaque = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = min(0.042, opaque * max(0.75 * px, 0.75 * PIXEL));
  float wBase = max(mix(0.019, 0.026, opaque) * p_weight, minW);
  float shim = 0.5 + 0.5 * cos(6.2831853 * U);

  // Outer dial ring and inner concentric ring (bold enough on toon to keep bright colour inside its ink edge).
  float dOuter = abs(len - R) - wBase;
  float innerR = R * 0.78;
  float wInner = max(wBase * mix(0.64, 0.82, opaque), minW);
  float dInner = abs(len - innerR) - wInner;

  // Radial clock tick marks spanning between inner and outer rings (every 3rd tick is a bold hour mark).
  float nTicks = max(6.0, floor(p_ticks + 0.5));
  float sector = 6.2831853 / nTicks;
  float ang = atan(uv.y, uv.x + 1e-6);
  float idx = floor(ang / sector + 0.5);
  float localA = ang - idx * sector;
  float m3 = abs(fract(idx / 3.0 + 0.16667) - 0.16667);
  float major = 1.0 - step(0.1, m3);
  float tickMid = mix(R * 0.90, R * 0.86, major);
  float tickHalf = mix(R * 0.068, R * 0.118, major);
  float tickW = max(wBase * mix(mix(0.52, 0.72, opaque), 0.92, major), minW);
  float tang = abs(localA) * max(len, 0.05);
  float dTick = max(abs(len - tickMid) - tickHalf, tang - tickW);

  // Four cardinal diamond pips at 12, 3, 6, 9 o'clock right on the outer rim for instant timepiece readability.
  float cardSec = 1.5707963;
  float cIdx = floor(ang / cardSec + 0.5);
  float cAng = cIdx * cardSec;
  vec2 cPos = vec2(cos(cAng), sin(cAng)) * R;
  vec2 cp = abs(rot2(-cAng) * (uv - cPos));
  float dCard = (cp.x * 0.8 + cp.y * 1.15) - max(wBase * 1.95, minW * 1.7);

  // Soft themes: crisp fill plus luminous halo and subtle arcane face veil; flat themes: 100% opaque crisp lines.
  float outerA = max(fillw(dOuter, 0.18), (1.0 - opaque) * EDGE * 0.55 * halo(max(dOuter, 0.0), wBase * 3.0));
  float innerA = max(fillw(dInner, 0.18), (1.0 - opaque) * EDGE * 0.42 * halo(max(dInner, 0.0), wInner * 2.5));
  float tickA = max(fillw(dTick, 0.14), (1.0 - opaque) * EDGE * 0.45 * halo(max(dTick, 0.0), tickW * 2.2));
  float cardA = max(fillw(dCard, 0.14), (1.0 - opaque) * EDGE * 0.55 * halo(max(dCard, 0.0), wBase * 2.2));
  float veil = (1.0 - opaque) * 0.11 * (0.85 + 0.15 * p_breath * shim) * fill(len - R) * smoothstep(0.0, R, len) * (1.0 - smoothstep(0.92, 1.0, len));

  // Cut cleanly when shrunk near pixel size on flat themes and taper before the quad edge so glow never clips.
  float vis = mix(1.0, step(4.0 * px, R), opaque);
  float edgeMask = 1.0 - smoothstep(0.92, 0.99, len);
  float solidA = max(max(outerA, innerA), max(tickA, cardA));
  float cov = clamp(max(solidA, veil), 0.0, 1.0) * vis * edgeMask;

  // Colour roles: c0 outer rim & minor ticks, c1 major hour marks & cardinal diamonds, c2 inner ring & veil.
  vec3 outerC = mix(c0, c1, (1.0 - opaque) * EDGE * 0.35 * (1.0 - clamp(abs(len - R) / max(wBase, 0.001), 0.0, 1.0)));
  vec3 tickC = mix(c0, c1, major * 0.78);
  vec3 col = c2;
  col = mix(col, outerC, clamp(outerA / max(solidA, 0.001), 0.0, 1.0));
  col = mix(col, c2, clamp(innerA * (1.0 - outerA) / max(solidA, 0.001), 0.0, 1.0));
  col = mix(col, tickC, clamp(tickA / max(solidA, 0.001), 0.0, 1.0));
  col = mix(col, c1, clamp(cardA * 0.9, 0.0, 1.0));
  col = mix(c2, col, clamp(solidA / max(cov, 0.001), 0.0, 1.0));

  // Scale ink distance per element thickness so thin inner rings and ticks keep vibrant colour inside a crisp outline.
  float inkOuter = dOuter * max(1.0, 0.11 / max(wBase, 0.001));
  float inkInner = dInner * max(1.0, 0.11 / max(wInner, 0.001));
  float inkTick = dTick * max(1.0, 0.11 / max(tickW, 0.001));
  float inkCard = dCard * max(1.0, 0.11 / max(wBase * 1.6, 0.001));
  float inkD = min(min(inkOuter, inkInner), min(inkTick, inkCard));
  return vec4(inked(col, inkD), cov);
}`,
});

/**
 * Interlocking mechanical gears and slowly turning ornate clock hands inside the time-stop dial.
 * Paint with color 'secondary' (meshed gears), color2 'accent' (clock hands), color3 'core' (centre pivot & highlights).
 */
export const timeStopClockwork = defineShape({
  name: 'time-stop-clockwork',
  about:
    'Interlocking toothed gears and ornate clock hands turning inside a time-stop circle: c0 gears, c1 clock hands, ' +
    'c2 central pivot pin and highlights.',
  params: {
    /** Overall clockwork radius inside its quad (matches timeStopDial.radius). */
    radius: 0.78,
    /** Stroke and hand thickness multiplier. */
    weight: 1,
    /** Number of gears drawn (0..3); rounded to a whole number. */
    gears: 3,
    /** Integer tooth-pair steps per 2 s period for seamless gear rotation; negative reverses. */
    gearSpin: 1,
    /** Continuous angular speed multiplier for the clock hands; 0 holds still, negative rewinds. */
    handSpeed: 1,
    /** Per-play starting angle offset in turns. */
    phase: 0,
    /** 1 for opaque flat/pixel themes, 0 for luminous soft themes. */
    solid: 0,
  },
  glsl: `
// Signed distance to a spoked toothed gear centred at p, with N teeth and N/2 spokes.
float gearSdf(vec2 p, float rad, float teeth, float rot, float spokeW) {
  vec2 gp = rot2(-rot) * p;
  float r = length(gp);
  float a = atan(gp.y, gp.x + 1e-6);
  float tooth = smoothstep(-0.22, 0.32, cos(a * teeth));
  float toothH = rad * 0.23;
  float outerR = rad - toothH * 0.45 + toothH * tooth;
  float innerR = rad * 0.60;
  float dRim = max(r - outerR, innerR - r);
  float hubR = rad * 0.21;
  float dHub = abs(r - hubR * 0.72) - hubR * 0.32;
  // Spokes: N/2 evenly spaced bars from hub to inner rim (exact symmetry under 2-tooth rotation).
  float nSpokes = max(2.0, floor(teeth * 0.5 + 0.5));
  float sec = 6.2831853 / nSpokes;
  float sa = a - floor(a / sec + 0.5) * sec;
  float dSpoke = max(max(abs(sa) * max(r, 0.01) - spokeW, r - innerR - 0.01), hubR * 0.45 - r);
  return min(dRim, min(dHub, dSpoke));
}

// Signed distance to an ornate tapered clock hand with a diamond finial near its tip.
float handSdf(vec2 uv, float ang, float lenF, float lenB, float halfW, float diamondAt) {
  vec2 q = rot2(-ang) * uv;
  float t = clamp((q.x + lenB) / max(lenF + lenB, 0.001), 0.0, 1.0);
  float w = halfW * (1.0 - 0.7 * smoothstep(0.5, 1.0, t)) * (0.68 + 0.32 * smoothstep(0.0, 0.16, t));
  float dBar = max(max(-q.x - lenB, q.x - lenF), abs(q.y) - w);
  // Subtle diamond ornament near the tip for unmistakable horological silhouette.
  vec2 dq = abs(q - vec2(lenF * diamondAt, 0.0));
  float dDia = (dq.x * 0.68 + dq.y * 1.15) - halfW * 1.55;
  return min(dBar, dDia);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float R = p_radius;
  float opaque = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float wt = p_weight;
  float minW = min(0.042, opaque * max(0.75 * px, 0.75 * PIXEL));
  float gCount = floor(p_gears + 0.5);
  float spin = floor(p_gearSpin + (p_gearSpin >= 0.0 ? 0.5 : -0.5));

  // Three meshed gears (12, 8, and 6 teeth) turning by 2 teeth per period -> identical at U=0 and U=1.
  // Keep pixel-art spokes lean (0.52 * PIXEL) so hollow interiors remain open and legible.
  float spokeW = max(0.015 * wt, min(0.032, opaque * max(0.65 * px, 0.52 * PIXEL)));
  float r1 = R * 0.31;
  float r2 = R * 0.21;
  float r3 = R * 0.155;
  vec2 cG1 = vec2(-0.20, -0.18) * R;
  vec2 cG2 = cG1 + vec2(cos(0.58), sin(0.58)) * (r1 + r2) * 0.96;
  vec2 cG3 = cG1 + vec2(cos(2.12), sin(2.12)) * (r1 + r3) * 0.96;

  float rot1 = TURN * (U * spin * 2.0 / 12.0 + p_phase * 0.5);
  float rot2 = -TURN * (U * spin * 2.0 / 8.0 + p_phase * 0.75) + 0.22;
  float rot3 = -TURN * (U * spin * 2.0 / 6.0 + p_phase * 1.0) + 0.35;

  float dG1 = gearSdf(uv - cG1, r1, 12.0, rot1, spokeW);
  float dG2 = gearSdf(uv - cG2, r2, 8.0, rot2, spokeW * 0.92);
  float dG3 = gearSdf(uv - cG3, r3, 6.0, rot3, spokeW * 0.85);

  float dGear = 9.0;
  if (gCount >= 0.5) dGear = min(dGear, dG1);
  if (gCount >= 1.5) dGear = min(dGear, dG2);
  if (gCount >= 2.5) dGear = min(dGear, dG3);

  // Two ornate clock hands turning clockwise slowly with T, plus a central hub pin.
  float minAng = TURN * (p_phase + 0.22) - p_handSpeed * 0.45 * T;
  float hrAng = TURN * (p_phase + 0.56) - p_handSpeed * 0.12 * T;
  float minHW = max(0.024 * wt, minW * 1.12);
  float hrHW = max(0.036 * wt, minW * 1.38);
  float dMinH = handSdf(uv, minAng, R * 0.70, R * 0.15, minHW, 0.74);
  float dHrH = handSdf(uv, hrAng, R * 0.47, R * 0.12, hrHW, 0.66);
  float dHands = min(dMinH, dHrH);
  float dPivot = length(uv) - max(0.068 * wt, minW * 1.75);
  float dPin = length(uv) - max(0.032 * wt, minW * 1.05);

  float gearA = max(fillw(dGear, 0.16), (1.0 - opaque) * EDGE * 0.44 * halo(max(dGear, 0.0), 0.035));
  float handA = max(fillw(dHands, 0.14), (1.0 - opaque) * EDGE * 0.6 * halo(max(dHands, 0.0), 0.04));
  float pivotA = max(fillw(dPivot, 0.14), (1.0 - opaque) * EDGE * 0.55 * halo(max(dPivot, 0.0), 0.04));
  float pinA = fillw(dPin, 0.12);

  // Cut cleanly only once the closing quad shrinks to a few art pixels across, and taper before the quad border.
  float vis = mix(1.0, step(4.0 * px, R), opaque);
  float edgeMask = 1.0 - smoothstep(0.92, 0.99, length(uv));
  float cov = clamp(max(max(gearA, handA), pivotA), 0.0, 1.0) * vis * edgeMask;
  vec3 gearCol = mix(c0, c2, (1.0 - opaque) * 0.18 * (1.0 - clamp(abs(dGear) / 0.03, 0.0, 1.0)));
  vec3 handCol = mix(c1, c2, 0.3 * (1.0 - clamp(abs(dHands) / 0.03, 0.0, 1.0)));
  vec3 col = gearCol;
  col = mix(col, handCol, clamp(handA / max(max(gearA, handA), 0.001), 0.0, 1.0));
  col = mix(col, c1, clamp(pivotA * (1.0 - pinA), 0.0, 1.0));
  col = mix(col, c2, clamp(pinA, 0.0, 1.0));

  float dAll = min(min(dGear, dHands), dPivot);
  float inkD = dAll * max(1.0, 0.095 / max(minHW, 0.001));
  return vec4(inked(col, inkD), cov);
}`,
});
