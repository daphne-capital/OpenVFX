// Custom shape for ui.arrival-curb-sign-wave: a hand-held arrival welcome placard on a wooden stick catching curb light.
import { defineShape } from '../core/define.ts';

/**
 * A rounded rectangular cardboard welcome placard on a wooden grip stick: c0 warm placard face, c1 bold hand-marker
 * name strokes and grip handle, c2 luminous curb-light edge border, corner star stickers and marker sheen.
 */
export const curbPlacard = defineShape({
  name: 'curb-placard',
  about:
    'An arrival welcome placard on a stick: c0 card face, c1 bold marker lettering and handle, c2 curb-light edge border and star stickers.',
  params: {
    /** Strength of the curb-light edge highlight and luminous marker glow (0.3..2). */
    glow: 1,
    /** Sweep phase of the curb light across the placard as it tilts (-1..1). */
    sweep: 0,
    /** Soft outer glow strength on soft themes (0..1). */
    bloom: 1,
  },
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  return sdBox(p, b - vec2(r)) - r;
}
float sdStar4(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x + q.y * 1.9, q.y + q.x * 1.9) - r;
}
vec4 shape(vec2 uv) {
  float minT = max(PIXEL * 0.85, 0.038);

  // Placard card centred slightly high so the wooden grip stick extends cleanly below it.
  vec2 cardC = uv - vec2(0.0, 0.16);
  float dCard = sdRoundBox(cardC, vec2(0.74, 0.46), 0.075);
  float dRim = max(dCard, -(dCard + max(0.092, minT * 2.0)));

  // Wooden stick handle taped below the placard.
  float dStick = sdRoundBox(uv - vec2(0.0, -0.52), vec2(max(0.09, minT * 1.65), 0.31), 0.028);
  float dTape = sdRoundBox(uv - vec2(0.0, -0.27), vec2(0.20, max(0.056, minT)), 0.016);
  float dHandle = min(dStick, dTape);

  // Classic two-tone arrival placard bottom footer band in c1 (gives secondary a bold, balanced visual share).
  float dFooter = sdRoundBox(cardC - vec2(0.0, -0.29), vec2(0.64, 0.085), 0.02);

  // Expressive thick felt-tip marker welcome lettering ("HI!") + bold wavy underline.
  float st = max(0.05, minT * 1.15);
  // "H" on the left
  float g1 = min(sdRoundBox(cardC - vec2(-0.37, 0.11), vec2(st, 0.145), 0.015),
                 sdRoundBox(cardC - vec2(-0.17, 0.11), vec2(st, 0.145), 0.015));
  g1 = min(g1, sdRoundBox(cardC - vec2(-0.27, 0.11), vec2(0.11, st * 0.85), 0.012));
  // "I" in the centre with crisp top and bottom marker serifs
  float g2 = sdRoundBox(cardC - vec2(0.05, 0.11), vec2(st, 0.145), 0.015);
  g2 = min(g2, sdRoundBox(cardC - vec2(0.05, 0.23), vec2(0.095, st * 0.82), 0.012));
  g2 = min(g2, sdRoundBox(cardC - vec2(0.05, -0.01), vec2(0.095, st * 0.82), 0.012));
  // "!" on the right
  float g3 = min(sdRoundBox(cardC - vec2(0.28, 0.15), vec2(st, 0.105), 0.015),
                 length(cardC - vec2(0.28, -0.01)) - st * 1.0);
  // Thick wavy felt-tip underline beneath "HI!".
  float underY = -0.13 + 0.022 * sin(cardC.x * 7.5);
  float dUnder = sdRoundBox(vec2(cardC.x + 0.02, cardC.y - underY), vec2(0.46, max(0.044, minT)), 0.018);
  float dLetters = min(min(min(g1, g2), min(g3, dUnder)), dFooter);

  // Cheerful corner star stickers on the top-right and bottom-left of the welcome card.
  float starR = max(0.125, minT * 2.4);
  float dStar1 = sdStar4(cardC - vec2(0.51, 0.25), starR);
  float dStar2 = sdStar4(cardC - vec2(-0.52, -0.25), starR * 0.88);
  float dStars = min(dStar1, dStar2);

  float dAll = min(dCard, dHandle);
  float coverCard = fillw(dCard, max(0.20, PIXEL * 1.4));
  float coverRim = fillw(dRim, max(0.16, PIXEL * 1.4));
  float coverHandle = fillw(dHandle, max(0.16, PIXEL * 1.4));
  float coverLetters = fillw(dLetters, max(0.11, PIXEL * 1.3)) * coverCard;
  float coverStars = fillw(dStars, max(0.12, PIXEL * 1.3)) * coverCard;
  float coverAll = max(coverCard, coverHandle);

  // Warm curb-light sheen sweeping across the placard face and catching the rim as the sign tilts.
  float gAmt = clamp(p_glow, 0.25, 2.2);
  float diag = (cardC.x * 0.8 + cardC.y * 0.5) - p_sweep * 0.72;
  float sheenBand = exp(-diag * diag * 7.5);
  float edgeCatch = smoothstep(-0.18, 0.0, dCard) * (0.45 + 0.55 * clamp(cardC.x * p_sweep * 1.4 + 0.5, 0.0, 1.0));
  float letterHalo = EDGE * (0.34 + 0.30 * min(gAmt, 1.8)) * halo(max(dLetters, 0.0), 0.08) * coverCard;

  // Cardboard paper grain texture (fixed per play via PLAY).
  float paper = 0.93 + 0.12 * (vnoise(cardC * 12.0 + fract(PLAY * 17.1) * 6.0) - 0.5);
  vec3 faceCol = c0 * paper;
  faceCol = mix(faceCol, c2, clamp(sheenBand * 0.24 * gAmt + letterHalo * 0.65, 0.0, 0.78));

  // Rich high-contrast marker lettering & footer band in c1 (secondary).
  vec3 inkCol = mix(c1 * 0.94, c2, clamp(sheenBand * 0.18 * min(gAmt, 1.5), 0.0, 0.28));
  vec3 cardCol = mix(faceCol, inkCol, coverLetters);

  // Outer bevelled curb-light border & corner stickers in c2 (accent).
  vec3 rimCol = c2 * (0.86 + 0.28 * edgeCatch * min(gAmt, 1.6));
  cardCol = mix(cardCol, rimCol, clamp(coverRim * 0.94 + coverStars * 0.96, 0.0, 1.0));

  // Wooden grip handle in c1 (secondary) with tape highlight.
  vec3 handleCol = mix(c1 * 0.96, c2, fillw(dTape, max(0.12, PIXEL * 1.3)) * 0.42);
  vec3 bodyCol = mix(handleCol, cardCol, clamp(coverCard / max(coverAll, 1e-4), 0.0, 1.0));

  vec3 inkedCol = inked(bodyCol, dAll);

  // Soft warm curb-light outer halo on soft themes (tapered well before quad edges).
  float haloA = EDGE * p_bloom * (0.30 + 0.18 * min(gAmt, 1.8)) * halo(max(dAll, 0.0), 0.16)
              * (1.0 - smoothstep(0.84, 1.0, max(abs(uv.x), abs(uv.y))));
  float a = max(coverAll, haloA);
  vec3 outRgb = mix(mix(c2, c0, 0.4), inkedCol, clamp(coverAll / max(a, 1e-4), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});
