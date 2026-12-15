// Telecine transfer bay shapes: a perforated 35mm film strip advancing in 3:2 pulldown cadence,
// rotating toothed sprocket wheels, and optical scanner gate registration brackets.
import { defineShape } from '../core/define.ts';

const BOX_SDF_GLSL = `
float techBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
`;

/**
 * A vertical perforated film strip scrolling with 3:2 pulldown cadence.
 * c0 paints the illuminated film frame windows, c1 the perforated film stock and frame bars,
 * and c2 the sprocket rim highlights and interlaced field comb during held frames.
 */
export const sprocketStrip = defineShape({
  name: 'sprocket-strip',
  about: 'A vertical perforated film strip scrolling through a transfer gate with 3:2 hold highlights and interlaced comb lines.',
  params: {
    /** Film strip half-width in uv units. */
    width: 0.62,
    /** Film strip half-height in uv units. */
    height: 0.84,
    /** Continuous or 3:2-stepped frame scroll offset (in whole frames). */
    scroll: 0,
    /** Sprocket perforations per film frame (2..6). */
    pitch: 4,
    /** 0..1 hold highlight when a frame is held twice in the 3:2 cadence. */
    hold: 0.5,
    /** Strength of horizontal interlaced field comb lines inside the frame window (0.15..1.5). */
    comb: 0.75,
  },
  thin: '',
  glsl: `${BOX_SDF_GLSL}
vec4 shape(vec2 uv) {
  float hw = p_width;
  float hh = p_height;
  float dStrip = techBox(uv, vec2(hw, hh), 0.045);

  // Frame coordinates: each film frame is frameH tall in uv units.
  float frameH = 0.72;
  float fy = (uv.y / frameH) + p_scroll;
  float fLocal = fract(fy) - 0.5; // -0.5..+0.5 inside each film frame
  float fIdx = floor(fy);

  // Inner image window vs outer sprocket tracks (left/right rails).
  float trackX = hw * 0.64;
  float dWindow = techBox(vec2(uv.x, fLocal * frameH), vec2(trackX * 0.88, frameH * 0.39), 0.025);
  float inWindow = fillw(dWindow, 0.25);

  // Left and right perforated sprocket holes (pitch holes per film frame).
  float pitch = clamp(floor(p_pitch + 0.5), 2.0, 6.0);
  float sy = fy * pitch;
  float sLocal = fract(sy) - 0.5;
  float holeX = hw * 0.82;
  float holeW = max(PIXEL * 1.1, hw * 0.11);
  float holeH = max(PIXEL * 1.1, (frameH / pitch) * 0.28);
  vec2 sp = vec2(abs(uv.x) - holeX, sLocal * (frameH / pitch));
  float dHole = techBox(sp, vec2(holeW, holeH), 0.014);
  float isHole = fillw(dHole, 0.18);

  // Highlight rim around each perforation and along the frame bar when held.
  float holeRim = max(stroke(dHole, max(PIXEL * 0.85, 0.014)), EDGE * 0.55 * halo(abs(dHole), 0.032));

  // Interlaced field comb & frame registration markings inside the illuminated picture window.
  float combFreq = mix(22.0, 10.0, step(0.5, PIXEL * 100.0));
  float combWave = 0.5 + 0.5 * sin(uv.y * combFreq * 3.14159265 + p_hold * 3.14159265);
  float combAmt = clamp(p_comb * 0.42 * (0.45 + 0.55 * p_hold), 0.0, 0.75) * combWave;

  // Alternating frame cadence markings (left/upper bar vs right/lower bar) so every 3:2 frame tug reads unmistakably.
  float parity = mod(abs(fIdx), 2.0);
  vec2 pipPos = vec2(uv.x - mix(-trackX * 0.36, trackX * 0.36, parity), fLocal * frameH - mix(frameH * 0.12, -frameH * 0.12, parity));
  float dPip = techBox(pipPos, vec2(trackX * 0.28, frameH * 0.085), 0.014);
  float inPip = fillw(dPip, 0.18);

  // Colour composition: c1 (secondary) film stock & tracks, c0 (primary) lit frame windows, c2 (accent) sprocket rims, pips & comb.
  vec3 frameCol = mix(c0, c2, combAmt * 0.55);
  frameCol = mix(frameCol, c2, inPip * (0.55 + 0.35 * p_hold));
  vec3 stockCol = mix(c1, c2, holeRim * (0.52 + 0.38 * p_hold));
  vec3 col = mix(stockCol, frameCol, inWindow);

  // Punch crisp perforations cleanly out of the film stock (leaving slight luminous glow in soft themes).
  float stripBody = fill(dStrip) * (1.0 - isHole * (1.0 - 0.18 * EDGE));
  float outerHalo = EDGE * 0.38 * halo(max(dStrip, 0.0), 0.14) * (1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y))));
  float cover = max(stripBody, outerHalo);
  vec3 finalRgb = mix(c2, inked(col, max(dStrip, -dHole)), clamp(stripBody / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A rotating toothed telecine sprocket wheel that tugs the film strip forward on each pulldown tick.
 * c0 paints the wheel rim and teeth, c1 the recessed hub plate, and c2 the lit axle and tooth glint.
 */
export const sprocketWheel = defineShape({
  name: 'sprocket-wheel',
  about: 'A toothed telecine sprocket gear that turns in step with the film perforations.',
  params: {
    /** Outer wheel radius in uv units. */
    radius: 0.72,
    /** Number of sprocket teeth around the gear (6..12). */
    teeth: 8,
    /** Rotation angle in radians, animated in 3:2 cadence by the effect. */
    rot: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) - p_rot;
  float nTeeth = clamp(floor(p_teeth + 0.5), 6.0, 12.0);
  float toothWave = smoothstep(0.15, 0.65, cos(ang * nTeeth));
  float outerR = p_radius * (0.82 + 0.18 * toothWave);
  float dOuter = r - outerR;
  float dAxle = r - p_radius * 0.24;
  float dRing = abs(r - p_radius * 0.55) - p_radius * 0.07;

  float body = fill(dOuter) * (1.0 - fillw(dAxle, 0.25) * 0.85);
  float inHub = fillw(r - p_radius * 0.64, 0.25);
  float onRing = fillw(dRing, 0.22);
  vec3 col = mix(c0, c1, inHub);
  col = mix(col, c2, clamp(max(onRing * 0.75, toothWave * smoothstep(p_radius * 0.72, outerR, r) * 0.65), 0.0, 1.0));

  float haloA = EDGE * 0.35 * halo(max(dOuter, 0.0), 0.14) * (1.0 - smoothstep(0.84, 0.99, r));
  float cover = max(body, haloA);
  vec3 finalRgb = mix(c2, inked(col, dOuter), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Optical telecine scanner gate: four crisp registration corner brackets and side timing ticks framing the active window.
 * c0 paints the illuminated gate brackets, c1 the hot core highlight, and c2 the subtle outer bloom.
 */
export const scannerGate = defineShape({
  name: 'scanner-gate',
  about: 'Four crisp optical scanner corner brackets and registration ticks framing the active telecine aperture.',
  params: {
    /** Half-width of the gate frame in uv units. */
    width: 0.76,
    /** Half-height of the gate frame in uv units. */
    height: 0.52,
    /** Bracket stroke thickness in uv units. */
    thick: 0.045,
    /** 0..1 brighten pulse when the scanner locks onto a held frame. */
    pulse: 0.5,
  },
  glsl: `${BOX_SDF_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float t = max(p_thick, 1.0 * PIXEL);
  float hw = p_width;
  float hh = p_height;
  float dRect = abs(techBox(uv, vec2(hw, hh), 0.03)) - t * 0.5;

  // Keep only the four crisp L-shaped optical corner brackets plus side registration pips.
  float gapX = hw * 0.42;
  float gapY = hh * 0.34;
  float cutX = gapX - abs(uv.x);
  float cutY = gapY - abs(uv.y);
  float dBrackets = max(dRect, max(cutX, cutY));

  // Side centre registration tick marks (left & right of the optical gate).
  vec2 tickP = vec2(abs(uv.x) - (hw + t * 0.8), uv.y);
  float dTick = techBox(tickP, vec2(t * 1.4, t * 0.45), 0.008);
  float d = min(dBrackets, dTick);

  float solidCov = fill(d) * step(0.75 * px, t);
  float softCov = max(fill(d), EDGE * 0.55 * (0.65 + 0.35 * p_pulse) * halo(max(d, 0.0), t * 1.35 + 0.018) * (1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)))));
  float a = mix(solidCov, softCov, smoothstep(0.08, 0.28, EDGE));
  float inkD = d * max(1.0, 0.14 / max(t, 1e-4));
  vec3 rgb = mix(c0, c1, clamp(0.25 + 0.45 * p_pulse, 0.0, 0.85));
  return vec4(inked(rgb, inkD), a);
}`,
});
