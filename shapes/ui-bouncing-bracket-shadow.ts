import { defineShape } from '../core/define.ts';

/**
 * Four crisp L-shaped corner brackets that bounce with elastic squash-and-stretch.
 * Main L-arms use c0 (primary) with a c1 (core) inner spine gleam; corner accent brackets use c2 (accent).
 */
export const bouncingBrackets = defineShape({
  name: 'bouncing-brackets',
  about: 'Four L-shaped corner brackets with elastic squash-and-stretch and inner corner accent trim.',
  params: {
    boxW: 0.62,
    boxH: 0.56,
    arm: 0.36,
    thick: 0.068,
    sx: 1,
    sy: 1,
    impact: 0,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 bbsOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_thick;
  float alive = step(mix(0.004, 0.015, S), w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.95 * alive) : w;

  vec2 p = vec2(abs(uv.x) * p_aspect, abs(uv.y));
  float bx = clamp(p_boxW * p_aspect * p_sx, 0.14, p_aspect * 0.9);
  float by = clamp(p_boxH * p_sy, 0.14, 0.9);

  float armLen = max(pxW * 2.3, clamp(p_arm, 0.16, 0.56) * 2.0 * min(bx, by));
  float hw = pxW * 0.5;
  float bevel = hw * 0.35;

  float dH = sdRect(p - vec2(bx - armLen * 0.5, by), vec2(armLen * 0.5 + hw - bevel, hw - bevel)) - bevel;
  float dV = sdRect(p - vec2(bx, by - armLen * 0.5), vec2(hw - bevel, armLen * 0.5 + hw - bevel)) - bevel;
  float dMain = min(dH, dV);

  // Inner corner accent cap tucked neatly inside each L-bracket so accent colour reads crisply.
  float gap = pxW * mix(1.22, 1.32, S);
  float trimW = max(pxW * mix(0.48, 0.58, S), PIXEL * 0.9 * S * alive);
  float trimLen = max(trimW * 1.8, armLen * 0.46);
  float tbx = max(0.06, bx - gap);
  float tby = max(0.06, by - gap);
  float thw = trimW * 0.5;
  float dTH = sdRect(p - vec2(tbx - trimLen * 0.5, tby), vec2(trimLen * 0.5 + thw, thw));
  float dTV = sdRect(p - vec2(tbx, tby - trimLen * 0.5), vec2(thw, trimLen * 0.5 + thw));
  float dTrim = min(dTH, dTV);

  float trimIn = fillw(dTrim, max(0.04, trimW * 1.35)) * alive;
  float trimHalo = (1.0 - S) * EDGE * 0.55 * halo(max(dTrim, 0.0), min(0.11, trimW * 2.1)) * alive;
  float trimA = max(trimIn, trimHalo);
  vec3 trimBody = mix(c2, inked(c2, dTrim), smoothstep(0.05, 0.11, trimW) * S * 0.65);
  vec4 col = vec4(mix(c2, trimBody, trimIn), trimA);

  // Primary bouncing bracket body with inner spine highlight that flares subtly on rebound impact.
  float mainIn = fillw(dMain, max(0.045, pxW * 1.3)) * alive;
  float mainHalo = (1.0 - S) * EDGE * (0.72 + 0.28 * p_impact) * halo(max(dMain, 0.0), min(0.16, pxW * 2.1)) * alive;
  float mainA = max(mainIn, mainHalo);
  float spine = clamp(1.0 - max(0.0, dMain + hw) / max(hw, 0.01), 0.0, 1.0);
  float gleam = (0.36 + 0.46 * spine * spine + 0.22 * p_impact) * (1.0 - S * 0.68);
  vec3 mainCol = mix(c0, c1, clamp(gleam, 0.0, 0.9));
  float inkScale = max(1.0, 0.15 / max(pxW, 1e-4));
  vec3 mainBody = mix(mainCol, inked(mainCol, dMain * inkScale), S * 0.85);
  col = bbsOver(vec4(mix(c0, mainBody, mainIn), mainA), col);

  return col;
}`,
});

/**
 * Projected cast shadow of the four corner brackets.
 * Compresses and sharpens when the bouncing brackets land, and softens/spreads as they lift to the apex.
 */
export const bracketCastShadow = defineShape({
  name: 'bracket-cast-shadow',
  about: 'Cast drop-shadow silhouette of four corner brackets that shifts, shears and softens with bounce height.',
  params: {
    boxW: 0.62,
    boxH: 0.56,
    arm: 0.36,
    thick: 0.095,
    height: 0.5,
    skew: 0.12,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float h = clamp(p_height, 0.0, 1.0);
  // Shadow broadens cleanly on impact and narrows slightly as brackets soar high.
  float w = p_thick * mix(1.24, 0.84, h);
  float alive = step(mix(0.004, 0.015, S), w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 1.15 * alive) : w;

  // Apply gentle cast-shadow shear and vertical perspective squash so it unmistakably reads as a surface shadow.
  vec2 q = vec2(uv.x * p_aspect - uv.y * p_skew * (0.45 + 0.55 * h), uv.y * mix(1.12, 1.24, h));
  vec2 p = abs(q);

  float spread = 1.0 + 0.09 * h;
  float bx = clamp(p_boxW * p_aspect * spread, 0.14, p_aspect * 0.9);
  float by = clamp(p_boxH * spread, 0.14, 0.9);
  float armLen = max(pxW * 2.2, clamp(p_arm, 0.16, 0.56) * 2.0 * min(bx, by));
  float hw = pxW * 0.5;
  float bevel = hw * 0.6;

  float dH = sdRect(p - vec2(bx - armLen * 0.5, by), vec2(armLen * 0.5 + hw - bevel, hw - bevel)) - bevel;
  float dV = sdRect(p - vec2(bx, by - armLen * 0.5), vec2(hw - bevel, armLen * 0.5 + hw - bevel)) - bevel;
  float dShad = min(dH, dV);

  // Soft themes: rich deep umbra (c0 = secondary) with height-reactive penumbra rim (c1 = accent).
  float softEdge = mix(0.055, 0.13, h);
  float softIn = fillw(dShad, max(softEdge, pxW * 1.55)) * alive;
  float penumbra = halo(max(dShad, 0.0), mix(0.09, 0.21, h)) * EDGE * (1.0 - S) * 0.58 * alive;
  float softA = clamp(max(softIn * mix(0.92, 0.72, h), penumbra), 0.0, 0.95);

  // Flat themes: solid un-inked cast silhouette (no heavy cartoon outline so the foreground inked brackets pop off it!).
  float flatIn = fillw(dShad, max(0.04, pxW * 1.25)) * alive;
  float a = mix(softA, flatIn, S);

  float rimFactor = clamp(1.0 - smoothstep(-hw, hw * 1.2, -dShad), 0.0, 1.0);
  vec3 umbra = mix(c0, c2, 0.12 * (1.0 - h));
  vec3 col = mix(umbra, c1, rimFactor * mix(0.45, 0.22, S));
  return vec4(col, a);
}`,
});

/**
 * Ground-space contact shadow resting directly beneath the bottom edge of the bouncing bracket frame.
 * Swells and anchors crisply on touchdown, and contracts cleanly as the brackets soar to the bounce apex.
 */
export const groundContactShadow = defineShape({
  name: 'ground-contact-shadow',
  about: 'Ground-space contact shadow ellipses beneath the bottom bracket feet that swell on touchdown and shrink at apex.',
  params: {
    boxW: 0.62,
    boxH: 0.56,
    height: 0.5,
    thick: 0.085,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float h = clamp(p_height, 0.0, 1.0);
  float w = p_thick;
  float alive = step(mix(0.004, 0.015, S), w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 1.0 * alive) : w;

  // Symmetric horizontally, centred on the ground contact line beneath the bouncing frame.
  vec2 p = vec2(abs(uv.x) * p_aspect, uv.y);
  float bx = clamp(p_boxW * p_aspect, 0.14, p_aspect * 0.86);

  // Twin grounded contact shadow ellipses beneath the left and right lower bracket corners.
  vec2 footPos = vec2(bx * 0.72, 0.0);
  vec2 footHalf = vec2(bx * mix(0.28, 0.16, h), pxW * mix(1.05, 0.55, h));
  float dFeet = sdRect(p - footPos, footHalf) - pxW * mix(0.55, 0.3, h);

  // Connecting center ground shadow bar that bridges the two feet cleanly on touchdown.
  vec2 barHalf = vec2(bx * mix(0.62, 0.34, h), pxW * mix(0.42, 0.2, h));
  float dBar = sdRect(p, barHalf) - pxW * 0.25;
  float dAll = min(dFeet, dBar);

  float padIn = fillw(dAll, max(0.05, pxW * 1.45)) * alive;
  float padHalo = (1.0 - S) * EDGE * 0.55 * halo(max(dAll, 0.0), mix(0.16, 0.08, h)) * alive;
  float a = max(padIn * mix(0.84, 1.0, S), padHalo);

  float footMix = fillw(dFeet, max(0.04, pxW * 1.3));
  vec3 col = mix(c1, c0, 0.32 + 0.48 * footMix * (1.0 - 0.4 * h));
  col = mix(col, c2, (1.0 - h) * 0.18 * footMix);
  return vec4(col, a);
}`,
});

/**
 * Crisp corner rebound chevrons expanding outward on each bounce impact.
 * Driven to zero thickness between impacts so flat themes have zero ghosting.
 */
export const bounceReboundEcho = defineShape({
  name: 'bounce-rebound-echo',
  about: 'Expanding corner rebound brackets pulsing outward on each bounce touchdown.',
  params: {
    boxW: 0.62,
    boxH: 0.56,
    arm: 0.32,
    expand: 0,
    thick: 0.05,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_thick;
  float alive = step(mix(0.004, 0.016, S), w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.95 * alive) : w;

  vec2 p = vec2(abs(uv.x) * p_aspect, abs(uv.y));
  float bx = clamp(p_boxW * p_aspect + p_expand * p_aspect, 0.14, p_aspect * 0.94);
  float by = clamp(p_boxH + p_expand, 0.14, 0.94);
  float armLen = max(pxW * 2.0, clamp(p_arm, 0.14, 0.5) * 1.7 * min(bx, by));
  float hw = pxW * 0.5;

  float dH = sdRect(p - vec2(bx - armLen * 0.5, by), vec2(armLen * 0.5 + hw, hw));
  float dV = sdRect(p - vec2(bx, by - armLen * 0.5), vec2(hw, armLen * 0.5 + hw));
  float d = min(dH, dV);

  float inside = fillw(d, max(0.04, pxW * 1.25)) * alive;
  float glowA = (1.0 - S) * EDGE * 0.72 * halo(max(d, 0.0), min(0.13, pxW * 2.1)) * alive;
  float a = max(inside, glowA);

  vec3 col = mix(c0, c1, 0.25 + 0.4 * (1.0 - clamp(p_expand * 3.0, 0.0, 1.0)));
  vec3 body = mix(col, inked(col, d), smoothstep(0.04, 0.095, pxW) * S);
  return vec4(mix(c0, body, inside), a);
}`,
});
