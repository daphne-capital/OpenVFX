// Shapes for ui.clipboard-paste-flutter: a folded-corner snippet sheet card and an expanding rounded-rect press ring.
// Pure WGSL-portable GLSL ES 3.00: no loops over 8 steps, no textures, no NaN/Inf, colours purely from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * A selected UI document/snippet card with a dog-eared top-right corner, placeholder text lines,
 * a subtle paper-edge flutter wave, and a sweeping selection highlight bar.
 * c0: sheet face (primary), c1: text snippet bars & folded corner shadow (secondary), c2: active selection rim & highlight sweep (accent).
 */
export const snippetCard = defineShape({
  name: 'snippet-card',
  about:
    'A rounded UI snippet card with a folded top-right corner, clean horizontal text lines and a subtle paper-edge flutter. ' +
    'c0 is the card face, c1 the text bars and fold shadow, c2 the selection trim and passing highlight sweep.',
  params: {
    /** Half-width of the card in uv units. */
    halfW: 0.72,
    /** Half-height of the card in uv units. */
    halfH: 0.54,
    /** Number of snippet text lines drawn across the sheet (2..5). */
    lines: 3,
    /** Amount of paper-edge corner flutter wave (0..1.8). */
    flutter: 1,
    /** Highlight sweep progress 0..1 across the card face. */
    sweep: 0.5,
    /** Clean scale-out progress 0..1 (1 vanishes completely on flat themes). */
    close: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
// Signed distance to a rounded box of half-size b and corner radius r.
float uiRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Scale down cleanly to nothing on close so flat/pixel themes leave zero ghosts or stray specks.
  float scale = clamp(1.0 - p_close, 0.0, 1.0);
  if (scale < mix(0.05, 0.12, S)) return vec4(c0, 0.0);

  // Subtle paper-edge flutter bend strongest at the right and top edges.
  vec2 p = uv / max(scale, 0.04);
  float bend = 0.045 * clamp(p_flutter, 0.0, 2.0) * sin(p.x * 4.2 + p_sweep * 6.2831853) * smoothstep(-0.3, 0.7, p.x);
  p.y -= bend;

  vec2 box = vec2(p_halfW, p_halfH);
  float cornerR = min(box.x, box.y) * 0.16;
  float dBox = uiRoundBox(p, box, cornerR);

  // Dog-ear cut at the top-right corner of the snippet sheet.
  float fold = min(box.x, box.y) * 0.34;
  vec2 foldOrigin = vec2(box.x - fold, box.y - fold);
  float diag = ((p.x - foldOrigin.x) + (p.y - foldOrigin.y) - fold) * 0.70710678;
  float d = max(dBox, diag);

  float body = fillw(d, 0.42);
  float glowA = (1.0 - S) * EDGE * 0.24 * halo(max(d, 0.0), 0.08);
  float a = max(body, glowA);
  if (a < 0.005) return vec4(c0, 0.0);

  // Crisp selection border inset around the sheet perimeter in c2 (accent).
  float borderW = max(0.055, 1.45 * px);
  float borderMask = (1.0 - smoothstep(0.0, borderW, -d)) * body;

  // Folded dog-ear flap triangle tucked inside the top-right corner in c1 (secondary).
  vec2 fp = p - foldOrigin;
  float inFold = step(0.0, fp.x) * step(0.0, fp.y) * step(diag, 0.0) * body;
  float foldCrease = (1.0 - smoothstep(0.0, max(0.03, 1.2 * px), min(abs(fp.x), abs(fp.y)))) * inFold;

  // Clean horizontal snippet text bars laid out inside the card in c1 (secondary).
  float nLines = clamp(floor(p_lines + 0.5), 2.0, 5.0);
  float padX = box.x * 0.2;
  float padTop = box.y * 0.34;
  float padBot = box.y * 0.24;
  float areaH = max(box.y * 2.0 - padTop - padBot, 0.1);
  float rowH = areaH / nLines;
  float relY = (box.y - padTop) - p.y;
  float rowIdx = floor(relY / rowH);
  float rowLocal = (fract(relY / rowH) - 0.5) * rowH;

  float inRows = step(0.0, rowIdx) * step(rowIdx, nLines - 0.5);
  // Top line stops short of the dog-ear fold; last line is shorter like a real copied text snippet.
  float lineRight = box.x - padX;
  if (rowIdx < 0.5) lineRight = min(lineRight, foldOrigin.x - 0.06);
  if (rowIdx > nLines - 1.5) lineRight = mix(-box.x + padX, lineRight, 0.62);
  float lineLeft = -box.x + padX;
  float lineMidX = 0.5 * (lineLeft + lineRight);
  float lineHalfW = max(0.04, 0.5 * (lineRight - lineLeft));
  float lineHalfH = max(rowH * 0.22, 0.75 * px);

  float dText = uiRoundBox(vec2(p.x - lineMidX, rowLocal), vec2(lineHalfW, lineHalfH), lineHalfH * 0.6);
  float textMask = fillw(dText, 0.2) * inRows * body;

  // Diagonal selection copy sweep lighting the sheet face from left to right.
  float sweepX = mix(-box.x * 1.4, box.x * 1.4, p_sweep);
  float sweepBand = (1.0 - smoothstep(0.08, 0.38, abs((p.x + p.y * 0.35) - sweepX))) * (1.0 - smoothstep(0.75, 1.0, p_sweep));
  float sweepMask = mix(sweepBand * 0.55, step(0.45, sweepBand) * 0.6, S);

  // Subtle card face shading: bright c0 centre tapering gently toward c1 at bottom edge.
  float grad = clamp(0.12 + 0.24 * (0.5 - p.y / max(box.y * 2.0, 0.1)), 0.0, 0.45);
  vec3 col = mix(c0, c1, grad);
  // Sweeping accent selection wash across the face.
  col = mix(col, c2, clamp(sweepMask * 0.72, 0.0, 0.85));
  // Crisp snippet text lines in c1 (secondary), brightened slightly where the sweep passes.
  vec3 textCol = mix(c1, c2, sweepMask * 0.35);
  col = mix(col, textCol, clamp(textMask * 0.92, 0.0, 0.96));
  // Dog-ear flap shaded distinctly in c1 with bright c2 fold crease.
  col = mix(col, mix(c1, c0, 0.35), inFold * 0.85);
  col = mix(col, c2, clamp(foldCrease * 0.85 + borderMask * 0.9, 0.0, 0.95));

  return vec4(inked(col, d), a);
}
`,
});

/**
 * Expanding rounded-rectangle press ring that snaps outward around a copied snippet in one quick beat,
 * thins to a hairline and disappears cleanly.
 * c0: primary base tint (primary), c1: accent ring glow & tint (accent), c2: bright inner specular core (core).
 */
export const copyPressRing = defineShape({
  name: 'copy-press-ring',
  about:
    'A crisp rounded-rectangle ring of light expanding outward from a selected snippet card and thinning to a hairline. ' +
    'c0 is the base tint, c1 the accent tint, c2 the bright inner catchlight.',
  params: {
    /** Current half-width of the rounded ring in uv units. */
    halfW: 0.72,
    /** Current half-height of the rounded ring in uv units. */
    halfH: 0.54,
    /** Current ring band thickness in uv units (0 vanishes cleanly). */
    width: 0.09,
    /** Tint balance 0..1 shifting ring colour from c0 toward c1 and c2. */
    tint: 0.55,
    /** Travelling corner catchlight phase 0..1. */
    glint: 0.2,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `
float uiRingBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Cut cleanly to 0 once thinned to a hairline so flat & pixel themes never pop or dither.
  float minCut = mix(0.002, max(0.008, 0.65 * px), S);
  if (p_width < minCut) return vec4(c1, 0.0);

  vec2 box = vec2(max(p_halfW, 0.05), max(p_halfH, 0.05));
  float cornerR = min(box.x, box.y) * 0.22;
  float ringW = max(p_width, PIXEL > 0.0 ? 0.9 * PIXEL : 0.0);
  float dEdge = uiRingBox(uv, box, cornerR);
  float d = abs(dEdge) - ringW * 0.5;

  float fillA = fillw(d, 0.3);
  float haloA = (1.0 - S) * EDGE * 0.56 * halo(max(d, 0.0), ringW * 1.35 + 0.02);
  float a = max(fillA, haloA);
  if (a < 0.005) return vec4(c1, 0.0);

  // Corner catchlight sweeps around the rounded perimeter during the copy beat.
  float ang = atan(uv.y, uv.x);
  float catch1 = pow(max(0.0, cos(ang - p_glint * 6.2831853)), 8.0);
  float catch2 = pow(max(0.0, cos(ang - p_glint * 6.2831853 + 3.14159265)), 8.0);
  float glintAmt = clamp(catch1 + catch2 * 0.75, 0.0, 1.0);

  // Inner bright core along the centreline of the ring band.
  float centerCore = 1.0 - smoothstep(0.0, max(ringW * 0.45, 0.005), abs(dEdge));
  float t = clamp(p_tint, 0.0, 1.0);
  vec3 baseCol = mix(c0, c1, clamp(0.18 + 0.82 * t, 0.0, 1.0));
  vec3 col = mix(baseCol, c2, clamp(centerCore * (0.28 + 0.48 * t) + glintAmt * (0.35 + 0.35 * t), 0.0, 0.94));

  // Keep ink outline proportional to ring thickness so thinning rings stay vivid in toon.
  float inkD = d * max(1.0, 0.11 / max(ringW, 1e-4));
  return vec4(inked(col, inkD), a);
}
`,
});
