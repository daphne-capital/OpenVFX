// Shapes for trail.jab-cross-rhythm-streaks: a vertical shadowboxing stance beat rail, an O(1) rising ladder of
// hanging jab-and-cross punch streaks, and a stylized snapping boxing glove silhouette.
import { defineShape } from '../core/define.ts';

/**
 * Vertical gym-stance rhythm rail along the guard (-x) side with N rhythmic beat pips that light up sequentially as
 * each jab/cross rung fires in the combination.
 * c0 paints the lit beat ticks, c1 the vertical stance rail & resting pips, and c2 the currently active beat marker.
 */
export const jabBeatRail = defineShape({
  name: 'jab-beat-rail',
  about: 'A vertical shadowboxing stance rail with N beat pips lighting up as each jab rung fires.',
  params: { rungs: 5, life: 0.58, phase: 0, calm: 0, open: 1 },
  thin: '',
  glsl: `float jbrBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - max(b - r, vec2(0.001));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.05) return vec4(0.0);

  vec2 p = uv / op;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatW = mix(1.45, 1.0, smoothstep(0.05, 0.3, EDGE));
  float n = clamp(floor(p_rungs + 0.5), 3.0, 7.0);

  // Vertical guard rail seated cleanly at x = -0.74.
  float railX = -0.74;
  float railHalfW = max(0.018 * flatW, 0.72 * px / max(op, 0.1));
  float dRail = jbrBox(vec2(p.x - railX, p.y), vec2(railHalfW, 0.70), 0.008);

  // Rung beat pip ticks along the vertical rail (O(1) slot evaluation).
  float yT = clamp((p.y + 0.62) / 1.24, 0.0, 1.0);
  float idx = clamp(floor(yT * n), 0.0, n - 1.0);
  float cy = -0.62 + ((idx + 0.5) / n) * 1.24;

  // Periodic beat timing matching jabStreakLadder.
  float beatAt = (idx / (n + 0.55));
  float uLoop = fract(U + p_phase);
  float age = fract(uLoop - beatAt);
  float span = clamp(p_life, 0.22, 0.94);
  float lit = p_calm > 0.5 ? (0.45 + 0.55 * (1.0 - idx / max(n - 1.0, 1.0))) : clamp(smoothstep(0.0, 0.03, age) * smoothstep(span, 0.04, age), 0.0, 1.0);

  float pipW = (0.048 + 0.036 * lit) * flatW;
  float pipH = max((0.022 + 0.014 * lit) * flatW, 0.72 * px / max(op, 0.1));
  float dPip = jbrBox(vec2(p.x - (railX + pipW * 0.65), p.y - cy), vec2(pipW, pipH), 0.009);

  float d = min(dRail, dPip) * op;
  float isPip = step(dPip, dRail);
  vec3 col = mix(c1, mix(c0, c2, lit * 0.9), isPip);

  float keep = PIXEL > 1e-4 ? step(0.65 * px, railHalfW * op) : smoothstep(0.35 * px, 1.05 * px, railHalfW * op);
  float cov = fillw(d, 0.30) * keep;
  float inkD = d * max(1.0, 0.16 / max(railHalfW * op, 1e-3));
  vec3 bodyRgb = inked(col, inkD);
  float glowA = EDGE * (0.25 + 0.55 * lit * isPip) * halo(max(d, 0.0), 0.07) * keep;
  float a = max(cov, glowA);
  return vec4(mix(col, bodyRgb, smoothstep(0.0, 0.35, cov)), a);
}`,
});

/**
 * Rising ladder of N horizontal shadowboxing jab-and-cross punch streaks (evaluated in O(1) with zero loops).
 * Each rung snaps rapidly rightward from guard (-x) to full extension (+x) on its beat, hangs in the air for p_life,
 * and thins cleanly away before the combination resets.
 * c0 paints the main hanging punch streak, c1 the deeper trailing wake & rear-cross shadow edge, and c2 the bright
 * hot core & glowTint halo wrapping freshly thrown rungs.
 */
export const jabStreakLadder = defineShape({
  name: 'jab-streak-ladder',
  about: 'A vertical ladder of horizontal jab and cross light streaks that snap out in rhythm and dissolve cleanly.',
  params: { rungs: 5, life: 0.58, glow: 1, width: 1, phase: 0, calm: 0, open: 1 },
  thin: '',
  glsl: `float jslBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - max(b - r, vec2(0.001));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.05) return vec4(0.0);

  vec2 p = uv / op;
  if (abs(p.y) > 0.76 || abs(p.x) > 0.86) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatW = mix(1.38, 1.0, smoothstep(0.05, 0.3, EDGE));
  float n = clamp(floor(p_rungs + 0.5), 3.0, 7.0);

  // Analytical rung slot mapping from bottom body-jab (idx = 0) to top high-cross (idx = n - 1).
  float yT = clamp((p.y + 0.62) / 1.24, 0.0, 1.0);
  float idx = clamp(floor(yT * n), 0.0, n - 1.0);
  float cy = -0.62 + ((idx + 0.5) / n) * 1.24;

  // Alternating jab (shorter crisp snap) and rear cross (longer deeper punch) reaches.
  float isCross = mod(idx, 2.0) > 0.5 ? 1.0 : 0.0;
  float xStart = -0.64;
  float xFull = mix(0.56, 0.74, isCross);

  float beatAt = idx / (n + 0.55);
  float uLoop = fract(U + p_phase);
  float age = fract(uLoop - beatAt);
  float span = clamp(p_life, 0.22, 0.94);

  // Snap extension out fast over 0.065 of the cycle, hold cleanly so 3-4 rungs stack into a clear ladder, then dissolve.
  float ext = p_calm > 0.5 ? 1.0 : smoothstep(0.0, 0.065, age);
  float fadeOut = p_calm > 0.5 ? (0.45 + 0.55 * (1.0 - idx / max(n - 1.0, 1.0))) : (1.0 - smoothstep(span * 0.44, span, age));
  float alive = p_calm > 0.5 ? 1.0 : (step(age, span) * fadeOut);
  if (alive < 0.02) return vec4(0.0);

  // Tail gently retracts forward as the streak dissolves so it thins cleanly from shoulder to glove.
  float xTail = mix(xStart, xFull - 0.16, clamp((1.0 - fadeOut) * 0.52, 0.0, 0.62));
  float xHead = mix(xStart + 0.08, xFull, ext);
  float lenHalf = max((xHead - xTail) * 0.5, 0.02);
  float xMid = (xTail + xHead) * 0.5;
  float sAlong = clamp((p.x - xTail) / max(xHead - xTail, 0.04), 0.0, 1.0);

  // Tapered needle-blade streak profile: sleek at the guard tail, bolder & brighter toward the punching glove tip.
  float taper = 0.28 + 0.72 * pow(sAlong, 0.72);
  float thickScale = EDGE < 0.2 ? alive : (0.46 + 0.54 * alive);
  float halfH = max((0.044 + 0.015 * isCross) * p_width * flatW * taper * thickScale, 0.74 * px / max(op, 0.1));
  if (EDGE < 0.2 && (0.044 * p_width * flatW * alive) < 0.58 * px / max(op, 0.1)) return vec4(0.0);

  float dStreak = jslBox(vec2(p.x - xMid, p.y - cy), vec2(lenHalf, halfH), min(0.022, halfH * 0.7));
  float d = dStreak * op;

  // Inner bright core spine along the punch axis + trailing c1/c0 gradient.
  float coreLine = smoothstep(halfH, halfH * 0.22, abs(p.y - cy));
  float fresh = p_calm > 0.5 ? 0.6 : smoothstep(span * 0.55, 0.0, age);
  vec3 baseCol = mix(c1, c0, clamp(0.32 + 0.68 * sAlong - 0.25 * isCross, 0.0, 1.0));
  vec3 col = mix(baseCol, c2, clamp((0.28 + 0.72 * coreLine) * (0.35 + 0.65 * fresh) * clamp(p_glow * 0.85, 0.25, 1.2), 0.0, 1.0));

  float keep = PIXEL > 1e-4 ? step(0.68 * px, halfH * op) : smoothstep(0.35 * px, 1.05 * px, halfH * op);
  float cov = fillw(d, 0.30) * keep;
  float inkD = d * max(1.0, 0.16 / max(halfH * op, 1e-3));
  vec3 bodyRgb = inked(col, inkD);

  if (EDGE < 0.2) {
    return vec4(bodyRgb, cov);
  }
  float haloR = (0.042 + 0.048 * p_glow) * (0.35 + 0.65 * fresh) * alive;
  float glowA = EDGE * (0.28 + 0.65 * fresh) * halo(max(d, 0.0), haloR) * keep;
  float a = max(cov * (0.35 + 0.65 * alive), glowA);
  return vec4(mix(col, bodyRgb, smoothstep(0.0, 0.35, cov)), a);
}`,
});

/**
 * Stylized boxing glove silhouette (padded fist, tucked thumb ridge, taped wrist cuff) snapping forward along +x.
 * c0 paints the leather glove body, c1 the wrist cuff & lower palm shadow, and c2 the bright striking knuckle gleam.
 */
export const boxingGloveHead = defineShape({
  name: 'boxing-glove-head',
  about: 'A stylized boxing glove silhouette with padded fist, tucked thumb and taped wrist cuff pointing along +x.',
  params: { snap: 1, open: 1 },
  thin: '',
  glsl: `float bghBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - max(b - r, vec2(0.001));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.06) return vec4(0.0);

  vec2 p = uv / op;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Padded leather fist main dome (+x), tucked thumb lobe (lower-right), and taped wrist cuff (-x).
  float dFist = length(vec2((p.x - 0.16) * 0.88, (p.y - 0.04) * 1.02)) - 0.44;
  float dThumb = length(vec2((p.x - 0.06) * 1.1, (p.y + 0.28) * 1.35)) - 0.22;
  float dCuff = bghBox(vec2(p.x + 0.40, p.y - 0.02), vec2(0.24, 0.28), 0.06);
  float d = min(min(dFist, dThumb), dCuff) * op;

  float isCuff = step(dCuff, min(dFist, dThumb));
  float shade = smoothstep(-0.36, 0.34, p.y);
  float knuckleGleam = smoothstep(0.18, 0.56, p.x) * smoothstep(-0.18, 0.28, p.y) * clamp(p_snap, 0.2, 1.2);

  vec3 leather = mix(c1, c0, 0.32 + 0.68 * shade);
  leather = mix(leather, c2, clamp(knuckleGleam * 0.85, 0.0, 1.0));
  vec3 cuffCol = mix(c1, c2, smoothstep(-0.56, -0.22, p.x) * 0.45);
  vec3 col = mix(leather, cuffCol, isCuff);

  float keep = PIXEL > 1e-4 ? step(0.70 * px, 0.22 * op) : smoothstep(0.35 * px, 1.05 * px, 0.22 * op);
  float cov = fillw(d, 0.4) * keep;
  float inkD = d * clamp(SIZE.y, 0.45, 1.0);
  vec3 bodyRgb = inked(col, inkD);
  float glowA = EDGE * (0.28 + 0.45 * p_snap) * halo(max(d, 0.0), 0.11) * keep;
  float a = max(cov, glowA);
  return vec4(mix(col, bodyRgb, smoothstep(0.0, 0.35, cov)), a);
}`,
});
