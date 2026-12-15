// Shapes for ui.g-force-gauge-rings:
// 1. gForceDialBase: fixed dashboard dial housing with calibrated 0.5G/1.0G reticle rings, crosshair axes and cardinal rest markers.
// 2. gForceTiltRing: dynamic tilting gimbal ring whose bright tick marks slide toward the top under braking and rock past rest on release.
// 3. gForcePip: live G-force telemetry puck and center tether vector inside the dial.
import { defineShape } from '../core/define.ts';

const SHARED_GLSL = `
vec4 gfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float gfSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

export const gForceDialBase = defineShape({
  name: 'g-force-dial-base',
  about:
    'A fixed racing dashboard G-force dial housing with calibrated reticle rings, crosshair axes and cardinal rest pips: c0 dark dial housing, c1 reticle rings, c2 cardinal rest markers.',
  params: {
    /** Outer dial radius inside its quad, 0..0.9. */
    radius: 0.78,
    /** 1 for crisp opaque cel graphic (flat themes), 0 for soft backlit instrument dial. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float len = length(uv);
  float dDisc = len - R;
  float body = fill(dDisc);
  if (body < 0.002 && EDGE < 0.05) return vec4(0.0);

  // Instrument dial plate: deep translucent backlit disc in soft themes, crisp opaque face in flat themes.
  float rNorm = clamp(len / max(R, 1e-4), 0.0, 1.2);
  float faceA = mix(body * (0.34 + 0.32 * rNorm * rNorm), body, S);
  vec3 faceCol = mix(c0 * mix(0.68, 0.56, S), c0 * mix(0.92, 0.78, S), smoothstep(0.2, 0.95, rNorm));
  vec4 col = vec4(faceCol, faceA);

  // Calibrated 0.5G inner reticle ring and 1.0G outer reference ring.
  float lineW = max(0.015 * mix(1.0, 1.35, S), 0.85 * PIXEL * S);
  float dMidRing = abs(len - R * 0.48) - lineW * 0.75;
  float dOutRing = abs(len - R * 0.92) - lineW * 1.15;
  float retA = max(fillw(min(dMidRing, dOutRing), 0.35), (1.0 - S) * EDGE * 0.45 * halo(max(min(dMidRing, dOutRing), 0.0), 0.05)) * body;
  col = gfOver(vec4(c1, clamp(retA * mix(0.75, 1.0, S), 0.0, 1.0)), col);

  // Subtle horizontal & vertical crosshair axes inside the dial.
  float dAxisX = max(abs(uv.y) - lineW * 0.55, len - R * 0.88);
  float dAxisY = max(abs(uv.x) - lineW * 0.55, len - R * 0.88);
  float dAxes = max(min(dAxisX, dAxisY), 0.14 * R - len);
  float axisA = fillw(dAxes, 0.3) * mix(0.48, 0.9, S);
  col = gfOver(vec4(c1, clamp(axisA, 0.0, 1.0)), col);

  // Outer machined dashboard bezel ring (painted with accent c2 so all three colour roles have strong visual weight).
  float rimW = max(0.056, 1.3 * PIXEL * S);
  float dRim = abs(dDisc + rimW * 0.5) - rimW * 0.5;
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * 0.55 * halo(max(dRim, 0.0), 0.09));
  col = gfOver(vec4(mix(c2, c1, 0.22), clamp(rimA, 0.0, 1.0)), col);

  // Four cardinal rest-reference pips (bright top 12 o'clock brake-dive chevron + 3 side/bottom rest notches).
  vec2 topP = vec2(abs(uv.x), uv.y - (R * 0.96));
  float dTopChev = (topP.x * 1.15 + abs(topP.y) * 0.9) * 0.7071 - max(0.052, 1.3 * PIXEL * S);
  float ang = atan(uv.y, uv.x);
  float aCard = mod(ang + 0.78539816, 1.5707963) - 0.78539816;
  float arcD = abs(aCard) * max(len, 0.05);
  float dCardTick = max(abs(len - R * 0.92) - 0.055, arcD - max(0.022, 0.9 * PIXEL * S));
  float dMarks = min(dTopChev, dCardTick);
  float markA = max(fillw(dMarks, 0.32), (1.0 - S) * EDGE * 0.75 * halo(max(dMarks, 0.0), 0.06));
  col = gfOver(vec4(c2, clamp(markA, 0.0, 1.0)), col);

  float inkD = min(dDisc, dTopChev) * max(1.0, 0.075 / max(rimW, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});

export const gForceTiltRing = defineShape({
  name: 'g-force-tilt-ring',
  about:
    'A tilting dashboard gauge ring whose bright tick marks slide toward the top under brake dive and rock back past rest: c0 luminous gimbal ring, c1 hot sliding ticks, c2 segmented brake-load arc.',
  params: {
    /** Ring radius inside quad. */
    radius: 0.74,
    /** Forward brake-dive tilt (-0.6 rock-back .. +1.2 brake dive). */
    tilt: 0.5,
    /** Optional lateral cornering pull (-1..1). */
    lat: 0,
    /** Number of calibrated tick marks around the ring (8..24). */
    ticks: 16,
    /** Brightness & band weight multiplier (0.25..1.9). */
    glowStr: 1,
    /** 1 for crisp opaque cel graphic (flat themes), 0 for soft backlit HUD glow. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float tilt = clamp(p_tilt, -0.85, 1.35);
  float lat = clamp(p_lat, -0.85, 0.85);
  float gs = clamp(p_glowStr, 0.2, 2.2);

  // Perspective tilt shift: braking pushes the gimbal ring forward/upward toward 12 o'clock and foreshortens vertically.
  vec2 shift = vec2(lat * 0.16, tilt * 0.16);
  float tiltSqY = clamp(1.0 - abs(tilt) * 0.22, 0.68, 1.0);
  float tiltSqX = clamp(1.0 - abs(lat) * 0.14, 0.8, 1.0);
  vec2 q = (uv - shift) / vec2(tiltSqX, tiltSqY);
  float len = length(q);
  float ang = atan(q.y, q.x); // pi/2 is top (12 o'clock)

  // Main luminous gimbal gauge ring (bold enough in flat/toon themes to show vivid colour inside its ink).
  float w = max((0.03 + 0.018 * gs) * mix(1.0, 1.55, S), 1.05 * PIXEL * S);
  float rDist = len - R;
  float dRing = abs(rDist) - w * 0.5;
  float ringA = max(fill(dRing), (1.0 - S) * EDGE * 0.78 * halo(max(dRing, 0.0), w * 1.85 + 0.025));

  // Lit segmented braking/load arc blooming around the top (or bottom on rock-back!) of the ring.
  float targetAng = tilt >= 0.0 ? 1.5707963 : -1.5707963;
  // Angle difference from targetAng wrapped to -pi..pi.
  float dAng = abs(atan(sin(ang - targetAng), cos(ang - targetAng)));
  float loadMag = clamp(abs(tilt), 0.0, 1.25);
  float arcSpan = 0.28 + 1.22 * loadMag;
  float inArc = mix(1.0 - smoothstep(arcSpan * 0.78, arcSpan, dAng), step(dAng, arcSpan), S);
  // Crisp segmented dashes along the glowing G-arc.
  float segWave = 0.5 + 0.5 * cos(dAng * 20.0);
  float segMask = mix(0.74 + 0.26 * segWave, step(0.18, segWave), S);
  float arcW = w * (1.42 + 0.58 * loadMag);
  float dArc = abs(rDist - w * 0.25) - arcW * 0.5;
  float arcA = max(fillw(dArc, 0.35), (1.0 - S) * EDGE * 0.88 * halo(max(dArc, 0.0), 0.095 * gs)) * inArc * segMask * smoothstep(0.03, 0.18, loadMag);

  vec4 col = vec4(c0, clamp(ringA * mix(0.9, 1.0, S), 0.0, 1.0));
  col = gfOver(vec4(c2, clamp(arcA, 0.0, 1.0)), col);

  // Sliding bright tick marks: braking pulls the angular tick grid upward toward the top of the dial (pi/2)!
  float tCount = max(8.0, floor(p_ticks + 0.5));
  float sector = 6.2831853 / tCount;
  // Smooth warp pulling angles toward +pi/2 when tilt > 0 (and toward -pi/2 on negative rock-back!).
  float warpedAng = ang - 0.38 * tilt * cos(ang);
  float aTick = mod(warpedAng + sector * 0.5, sector) - sector * 0.5;
  float tickArcD = abs(aTick) * max(len, 0.05);
  float tickLen = (0.09 + 0.036 * min(1.6, gs)) * mix(1.0, 1.25, S);
  float tickHalfW = max(0.022 * mix(1.0, 1.3, S), 0.9 * PIXEL * S);
  float dTick = max(abs(len - (R - tickLen * 0.5)) - tickLen * 0.5, tickArcD - tickHalfW);
  // Ticks near the active braking/rebound peak glow hottest!
  float topHot = 0.5 + 0.5 * sin(ang) * sign(tilt + 0.001);
  float tickA = max(fillw(dTick, 0.3), (1.0 - S) * EDGE * 0.78 * halo(max(dTick, 0.0), 0.045 * gs));
  vec3 tickCol = mix(c0, c1, clamp(0.5 + 0.5 * topHot * clamp(loadMag + 0.35, 0.0, 1.0), 0.0, 1.0));
  col = gfOver(vec4(tickCol, clamp(tickA, 0.0, 1.0)), col);

  // Luminous HUD ring, lit arc and sliding ticks sit inside the already-inked dial housing, so keep them crisp and
  // vibrant without an ink outline eating their bright colour in toon themes.
  return vec4(col.rgb, col.a);
}`,
});

export const gForcePip = defineShape({
  name: 'g-force-pip',
  about:
    'The live G-force telemetry dot and center vector tether inside the dial: c0 accent ring and tether, c1 hot core dot, c2 soft vector trail.',
  params: {
    /** Pip x position in uv units (-0.6..0.6). */
    px: 0,
    /** Pip y position in uv units (-0.6..0.6). */
    py: 0.35,
    /** Glow strength multiplier, 0.25..1.9. */
    glowStr: 1,
    /** 1 for opaque cel dot (flat themes), 0 for glowing HUD pip. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float gs = clamp(p_glowStr, 0.2, 2.2);
  vec2 target = vec2(p_px, p_py);

  // Telemetry tether line from dial center (0, 0) to the live G-force pip.
  float segD = gfSeg(uv, vec2(0.0), target);
  float lineW = max(0.022 * mix(1.0, 1.35, S), 0.9 * PIXEL * S);
  float dLine = segD - lineW;
  float lineA = max(fillw(dLine, 0.32), (1.0 - S) * EDGE * 0.65 * halo(max(dLine, 0.0), 0.05 * gs)) * step(0.03, length(target));
  vec4 col = vec4(mix(c2, c0, 0.68), clamp(lineA * mix(0.88, 1.0, S), 0.0, 1.0));

  // Center rest-origin tiny anchor ring at (0, 0).
  float dOrigin = abs(length(uv) - 0.055) - max(0.016, 0.8 * PIXEL * S);
  col = gfOver(vec4(c2, clamp(fillw(dOrigin, 0.3) * mix(0.82, 1.0, S), 0.0, 1.0)), col);

  // Live G-force telemetry puck at target.
  float pipR = max(0.088 + 0.022 * min(1.5, gs), 1.4 * PIXEL * S);
  float dPip = length(uv - target) - pipR;
  float pipA = max(fillw(dPip, 0.35), (1.0 - S) * EDGE * 0.88 * halo(max(dPip, 0.0), 0.12 * gs));
  col = gfOver(vec4(c0, clamp(pipA, 0.0, 1.0)), col);

  // Hot core center dot inside the pip.
  float dCore = length(uv - target) - pipR * 0.5;
  col = gfOver(vec4(c1, clamp(fillw(dCore, 0.3), 0.0, 1.0)), col);

  return vec4(inked(col.rgb, min(dPip, dLine)), col.a);
}`,
});
