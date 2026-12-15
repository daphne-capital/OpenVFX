// Save slot card stack shapes: individual ledger save cards with miniature thumbnail frames,
// slot bars and diagonal sheen, plus a curved fan-arc UI shelf bracket beneath the deck.
// All shapes are WGSL-portable GLSL ES 3.00 and use only role colours c0, c1, c2.
import { defineShape } from '../core/define.ts';

/** A rounded-corner UI save-slot ledger card with thumbnail viewport, metadata lines, slot badge and sheen. */
export const saveLedgerCard = defineShape({
  name: 'save-ledger-card',
  about:
    'A save-slot ledger card: c0 card stock and rim, c1 inner bezel and highlight sheen, c2 miniature saved-scene thumbnail and ledger lines.',
  params: {
    /** Per-card slot index (0..6) so each card shows a distinct miniature horizon thumbnail. */
    slot: 0,
    /** 1 for the featured front card (stronger rim glow and corner tab), 0 for stacked background cards. */
    front: 0,
    /** Diagonal sheen sweep position (-1.5 .. 1.5); animate across the card as it lands. */
    sheen: -1.5,
    /** Border bezel weight, 0.5..2. */
    border: 1,
    /** Per-play seed. */
    phase: 0,
  },
  thin: '',
  glsl: `
float sdBox2(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  // Card body inside the quad with margin left for glow and crisp ink outline.
  float dCard = sdBox2(uv, vec2(0.70, 0.82), 0.09);
  float bodyA = fill(dCard);

  // Crisp inset bezel border around the ledger card.
  float bw = 0.028 * clamp(p_border, 0.5, 2.0);
  float dBezel = abs(dCard + 0.068) - bw;
  float bezelA = fillw(dBezel, 0.14) * bodyA;

  // Top miniature saved-scene thumbnail window.
  vec2 thumbP = uv - vec2(0.0, 0.25);
  float dThumb = sdBox2(thumbP, vec2(0.52, 0.34), 0.036);
  float inThumb = fillw(dThumb, 0.16) * bodyA;
  float thumbBorder = fillw(abs(dThumb) - 0.020, 0.10) * bodyA;

  // Stylized landscape silhouette inside the thumbnail, varied per slot index and play seed.
  float sId = p_slot * 1.73 + fract(p_phase) * 6.2831853;
  float ridge1 = -0.05 + 0.13 * sin(thumbP.x * 5.2 + sId) + 0.07 * cos(thumbP.x * 9.5 - sId * 1.4);
  float ridge2 = -0.15 + 0.09 * sin(thumbP.x * 4.0 - sId * 0.8 + 1.2);
  float hill1 = fillw(thumbP.y - ridge1, 0.14) * inThumb;
  float hill2 = fillw(thumbP.y - ridge2, 0.14) * inThumb;
  vec2 sunPos = vec2(0.23 * sin(sId * 1.3), 0.15 + 0.04 * cos(sId));
  float sunA = fillw(length(thumbP - sunPos) - 0.092, 0.12) * inThumb;

  // Bottom ledger metadata rows (title bar, progress bar, and right slot-stamp badge).
  float dLine1 = sdBox2(uv - vec2(-0.10, -0.25), vec2(0.39, 0.044), 0.02);
  float dLine2 = sdBox2(uv - vec2(-0.18, -0.41), vec2(0.31, 0.036), 0.016);
  float dLine3 = sdBox2(uv - vec2(-0.22, -0.56), vec2(0.24, 0.032), 0.014);
  float dStamp = sdBox2(uv - vec2(0.37, -0.42), vec2(0.125, 0.155), 0.026);
  float barsA = max(fillw(dLine1, 0.12), max(fillw(dLine2, 0.10), fillw(dLine3, 0.10))) * bodyA;
  float stampA = fillw(dStamp, 0.14) * bodyA;

  // Top-right index tab accent on the header edge.
  float dTab = sdBox2(uv - vec2(0.33, 0.69), vec2(0.19, 0.044), 0.018);
  float tabA = fillw(dTab, 0.12) * bodyA;

  // Diagonal glass sheen sweeping across the card as it fans into place.
  float diag = (uv.x * 0.72 + uv.y * 0.55) - p_sheen;
  float sheenBand = 1.0 - smoothstep(0.03, mix(0.09, 0.18, EDGE), abs(diag));
  float sheenA = sheenBand * bodyA * (0.45 + 0.45 * p_front);

  // Compose card colours strictly from roles c0, c1, c2.
  float gradY = clamp((uv.y + 0.82) / 1.64, 0.0, 1.0);
  vec3 stock = mix(c0 * 0.58, c0 * 1.04, gradY);
  // Thumbnail sky in c2, distant ridge in c0, foreground ridge darker c0, sun disc in c1.
  vec3 thumbCol = mix(c2 * 0.96, c1, clamp(sunA * 0.95, 0.0, 1.0));
  thumbCol = mix(thumbCol, c0 * 0.72, hill1 * 0.82);
  thumbCol = mix(thumbCol, c0 * 0.34, hill2 * 0.88);

  vec3 col = stock;
  col = mix(col, thumbCol, inThumb);
  col = mix(col, c1, clamp(bezelA * (0.58 + 0.34 * p_front) + thumbBorder * 0.78, 0.0, 0.92));
  col = mix(col, c2, clamp(barsA * 0.90 + tabA * 0.92, 0.0, 0.95));
  col = mix(col, c1, clamp(stampA * 0.88, 0.0, 0.92));
  col = mix(col, c1, clamp(sheenA * (EDGE > 0.2 ? 0.65 : 0.75), 0.0, 0.85));

  // Subtle soft outer halo on glowing themes, strongest on the featured front card.
  float quadFade = (1.0 - smoothstep(0.85, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.87, 0.99, abs(uv.y)));
  float glowR = 0.09 + 0.09 * p_front;
  float bloom = EDGE * (0.34 + 0.38 * p_front) * halo(max(dCard, 0.0), glowR) * quadFade;
  float a = max(bodyA, bloom);

  vec3 haloRgb = mix(c0, c1, 0.45 * p_front);
  vec3 finalRgb = mix(haloRgb, inked(col, dCard), clamp(bodyA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Curved shallow UI fan-arc shelf bracket sitting cleanly below the spreading save-slot cards. */
export const cardFanBracket = defineShape({
  name: 'card-fan-bracket',
  about:
    'A shallow curved UI guide shelf with rounded slot pips below the card fan: c0 arc line, c1 bright centre sheen, c2 outer pips and halo.',
  params: {
    /** Half-span of the curved arc in uv.x (0..0.88). */
    span: 0.82,
    /** Line thickness in uv units. */
    width: 0.068,
    /** Upward arch curvature of the shallow shelf arc. */
    arch: 0.34,
    /** Number of slot alignment pips along the arc. */
    ticks: 5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sp = max(p_span, 0.02);
  float tx = clamp(uv.x / sp, -1.0, 1.0);
  // Shallow upward arch positioned along the lower half of the quad so it frames the bottom of the fanned deck.
  float arcY = p_arch * (1.0 - tx * tx) - 0.30;
  float dxEnd = max(abs(uv.x) - sp, 0.0);
  float dArc = length(vec2(dxEnd, uv.y - arcY)) - p_width * 0.5;

  // Rounded Euclidean slot pips spaced evenly along the shelf arc (no square X-halo artefacts).
  float nT = max(2.0, floor(p_ticks + 0.5));
  float stepX = (sp * 1.70) / max(nT - 1.0, 1.0);
  float nearest = clamp(floor(uv.x / max(stepX, 0.05) + 0.5) * stepX, -sp * 0.88, sp * 0.88);
  float ntX = clamp(nearest / sp, -1.0, 1.0);
  float tickY = p_arch * (1.0 - ntX * ntX) - 0.30;
  vec2 tp = uv - vec2(nearest, tickY);
  float dPip = length(tp * vec2(1.0, 0.85)) - p_width * 0.92;
  float dAll = min(dArc, dPip);

  float vis = smoothstep(0.0, 0.005, p_width) * smoothstep(0.0, 0.05, p_span);
  float solidA = fill(dAll) * vis;
  float quadFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float bloom = EDGE * 0.55 * halo(max(dAll, 0.0), 0.13) * quadFade * vis;
  float a = max(solidA, bloom);

  float centerHot = 1.0 - abs(tx);
  float onPip = 1.0 - smoothstep(0.0, p_width * 0.7, max(dPip, 0.0));
  vec3 col = mix(c2, c0, 0.65);
  col = mix(col, c1, clamp(centerHot * 0.55 + onPip * 0.45, 0.0, 0.92));
  float inkD = dAll * max(1.0, 0.09 / max(p_width, 0.002));
  vec3 finalRgb = mix(c2, inked(col, inkD), clamp(solidA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
