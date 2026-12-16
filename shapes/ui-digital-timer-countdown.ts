// Custom shapes for ui.digital-timer-countdown:
// 1. timerBezel: sleek beveled digital timer casing with corner brackets, recessed display cavity, bar slot and blinking status LED.
// 2. timerDigits: analytical three-digit 7-segment LED countdown display (0:05..0:00) with blinking colon and hot filament core.
// 3. timerProgressBar: segmented horizontal LED countdown bar extinguishing block by block as the timer runs down.
// 4. timerPulseFrame: expanding rounded-rectangle alert ring radiating outward from the timer casing on each blink beat.
import { defineShape } from '../core/define.ts';

/** Beveled horizontal digital timer casing with recessed display screen, progress bar tray and blinking status jewel. */
export const timerBezel = defineShape({
  name: 'timer-bezel',
  about:
    'A beveled digital timer housing with recessed display cavity, corner mounting tabs, progress bar slot and blinking warning LED. ' +
    'c0 paints the casing body, c1 the mounting tabs and status jewel, c2 the inner rim light and LED bleed.',
  params: {
    /** Blink pulse intensity 0..1. */
    blink: 0.8,
    /** Urgent zero-alarm intensity 0..1. */
    alarm: 0,
    /** Open/close scale envelope 0..1 (shrinks cleanly to 0 for flat themes). */
    open: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft themes. */
    solid: 0,
    /** Chunky line multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxTimer(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.04) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = vec2(uv.x * ASPECT, uv.y) / max(op, 0.04);

  // Outer beveled timer housing centered in isotropic space (ASPECT ~ 1.58).
  float boxW = 1.32;
  float boxH = 0.78;
  float dHousing = sdBoxTimer(q, vec2(boxW, boxH), 0.11);

  // Inner raised faceplate bevel.
  float dPlate = sdBoxTimer(q, vec2(boxW - 0.09, boxH - 0.09), 0.075);

  // Recessed dark LED display cavity (top/center area).
  vec2 winC = vec2(0.0, 0.08);
  vec2 winHalf = vec2(1.12, 0.45);
  float dWindow = sdBoxTimer(q - winC, winHalf, 0.055);
  float dWinRim = abs(dWindow) - max(0.026 * p_line, PIXEL * 0.92);

  // Lower recessed slot for the segmented countdown progress bar.
  vec2 barC = vec2(0.0, -0.54);
  vec2 barHalf = vec2(1.08, 0.11);
  float dBarSlot = sdBoxTimer(q - barC, barHalf, 0.032);

  // Four corner mounting bolts/brackets in accent color (c1).
  vec2 boltP = abs(q) - vec2(1.19, 0.64);
  float dBolts = sdBoxTimer(boltP, vec2(0.055, 0.045), 0.018);

  // Top-right blinking warning status LED jewel and top-left timer badge strip.
  vec2 ledPos = vec2(0.96, 0.635);
  float ledR = 0.068 * (0.9 + 0.18 * clamp(p_blink, 0.0, 1.0));
  float dLed = length(q - ledPos) - ledR;
  float dBadge = sdBoxTimer(q - vec2(-0.84, 0.635), vec2(0.24, 0.038), 0.018);

  float blink = clamp(p_blink, 0.0, 1.0);
  float alarm = clamp(p_alarm, 0.0, 1.0);

  float mHousing = fillw(dHousing, 0.12);
  float mPlate = fillw(dPlate, 0.10) * mHousing;
  float mWindow = fillw(dWindow, 0.09) * mPlate;
  float mWinRim = fillw(dWinRim, 0.065) * mPlate;
  float mBarSlot = fillw(dBarSlot, 0.07) * mPlate;
  float mBolts = fillw(dBolts, 0.06) * mHousing;
  float mLed = fillw(dLed, 0.065) * mHousing;
  float mBadge = fillw(dBadge, 0.06) * mHousing;

  // Base casing tones derived purely from c0/c1/c2 so any game recolour transforms the entire casing.
  vec3 bodyCol = c0;
  vec3 plateCol = mix(c0, c1, 0.24);
  vec3 cavityCol = c0 * (S > 0.5 ? 0.28 : 0.16);

  vec3 col = bodyCol;
  float alpha = 0.0;

  if (mHousing > 0.001) {
    col = bodyCol;
    alpha = max(alpha, mHousing);
  }
  if (mPlate > 0.001) {
    col = mix(col, plateCol, mPlate);
    alpha = max(alpha, mPlate);
  }
  if (mWindow > 0.001) {
    vec3 wCol = mix(cavityCol, c2, (0.06 + 0.14 * alarm) * blink);
    col = mix(col, wCol, mWindow);
    alpha = max(alpha, mWindow);
  }
  if (mBarSlot > 0.001) {
    col = mix(col, cavityCol, mBarSlot);
    alpha = max(alpha, mBarSlot);
  }
  if (mWinRim > 0.001) {
    vec3 rimCol = mix(c1, c2, 0.45 + 0.45 * max(blink, alarm));
    col = mix(col, rimCol, mWinRim);
    alpha = max(alpha, mWinRim);
  }
  if (mBolts > 0.001) {
    col = mix(col, c1, mBolts * 0.94);
    alpha = max(alpha, mBolts);
  }
  if (mBadge > 0.001) {
    col = mix(col, mix(c1, c2, 0.4 * blink), mBadge * 0.92);
    alpha = max(alpha, mBadge);
  }
  if (mLed > 0.001) {
    vec3 ledCol = mix(c1, c2, 0.35 + 0.65 * max(blink, alarm));
    col = mix(col, ledCol, mLed);
    alpha = max(alpha, mLed);
  }

  // Soft-theme warm LED spill across the inner bevel only (never washing out the dark recessed display cavity).
  float spill = (1.0 - S) * exp(-max(dWindow, 0.0) * 4.5) * (0.30 + 0.28 * alarm) * blink * mHousing * (1.0 - mWindow);
  float ledSpill = (1.0 - S) * exp(-max(dLed, 0.0) * 6.0) * 0.45 * max(blink, alarm) * mHousing * (1.0 - mWindow);
  col = mix(col, c2, clamp(spill + ledSpill, 0.0, 0.62));

  float outerGlow = (1.0 - S) * EDGE * (0.18 + 0.24 * alarm) * halo(max(dHousing, 0.0), 0.09);
  if (outerGlow > alpha) {
    col = c2;
    alpha = outerGlow;
  }

  float inkD = min(dHousing, max(dHousing, min(dWindow * 1.35, min(dBarSlot * 1.4, dLed * 1.4))));
  col = inked(col, inkD);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Crisp analytical three-digit 7-segment LED readout (M:SS) with blinking colon and hot filament core. */
export const timerDigits = defineShape({
  name: 'timer-digits',
  about:
    'A three-digit seven-segment digital timer readout (0:05 down to 0:00) with a blinking colon and glowing segments. ' +
    'c0 paints the lit LED segments, c1 the blinking colon and trim, c2 the hot inner filament core.',
  params: {
    /** Minutes digit 0..9. */
    mins: 0,
    /** Tens of seconds digit 0..9. */
    tens: 0,
    /** Ones of seconds digit 0..9. */
    ones: 5,
    /** Digit blink brightness pulse 0..1. */
    blink: 1,
    /** Colon blink brightness 0..1 (drops low/off on off-beats). */
    colon: 1,
    /** Segment thickness and LED halo bleed 0.4..1.85. */
    glowAmt: 1,
    /** Open/close scale envelope 0..1. */
    open: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line/chunk multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdSegHD(vec2 p, float halfL, float halfT) {
  vec2 q = abs(p) - vec2(halfL, halfT);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdSegVD(vec2 p, float halfT, float halfL) {
  vec2 q = abs(p) - vec2(halfT, halfL);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdSevenSeg(vec2 p, float dVal, float segW, float segH, float thk) {
  float dig = clamp(floor(dVal + 0.5), 0.0, 9.0);
  float is0 = 1.0 - step(0.5, abs(dig - 0.0));
  float is1 = 1.0 - step(0.5, abs(dig - 1.0));
  float is2 = 1.0 - step(0.5, abs(dig - 2.0));
  float is3 = 1.0 - step(0.5, abs(dig - 3.0));
  float is4 = 1.0 - step(0.5, abs(dig - 4.0));
  float is5 = 1.0 - step(0.5, abs(dig - 5.0));
  float is6 = 1.0 - step(0.5, abs(dig - 6.0));
  float is7 = 1.0 - step(0.5, abs(dig - 7.0));
  float is8 = 1.0 - step(0.5, abs(dig - 8.0));
  float is9 = 1.0 - step(0.5, abs(dig - 9.0));

  float onA = clamp(is0 + is2 + is3 + is5 + is6 + is7 + is8 + is9, 0.0, 1.0);
  float onB = clamp(is0 + is1 + is2 + is3 + is4 + is7 + is8 + is9, 0.0, 1.0);
  float onC = clamp(is0 + is1 + is3 + is4 + is5 + is6 + is7 + is8 + is9, 0.0, 1.0);
  float onD = clamp(is0 + is2 + is3 + is5 + is6 + is8 + is9, 0.0, 1.0);
  float onE = clamp(is0 + is2 + is6 + is8, 0.0, 1.0);
  float onF = clamp(is0 + is4 + is5 + is6 + is8 + is9, 0.0, 1.0);
  float onG = clamp(is2 + is3 + is4 + is5 + is6 + is8 + is9, 0.0, 1.0);

  float hLen = segW * 0.78;
  float vLen = segH * 0.74;
  float d = 2.0;
  if (onA > 0.5) d = min(d, sdSegHD(p - vec2(0.0, segH * 2.0), hLen, thk));
  if (onB > 0.5) d = min(d, sdSegVD(p - vec2(segW, segH), thk, vLen));
  if (onC > 0.5) d = min(d, sdSegVD(p - vec2(segW, -segH), thk, vLen));
  if (onD > 0.5) d = min(d, sdSegHD(p - vec2(0.0, -segH * 2.0), hLen, thk));
  if (onE > 0.5) d = min(d, sdSegVD(p - vec2(-segW, -segH), thk, vLen));
  if (onF > 0.5) d = min(d, sdSegVD(p - vec2(-segW, segH), thk, vLen));
  if (onG > 0.5) d = min(d, sdSegHD(p, hLen, thk));
  return d;
}
float sdAllSevenSeg(vec2 p, float segW, float segH, float thk) {
  float hLen = segW * 0.78;
  float vLen = segH * 0.74;
  float d = sdSegHD(p - vec2(0.0, segH * 2.0), hLen, thk);
  d = min(d, sdSegVD(p - vec2(segW, segH), thk, vLen));
  d = min(d, sdSegVD(p - vec2(segW, -segH), thk, vLen));
  d = min(d, sdSegHD(p - vec2(0.0, -segH * 2.0), hLen, thk));
  d = min(d, sdSegVD(p - vec2(-segW, -segH), thk, vLen));
  d = min(d, sdSegVD(p - vec2(-segW, segH), thk, vLen));
  d = min(d, sdSegHD(p, hLen, thk));
  return d;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.04) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float blink = clamp(p_blink, 0.0, 1.0);
  float colonB = clamp(p_colon, 0.0, 1.0);
  float glowAmt = clamp(p_glowAmt, 0.4, 1.85);

  vec2 q = vec2(uv.x * ASPECT, uv.y) / max(op, 0.04);

  // Subtle italic LED slant for authentic digital clock character.
  vec2 qs = vec2(q.x - q.y * 0.09, q.y);

  float segW = 0.30;
  float segH = 0.275;
  float thk = max((0.056 + 0.026 * glowAmt) * (0.74 + 0.26 * blink) * p_line, PIXEL * 0.95);

  vec2 pMin = qs - vec2(-1.24, 0.0);
  vec2 pTens = qs - vec2(0.24, 0.0);
  vec2 pOnes = qs - vec2(1.26, 0.0);

  float dMin = sdSevenSeg(pMin, p_mins, segW, segH, thk);
  float dTens = sdSevenSeg(pTens, p_tens, segW, segH, thk);
  float dOnes = sdSevenSeg(pOnes, p_ones, segW, segH, thk);
  float dDigits = min(dMin, min(dTens, dOnes));

  // Blinking two-dot digital colon between minutes and seconds.
  vec2 pCol = qs - vec2(-0.50, 0.0);
  float dotHalf = max((0.068 + 0.022 * glowAmt) * (0.68 + 0.32 * colonB) * p_line, PIXEL * 1.0);
  float dDotTop = sdSegHD(pCol - vec2(0.0, 0.24), dotHalf, dotHalf);
  float dDotBot = sdSegHD(pCol - vec2(0.0, -0.24), dotHalf, dotHalf);
  float dColon = min(dDotTop, dDotBot);

  // Soft-theme faint unlit ghost segments ("8:88" LCD/LED matrix backing) for authentic hardware depth.
  float ghostAlpha = 0.0;
  if (S < 0.5) {
    float gThk = thk * 0.72;
    float dGhost = min(
      sdAllSevenSeg(pMin, segW, segH, gThk),
      min(sdAllSevenSeg(pTens, segW, segH, gThk), sdAllSevenSeg(pOnes, segW, segH, gThk))
    );
    ghostAlpha = fillw(dGhost, 0.08) * 0.13;
  }

  float mDigits = fillw(dDigits, 0.07);
  float mCore = fillw(dDigits + thk * 0.44, 0.055);
  float colonShow = (S > 0.5) ? step(0.35, colonB) : (0.16 + 0.84 * colonB);
  float mColon = fillw(dColon, 0.07) * colonShow;
  float mColonCore = fillw(dColon + dotHalf * 0.42, 0.055) * colonShow;

  vec3 col = c0 * 0.55;
  float alpha = ghostAlpha;

  if (mDigits > 0.001) {
    vec3 segCol = mix(c0, c2, 0.22 + 0.42 * blink);
    float dA = mDigits * (S > 0.5 ? 1.0 : (0.58 + 0.42 * blink));
    col = mix(col, segCol, clamp(dA / max(dA + alpha, 0.001), 0.0, 1.0));
    alpha = max(alpha, dA);
  }
  if (mCore > 0.001) {
    col = mix(col, c2, mCore * (0.42 + 0.48 * blink));
    alpha = max(alpha, mCore);
  }
  if (mColon > 0.001) {
    vec3 colTint = mix(c1, c2, 0.25 + 0.45 * colonB);
    col = mix(col, colTint, mColon);
    alpha = max(alpha, mColon);
  }
  if (mColonCore > 0.001) {
    col = mix(col, c2, mColonCore * 0.65 * colonB);
    alpha = max(alpha, mColonCore);
  }

  // Luminous LED halo bleed in soft themes.
  float dLit = (colonB > 0.35) ? min(dDigits, dColon) : dDigits;
  float haloR = 0.14 + 0.14 * glowAmt * (0.40 + 0.60 * blink);
  float ledHalo = (1.0 - S) * EDGE * clamp(0.46 * glowAmt * (0.34 + 0.66 * blink), 0.14, 0.84) * halo(max(dLit, 0.0), haloR);
  if (ledHalo > alpha) {
    col = mix(c0, c1, 0.20 * colonB);
    alpha = ledHalo;
  }

  // Gentle ink outline in toon so thin 7-segment bars stay vivid instead of filling with black ink.
  float dInk = (colonShow > 0.5) ? min(dDigits, dColon) : dDigits;
  col = inked(col, dInk * max(1.0, 0.11 / max(thk, 0.015)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Segmented horizontal LED countdown bar extinguishing block by block from right to left. */
export const timerProgressBar = defineShape({
  name: 'timer-progress-bar',
  about:
    'A horizontal row of discrete LED countdown blocks that empty from right to left as time runs out and flash at zero. ' +
    'c0 paints the active countdown blocks, c1 the leading active tip and alarm flash, c2 the dim spent block track.',
  params: {
    /** Remaining fraction 1..0 (counts down toward 0). */
    remain: 0.7,
    /** Number of discrete LED blocks 4..14. */
    segments: 8,
    /** Blink intensity 0..1. */
    blink: 0.8,
    /** Zero-alarm flash 0..1. */
    alarm: 0,
    /** Open/close scale envelope 0..1. */
    open: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float sdBarBlock(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.04) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = vec2(uv.x * ASPECT, uv.y) / max(op, 0.04);

  float segs = clamp(floor(p_segments + 0.5), 4.0, 14.0);
  float remain = clamp(p_remain, 0.0, 1.0);
  float blink = clamp(p_blink, 0.0, 1.0);
  float alarm = clamp(p_alarm, 0.0, 1.0);

  // Total horizontal bar span inside the quad (ASPECT ~ 5.7 -> span ±4.85).
  float span = 4.75;
  float pitch = (span * 2.0) / segs;
  float gx = (q.x + span) / pitch;
  float idx = clamp(floor(gx), 0.0, segs - 1.0);
  float cx = -span + (idx + 0.5) * pitch;

  float blockHalfW = max(pitch * 0.37, PIXEL * 0.9);
  float blockHalfH = max(0.46, PIXEL * 0.95);
  float dBlock = (abs(q.x) <= span + 0.08)
    ? sdBarBlock(vec2(q.x - cx, q.y), vec2(blockHalfW, blockHalfH), min(0.12, blockHalfW * 0.35))
    : 2.0;

  float mBlock = fillw(dBlock, 0.12);
  if (mBlock <= 0.001 && S > 0.5) return vec4(0.0);

  // Determine whether this block is still lit, is the blinking leading edge, or is spent.
  float litCount = remain * segs;
  float isLit = step(idx + 0.05, litCount);
  float isLead = isLit * (1.0 - step(idx + 1.05, litCount));

  // During zero alarm, all blocks flash together in urgent warning colour.
  float flashAll = step(0.15, alarm);
  float isOn = max(isLit, flashAll);

  vec3 spentCol = c2 * (S > 0.5 ? 0.58 : 0.45);
  vec3 litCol = mix(c0, c1, 0.25 + 0.45 * isLead * blink + 0.55 * alarm);
  vec3 col = mix(spentCol, litCol, isOn);

  float alpha = 0.0;
  if (isOn > 0.5) {
    alpha = mBlock * (S > 0.5 ? 1.0 : (0.76 + 0.24 * blink));
  } else {
    // Keep spent slots subtly visible as crisp recessed LED ticks in both soft and flat themes.
    alpha = mBlock * (S > 0.5 ? 0.88 : 0.36);
  }

  float barGlow = (1.0 - S) * EDGE * isOn * (0.34 + 0.30 * max(blink, alarm)) * halo(max(dBlock, 0.0), 0.32);
  if (barGlow > alpha) {
    col = mix(c0, c1, 0.35 + 0.45 * alarm);
    alpha = barGlow;
  }

  col = inked(col, dBlock * 1.35);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Expanding rounded-rectangle alert frame pulsing outward from the digital timer on each blink beat and at zero. */
export const timerPulseFrame = defineShape({
  name: 'timer-pulse-frame',
  about:
    'A rounded rectangular alert pulse frame radiating cleanly outward from the digital timer casing on blink beats and at zero. ' +
    'c0 paints the alert ring, c1 the corner bracket accents, c2 the hot inner rim.',
  params: {
    /** Expansion progress 0..1. */
    expand: 0.4,
    /** Stroke thickness scale 0..1 (reaches 0 cleanly between beats). */
    width: 0.8,
    /** Urgent zero-alarm intensity 0..1. */
    alarm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Chunky line multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdPulseBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float w = clamp(p_width, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (w <= (S > 0.5 ? 0.16 : 0.02)) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float e = clamp(p_expand, 0.0, 1.0);
  float alarm = clamp(p_alarm, 0.0, 1.0);

  // Expands cleanly from the bezel silhouette toward the quad rim without clipping.
  vec2 halfB = vec2(0.84, 0.50) + vec2(0.56, 0.38) * e;
  float rad = 0.08 + 0.13 * e;
  float dBox = sdPulseBox(q, halfB, rad);

  float thick = max((0.042 + 0.024 * alarm) * p_line * w, PIXEL * 0.95);
  float dRing = abs(dBox) - thick;

  // Highlighted corner segments give a crisp tactical HUD feel.
  float cornerMask = step(halfB.x * 0.55, abs(q.x)) * step(halfB.y * 0.45, abs(q.y));
  float mRing = fillw(dRing, 0.075);
  float mInner = fillw(dRing + thick * 0.52, 0.06);

  vec3 col = mix(c0, c1, 0.35 + 0.45 * cornerMask);
  col = mix(col, c2, mInner * (0.35 + 0.45 * alarm));
  float alpha = mRing * (S > 0.5 ? 1.0 : clamp(w * 1.1, 0.0, 1.0));

  float glow = (1.0 - S) * EDGE * (0.38 + 0.30 * alarm) * halo(max(dRing, 0.0), 0.095) * w;
  if (glow > alpha) {
    col = mix(c0, c1, 0.3 * cornerMask);
    alpha = glow;
  }

  col = inked(col, dRing * max(1.0, 0.09 / max(thick, 0.014)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});
