// Custom shapes for ui.answering-machine-red-blink:
// 1. answeringMachinePanel: 1980s/90s beveled desktop answering machine housing with speaker grille, buttons, and recessed LED window.
// 2. sevenSegmentCounter: crisp analytical two-digit 7-segment LED display that double-blinks then settles into a steady glow.
// 3. counterPulseArc: concentric alert pulse ring radiating cleanly off the blinking counter bezel.
import { defineShape } from '../core/define.ts';

/** Retro desktop answering machine console panel with speaker grille, tactile tape buttons, and recessed LED counter window. */
export const answeringMachinePanel = defineShape({
  name: 'answering-machine-panel',
  about:
    'A beveled 1980s answering machine console with slotted speaker grille on the left, recessed two-digit LED display window on the right, ' +
    'tactile playback buttons along the front, and a blinking message jewel. c0 alert rim & jewel, c1 plastic housing, c2 buttons & grille accents.',
  params: {
    /** Blink pulse intensity 0..1 (double-blink then steady glow). */
    blink: 0.7,
    /** LED bleed & jewel prominence from digitGlow, 0.35..1.85. */
    glowAmt: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft themes. */
    solid: 0,
    /** Line/chunk multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdBoxMac(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = vec2(uv.x * ASPECT, uv.y);

  // Outer beveled plastic desktop housing (2.1 : 1.25 landscape console centered cleanly in isotropic space).
  float boxW = 1.24;
  float boxH = 0.72;
  float dHousing = sdBoxMac(q, vec2(boxW, boxH), 0.11);

  // Recessed upper faceplate tray inside the sloped housing.
  float dTray = sdBoxMac(q - vec2(0.0, 0.05), vec2(boxW - 0.11, boxH - 0.14), 0.065);

  // Left speaker grille: 5 crisp horizontal ventilation slots on the left flank.
  vec2 gPos = q - vec2(-0.56, 0.16);
  float inGrilleX = step(abs(gPos.x), 0.42);
  float inGrilleY = step(abs(gPos.y), 0.28);
  float slotStep = 0.11;
  float slotF = (gPos.y + 0.275) / slotStep;
  float slotIdx = clamp(floor(slotF), 0.0, 4.0);
  float slotCy = -0.275 + (slotIdx + 0.5) * slotStep;
  float dGrilleSlot = (inGrilleX > 0.5 && inGrilleY > 0.5)
    ? sdBoxMac(vec2(gPos.x, gPos.y - slotCy), vec2(0.38, 0.024), 0.014)
    : 1.0;

  // Right recessed dark-bezel LED counter window (houses the two 7-segment digits).
  vec2 winCenter = vec2(0.42, 0.12);
  vec2 winHalf = vec2(0.56, 0.34);
  float dWindow = sdBoxMac(q - winCenter, winHalf, 0.045);
  float dWinRim = abs(dWindow) - max(0.026 * p_line, PIXEL * 0.90);

  // Bottom tactile cassette/message buttons (4 rounded keys along the lower lip, c2 accent).
  vec2 btnArea = q - vec2(-0.14, -0.44);
  float btnSpan = 1.48;
  float btnPitch = btnSpan / 4.0;
  float btnGx = (btnArea.x + btnSpan * 0.5) / btnPitch;
  float btnIdx = clamp(floor(btnGx), 0.0, 3.0);
  float btnCx = -btnSpan * 0.5 + (btnIdx + 0.5) * btnPitch;
  float dButtons = abs(btnArea.x) <= btnSpan * 0.52
    ? sdBoxMac(vec2(btnArea.x - btnCx, btnArea.y), vec2(btnPitch * 0.37, 0.095), 0.032)
    : 1.0;

  // Circular message-waiting status LED jewel in the bottom-right corner.
  vec2 jewelPos = vec2(0.84, -0.44);
  float jewelR = 0.095 * (0.85 + 0.18 * clamp(p_glowAmt, 0.35, 1.85));
  float dJewel = length(q - jewelPos) - jewelR;

  float blink = clamp(p_blink, 0.0, 1.0);
  float glowAmt = clamp(p_glowAmt, 0.35, 1.85);

  float mHousing = fillw(dHousing, 0.12);
  float mTray = fillw(dTray, 0.10) * mHousing;
  float mGrille = fillw(dGrilleSlot, 0.06) * mTray;
  float mWindow = fillw(dWindow, 0.09) * mTray;
  float mWinRim = fillw(dWinRim, 0.065) * mTray;
  float mButtons = fillw(dButtons, 0.075) * mHousing;
  float mJewel = fillw(dJewel, 0.08) * mHousing;

  // Subtle LED light bleed across the recessed console housing near the counter window and status jewel.
  float winBleed = (1.0 - S) * exp(-max(dWindow, 0.0) * 3.8) * 0.38 * blink * glowAmt * mHousing;
  float jewelBleed = (1.0 - S) * exp(-max(dJewel, 0.0) * 5.2) * 0.45 * blink * glowAmt * mHousing;

  vec3 housingBase = c1;
  vec3 trayBase = mix(c1, c2, 0.18);
  vec3 darkRecess = c1 * (S > 0.5 ? 0.36 : 0.28);

  vec3 col = housingBase;
  float alpha = 0.0;

  if (mHousing > 0.001) {
    col = housingBase;
    alpha = max(alpha, mHousing);
  }
  if (mTray > 0.001) {
    col = mix(col, trayBase, mTray);
    alpha = max(alpha, mTray);
  }
  if (mGrille > 0.001) {
    col = mix(col, mix(darkRecess, c2, 0.32), mGrille);
    alpha = max(alpha, mGrille);
  }
  if (mButtons > 0.001) {
    col = mix(col, c2, mButtons * 0.92);
    alpha = max(alpha, mButtons);
  }
  if (mWindow > 0.001) {
    vec3 winCol = mix(darkRecess, c0, 0.14 * blink * glowAmt);
    col = mix(col, winCol, mWindow);
    alpha = max(alpha, mWindow);
  }
  if (mWinRim > 0.001) {
    col = mix(col, mix(c2, c0, 0.65 * blink), mWinRim);
    alpha = max(alpha, mWinRim);
  }
  if (mJewel > 0.001) {
    vec3 jCol = mix(c0, c2, 0.38 * blink);
    col = mix(col, jCol, mJewel);
    alpha = max(alpha, mJewel);
  }

  // Apply warm LED bleed onto the console panel face in soft themes.
  col = mix(col, c0, clamp(winBleed + jewelBleed, 0.0, 0.65));

  // Subtle soft-theme outer console rim glow.
  float rimGlow = (1.0 - S) * EDGE * 0.20 * halo(max(dHousing, 0.0), 0.08);
  if (rimGlow > alpha) {
    col = c0;
    alpha = rimGlow;
  }

  float inkD = min(dHousing, max(dHousing, min(dWindow * 1.3, min(dButtons * 1.4, dJewel * 1.3))));
  col = inked(col, inkD);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Analytical two-digit 7-segment LED counter inside the answering machine window, blinking twice then settling steady. */
export const sevenSegmentCounter = defineShape({
  name: 'seven-segment-counter',
  about:
    'A two-digit 7-segment LED display inside the answering machine window showing the waiting call count (00-99). ' +
    'c0 paints the glowing LED segments, c1 the recessed glass glint and status dot, c2 the hot inner filament core.',
  params: {
    /** Blink brightness pulse 0.25..1.0 (never drops to invisible so digits stay readable). */
    blink: 1,
    /** Segment thickness and halo bleed from digitGlow, 0.35..1.85. */
    glowAmt: 1,
    /** Tens digit 0..9. */
    tens: 0,
    /** Ones digit 0..9. */
    ones: 7,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line/chunk multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdSegH(vec2 p, float halfL, float halfT) {
  vec2 q = abs(p) - vec2(halfL, halfT);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdSegV(vec2 p, float halfT, float halfL) {
  vec2 q = abs(p) - vec2(halfT, halfL);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdSevenDigit(vec2 p, float dVal, float segW, float segH, float thk) {
  // Exact 7-segment bit flags for digits 0..9 (a=top, b=top-right, c=bot-right, d=bot, e=bot-left, f=top-left, g=mid).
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

  float hLen = segW * 0.82;
  float vLen = segH * 0.78;
  float d = 1.0;
  if (onA > 0.5) d = min(d, sdSegH(p - vec2(0.0, segH * 2.0), hLen, thk));
  if (onB > 0.5) d = min(d, sdSegV(p - vec2(segW, segH), thk, vLen));
  if (onC > 0.5) d = min(d, sdSegV(p - vec2(segW, -segH), thk, vLen));
  if (onD > 0.5) d = min(d, sdSegH(p - vec2(0.0, -segH * 2.0), hLen, thk));
  if (onE > 0.5) d = min(d, sdSegV(p - vec2(-segW, -segH), thk, vLen));
  if (onF > 0.5) d = min(d, sdSegV(p - vec2(-segW, segH), thk, vLen));
  if (onG > 0.5) d = min(d, sdSegH(p, hLen, thk));
  return d;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = vec2(uv.x * ASPECT, uv.y);

  float blink = clamp(p_blink, 0.0, 1.0);
  float glowAmt = clamp(p_glowAmt, 0.35, 1.85);

  // Positioned cleanly inside the answeringMachinePanel counter window at (0.42, 0.12).
  vec2 winP = q - vec2(0.42, 0.12);
  float segW = 0.145;
  float segH = 0.115;
  float thk = max((0.028 + 0.015 * glowAmt) * (0.62 + 0.38 * blink) * p_line, PIXEL * 0.90);

  // Subtle italic LED slant for authentic retro 7-segment feel.
  vec2 dLeftP = vec2(winP.x + 0.22 - winP.y * 0.10, winP.y);
  vec2 dRightP = vec2(winP.x - 0.20 - winP.y * 0.10, winP.y);

  float dTens = sdSevenDigit(dLeftP, p_tens, segW, segH, thk);
  float dOnes = sdSevenDigit(dRightP, p_ones, segW, segH, thk);
  float dDigits = min(dTens, dOnes);

  // Small bottom-right status decimal LED pip inside the counter window.
  float pipR = max(0.036 * (0.65 + 0.35 * blink) * p_line, PIXEL * 1.0);
  float dPip = length(winP - vec2(0.43, -0.21)) - pipR;

  float dAll = min(dDigits, dPip);
  float mSeg = fillw(dDigits, 0.065);
  float mCore = fillw(dDigits + thk * 0.48, 0.05);
  float mPip = fillw(dPip, 0.065);

  vec3 col = c0;
  float alpha = 0.0;

  if (mSeg > 0.001) {
    col = mix(c0, c2, 0.28 + 0.36 * blink);
    alpha = max(alpha, mSeg * (S > 0.5 ? 1.0 : 0.62 + 0.38 * blink));
  }
  if (mCore > 0.001) {
    col = mix(col, c2, mCore * (0.45 + 0.45 * blink));
    alpha = max(alpha, mCore);
  }
  if (mPip > 0.001) {
    col = mix(col, c1, mPip);
    alpha = max(alpha, mPip * (S > 0.5 ? 1.0 : 0.45 + 0.55 * blink));
  }

  // Lush red LED bleed glow around the glowing digits in soft themes.
  float haloR = 0.075 + 0.095 * glowAmt * (0.35 + 0.65 * blink);
  float ledHalo = (1.0 - S) * EDGE * clamp(0.44 * glowAmt * (0.28 + 0.72 * blink), 0.12, 0.82) * halo(max(dAll, 0.0), haloR);
  if (ledHalo > alpha) {
    col = c0;
    alpha = ledHalo;
  }

  // Keep digits vivid inside toon without drowning thin LED bars in black ink.
  col = inked(col, dAll * max(1.0, 0.085 / max(thk, 0.012)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Concentric pulsing alert ring expanding outward from the blinking LED counter on each call blink. */
export const counterPulseArc = defineShape({
  name: 'counter-pulse-arc',
  about:
    'A rounded rectangular pulse ring expanding cleanly from the answering machine counter bezel on each blink beat. ' +
    'c0 paints the pulse ring, c1 the inner rim accent.',
  params: {
    /** Expansion progress 0..1 of the current blink pulse. */
    expand: 0.5,
    /** Ring thickness scale 0..1. */
    width: 0.8,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Chunky line multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdRingBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float w = clamp(p_width, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (w <= (S > 0.5 ? 0.22 : 0.02)) return vec4(0.0);

  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float e = clamp(p_expand, 0.0, 1.0);

  // Centered cleanly at (0, 0) in its own quad positioned directly over the LED counter window!
  vec2 halfB = vec2(0.54, 0.33) + vec2(0.46, 0.38) * e;
  float r = 0.055 + 0.14 * e;
  float dBox = sdRingBox(q, halfB, r);

  float thick = max(0.042 * p_line * w, PIXEL * 0.95);
  float dRing = abs(dBox) - thick;

  float mRing = fillw(dRing, 0.07);
  vec3 col = mix(c0, c1, 0.35 * (1.0 - e));
  float alpha = mRing * (S > 0.5 ? 1.0 : w);

  float glow = (1.0 - S) * EDGE * 0.42 * halo(max(dRing, 0.0), 0.085) * w;
  if (glow > alpha) {
    col = c0;
    alpha = glow;
  }

  col = inked(col, dRing * max(1.0, 0.085 / max(thick, 0.012)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});
