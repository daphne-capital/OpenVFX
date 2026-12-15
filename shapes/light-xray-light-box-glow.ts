// X-Ray Light Box Glow shapes: an outer wall-spill halo, a bevelled viewing-box frame with proud
// top film-holder clips and power indicator, and an opal acrylic panel that wakes smoothly from all
// four edges inward until the pale centre fills into an even luminous sheet.
import { defineShape } from '../core/define.ts';

/**
 * Soft diffused wall halo spilling past the four edges of the light box, strongest near the corners.
 * Flat themes draw a crisp stylized outer light-spill border instead of translucent haze.
 */
export const xrayOuterHalo = defineShape({
  name: 'xray-outer-halo',
  about:
    'Wall light spill around a backlit viewing box: c0 diffused halo wash, c1 corner warmth spill, ' +
    'c2 bright inner rim bleed.',
  params: {
    /** Box half-width in uv units (0.45..0.72). */
    boxW: 0.62,
    /** Box half-height in uv units (0.45..0.72). */
    boxH: 0.62,
    /** Overall wake brightness 0..1 as the light box warms up. */
    wake: 1,
    /** Open/close visibility 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft bloom themes. */
    solid: 0,
  },
  thin: 'open',
  glsl: `
vec4 xohOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  float wake = clamp(p_wake, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = mix(0.24, 1.0, open);
  vec2 b = vec2(p_boxW, p_boxH) * sc;
  vec2 q = abs(uv) - b;
  float dBox = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.05 * sc;

  // Corner emphasis: light spills slightly further near the four corners of the viewing box.
  float cornerBoost = smoothstep(0.32, 0.95, abs(uv.x / max(b.x, 0.1)) * abs(uv.y / max(b.y, 0.1)));
  float quadFade = 1.0 - smoothstep(0.80, 0.98, max(abs(uv.x), abs(uv.y)));

  // Soft themes: smooth diffused wall halo growing smoothly with wake.
  float spillR = (0.12 + 0.18 * wake) * sc;
  float softOuter = EDGE * halo(max(dBox, 0.0), spillR) * (0.36 + 0.42 * wake) * (0.85 + 0.32 * cornerBoost) * open;
  float softInner = EDGE * halo(max(dBox, 0.0), spillR * 0.42) * (0.40 + 0.40 * wake) * open;

  // Flat themes: crisp stylized stepped outer light-spill border hugging the frame exterior.
  float flatW = max((0.032 + 0.058 * wake) * open, max(0.95 * px, 1.15 * PIXEL));
  float dSpill = abs(dBox - flatW * 0.55) - flatW * 0.50;
  float flatA = fillw(dSpill, 0.10) * step(0.14, open) * step(0.06, wake);

  vec4 col = vec4(0.0);
  vec3 outerRgb = mix(c0, c1, 0.48 + 0.34 * cornerBoost);
  col = xohOver(vec4(outerRgb, clamp(mix(softOuter, flatA, S) * quadFade, 0.0, 1.0)), col);
  col = xohOver(vec4(mix(c0, c2, 0.55), clamp(softInner * (1.0 - S) * quadFade, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

/**
 * Bevelled metal viewing-box housing: sturdy rectangular frame with rounded outer corners,
 * bottom film-tray lip, proud twin top film-holder spring clips, corner rivets, and a glowing power dot.
 */
export const xrayBoxFrame = defineShape({
  name: 'xray-box-frame',
  about:
    'A medical/studio light-box bezel frame with proud top spring clips and power indicator: c0 anodized frame body, ' +
    'c1 metallic clips and indicator glow, c2 bright clip specular catchlights.',
  params: {
    /** Outer half-width in uv units (default 0.78). */
    w: 0.78,
    /** Outer half-height in uv units (default 0.74). */
    h: 0.74,
    /** Frame bezel thickness in uv units. */
    bezel: 0.11,
    /** Wake brightness 0..1: brightens the inner bevel reflection and power dot as the lamp warms up. */
    wake: 1,
    /** Open/close scale 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft shaded themes. */
    solid: 0,
  },
  thin: 'open',
  glsl: `
vec4 xbfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float xbfRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  float wake = clamp(p_wake, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = mix(0.22, 1.0, open);
  float w = p_w * sc;
  float h = p_h * sc;
  float bz = max(p_bezel * sc, max(1.1 * px, 1.3 * PIXEL * S));

  // Outer housing silhouette + crisp bottom film-rest ledge.
  float dOuter = xbfRoundBox(uv, vec2(w, h), 0.06 * sc);
  float dTray = xbfRoundBox(uv - vec2(0.0, -h - 0.025 * sc), vec2(w * 0.94, 0.05 * sc), 0.022 * sc);
  float dBody = min(dOuter, dTray);

  // Recessed inner opening cut-out where the opal acrylic sheet sits.
  float dInner = xbfRoundBox(uv, vec2(max(w - bz, 0.05), max(h - bz, 0.05)), 0.025 * sc);
  float dFrame = max(dBody, -dInner);

  // Proud twin metallic film-holder spring clips rising slightly above the top bezel rail.
  float clipW = 0.125 * sc;
  float clipH = 0.075 * sc;
  float clipY = h + 0.015 * sc;
  float dClipL = xbfRoundBox(uv - vec2(-w * 0.44, clipY), vec2(clipW, clipH), 0.022 * sc);
  float dClipR = xbfRoundBox(uv - vec2(w * 0.44, clipY), vec2(clipW, clipH), 0.022 * sc);
  float dClips = min(dClipL, dClipR);

  // Small illuminated power toggle indicator in the lower-right corner of the bezel.
  vec2 ledPos = vec2(w - bz * 0.52, -h + bz * 0.50);
  float ledR = max(0.036 * sc, 1.0 * PIXEL * S);
  float dLed = length(uv - ledPos) - ledR;

  float quadFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));

  // Bevel shading on the anodized metal frame (c0 secondary).
  float topShade = smoothstep(-h, h, uv.y);
  float innerGlow = smoothstep(bz * 1.15, 0.0, abs(dInner)) * (0.30 + 0.60 * wake);
  vec3 softFrame = mix(c0 * 0.72, c0, 0.38 + 0.44 * topShade);
  softFrame = mix(softFrame, mix(c1, c2, 0.45), innerGlow * 0.58);
  vec3 flatFrame = mix(c0 * 0.80, c0, step(0.35, topShade));
  flatFrame = mix(flatFrame, c1, step(0.55, innerGlow) * 0.45);

  float frameA = fill(dFrame) * step(0.10, open);
  vec4 col = vec4(mix(softFrame, flatFrame, S), frameA * quadFade);

  // Proud metallic clips on the upper rail painted in c1 (accent) with c2 (core) top sheen.
  float clipA = fillw(dClips, 0.10) * step(0.12, open);
  float clipHighlight = smoothstep(clipY - clipH * 0.4, clipY + clipH * 0.6, uv.y);
  vec3 clipRgb = mix(c1, c2, 0.48 * clipHighlight);
  col = xbfOver(vec4(clipRgb, clipA * quadFade), col);

  // Glowing power indicator dot at the lower-right bezel corner.
  float ledA = max(fillw(dLed, 0.08), (1.0 - S) * EDGE * 0.85 * halo(max(dLed, 0.0), 0.08)) * step(0.10, open);
  vec3 ledRgb = mix(c1, c2, 0.40 + 0.55 * wake);
  col = xbfOver(vec4(ledRgb, clamp(ledA, 0.0, 1.0) * quadFade), col);

  // Crisp subtle theme ink on the outer frame and clip silhouettes.
  float dAll = min(dFrame, dClips);
  float inkD = dAll * max(1.0, 0.07 / max(bz, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

/**
 * The backlit opal acrylic viewing panel: starts dim, brightens first along all four edges as light
 * seeps inward from the frame (width set by edgeW), then fills smoothly into an even luminous centre.
 */
export const xrayOpalPanel = defineShape({
  name: 'xray-opal-panel',
  about:
    'Backlit opal viewing sheet waking from its four edges inward: c0 opal sheet body, c1 luminous even-white core, ' +
    'c2 tinted edge-seep glow.',
  params: {
    /** Inner sheet half-width in uv units (matches frame opening). */
    w: 0.69,
    /** Inner sheet half-height in uv units (matches frame opening). */
    h: 0.65,
    /** Edge wake progress 0..1: 0 dim opal, 0.35 bright four-edge seep, 1 full even bright sheet. */
    wake: 0.5,
    /** Width of the initial glowing edge-seep band as a fraction of the sheet (0.12..0.55). */
    edgeW: 0.24,
    /** Opal tint strength 0..1: 0 crisp pale core white, 1 rich primary/accent opal tint. */
    tint: 0.55,
    /** Open/close scale 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft gradient illumination. */
    solid: 0,
  },
  thin: 'open',
  glsl: `
float xopRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float sc = mix(0.22, 1.0, open);
  float w = p_w * sc;
  float h = p_h * sc;
  float dPanel = xopRoundBox(uv, vec2(w, h), 0.025 * sc);
  float body = fill(dPanel) * step(0.10, open);
  float quadFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));

  // Distance inward from the nearest of the four frame edges: 0 on any edge, 1 at the panel centre.
  vec2 normP = abs(uv) / max(vec2(w, h), vec2(0.05));
  float edgeProx = clamp(max(normP.x, normP.y), 0.0, 1.0);
  float distIn = 1.0 - edgeProx;

  float wake = clamp(p_wake, 0.0, 1.0);
  float ew = clamp(p_edgeW, 0.08, 0.65);
  float tint = clamp(p_tint, 0.0, 1.0);

  // Two-stage physical optical wake paced clearly across the whole animation:
  // 1) Four-edge seep lights up first around the inner perimeter while the centre stays noticeably dim.
  float edgeStage = smoothstep(0.0, 0.30, wake);
  float edgeBand = (1.0 - smoothstep(ew * 0.25, ew * (0.82 + 0.38 * wake), distIn)) * edgeStage;

  // 2) Smooth inward light wave advances steadily from all four edges into the pale centre,
  // reaching past 1.4 so the exact centre fills completely to an even luminous sheet.
  float fillFront = smoothstep(0.26, 0.94, wake);
  float reachIn = mix(ew * 0.35, 1.44, fillFront);
  float softFill = (1.0 - smoothstep(reachIn - 0.32, reachIn + 0.04, distIn)) * smoothstep(0.14, 0.55, wake);
  float flatFill = step(distIn, reachIn * 0.90) * step(0.24, wake);

  // Subtle horizontal backlight diffuser grain visible during warm-up, smoothing out at full white.
  float tubeRipple = 0.5 + 0.5 * cos(uv.y * 18.0 / max(h, 0.1));
  float earlyDiffuser = (1.0 - fillFront * 0.85) * 0.10 * tubeRipple;

  // Rich contrast between dim unlit opal centre, luminous tinted edge seep, and final even white.
  vec3 dimOpal = mix(c0 * 0.42, mix(c0, c2, 0.55) * 0.50, tint);
  vec3 edgeColor = mix(mix(c0, c1, 0.52), mix(c2, c1, 0.48), tint);
  vec3 fullOpal = mix(c1, mix(c0, c2, 0.48), 0.18 + 0.58 * tint);

  // Soft themes: clear dim centre surrounded by bright 4-edge seep, progressively filling even white.
  float softLit = clamp(max(edgeBand * 0.95, softFill) + earlyDiffuser, 0.0, 1.0);
  vec3 softRgb = mix(dimOpal, edgeColor, clamp(edgeBand * 0.95, 0.0, 1.0));
  softRgb = mix(softRgb, fullOpal, clamp(softFill * (0.45 + 0.55 * fillFront), 0.0, 1.0));
  softRgb = mix(softRgb, c1, edgeBand * 0.35 * (1.0 - 0.45 * fillFront));

  // Flat themes: crisp concentric inward steps from dim centre -> bright 4-edge frame -> full lit sheet!
  float flatEdgeBand = step(distIn, ew * (0.68 + 0.32 * wake)) * step(0.05, wake);
  vec3 flatRgb = dimOpal;
  flatRgb = mix(flatRgb, edgeColor, flatEdgeBand);
  flatRgb = mix(flatRgb, fullOpal, flatFill * step(0.34, wake));
  float flatInnerRim = step(distIn, ew * 0.30) * step(0.08, wake);
  flatRgb = mix(flatRgb, mix(c2, c1, 0.52), flatInnerRim * 0.58);

  vec3 finalRgb = mix(softRgb, flatRgb, S);
  // Lower dim opacity on soft themes makes the dim-centre vs bright-edges contrast pop over light backgrounds too.
  float panelAlpha = body * mix(0.44 + 0.56 * softLit, 1.0, S) * quadFade;
  return vec4(finalRgb, clamp(panelAlpha, 0.0, 1.0));
}`,
});
