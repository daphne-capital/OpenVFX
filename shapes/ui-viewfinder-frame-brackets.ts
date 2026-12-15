// Shapes for ui.viewfinder-frame-brackets: four flying L-shaped corner brackets, a central crosshair focus box, and
// optical exposure/distance ruler ticks. Only c0, c1, c2 and INK are used so every theme and game recolour holds.
import { defineShape } from '../core/define.ts';

/**
 * Four razor-crisp L-shaped viewfinder corner brackets folded symmetrically across all 4 quadrants.
 * `box` is the half-size of the corner square inside the quad (0.2..0.82 so halo never clips quad borders).
 * `arm` is each L-arm length as a share of the box half-size (0.2..0.9).
 * `thick` is stroke half-width in uv units. `lock` (0..1) flares the corner lock pips at focus acquisition.
 * Paint with color 'primary', color2 'secondary', color3 'accent'.
 */
export const viewfinderBrackets = defineShape({
  name: 'ui-viewfinder-brackets',
  about: 'Four symmetrical L-shaped viewfinder corner brackets with inner tracking bevels and lock-on corner pips.',
  params: { box: 0.54, arm: 0.48, thick: 0.056, lock: 0, px: 0 },
  thin: 'thick',
  glsl: `float boxDist(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_thick <= 0.001 || p_box <= 0.05) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float w = max(p_thick, hard * max(PIXEL * 1.15, 0.018));
  vec2 ap = abs(uv);
  float len = clamp(p_arm, 0.16, 0.92) * p_box;

  // Horizontal arm along top/bottom edge of each corner, vertical arm along left/right edge.
  vec2 hCenter = vec2(p_box - len * 0.5, p_box);
  vec2 vCenter = vec2(p_box, p_box - len * 0.5);
  float dH = boxDist(ap - hCenter, vec2(len * 0.5 + w * 0.5, w * 0.5));
  float dV = boxDist(ap - vCenter, vec2(w * 0.5, len * 0.5 + w * 0.5));
  float dMain = min(dH, dV);

  // Inner parallel secondary tracking L-trim nestled crisply inside each corner.
  float inOff = w * 1.85;
  float inBox = max(0.08, p_box - inOff);
  float inLen = len * 0.58;
  float inW = max(w * 0.62, hard * max(PIXEL * 0.9, 0.014));
  float dInH = boxDist(ap - vec2(inBox - inLen * 0.5, inBox), vec2(inLen * 0.5 + inW * 0.5, inW * 0.5));
  float dInV = boxDist(ap - vec2(inBox, inBox - inLen * 0.5), vec2(inW * 0.5, inLen * 0.5 + inW * 0.5));
  float dInner = min(dInH, dInV);

  // Accent corner elbow cap / lock-on indicator pip at the exact outer corner vertex.
  float pipSize = w * (0.95 + 0.3 * p_lock);
  float dPip = boxDist(ap - vec2(p_box, p_box), vec2(pipSize, pipSize));

  // Razor-crisp optical HUD edges even in soft themes, paired with controlled outer halo.
  float fMain = mix(fillw(dMain, 0.08), step(dMain, 0.0), hard);
  float fInner = mix(fillw(dInner, 0.08), step(dInner, 0.0), hard);
  float fPip = mix(fillw(dPip, 0.08), step(dPip, 0.0), hard);

  float inkScale = max(1.0, 0.14 / max(w, 0.006));
  float inInkScale = max(1.0, 0.18 / max(inW, 0.006));
  vec3 col = inked(c1, dInner * inInkScale);
  float a = fInner;
  col = mix(col, inked(c0, dMain * inkScale), fMain);
  a = max(a, fMain);
  col = mix(col, inked(c2, dPip * inkScale), fPip);
  a = max(a, fPip);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(min(dMain, dInner), dPip);
  float glowA = soft * EDGE * (0.44 + 0.2 * p_lock) * halo(max(dAll, 0.0), 0.085);
  vec3 outCol = mix(mix(c0, c2, 0.45), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});

/**
 * Central viewfinder crosshair ticks, inner autofocus confirmation box and centre aim pip.
 * Kept strictly inside 0.78 of the quad so halo never clips quad borders.
 * Paint with color 'accent', color2 'secondary', color3 'core' (or 'primary' when own-recoloured).
 */
export const viewfinderCrosshair = defineShape({
  name: 'ui-viewfinder-crosshair',
  about: 'Central viewfinder crosshair ticks, inner autofocus box and aim pip.',
  params: { scale: 1, thick: 0.052, lock: 0, px: 0 },
  thin: 'thick',
  glsl: `float rectDist(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_thick <= 0.001 || p_scale <= 0.05) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float w = max(p_thick, hard * max(PIXEL * 1.1, 0.018));
  vec2 ap = abs(uv);
  float s = clamp(p_scale, 0.05, 1.15);

  // Four cardinal crosshair aim ticks leaving a crisp central gap.
  float gap = 0.24 * s;
  float len = 0.25 * s;
  float dTx = rectDist(ap - vec2(gap + len * 0.5, 0.0), vec2(len * 0.5, w * 0.5));
  float dTy = rectDist(ap - vec2(0.0, gap + len * 0.5), vec2(w * 0.5, len * 0.5));
  float dTicks = min(dTx, dTy);

  // Inner autofocus confirmation square frame with clean tick cutouts.
  float sq = 0.36 * s;
  float dBox = abs(max(ap.x, ap.y) - sq) - w * 0.46;
  float dBoxCut = max(dBox, w * 1.5 - min(ap.x, ap.y));

  // Crisp centre focus pip (flares slightly on autofocus lock).
  float dDot = length(uv) - w * (1.05 + 0.35 * p_lock);

  float fTicks = mix(fillw(dTicks, 0.08), step(dTicks, 0.0), hard);
  float fBox = mix(fillw(dBoxCut, 0.08), step(dBoxCut, 0.0), hard);
  float fDot = mix(fillw(dDot, 0.08), step(dDot, 0.0), hard);

  float inkScale = max(1.0, 0.13 / max(w, 0.006));
  vec3 col = inked(c1, dBoxCut * inkScale);
  float a = fBox;
  col = mix(col, inked(c0, dTicks * inkScale), fTicks);
  a = max(a, fTicks);
  col = mix(col, inked(c2, dDot * inkScale), fDot);
  a = max(a, fDot);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(min(dTicks, dBoxCut), dDot);
  float glowA = soft * EDGE * (0.45 + 0.22 * p_lock) * halo(max(dAll, 0.0), 0.11);
  vec3 outCol = mix(mix(c0, c2, 0.4), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});

/**
 * Optical exposure/distance ruler ticks centered along top & bottom edges plus single horizon level ticks on left & right.
 * Uses a 5-step loop (<= 8 max) and keeps strictly inside 0.84 of the quad.
 * Paint with color 'secondary', color2 'accent', color3 'primary'.
 */
export const viewfinderScaleTicks = defineShape({
  name: 'ui-viewfinder-scale-ticks',
  about: 'Graduated optical exposure ruler ticks along top and bottom plus horizon alignment marks on left and right.',
  params: { edge: 0.64, thick: 0.034, weight: 1, px: 0 },
  thin: 'thick',
  glsl: `float rBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_thick <= 0.001 || p_weight <= 0.02) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float w = max(p_thick, hard * max(PIXEL * 1.05, 0.016));
  vec2 ap = abs(uv);
  float wt = clamp(p_weight, 0.4, 1.8);
  float dSide = 10.0;
  float dMid = 10.0;

  // 5 graduated exposure/distance ruler ticks centered along top and bottom frame edges.
  for (int i = -2; i <= 2; i++) {
    float fi = float(i);
    float major = abs(fi) < 0.5 ? 1.0 : 0.0;
    float tLen = (major > 0.5 ? 0.105 : 0.056) * wt;
    float pos = fi * 0.115;
    float dTB = rBox(vec2(uv.x - pos, ap.y - p_edge), vec2(w * 0.52, tLen * 0.5));
    if (major > 0.5) dMid = min(dMid, dTB);
    else dSide = min(dSide, dTB);
  }
  // Clean single horizon alignment ticks on left and right midlines (uncluttered even in pixel art).
  float dHoriz = rBox(vec2(ap.x - p_edge, uv.y), vec2(0.095 * wt * 0.5, w * 0.52));
  dMid = min(dMid, dHoriz);

  float fSide = mix(fillw(dSide, 0.08), step(dSide, 0.0), hard);
  float fMid = mix(fillw(dMid, 0.08), step(dMid, 0.0), hard);

  float inkScale = max(1.0, 0.13 / max(w, 0.006));
  vec3 col = inked(c0, dSide * inkScale);
  float a = fSide;
  col = mix(col, inked(c1, dMid * inkScale), fMid);
  a = max(a, fMid);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(dSide, dMid);
  float glowA = soft * EDGE * 0.42 * halo(max(dAll, 0.0), 0.09);
  vec3 outCol = mix(mix(c0, c2, 0.4), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});
