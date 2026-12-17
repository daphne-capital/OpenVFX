// Shapes for lightning.camera-shake: damped camera-jolt scene warp, shaking camera frame brackets with tremor echoes,
// radiant electric lightning corona glow, and kinetic camera-tremor smear bands.
import { defineShape } from '../core/define.ts';

/**
 * Damped camera-shake scene warp: snaps and oscillates the underlying scene picture horizontally, vertically, and with
 * micro-roll tilt on lightning impact. Active when the host provides sceneImage; falls back cleanly to the visual parts.
 */
export const joltWarp = defineShape({
  name: 'jolt-warp',
  about: 'Snaps and oscillates the underlying scene picture with a damped lightning camera shake.',
  params: {
    shiftX: 0,
    shiftY: 0,
    tilt: 0,
    strength: 1,
  },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 rotOff = vec2(-q.y, q.x) * p_tilt * 0.22;
  vec2 off = (vec2(p_shiftX, p_shiftY) * 0.055 + rotOff) * p_strength;
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, max(abs(uv.x), abs(uv.y)));
  return off * (0.25 + 0.75 * edgeFade);
}`,
});

/**
 * Shaking camera corner brackets with double-exposed tremor echoes and edge shutter ticks.
 * c0 is the main corner bracket colour (secondary), c1 the energized inner corners (primary), and c2 the tremor echo (accent).
 */
export const shakeFrame = defineShape({
  name: 'shake-frame',
  about: 'Camera corner brackets and shutter ticks with a displaced tremor echo that shakes on lightning impact.',
  params: {
    span: 0.76,
    arm: 0.28,
    thick: 0.06,
    echoX: 0,
    echoY: 0,
    pulse: 1,
    bloom: 0.85,
  },
  thin: 'thick',
  glsl: `float frameBracketD(vec2 p, float s, float a, float t) {
  vec2 q = abs(p);
  vec2 hBox = abs(q - vec2(s - a * 0.5, s)) - vec2(a * 0.5, t);
  float dH = length(max(hBox, vec2(0.0))) + min(max(hBox.x, hBox.y), 0.0);
  vec2 vBox = abs(q - vec2(s, s - a * 0.5)) - vec2(t, a * 0.5);
  float dV = length(max(vBox, vec2(0.0))) + min(max(vBox.x, vBox.y), 0.0);
  return min(dH, dV);
}

vec4 shape(vec2 uv) {
  float flatStyle = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float onAmt = mix(smoothstep(0.01, 0.08, p_pulse), step(0.16, p_pulse), flatStyle);
  float t = max(p_thick * 0.5 * mix(0.65 + 0.35 * p_pulse, 0.42 + 0.58 * p_pulse, flatStyle), 0.0005);
  float s = p_span;
  // Retract bracket arms cleanly into the corners as the tremor settles so flat themes never pop out.
  float a = p_arm * mix(0.75 + 0.25 * p_pulse, clamp(p_pulse * 1.15, 0.14, 1.0), flatStyle);

  // Main camera corner brackets and mid-edge shutter ticks.
  float dCorner = frameBracketD(uv, s, a, t);
  vec2 q = abs(uv);
  vec2 sideBox = abs(q - vec2(s + t * 0.6, 0.0)) - vec2(t * 1.45, t * 2.2);
  float dSide = length(max(sideBox, vec2(0.0))) + min(max(sideBox.x, sideBox.y), 0.0);
  vec2 tbBox = abs(q - vec2(0.0, s + t * 0.6)) - vec2(t * 2.2, t * 1.45);
  float dTB = length(max(tbBox, vec2(0.0))) + min(max(tbBox.x, tbBox.y), 0.0);
  float dMain = min(dCorner, min(dSide, dTB));

  // Displaced camera-shake echo brackets (offset in opposite directions to communicate rapid vibration).
  vec2 echoOff = clamp(vec2(p_echoX, p_echoY), vec2(-0.18), vec2(0.18));
  float echoMag = length(echoOff);
  float echoT = max(t * 0.72, 0.0005);
  float dEchoA = frameBracketD(uv - echoOff, s * 0.96, a * 0.88, echoT);
  float dEchoB = frameBracketD(uv + echoOff * 0.85, s * 0.98, a * 0.82, echoT * 0.85);
  float dEcho = min(dEchoA, dEchoB);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.55 * px, t) * onAmt;
  float softW = max(p_thick * 1.4, 0.038);

  float mainFill = fillw(dMain, softW) * keep;
  float echoVis = smoothstep(0.004, 0.025, echoMag) * keep;
  float echoFill = fillw(dEcho, softW * 1.2) * echoVis * mix(0.72, 1.0, flatStyle);

  // Inner corner highlight near the four vertices.
  float cornerHot = smoothstep(a * 0.75, a * 0.05, length(q - vec2(s, s)));
  vec3 mainCol = mix(c0, c1, clamp(cornerHot * 0.85 + step(dSide, dCorner) * 0.25, 0.0, 1.0));
  vec3 mainPaint = mix(mainCol, inked(mainCol, dMain), flatStyle * 0.75);

  // Soft electric glow around brackets in soft themes; crisp solid bars in flat themes.
  float glowBand = halo(max(dMain, 0.0), 0.14) * p_bloom * (1.0 - flatStyle) * 0.55 * onAmt * p_pulse;
  float echoGlow = halo(max(dEcho, 0.0), 0.10) * p_bloom * (1.0 - flatStyle) * 0.42 * echoVis * p_pulse;

  float cov = clamp(max(max(mainFill, echoFill), max(glowBand, echoGlow)), 0.0, 1.0);
  // Keep outer frame rim well inside the quad so no hard quad border ever clips.
  float rimClip = 1.0 - smoothstep(0.95, 0.995, max(q.x, q.y));
  cov *= mix(rimClip, step(max(q.x, q.y), 0.985), flatStyle);

  vec3 col = mix(c1, c2, clamp(echoGlow / max(glowBand + echoGlow, 1e-4), 0.0, 1.0));
  col = mix(col, c2, clamp(echoFill, 0.0, 1.0));
  col = mix(col, mainPaint, clamp(mainFill, 0.0, 1.0));
  return vec4(col, cov);
}`,
});

/**
 * Radiant lightning glow & electric corona behind the shaking bolts.
 * Soft themes draw a lush luminous halo with crackling electric rays; flat/pixel themes draw crisp jagged concentric
 * electric bands that scale down cleanly to zero with no semi-transparent grey patch or checkerboard.
 * c0 is the outer electric glow (primary), c1 the corona rays (accent), and c2 the hot inner heart (core).
 */
export const electricCorona = defineShape({
  name: 'electric-corona',
  about: 'A pulsing electric lightning glow and jagged corona that renders softly in glowing themes and as crisp jagged rings in flat themes.',
  params: {
    radius: 0.74,
    rays: 10,
    pulse: 1,
    jag: 0.35,
    bloom: 0.9,
    spin: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatStyle = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float onAmt = mix(smoothstep(0.01, 0.06, p_pulse), step(0.24, p_pulse), flatStyle);
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_spin;

  // Jagged angular corona modulation (kinked triangle waves + subtle seed phase).
  float rayCount = max(4.0, floor(p_rays + 0.5));
  float a1 = abs(fract((ang / 6.2831853) * rayCount + SEED * 3.1) * 2.0 - 1.0);
  float a2 = abs(fract((ang / 6.2831853) * (rayCount * 2.0) - SEED * 5.7 + 0.25) * 2.0 - 1.0);
  float spike = pow(a1 * 0.68 + a2 * 0.32, 1.25);
  float rad = p_radius * (0.28 + 0.72 * p_pulse);
  float jaggedR = rad * (0.72 + p_jag * 0.52 * spike);

  // Soft-theme path: luminous multi-role radial electric glow + bright corona rays + hot core.
  float outerSoft = pow(clamp(1.0 - r / max(jaggedR * 1.28, 0.05), 0.0, 1.0), 1.65) * (0.65 + 0.35 * p_bloom);
  float raySoft = pow(clamp(1.0 - r / max(jaggedR * 1.04, 0.05), 0.0, 1.0), 1.35) * (0.45 + 0.55 * spike);
  float coreSoft = pow(clamp(1.0 - r / max(rad * 0.46, 0.04), 0.0, 1.0), 1.8);
  // Smooth falloff to exact 0 before the quad edge.
  float softEdge = 1.0 - smoothstep(0.82, 0.99, r);
  float softAlpha = clamp((outerSoft * 0.68 + raySoft * 0.42 + coreSoft * 0.45) * p_pulse * softEdge, 0.0, 0.88);
  vec3 softCol = mix(c0, c1, clamp(raySoft * 1.15, 0.0, 1.0));
  softCol = mix(softCol, c2, clamp(coreSoft * 0.9, 0.0, 1.0));

  // Flat/pixel-theme path: crisp solid jagged corona shell + inner accent burst + hot centre (zero low-alpha haze).
  float dOuter = r - min(0.92, jaggedR * 0.94);
  float dMid = r - min(0.76, rad * (0.52 + p_jag * 0.34 * a1));
  float dCore = r - min(0.42, rad * (0.26 + 0.12 * a2));
  float fOuter = fillw(dOuter, 0.22) * onAmt;
  float fMid = fillw(dMid, 0.18) * onAmt;
  float fCore = fillw(dCore, 0.14) * onAmt;

  // Hollow ring cutout in flat themes when pulsing down so the aura stays light and never covers the bolts as a heavy blob.
  float flatCov = clamp(max(fOuter, max(fMid, fCore)), 0.0, 1.0);
  vec3 flatCol = inked(c0, dOuter);
  flatCol = mix(flatCol, c1, fMid);
  flatCol = mix(flatCol, c2, fCore);

  vec3 col = mix(softCol, flatCol, flatStyle);
  float alpha = mix(softAlpha * onAmt, flatCov, flatStyle);
  return vec4(col, alpha);
}`,
});

/**
 * Kinetic camera-shake smear bands along the viewport margins: sharp opposing motion-jolt bars that snap back and
 * forth in sync with the damped camera tremor.
 * c0 is the main kinetic streak (accent), c1 the trailing echo streak (secondary), and c2 the hot inner tip (core).
 */
export const tremorBands = defineShape({
  name: 'tremor-bands',
  about: 'Opposing kinetic shake-smear bars flanking the viewport edges that snap back and forth with the camera tremor.',
  params: {
    spread: 0.74,
    reach: 0.36,
    thick: 0.046,
    offset: 0,
    pulse: 1,
    slant: 0.12,
  },
  thin: 'thick',
  glsl: `float barDist(vec2 p, vec2 centre, vec2 halfSize) {
  vec2 d = abs(p - centre) - halfSize;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  float flatStyle = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float onAmt = mix(smoothstep(0.01, 0.08, p_pulse), step(0.2, p_pulse), flatStyle);
  float t = max(p_thick * 0.5 * mix(p_pulse, 0.52 + 0.48 * p_pulse, flatStyle), 0.001);
  float r = clamp(p_reach * (0.52 + 0.48 * p_pulse), 0.04, 0.46);
  float sp = clamp(p_spread, 0.45, 0.88);
  float sh = clamp(p_offset, -0.22, 0.22);

  // Subtle diagonal slant so the tremor lines feel electric and kinetic.
  vec2 p = vec2(uv.x, uv.y - uv.x * p_slant);

  // Primary outer left/right horizontal jolt bands (3 staggered pairs).
  float xSide = sp - r * 0.32 + sh * 0.55;
  float dL1 = barDist(p, vec2(-xSide, 0.46), vec2(r * 0.54, t));
  float dR1 = barDist(p, vec2(xSide, -0.46), vec2(r * 0.54, t));
  float dL2 = barDist(p, vec2(-(sp - r * 0.22 - sh * 0.45), -0.14), vec2(r * 0.42, t * 0.85));
  float dR2 = barDist(p, vec2(sp - r * 0.22 - sh * 0.45, 0.14), vec2(r * 0.42, t * 0.85));
  float dPrimary = min(min(dL1, dR1), min(dL2, dR2));

  // Secondary opposing tremor echo bands slightly offset in X and Y.
  float dE1 = barDist(p, vec2(-(sp - r * 0.14 - sh * 0.72), 0.62), vec2(r * 0.36, t * 0.76));
  float dE2 = barDist(p, vec2(sp - r * 0.14 - sh * 0.72, -0.62), vec2(r * 0.36, t * 0.76));
  float dE3 = barDist(p, vec2(sh * 0.8, sp), vec2(r * 0.46, t * 0.8));
  float dE4 = barDist(p, vec2(-sh * 0.8, -sp), vec2(r * 0.46, t * 0.8));
  float dSecondary = min(min(dE1, dE2), min(dE3, dE4));

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.5 * px, t) * onAmt;
  float softW = max(p_thick * 1.4, 0.036);

  float fPrim = fillw(dPrimary, softW) * keep;
  float fSec = fillw(dSecondary, softW * 1.1) * keep;
  float fHot = fillw(dPrimary + t * 0.45, softW * 0.7) * keep;

  float haloP = halo(max(dPrimary, 0.0), 0.12) * (1.0 - flatStyle) * 0.5 * onAmt * p_pulse;
  float haloS = halo(max(dSecondary, 0.0), 0.10) * (1.0 - flatStyle) * 0.4 * onAmt * p_pulse;

  float rimClip = 1.0 - smoothstep(0.95, 0.995, max(abs(uv.x), abs(uv.y)));
  float cov = clamp(max(max(fPrim, fSec), max(haloP, haloS)), 0.0, 1.0) * mix(rimClip, 1.0, flatStyle);

  vec3 col = mix(c1, c0, clamp(haloP / max(haloP + haloS, 1e-4), 0.0, 1.0));
  col = mix(col, mix(c1, inked(c1, dSecondary), flatStyle * 0.35), fSec);
  col = mix(col, mix(c0, inked(c0, dPrimary), flatStyle * 0.35), fPrim);
  col = mix(col, c2, fHot * 0.55);
  return vec4(col, cov);
}`,
});
