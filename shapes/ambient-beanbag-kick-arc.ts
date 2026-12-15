// Shapes for ambient.beanbag-kick-arc: curved stiff canvas beanbag panels laid flat on a cutting table,
// glowing dotted tailor cut lines with seam allowance, and a pair of scissors running around each curved edge.
import { defineShape } from '../core/define.ts';

const SHARED_PANEL = {
  /** Number of curved canvas beanbag panels in the radial layout (rounded to an integer). */
  panels: 6,
  /** Width of the seam-allowance margin inset inside each panel's curved edge. */
  seam: 0.11,
  /** Fullness of each curved vesica panel (0.30..0.82). */
  curve: 0.55,
  /** Progress of the scissor cut around all panels (0..1). */
  cutProg: 0.5,
  /** Progress of the sequential panel lift-away (0..1). */
  liftProg: 0,
};

// Shared exact Euclidean vesica (curved lens) panel geometry so panels, seam lines, and dotted outlines align to the pixel.
const PANEL_GLSL = `
struct PanelCell {
  float n;
  float idx;
  float cellA;
  float halfL;
  float halfW;
  vec2 lp;
  float d;
  float perimT;
  float cutDone;
  float lift;
};

float sdVesica(vec2 p, float h, float w) {
  p = abs(p);
  float ww = max(w, 0.02);
  float r = 0.5 * (h * h / ww + ww);
  float b = r - ww;
  // Exact Voronoi boundary along the ray from circle centre (-b, 0) through tip (0, h):
  return (p.y - h) * b > p.x * h
    ? length(p - vec2(0.0, h))
    : length(p - vec2(-b, 0.0)) - r;
}

PanelCell panelCell(vec2 uv) {
  PanelCell c;
  c.n = max(3.0, floor(p_panels + 0.5));
  c.cellA = 6.2831853 / c.n;
  float rawA = atan(uv.y, uv.x);
  float a0 = mod(rawA + 6.2831853, 6.2831853);
  c.idx = clamp(floor(a0 / c.cellA), 0.0, c.n - 1.0);
  float ca = (c.idx + 0.5) * c.cellA;
  vec2 dir = vec2(cos(ca), sin(ca));
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 rawLp = vec2(dot(uv, dir), dot(uv, perp));

  float midR = 0.49;
  c.halfL = 0.28;
  // Clamp panel half-width to sector chord so adjacent panels always leave a clean scissor channel.
  float sectorRoom = midR * sin(c.cellA * 0.5);
  c.halfW = min(0.21, sectorRoom * (0.48 + 0.40 * clamp(p_curve, 0.25, 0.90)));

  // Exact normalized sequential lift-away so panel 0 starts at liftProg=0 and the last panel finishes at liftProg=1.
  float stagger = 0.58;
  float liftSpan = 1.0 + stagger * (c.n - 1.0);
  float liftSlot = clamp(p_liftProg * liftSpan - c.idx * stagger, 0.0, 1.0);
  c.lift = liftSlot * liftSlot;

  // Panel centre shifts gently outward and shrinks smoothly as it lifts off the table.
  float scale = max(0.001, 1.0 - c.lift);
  vec2 shifted = vec2(rawLp.x - midR - 0.14 * c.lift, rawLp.y) / scale;
  c.lp = vec2(rawLp.x - midR, rawLp.y);
  c.d = sdVesica(vec2(shifted.y, shifted.x), c.halfL, c.halfW) * scale;

  // Perimeter parameter 0..1 running smoothly around the panel's curved edge.
  float pa = atan(c.lp.y, c.lp.x);
  c.perimT = fract(pa / 6.2831853 + 1.0);
  float panelCut = clamp(p_cutProg * c.n - c.idx, 0.0, 1.0);
  c.cutDone = panelCut;
  return c;
}`;

/** Stiff woven canvas panels laid flat on the table, with seam-allowance margin and sequential lift-away. */
export const beanbagCanvasPanels = defineShape({
  name: 'beanbag-canvas-panels',
  about: 'Curved woven canvas beanbag panels arranged radially on a table, lifting away sequentially after cutting.',
  params: {
    ...SHARED_PANEL,
    open: 1,
  },
  glsl: `${PANEL_GLSL}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  PanelCell c = panelCell(uv / max(op, 0.05));
  // Drop cleanly on flat themes once a panel has lifted nearly away so no stray pixel speck lingers.
  if (EDGE < 0.2 && c.lift > 0.66) return vec4(0.0);
  if (c.lift >= 0.99) return vec4(0.0);

  float dPanel = c.d * op;
  float body = fillw(dPanel, 0.42);

  // Subtle stiff canvas twill weave (warp & weft threads) inside each panel.
  float warp = 0.5 + 0.5 * sin(c.lp.x * 78.0);
  float weft = 0.5 + 0.5 * sin(c.lp.y * 78.0);
  float weave = EDGE < 0.2 ? step(0.55, 0.5 * (warp + weft)) * 0.14 : (0.5 * (warp + weft)) * 0.18;

  // Seam allowance band inset inside the panel's curved edge.
  float seamW = min(c.halfW * 0.62, max(0.025, p_seam * 0.75)) * op;
  float inSeamBand = smoothstep(-seamW - 0.015, -seamW + 0.01, dPanel) * body;
  float freshCut = smoothstep(0.0, 0.9, c.cutDone);

  // Inner canvas cloth in c0 (secondary), seam-allowance band in c1 (primary), fresh cut lip kissed with c2 (accent).
  vec3 cloth = c0 * (0.58 + 0.24 * (1.0 - smoothstep(-c.halfW, 0.0, dPanel)) + weave);
  vec3 seamCol = mix(c0 * 0.78, c1, 0.62 + 0.24 * freshCut);
  vec3 col = mix(cloth, seamCol, inSeamBand * 0.85);
  float rimEdge = smoothstep(-0.028, 0.0, dPanel) * body;
  col = mix(col, c2, rimEdge * (0.40 + 0.45 * freshCut));

  float fadeOut = EDGE < 0.2 ? 1.0 : (1.0 - smoothstep(0.45, 0.98, c.lift));
  float a = body * fadeOut;
  float inkD = dPanel * 1.4;
  return vec4(inked(col, inkD), a);
}`,
});

/** Glowing dotted cut outline and inner seam-allowance stitch line around each curved panel. */
export const beanbagCutOutline = defineShape({
  name: 'beanbag-cut-outline',
  about: 'A glowing dotted outline along each curved panel cut path with an inner dashed seam-allowance guide.',
  params: {
    ...SHARED_PANEL,
    dashes: 12,
    outlineFade: 1,
  },
  glsl: `${PANEL_GLSL}

vec4 shape(vec2 uv) {
  float of = clamp(p_outlineFade, 0.0, 1.0);
  if (of <= 0.002) return vec4(0.0);

  PanelCell c = panelCell(uv);
  // Evaluate outline at the flat table position (un-lifted) so the dotted cut mark lingers briefly as the panel lifts away.
  float dTable = sdVesica(vec2(c.lp.y, c.lp.x), c.halfL, c.halfW);

  // Cut line reveals smoothly only once cutting has reached this panel, with zero premature tip dots.
  float revealed = step(0.002, c.cutDone) * smoothstep(c.perimT - 0.03, c.perimT + 0.01, c.cutDone);
  if (revealed <= 0.002) return vec4(0.0);

  // Per-panel post-lift fade: lingers briefly on the table after its panel lifts, then fades smoothly away.
  float panelKeep = of * (1.0 - smoothstep(0.30, 0.96, c.lift));
  if (EDGE < 0.2 && panelKeep < 0.32) return vec4(0.0);

  float nDash = max(6.0, floor(p_dashes + 0.5));
  float dashPhase = fract(c.perimT * nDash);
  float dashMask = smoothstep(0.08, 0.16, dashPhase) * (1.0 - smoothstep(0.64, 0.74, dashPhase));
  if (EDGE < 0.2) {
    dashMask = step(0.12, dashPhase) * step(dashPhase, 0.72);
  }

  // Outer glowing dotted cut line right on dTable = 0.
  float cutW = (EDGE < 0.2 ? 0.036 : 0.022) * (0.45 + 0.55 * panelKeep) + 0.45 * PIXEL;
  float dOuterDash = abs(dTable) - cutW;
  float outerCover = fillw(dOuterDash, 0.28) * dashMask * revealed;

  // Inner seam-allowance guide dashed line inset by seamW.
  float seamW = min(c.halfW * 0.62, max(0.028, p_seam * 0.75));
  float innerPhase = fract(c.perimT * nDash + 0.5);
  float innerDash = EDGE < 0.2 ? step(0.18, innerPhase) * step(innerPhase, 0.64) : smoothstep(0.14, 0.22, innerPhase) * (1.0 - smoothstep(0.56, 0.66, innerPhase));
  float innerW = (EDGE < 0.2 ? 0.022 : 0.016) * (0.45 + 0.55 * panelKeep) + 0.42 * PIXEL;
  float dInnerDash = abs(dTable + seamW) - innerW;
  float innerCover = fillw(dInnerDash, 0.25) * innerDash * revealed * step(dTable, -0.005);

  // Freshly cut leading highlight right behind the scissor tip.
  float freshHead = exp(-pow(max(0.0, c.cutDone - c.perimT) * 7.0, 2.0)) * step(c.cutDone, 0.99);

  float solid = max(outerCover, innerCover);
  // Glow strictly on individual dotted dashes with a compact radius so adjacent panel sectors never clip it.
  float haloA = EDGE * (0.45 + 0.45 * freshHead) * dashMask * panelKeep * revealed
    * halo(max(dOuterDash, 0.0), 0.032)
    * (1.0 - smoothstep(0.84, 0.96, length(uv)));
  float a = max(solid * (EDGE < 0.2 ? 1.0 : panelKeep), haloA);

  // Outer dotted cut outline in vivid c0 (accent), fresh scissor wake in c1 (core), inner seam guide in c2 (primary).
  vec3 outerCol = mix(c0, c1, clamp(freshHead * 0.80, 0.0, 1.0));
  vec3 col = mix(c2, outerCol, clamp(outerCover / max(solid, 1e-4), 0.0, 1.0));
  vec3 finalCol = mix(c0, col, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** A bold pair of tailor's scissors (crossed blades, pivot pin, twin oval finger loops) snipping along the cut line. */
export const beanbagTailorShears = defineShape({
  name: 'beanbag-tailor-shears',
  about: 'A pair of tailor scissors with crossed metallic blades, pivot screw and oval finger rings.',
  params: {
    snip: 0.4,
    tipGlow: 1,
  },
  glsl: `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  // Blades point along +x; pivot sits at (0, 0); finger handles sit behind along -x.
  float openA = 0.14 + 0.28 * clamp(p_snip, 0.0, 1.0);
  float ca = cos(openA);
  float sa = sin(openA);

  // Upper and lower tapered scissor blades extending forward to +x.
  vec2 tip1 = vec2(0.78 * ca, 0.78 * sa);
  vec2 tip2 = vec2(0.78 * ca, -0.78 * sa);
  vec2 hilt1 = vec2(-0.34 * ca, -0.34 * sa);
  vec2 hilt2 = vec2(-0.34 * ca, 0.34 * sa);

  float dB1 = sdSeg(uv, hilt1, tip1) - mix(0.082, 0.032, clamp((uv.x + 0.2) / 0.96, 0.0, 1.0));
  float dB2 = sdSeg(uv, hilt2, tip2) - mix(0.082, 0.032, clamp((uv.x + 0.2) / 0.96, 0.0, 1.0));
  float dBlades = min(dB1, dB2);

  // Twin bold oval finger-loop handles at the back (-x).
  vec2 r1Pos = vec2(-0.52, -0.24 - 0.09 * clamp(p_snip, 0.0, 1.0));
  vec2 r2Pos = vec2(-0.52, 0.24 + 0.09 * clamp(p_snip, 0.0, 1.0));
  float dLoop1 = abs(length((uv - r1Pos) * vec2(0.82, 1.15)) - 0.20) - 0.068;
  float dLoop2 = abs(length((uv - r2Pos) * vec2(0.82, 1.15)) - 0.20) - 0.068;
  float dHandles = min(dLoop1, dLoop2);

  float dAll = min(dBlades, dHandles);
  float body = fillw(dAll, 0.35);

  // Brass pivot screw at the blade crossing (0, 0).
  float dPivot = length(uv) - 0.10;
  float pivot = fillw(dPivot, 0.25);

  // Cutting spark glint right where the two blades cross forward toward the tip.
  vec2 cutPt = vec2(0.38, 0.0);
  float dGlint = length(uv - cutPt) - 0.12;
  float glintA = EDGE * 0.68 * clamp(p_tipGlow, 0.0, 1.0)
    * halo(max(dGlint, 0.0), 0.22)
    * (1.0 - smoothstep(0.82, 0.96, length(uv)));

  // Polished blades in c0 (primary) with crisp c1 (core) edge glint, handles/pivot in vivid c2 (accent).
  float handleMask = fillw(dHandles - 0.01, 0.30);
  vec3 bladeCol = mix(c0, c1, smoothstep(-0.045, 0.01, dBlades) * 0.72);
  vec3 col = mix(bladeCol, c2, handleMask * 0.88);
  col = mix(col, c2, pivot);
  col = mix(col, c1, fillw(length(uv) - 0.042, 0.2) * 0.88);

  float a = max(body, glintA);
  vec3 finalCol = mix(c1, inked(col, dAll), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});
