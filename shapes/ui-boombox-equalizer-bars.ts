// Boombox Equalizer Bars shapes: a retro 1980s smoked stereo faceplate bezel, discrete O(1)
// segmented LED bar columns, and luminous floating peak-hold LED markers.
import { defineShape } from '../core/define.ts';

const EQ_MATH_GLSL = `
float eqRaw(float u, float speed, float colPhase) {
  float ph = 6.2831853 * u * speed;
  float bar = 6.2831853 * u;
  float w1 = 0.5 + 0.5 * sin(ph + colPhase);
  float w2 = 0.5 + 0.5 * sin(ph * 2.0 - colPhase * 1.45);
  float groove = 0.5 + 0.5 * sin(bar + colPhase * 0.85);
  return clamp(0.14 + 0.46 * pow(w1, 1.35) + 0.2 * w2 + 0.18 * groove, 0.14, 0.96);
}
vec2 eqColState(float colIdx, float speed, float hold, float seedA) {
  float sp = max(1.0, floor(speed + 0.5));
  float cp = colIdx * 1.24 + seedA;
  float cur = eqRaw(U, sp, cp);
  float dt = 0.105 / sp;
  float p1 = eqRaw(U - dt, sp, cp);
  float p2 = eqRaw(U - dt * 2.1, sp, cp);
  float p3 = eqRaw(U - dt * 3.2, sp, cp);
  float peak = max(cur, mix(cur, max(p1, max(p2, p3)) + 0.08 * hold, clamp(hold, 0.0, 1.0)));
  return vec2(cur, clamp(peak, 0.18, 0.99));
}
float sdRoundBoxEq(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

/**
 * Recessed 1980s boombox equalizer faceplate bezel with brushed frame, glass window rim,
 * and left/right decibel scale tick marks.
 * c0 = dark smoked faceplate body (secondary), c1 = outer frame & dB tick marks (primary),
 * c2 = inner glass rim & corner screws (accent).
 */
export const boomboxEqBezel = defineShape({
  name: 'boombox-eq-bezel',
  about: 'A retro boombox equalizer faceplate bezel with smoked display window, brushed frame and decibel scale ticks.',
  params: { open: 1, pulse: 0.4, bloom: 1 },
  thin: '',
  glsl: `${EQ_MATH_GLSL}
vec4 shape(vec2 uv) {
  if (p_open < 0.06) return vec4(0.0);
  float op = clamp(p_open, 0.0, 1.0);
  float pls = clamp(p_pulse, 0.0, 1.0);

  // Outer stereo bezel inset inside [-0.82, 0.82] x [-0.68, 0.68] so bloom and ink never clip.
  vec2 outerHalf = vec2(0.80, 0.64) * op;
  float dOuter = sdRoundBoxEq(uv, outerHalf, 0.075 * op);
  float outerFill = fill(dOuter);
  float softHalo = EDGE * 0.32 * p_bloom * (0.45 + 0.55 * pls) * halo(max(dOuter, 0.0), 0.16 * op);
  if (outerFill < 0.002 && softHalo < 0.002) return vec4(0.0);

  // Recessed smoked LED window inside the outer chassis frame.
  vec2 winHalf = vec2(0.66, 0.50) * op;
  float dWin = sdRoundBoxEq(uv, winHalf, 0.04 * op);
  float winFill = fillw(dWin, 0.1) * outerFill;
  float rimW = max(0.026 * op, PIXEL * 1.15);
  float rimM = fillw(abs(dWin) - rimW * 0.5, 0.06) * outerFill;

  // Horizontal brushed aluminium grain on outer housing, darker smoked backing inside the LED window.
  float brush = vnoise(vec2(uv.x * 3.0, uv.y * 28.0));
  vec3 chassisCol = c0 * (0.72 + 0.18 * brush);
  // Subtle diagonal glass reflection sheen across the smoked display window.
  float sheen = smoothstep(0.32, 0.72, uv.x * 0.55 + uv.y * 0.75 + 0.18) * (EDGE < 0.2 ? 0.16 : 0.24);
  vec3 windowCol = mix(c0 * 0.44, mix(c0, c1, 0.35), sheen + pls * 0.12);

  // Decibel scale tick marks running vertically along the left and right bezel margins.
  float inTickX = step(0.69 * op, abs(uv.x)) * step(abs(uv.x), 0.76 * op);
  float inTickY = step(abs(uv.y), 0.46 * op);
  float tickCell = fract((uv.y / max(0.92 * op, 0.05) + 0.5) * 6.0);
  float tickM = inTickX * inTickY * step(abs(tickCell - 0.5), 0.14) * outerFill;

  // Four corner chassis hex rivets.
  float dRivet = length(abs(uv) - vec2(0.73, 0.57) * op) - max(0.028 * op, PIXEL * 1.1);
  float rivetM = fillw(dRivet, 0.06) * outerFill;

  vec3 col = mix(chassisCol, windowCol, winFill);
  col = mix(col, c1, rimM * 0.9);
  col = mix(col, c2, max(tickM * 0.95, max(rivetM * 0.95, fillw(abs(dOuter + 0.032 * op) - 0.026 * op, 0.06) * outerFill * 0.85)));

  float a = max(outerFill, softHalo);
  vec3 finalCol = mix(c1, inked(col, dOuter), clamp(outerFill / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalCol, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Discrete segmented LED equalizer bar columns rising and falling from the bottom of the display.
 * c0 = lower/mid LED segments (primary), c1 = upper hot-zone LED segments (accent),
 * c2 = peak-zone LED highlight (core).
 */
export const boomboxLedColumns = defineShape({
  name: 'boombox-led-columns',
  about: 'Segmented multi-column boombox LED equalizer bars lighting bottom-to-top in harmonic musical waves.',
  params: { bars: 5, segs: 8, speed: 2, hold: 0.72, glow: 1.15, open: 1, bloom: 1 },
  thin: '',
  glsl: `${EQ_MATH_GLSL}
vec4 shape(vec2 uv) {
  if (p_open < 0.06) return vec4(0.0);
  float op = clamp(p_open, 0.0, 1.0);
  float cols = clamp(floor(p_bars + 0.5), 2.0, 8.0);
  float segs = clamp(floor(p_segs + 0.5), 3.0, 12.0);
  float g = clamp(p_glow, 0.25, 2.2);
  float seedA = fract(PLAY * 17.31) * 6.2831853;

  // Map inside the smoked display window [-0.61, 0.61] x [-0.45, 0.45].
  vec2 win = vec2(0.61, 0.45) * op;
  vec2 norm = (uv / max(win, vec2(0.02))) * 0.5 + 0.5;
  if (norm.x < 0.0 || norm.x > 1.0 || norm.y < 0.0 || norm.y > 1.0) return vec4(0.0);

  float colIdx = min(cols - 1.0, floor(norm.x * cols));
  float segIdx = min(segs - 1.0, floor(norm.y * segs));
  vec2 cell = vec2(fract(norm.x * cols), fract(norm.y * segs)) - 0.5;

  // Crisp LED brick SDF inside each grid cell with clean horizontal & vertical spacing.
  vec2 brickHalf = vec2(0.38, 0.34);
  vec2 q = abs(cell) - brickHalf;
  float dBrick = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float brickFill = fillw(dBrick, 0.16);
  float brickHalo = EDGE * p_bloom * min(g, 1.8) * 0.52 * halo(max(dBrick, 0.0), 0.28);

  vec2 st = eqColState(colIdx, p_speed, p_hold, seedA);
  float segFrac = (segIdx + 0.5) / segs;
  float litMask = step(segFrac, st.x);

  // Colour ramp from bottom (c0 primary) -> upper hot zone (c1 accent) -> top crest (c2 core).
  vec3 ledCol = mix(c0, c1, smoothstep(0.26, 0.64, segFrac));
  ledCol = mix(ledCol, c2, smoothstep(0.82, 0.98, segFrac) * 0.62);
  // Subtle LED centre hotspot inside each lit brick.
  float centerHot = 1.0 - smoothstep(0.0, 0.36, length(cell));
  ledCol = mix(ledCol, c2, centerHot * 0.18 * min(g, 1.5));

  float activeA = max(brickFill, brickHalo) * litMask;
  // In soft themes, unlit segments show faint recessed LED sockets; flat themes stay cleanly cut.
  float unlitA = EDGE >= 0.2 ? brickFill * 0.14 * (1.0 - litMask) : 0.0;
  vec3 col = litMask > 0.5 ? ledCol : c0 * 0.42;
  float a = max(activeA, unlitA);
  if (a < 0.002) return vec4(0.0);
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Floating top peak-hold LED markers lingering above each dropping equalizer column before falling.
 * c0 = hot peak cap core (core), c1 = peak-cap accent ring (accent), c2 = bloom spill (primary).
 */
export const boomboxPeakCaps = defineShape({
  name: 'boombox-peak-caps',
  about: 'Floating top peak-hold LED segments that linger above each equalizer column before dropping.',
  params: { bars: 5, segs: 8, speed: 2, hold: 0.72, glow: 1.15, open: 1, bloom: 1 },
  thin: '',
  glsl: `${EQ_MATH_GLSL}
vec4 shape(vec2 uv) {
  if (p_open < 0.06) return vec4(0.0);
  float op = clamp(p_open, 0.0, 1.0);
  float cols = clamp(floor(p_bars + 0.5), 2.0, 8.0);
  float segs = clamp(floor(p_segs + 0.5), 3.0, 12.0);
  float g = clamp(p_glow, 0.25, 2.2);
  float seedA = fract(PLAY * 17.31) * 6.2831853;

  vec2 win = vec2(0.61, 0.45) * op;
  vec2 norm = (uv / max(win, vec2(0.02))) * 0.5 + 0.5;
  if (norm.x < 0.0 || norm.x > 1.0 || norm.y < 0.0 || norm.y > 1.0) return vec4(0.0);

  float colIdx = min(cols - 1.0, floor(norm.x * cols));
  float segIdx = min(segs - 1.0, floor(norm.y * segs));
  vec2 cell = vec2(fract(norm.x * cols), fract(norm.y * segs)) - 0.5;

  vec2 st = eqColState(colIdx, p_speed, p_hold, seedA);
  float peakSeg = min(segs - 1.0, floor(st.y * segs));
  float isPeak = 1.0 - step(0.5, abs(segIdx - peakSeg));
  if (isPeak < 0.5) return vec4(0.0);

  vec2 capHalf = vec2(0.44, 0.35);
  vec2 q = abs(cell) - capHalf;
  float dCap = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float capFill = fillw(dCap, 0.16);
  float capHalo = EDGE * p_bloom * min(g, 1.8) * 0.78 * halo(max(dCap, 0.0), 0.36);

  float a = max(capFill, capHalo);
  if (a < 0.002) return vec4(0.0);
  float coreSpot = 1.0 - smoothstep(0.0, 0.36, length(cell));
  vec3 col = mix(c1, c0, clamp(capFill * (0.42 + 0.42 * coreSpot), 0.0, 1.0));
  col = mix(c2, col, clamp(capFill / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
