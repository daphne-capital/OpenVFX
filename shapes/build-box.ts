// Construction shapes: a glowing floor footprint, a 3D wireframe box that fills in from bottom to top,
// and the bright horizontal build plane that rises through the box.
import { defineShape } from '../core/define.ts';

const BUILD_HELPERS = `
float buildSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float buildTrap(vec2 p, float wF, float wB, float dY) {
  vec2 q = vec2(abs(p.x), p.y);
  float dTop = q.y - dY;
  float dBot = -dY - q.y;
  vec2 a = vec2(wF, -dY);
  vec2 b = vec2(wB, dY);
  vec2 e = b - a;
  vec2 n = normalize(vec2(e.y, -e.x));
  float dSide = dot(q - a, n);
  float dEdge = min(
    min(buildSeg(q, vec2(0.0, -dY), a), buildSeg(q, vec2(0.0, dY), b)),
    buildSeg(q, a, b)
  );
  float inside = step(max(max(dTop, dBot), dSide), 0.0);
  return mix(dEdge, -dEdge, inside);
}

vec4 buildOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/** Floor construction footprint: crisp perimeter with corner brackets, alignment ticks and a light pad tint. */
export const buildFootprint = defineShape({
  name: 'build-footprint',
  about: 'A construction footprint outline on the floor: c0 perimeter, c1 bright corners and flash, c2 inner pad.',
  params: {
    /** Half-width of the footprint rectangle in uv units. */
    halfX: 0.64,
    /** Half-depth of the footprint rectangle in uv units. */
    halfY: 0.60,
    /** Line half-width in uv units. */
    width: 0.032,
    /** 0..1: brings the footprint in cleanly and powers it down with no ghost. */
    fade: 1,
    /** 0..1: completion flash brightening the footprint toward c1. */
    flash: 0,
    /** 0..1: interior pad grid visibility (0 on pixel/flat themes). */
    pad: 0.25,
    /** 1 for hard-edged themes with no translucent fill. */
    solid: 0,
  },
  glsl: `${BUILD_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float invAsp = 1.0 / max(ASPECT, 0.001);
  vec2 p = vec2(uv.x, uv.y * invAsp);
  float px = PIXEL * invAsp;
  float f = clamp(p_fade, 0.0, 1.4);
  // Flat themes power off cleanly in two crisp steps (inner perimeter first, then outer corners) instead of dithering.
  float on = step(mix(0.01, 0.18, S), f);
  float perimOn = step(mix(0.01, 0.38, S), f);
  float softAlpha = mix(clamp(f, 0.0, 1.0), 1.0, S);

  float fw = p_width * mix(0.65, 1.0, clamp(f, 0.0, 1.0)) * (1.0 + 0.35 * p_flash);
  float hx = p_halfX;
  float hy = p_halfY * invAsp;
  vec2 q = abs(p);
  float dBox = max(q.x - hx, q.y - hy);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));

  // Corner L-brackets just outside the perimeter, heavier and brighter.
  float gap = 0.05;
  float bx = hx + gap;
  float by = hy + gap;
  float armX = hx * 0.34;
  float armY = hy * 0.36;
  float dBrkX = buildSeg(q, vec2(bx - armX, by), vec2(bx, by));
  float dBrkY = buildSeg(q, vec2(bx, by - armY), vec2(bx, by));
  float dBrk = min(dBrkX, dBrkY);

  // Midpoint alignment ticks on each side.
  float dTickX = buildSeg(q, vec2(hx - 0.07, 0.0), vec2(hx + 0.03, 0.0));
  float dTickY = buildSeg(q, vec2(0.0, hy - 0.05), vec2(0.0, hy + 0.03));
  float dTick = min(dTickX, dTickY);

  // Faint interior pad and cross lines on soft themes.
  float inPad = fillw(dBox, 0.45) * p_pad * (1.0 - S) * softAlpha;
  float gridLine = min(abs(q.x - hx * 0.5), abs(q.y - hy * 0.5));
  float padGrid = stroke(gridLine, fw * 0.42) * fillw(dBox, 0.45) * p_pad * 0.75 * (1.0 - S) * softAlpha;
  vec4 col = vec4(c2, clamp(inPad * 0.55 + padGrid, 0.0, 0.6));

  // Main perimeter outline.
  float perimW = max(fw, 0.55 * px);
  float perim = stroke(dBox, perimW);
  float perimHalo = (1.0 - S) * EDGE * 0.6 * halo(abs(dBox), fw * 4.0 + 0.04) * edgeFade;
  vec3 perimC = mix(c0, c1, clamp(p_flash * 0.85 + EDGE * 0.25 * stroke(dBox, perimW * 0.45), 0.0, 1.0));
  col = buildOver(vec4(perimC, clamp(max(perim, perimHalo), 0.0, 1.0) * softAlpha * perimOn), col);

  // Corner brackets and ticks.
  float brkW = max(fw * 1.4, 0.7 * px);
  float brkA = max(stroke(dBrk, brkW), (1.0 - S) * EDGE * 0.55 * halo(dBrk, brkW * 3.0 + 0.03) * edgeFade);
  float tickA = stroke(dTick, max(fw * 0.75, 0.5 * px)) * mix(0.85, 1.0, S) * perimOn;
  vec3 brkC = mix(mix(c0, c1, 0.5), c1, p_flash);
  col = buildOver(vec4(brkC, clamp(max(brkA, tickA), 0.0, 1.0) * softAlpha * on), col);

  // Thin crisp ink border on flat themes so the coloured interior stays vivid.
  float dLine = min(abs(dBox) - perimW, dBrk - brkW);
  float inkD = (dLine / max(perimW, 0.015)) * 0.13;
  return vec4(inked(col.rgb, inkD), col.a * edgeFade);
}`,
});

/** 3D wireframe box that fills in upward behind the rising build plane. */
export const buildFrame = defineShape({
  name: 'build-frame',
  about: 'A 3D perspective wireframe box filling in from base to current build height: c0 front edges, c1 hot core and flash, c2 back edges.',
  params: {
    /** Front face half-width in isotropic p.x units. */
    wF: 0.72,
    /** Back face half-width in isotropic p.x units. */
    wB: 0.56,
    /** Base centre y in isotropic p.y units. */
    yBot: -0.60,
    /** Full top centre y in isotropic p.y units. */
    yTop: 0.60,
    /** Half vertical depth separation in isotropic p.y units. */
    dY: 0.14,
    /** 0..1: current construction height progress. */
    prog: 1,
    /** Wireframe half-width in isotropic units. */
    width: 0.028,
    /** 0..1: staged power-down and fade after completion, with zero ghosts on flat themes. */
    fade: 1,
    /** 0..1: completion flash intensity. */
    flash: 0,
    /** 0..8: horizontal scan ribs filling in behind the plane. */
    ribs: 4,
    /** 1 for hard-edged themes with no translucent interior fill. */
    solid: 0,
  },
  glsl: `${BUILD_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float invAsp = 1.0 / max(ASPECT, 0.001);
  vec2 p = vec2(uv.x, uv.y * invAsp);
  float px = PIXEL * invAsp;
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, max(abs(uv.x), abs(uv.y)));

  float prog = clamp(p_prog, 0.0, 1.0);
  float f = clamp(p_fade, 0.0, 1.4);
  float yCur = mix(p_yBot, p_yTop, prog);

  // Staged power-down for clean endings in toon/pixel: ribs off first, then back/side edges, then outer front frame.
  float hasHeight = step(0.015, prog);
  float frontOn = hasHeight * step(mix(0.01, 0.16, S), f);
  float sideOn = hasHeight * step(mix(0.01, 0.42, S), f);
  float ribStage = hasHeight * step(mix(0.01, 0.64, S), f);
  float softAlpha = mix(clamp(f, 0.0, 1.0), 1.0, S);

  float lw = p_width * mix(0.45, 1.0, clamp(f, 0.0, 1.0)) * (1.0 + 0.55 * p_flash);
  float wF = p_wF;
  float wB = p_wB;
  float yB = p_yBot;
  float dY = p_dY;

  // Use x-symmetry to evaluate all 12 box edges cleanly in half the segments.
  vec2 q = vec2(abs(p.x), p.y);
  vec2 bF = vec2(wF, yB - dY);
  vec2 bB = vec2(wB, yB + dY);
  vec2 tF = vec2(wF, yCur - dY);
  vec2 tB = vec2(wB, yCur + dY);

  // Back edges (deeper c2 for unmistakable 3D depth).
  float dBackBase = buildSeg(q, vec2(0.0, yB + dY), bB);
  float dBackTop = buildSeg(q, vec2(0.0, yCur + dY), tB);
  float dBackVert = buildSeg(q, bB, tB);
  float dBack = min(min(dBackBase, dBackTop), dBackVert);

  // Side depth edges connecting front and back.
  float dSideBase = buildSeg(q, bF, bB);
  float dSideTop = buildSeg(q, tF, tB);
  float dSide = min(dSideBase, dSideTop);

  // Front edges (bright c0 with c1 core).
  float dFrontBase = buildSeg(q, vec2(0.0, yB - dY), bF);
  float dFrontTop = buildSeg(q, vec2(0.0, yCur - dY), tF);
  float dFrontVert = buildSeg(q, bF, tF);
  float dFront = min(min(dFrontBase, dFrontTop), dFrontVert);

  // Horizontal scan ribs filling in along the front and side faces behind the plane.
  float ribCount = floor(clamp(p_ribs, 0.0, 8.0) + 0.5);
  float dRibs = 10.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i) + 1.0;
    float frac = fi / (ribCount + 1.0);
    float ry = mix(yB, p_yTop, frac);
    float ribShown = step(fi, ribCount + 0.1) * step(ry, yCur - 0.01);
    float dRF = buildSeg(q, vec2(0.0, ry - dY), vec2(wF, ry - dY));
    float dRS = buildSeg(q, vec2(wF, ry - dY), vec2(wB, ry + dY));
    float dR = min(dRF, dRS);
    dRibs = mix(dRibs, min(dRibs, dR), ribShown);
  }

  // Translucent printed-volume sheen inside the completed front hull (soft themes only).
  float inFrontX = step(q.x, wF);
  float inFrontY = step(yB - dY, q.y) * step(q.y, yCur - dY);
  float scanBand = 0.65 + 0.35 * sin((q.y - yB) * 55.0);
  float nearTop = exp(-max(yCur - dY - q.y, 0.0) * 5.0);
  float bodyA = inFrontX * inFrontY * (1.0 - S) * EDGE * softAlpha
    * (0.11 + 0.18 * nearTop + 0.36 * p_flash) * scanBand * step(0.03, prog);
  vec4 col = vec4(mix(c2, c0, 0.55 + 0.45 * nearTop), clamp(bodyA, 0.0, 0.6));

  // Back edges first.
  float backW = max(lw * 0.82, 0.55 * px);
  float backA = max(stroke(dBack, backW), (1.0 - S) * EDGE * 0.45 * halo(dBack, backW * 3.0 + 0.02));
  vec3 backC = mix(c2, c1, p_flash * 0.8);
  col = buildOver(vec4(backC, clamp(backA * mix(0.85, 1.0, S), 0.0, 1.0) * softAlpha * sideOn), col);

  // Horizontal scan ribs.
  float ribW = max(lw * 0.62, 0.5 * px);
  float ribOn = step(0.5, ribCount) * ribStage;
  float ribA = max(stroke(dRibs, ribW), (1.0 - S) * EDGE * 0.4 * halo(dRibs, ribW * 2.6 + 0.015));
  vec3 ribC = mix(mix(c2, c0, 0.65), c1, p_flash * 0.85);
  col = buildOver(vec4(ribC, clamp(ribA * mix(0.78, 1.0, S), 0.0, 1.0) * softAlpha * ribOn), col);

  // Side edges.
  float sideW = max(lw * 0.96, 0.6 * px);
  float sideA = max(stroke(dSide, sideW), (1.0 - S) * EDGE * 0.55 * halo(dSide, sideW * 3.5 + 0.02));
  vec3 sideC = mix(mix(c0, c2, 0.25), c1, p_flash * 0.9);
  col = buildOver(vec4(sideC, clamp(sideA, 0.0, 1.0) * softAlpha * sideOn), col);

  // Front edges on top, with a bright inner core line.
  float frontW = max(lw * 1.18, 0.65 * px);
  float frontA = max(stroke(dFront, frontW), (1.0 - S) * EDGE * 0.78 * halo(dFront, frontW * 4.2 + 0.025));
  float frontHot = stroke(dFront, max(frontW * 0.45, 0.4 * px));
  vec3 frontC = mix(c0, c1, clamp(frontHot * 0.6 + p_flash * 0.92, 0.0, 1.0));
  col = buildOver(vec4(frontC, clamp(frontA, 0.0, 1.0) * softAlpha * frontOn), col);

  // Bright corner junction dots on the 4 front corners.
  float dNode = min(length(q - bF), length(q - tF)) - frontW * 1.6;
  float nodeA = max(fillw(dNode, 0.14), (1.0 - S) * EDGE * 0.7 * halo(max(dNode, 0.0), frontW * 3.8));
  col = buildOver(vec4(c1, clamp(nodeA, 0.0, 1.0) * softAlpha * frontOn), col);

  // Thin crisp ink outline on flat themes: at most ~25% of each bar's width so the colour reads boldly.
  float dAll = min(min(dFront, dSide), min(dBack, dRibs)) - frontW;
  float inkD = (dAll / max(frontW, 0.015)) * 0.14;
  return vec4(inked(col.rgb, inkD), col.a * edgeFade);
}`,
});

/** Bright horizontal construction plane that rises from base to top of the 3D box. */
export const buildPlane = defineShape({
  name: 'build-plane',
  about: 'A glowing 3D horizontal laser print plane matching the box cross-section: c0 bright edge, c1 hot scan core, c2 sheet tint.',
  params: {
    /** Front half-width in isotropic p.x units. */
    wF: 0.72,
    /** Back half-width in isotropic p.x units. */
    wB: 0.56,
    /** Half vertical depth in isotropic p.y units. */
    dY: 0.14,
    /** Rim thickness in isotropic units. */
    width: 0.04,
    /** 0..1: scales plane thickness/visibility for clean open & close. */
    fade: 1,
    /** 0..1: completion surge brightening the plane to c1. */
    flash: 0,
    /** 0..1: sweep phase for the moving laser scan bar across the plane. */
    scan: 0,
    /** 1 for hard-edged themes with no translucent fill. */
    solid: 0,
  },
  glsl: `${BUILD_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float invAsp = 1.0 / max(ASPECT, 0.001);
  vec2 p = vec2(uv.x, uv.y * invAsp);
  float px = PIXEL * invAsp;
  float edgeFade = 1.0 - smoothstep(0.84, 0.97, max(abs(uv.x), abs(uv.y)));

  float f = clamp(p_fade, 0.0, 1.4);
  float on = step(mix(0.02, 0.16, S), f);
  float wF = p_wF * mix(0.2, 1.0, clamp(f, 0.0, 1.0));
  float wB = p_wB * mix(0.2, 1.0, clamp(f, 0.0, 1.0));
  float dY = p_dY * mix(0.18, 1.0, clamp(f, 0.0, 1.0));

  float dTrap = buildTrap(p, wF, wB, dY);
  float inside = fillw(dTrap, 0.35);

  // Sweeping laser scan bar crossing the plane left-right.
  float barX = sin(p_scan * 6.2831853) * wF * 0.74;
  float dBar = abs(p.x - barX);
  float barW = max(p_width * mix(1.45, 0.9, S), 0.6 * px);
  float barA = inside * max(stroke(dBar, barW), (1.0 - S) * EDGE * 0.88 * halo(dBar, barW * 4.5));

  // Translucent energy sheet on soft themes; crisp vivid c0 slab on flat themes.
  float sheetA = inside * mix(0.46 + 0.38 * p_flash, 1.0, S * step(0.28, f));
  vec3 sheetC = mix(mix(c2, c0, mix(0.72, 1.0, S)), c1, clamp(mix(0.22, 0.0, S) + 0.78 * p_flash, 0.0, 1.0));
  vec4 col = vec4(sheetC, clamp(sheetA, 0.0, 1.0) * on);

  // Hot sweeping laser bar inside the plane.
  col = buildOver(vec4(c1, clamp(barA * mix(0.88, 1.0, S), 0.0, 1.0) * on), col);

  // Bright laser perimeter rim and glow halo.
  float rimW = max(p_width * (1.0 + 0.5 * p_flash) * clamp(f, 0.0, 1.25), 0.65 * px);
  float rimA = max(stroke(dTrap, rimW), (1.0 - S) * EDGE * 0.92 * halo(abs(dTrap), rimW * 4.5 + 0.04));
  float hotCore = (1.0 - S) * stroke(dTrap, max(rimW * 0.45, 0.45 * px));
  vec3 rimC = mix(c0, c1, clamp(mix(0.45, 0.12, S) + 0.55 * hotCore + 0.65 * p_flash, 0.0, 1.0));
  col = buildOver(vec4(rimC, clamp(rimA, 0.0, 1.0) * on), col);

  // Front edge laser highlight bar (white-hot on soft themes, vivid c0/c1 blend on flat themes).
  float dFront = buildSeg(vec2(abs(p.x), p.y), vec2(0.0, -dY), vec2(wF, -dY));
  float frontA = max(stroke(dFront, rimW * mix(1.2, 0.85, S)), (1.0 - S) * EDGE * 0.8 * halo(dFront, rimW * 4.2 + 0.03));
  vec3 frontEdgeC = mix(c1, mix(c0, c1, 0.35 + 0.65 * p_flash), S);
  col = buildOver(vec4(frontEdgeC, clamp(frontA, 0.0, 1.0) * on), col);

  float inkD = ((dTrap - rimW * 0.5) / max(rimW * 1.4, 0.03)) * 0.14;
  return vec4(inked(col.rgb, inkD), col.a * edgeFade);
}`,
});
