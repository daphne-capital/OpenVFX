// Boss title card shapes: a dark jagged-cut nameplate that tears open along a diagonal slash and splits apart
// on exit, plus a matching slanted shine sweep and wing accent bars.
import { defineShape } from '../core/define.ts';

const CARD_HELPER = `
float cardTri(float x) {
  return abs(fract(x) - 0.5) * 4.0 - 1.0;
}
float cardJag(float x, float amp) {
  return amp * (cardTri(x * 1.45 + SEED * 3.7) * 0.032 + cardTri(x * 3.1 - 0.37) * 0.015);
}
vec2 cardAlign(vec2 p, float ang) {
  float ca = cos(ang);
  float sa = sin(ang);
  return vec2(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);
}
float cardHalf(vec2 q, float hw, float hh, float jagAmp, float side, float seamInset) {
  float j = cardJag(q.x, jagAmp);
  vec2 qs = vec2(q.x - q.y * 0.34, q.y);
  vec2 b = abs(qs) - vec2(hw, hh);
  float dBox = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  float dCut = side * (j - q.y) - seamInset;
  return max(dBox, dCut);
}`;

/**
 * Dramatic boss nameplate card: tears open perpendicular to the diagonal slash (open 0..1), holds with bold
 * c0 top/bottom borders and a clean c2 dark interior, then splits along the jagged diagonal seam and slides
 * apart (split 0..1). Drawn on a wide quad; coordinates are aspect-corrected inside the shader.
 */
export const titleCard = defineShape({
  name: 'title-card',
  about: 'A diagonal-slashed boss title card that tears open, frames the title with bold c0 borders and c2 fill, then splits apart along the jagged cut.',
  params: {
    /** Diagonal slash angle in radians (matches the slash ribbon axis). */
    angle: 0.22,
    /** Card half-width in aspect-corrected units (quad half-width is ASPECT). */
    width: 1.06,
    /** Card half-height in uv units. */
    height: 0.34,
    /** Tear-open progress, 0 (closed seam) to 1 (full height). */
    open: 1,
    /** Split-and-slide exit progress, 0 (intact) to 1 (split apart and gone). */
    split: 0,
    /** Jaggedness amplitude along the diagonal cut, 0..1.5. */
    jag: 1,
    /** Border trim width in uv units. */
    border: 0.056,
    /** Brightness multiplier on c2 interior fill (1 for dark role, ~0.42 when recoloured with secondary). */
    dim: 1,
  },
  glsl: `${CARD_HELPER}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  vec2 q = cardAlign(p, p_angle);
  float sp = clamp(p_split, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float hh = p_height * op * (1.0 - sp * 0.92);
  float hw = p_width * (0.28 + 0.72 * min(1.0, op * 1.6)) * (1.0 - sp * 0.24);
  vec2 shift = vec2(sp * 0.44, sp * 0.19);
  // While intact (split == 0), recess the cut plane outside the card so the interior stays completely clean.
  float seamInset = (1.0 - smoothstep(0.0, 0.06, sp)) * 0.65;

  float dTop = cardHalf(q - shift, hw, hh, p_jag, 1.0, seamInset);
  float dBot = cardHalf(q + shift, hw, hh, p_jag, -1.0, seamInset);
  float dCard = min(dTop, dBot);

  // Outer border trim along the card contour and bright seam highlight only when tearing open or splitting.
  float bW = max(p_border, 1.4 * PIXEL);
  float dRim = abs(dCard + bW * 0.5) - bW * 0.5;
  float seamHot = clamp((1.0 - op) * 1.5 + smoothstep(0.01, 0.18, sp) * 1.2, 0.0, 1.0);
  float dSeamTop = abs((q.y - shift.y) - cardJag(q.x - shift.x, p_jag)) - bW * 0.48;
  float dSeamBot = abs((q.y + shift.y) - cardJag(q.x + shift.x, p_jag)) - bW * 0.48;
  float seamMask = max(fill(max(dCard, dSeamTop)), fill(max(dCard, dSeamBot))) * seamHot;

  float cardA = fill(dCard) * step(0.008, hh);
  float rimA = fill(dRim) * cardA;
  vec3 bodyCol = c2 * p_dim;
  vec3 trimCol = mix(c0, c1, clamp(seamMask * 0.8 + EDGE * 0.28, 0.0, 1.0));
  vec3 col = mix(bodyCol, trimCol, clamp(max(rimA, seamMask), 0.0, 1.0));
  col = inked(col, dCard);

  // Soft outer rim glow only on soft themes, masked well inside the quad edge so it never clips.
  float edgeMask = (1.0 - smoothstep(0.8, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.8, 0.96, abs(uv.y)));
  float bloomA = EDGE * 0.5 * halo(max(dCard, 0.0), 0.14) * edgeMask * step(0.01, hh);
  float cover = max(cardA, bloomA);
  vec3 outRgb = mix(c0, col, clamp(cardA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Flanking slanted accent chevrons + diagonal shine bar sweeping across the title card.
 * c0 = accent (chevrons & shine sheen), c1 = core (hot shine centre), c2 = secondary (outer wing bar).
 */
export const titleAccent = defineShape({
  name: 'title-accent',
  about: 'Flanking diagonal accent bars and a sweeping shine band clipped to the boss title card.',
  params: {
    angle: 0.22,
    width: 1.06,
    height: 0.34,
    open: 1,
    split: 0,
    jag: 1,
    /** Horizontal position of the sweeping diagonal shine band, -2.2 to 2.2 (off-card when outside). */
    sweep: -2.2,
    /** Width of the shine sweep band. */
    sweepWidth: 0.28,
    /** Visibility of the flanking accent chevrons, 0..1. */
    wings: 1,
  },
  glsl: `${CARD_HELPER}
float wingBar(vec2 qs, float cx, float halfW, float halfH) {
  vec2 b = abs(qs - vec2(cx, 0.0)) - vec2(halfW, halfH);
  return length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
}

vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  vec2 q = cardAlign(p, p_angle);
  float sp = clamp(p_split, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float hh = p_height * op * (1.0 - sp * 0.92);
  float hw = p_width * (0.28 + 0.72 * min(1.0, op * 1.6)) * (1.0 - sp * 0.24);
  vec2 shift = vec2(sp * 0.44, sp * 0.19);
  float seamInset = (1.0 - smoothstep(0.0, 0.06, sp)) * 0.65;

  // Exact split interior mask matching titleCard so wing bars and shine slice cleanly along the jagged cut.
  float inW = max(0.01, hw - 0.045);
  float inH = max(0.01, hh - 0.038);
  float dTop = cardHalf(q - shift, inW, inH, p_jag, 1.0, seamInset);
  float dBot = cardHalf(q + shift, inW, inH, p_jag, -1.0, seamInset);
  float dCard = min(dTop, dBot);

  vec2 qh = dTop < dBot ? (q - shift) : (q + shift);
  vec2 qs = vec2(qh.x - qh.y * 0.34, qh.y);

  // Bold slanted accent chevrons on left and right wings + sleek divider bar between title and subtitle.
  float wingH = max(0.0, hh * 0.8);
  float b1 = max(0.09, 1.8 * PIXEL);
  float b2 = max(0.042, 1.2 * PIXEL);
  float wX1 = hw * 0.76;
  float wX2 = hw * 0.91;
  float dInner = max(dCard, min(wingBar(qs, -wX1, b1, wingH), wingBar(qs, wX1, b1, wingH)));
  float dOuter = max(dCard, min(wingBar(qs, -wX2, b2, wingH * 0.84), wingBar(qs, wX2, b2, wingH * 0.84)));
  float divH = max(0.018, 1.1 * PIXEL);
  float dDiv = max(dCard, wingBar(qs - vec2(0.0, -hh * 0.22), 0.0, hw * 0.52, divH)) + step(hh, 0.12);
  float dAccent = min(dInner, dDiv);
  float wingVis = clamp(p_wings, 0.0, 1.0) * step(0.04, hh);
  float innerA = fill(dAccent) * wingVis;
  float outerA = fill(dOuter) * wingVis;

  // Sweeping diagonal shine bar clipped inside the card.
  float sBand = abs((qs.x - p_sweep) - qs.y * 0.45) - max(p_sweepWidth * 0.5, 1.4 * PIXEL);
  float dShine = max(dCard, sBand);
  float shineA = fill(dShine) * step(0.04, hh);

  float bodyA = max(max(innerA, outerA), shineA);
  vec3 col = c2;
  col = mix(col, c0, clamp(innerA / max(max(innerA, outerA), 0.0001), 0.0, 1.0));
  float hotCore = 1.0 - clamp(abs((qs.x - p_sweep) - qs.y * 0.45) / max(p_sweepWidth * 0.5, 0.001), 0.0, 1.0);
  vec3 shineCol = mix(c0, c1, 0.5 + 0.5 * hotCore);
  col = mix(col, shineCol, clamp(shineA / max(bodyA, 0.0001), 0.0, 1.0));
  col = inked(col, min(min(dAccent, dOuter), dShine));

  float edgeMask = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float bloomA = EDGE * 0.5 * halo(max(min(dAccent, dShine), 0.0), 0.12) * edgeMask * step(0.04, hh);
  float cover = max(bodyA, bloomA);
  vec3 outRgb = mix(c0, col, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
