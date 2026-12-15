// Custom shapes for ambient.grid-position-board: chalked starting-grid boxes with asphalt crack infill & position board.
import { defineShape } from '../core/define.ts';

/**
 * Freshly chalked motorsport starting-grid U-boxes (1..3 staggered slots) stamped directly onto the road,
 * with powdered chalk borders, bold front stop bars, inner lane bevels and fine asphalt cracks that catch
 * the settling chalk dust without drawing an opaque slab over the game's track.
 * Uses c0 (crisp chalk rails), c1 (grounded tarmac edge shadow & inner lane trim) and c2 (stop bar & chalked cracks).
 */
export const chalkGridBox = defineShape({
  name: 'chalk-grid-box',
  about: 'Staggered open-backed motorsport starting-grid chalk boxes with settling crack infill lines.',
  thin: '',
  params: {
    boxes: 2.0,
    lineW: 0.088,
    press: 1.0,
    settle: 0.5,
    bloom: 0.7,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Open-backed U-shaped motorsport starting grid box pointing right (+x): bold front stop bar + side rails.
float sdStartBox(vec2 p, vec2 halfSize, float w) {
  float front = sdRoundBox(p - vec2(halfSize.x, 0.0), vec2(w * 0.75, halfSize.y + w * 0.5), w * 0.22);
  float topRail = sdRoundBox(p - vec2(0.0, halfSize.y), vec2(halfSize.x, w * 0.52), w * 0.22);
  float botRail = sdRoundBox(p - vec2(0.0, -halfSize.y), vec2(halfSize.x, w * 0.52), w * 0.22);
  return min(front, min(topRail, botRail));
}

// Thin inner lane accent line inset just inside the U-box for unmistakable motorsport track paint readability.
float sdStartTrim(vec2 p, vec2 halfSize, float w) {
  float front = sdRoundBox(p - vec2(halfSize.x - w * 1.15, 0.0), vec2(w * 0.34, halfSize.y - w * 0.7), w * 0.14);
  float topTick = sdRoundBox(p - vec2(-halfSize.x * 0.2, halfSize.y - w * 1.05), vec2(halfSize.x * 0.65, w * 0.26), w * 0.1);
  float botTick = sdRoundBox(p - vec2(-halfSize.x * 0.2, -halfSize.y + w * 1.05), vec2(halfSize.x * 0.65, w * 0.26), w * 0.1);
  return min(front, min(topTick, botTick));
}

vec4 shape(vec2 uv) {
  vec2 p = uv * 1.24;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_lineW, px * 1.35);

  // Clean non-overlapping staggered motorsport starting-grid boxes (1..3).
  float count = clamp(floor(p_boxes + 0.5), 1.0, 3.0);
  float is3 = step(2.5, count);
  float is2 = step(1.5, count);
  vec2 boxHalf = mix(vec2(0.46, 0.23), vec2(0.42, 0.165), is3);
  vec2 c1Pos = vec2(mix(0.14, 0.22, is3), mix(mix(0.0, 0.33, is2), 0.44, is3));
  vec2 c2Pos = vec2(-0.18, mix(-0.29, 0.0, is3));
  vec2 c3Pos = vec2(0.14, -0.44);

  float dBox1 = sdStartBox(p - c1Pos, boxHalf, w);
  float dBox2 = mix(10.0, sdStartBox(p - c2Pos, boxHalf, w), is2);
  float dBox3 = mix(10.0, sdStartBox(p - c3Pos, boxHalf, w), is3);
  float dLines = min(dBox1, min(dBox2, dBox3));

  // Secondary inner trim / asphalt shadow lip beneath the chalk lines (gives strong c1 presence!).
  float dTrim1 = sdStartTrim(p - c1Pos, boxHalf, w);
  float dTrim2 = mix(10.0, sdStartTrim(p - c2Pos, boxHalf, w), is2);
  float dTrim3 = mix(10.0, sdStartTrim(p - c3Pos, boxHalf, w), is3);
  float dTrim = min(dTrim1, min(dTrim2, dTrim3));

  // Bold front stop-bar caps painted in bright c2 (accent).
  float dStop1 = sdRoundBox(p - (c1Pos + vec2(boxHalf.x, 0.0)), vec2(w * 0.72, boxHalf.y + w * 0.48), w * 0.22);
  float dStop2 = mix(10.0, sdRoundBox(p - (c2Pos + vec2(boxHalf.x, 0.0)), vec2(w * 0.72, boxHalf.y + w * 0.48), w * 0.22), is2);
  float dStop3 = mix(10.0, sdRoundBox(p - (c3Pos + vec2(boxHalf.x, 0.0)), vec2(w * 0.72, boxHalf.y + w * 0.48), w * 0.22), is3);
  float dStop = min(dStop1, min(dStop2, dStop3));

  // Fine asphalt cracks branching near the grid boxes that fill visibly with bright chalk powder as p_settle grows!
  float inBounds = step(max(abs(p.x), abs(p.y)), 0.78);
  float crackA = abs(p.y - (0.14 * sin(p.x * 5.8 + 0.7) - 0.02));
  float crackB = abs(p.x - (0.16 * cos(p.y * 5.5 - 0.5) + 0.04));
  float crackW = max(0.018, px * 0.9);
  float dCracks = mix(10.0, min(crackA, crackB) - crackW, inBounds * step(0.18, p_settle));

  // Powdery edge roughness early on that crisps cleanly as p_settle approaches 1.
  float grain = (vnoise(p * 18.0 + PLAY * 7.0) - 0.5) * 0.036 * (1.0 - 0.82 * p_settle);
  float dChalk = dLines + grain;

  float pressMask = smoothstep(0.0, 0.22, p_press);
  float cut = step(1.0 * px, w);
  float lineMask = fillw(dChalk, 0.22) * pressMask * cut;
  float trimMask = fillw(dTrim, 0.16) * pressMask * cut;
  float stopMask = fillw(dStop, 0.2) * pressMask * cut;
  float crackMask = fillw(dCracks, 0.1) * smoothstep(0.18, 0.85, p_settle) * cut;

  float inkScale = max(1.0, 0.1 / max(w, 0.015));
  vec3 chalkCol = mix(c0, c2, clamp(stopMask * 0.82 + (1.0 - p_settle) * 0.18, 0.0, 1.0));
  chalkCol = inked(chalkCol, dChalk * inkScale);
  vec3 trimCol = inked(c1, dTrim * inkScale);
  vec3 crackCol = inked(mix(c2, c1, 0.3), dCracks * inkScale);

  float solid = max(lineMask, max(trimMask, crackMask));
  vec3 solidCol = crackCol;
  solidCol = mix(solidCol, trimCol, trimMask);
  solidCol = mix(solidCol, chalkCol, lineMask);

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float dGlow = min(dLines, dTrim);
  float glow = EDGE * p_bloom * (0.34 + 0.36 * (1.0 - p_settle)) * halo(max(dGlow, 0.0), 0.13) * borderFade * pressMask;
  float alpha = max(solid, glow);
  vec3 glowCol = mix(c0, c2, 0.45);
  return vec4(mix(glowCol, solidCol, clamp(solid / max(alpha, 0.0001), 0.0, 1.0)), alpha);
}`,
});

/**
 * Upright trackside motorsport grid-position slate board on a sturdy stand with checkered top strip,
 * framed slate face and bold chalked P1 numeral pillar that catches a diagonal light sheen.
 * Uses c0 (outer wooden/metal frame & pole), c1 (dark slate face & checker) and c2 (chalked numeral & top flag bar).
 */
export const positionSlate = defineShape({
  name: 'position-slate',
  about: 'Trackside motorsport grid-position slate board on a stand with checkered header and chalked P1 mark.',
  thin: '',
  params: {
    sheen: 0.0,
    bloom: 0.65,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  vec2 p = uv * 1.26;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Sturdy trackside stand & framed slate board.
  float dPole = sdRoundBox(p - vec2(0.0, -0.46), vec2(0.075, 0.34), 0.02);
  float dFoot = sdRoundBox(p - vec2(0.0, -0.78), vec2(0.28, 0.06), 0.02);
  float dFrame = sdRoundBox(p - vec2(0.0, 0.2), vec2(0.62, 0.48), 0.065);
  float dSlate = sdRoundBox(p - vec2(0.0, 0.16), vec2(0.5, 0.34), 0.03);
  float dBody = min(dFrame, min(dPole, dFoot));

  // Checkered motorsport header strip along the top edge of the board!
  vec2 sp = p - vec2(0.0, 0.16);
  float dHeader = sdRoundBox(p - vec2(0.0, 0.56), vec2(0.5, 0.075), 0.02);
  float checker = mod(floor((p.x + 1.0) * 6.0), 2.0);

  // Bold chalked "P" + "1" grid position glyphs inside the slate face (crisp geometric bars, readable at 96px).
  float dPStem = sdRoundBox(sp - vec2(-0.26, 0.0), vec2(0.055, 0.21), 0.015);
  float dPTop = sdRoundBox(sp - vec2(-0.15, 0.15), vec2(0.11, 0.05), 0.015);
  float dPMid = sdRoundBox(sp - vec2(-0.15, 0.01), vec2(0.11, 0.05), 0.015);
  float dPRight = sdRoundBox(sp - vec2(-0.07, 0.08), vec2(0.05, 0.1), 0.015);
  float dP = min(dPStem, min(dPTop, min(dPMid, dPRight)));

  float dNumStem = sdRoundBox(sp - vec2(0.22, 0.0), vec2(0.058, 0.21), 0.016);
  float dNumFlag = sdRoundBox(sp - vec2(0.15, 0.15), vec2(0.085, 0.048), 0.015);
  float dNumBase = sdRoundBox(sp - vec2(0.22, -0.17), vec2(0.14, 0.046), 0.015);
  float dOne = min(dNumStem, min(dNumFlag, dNumBase));
  float dChalkMark = min(dP, dOne);

  float bodyMask = fillw(dBody, 0.4);
  float slateMask = fillw(dSlate, 0.26);
  float headerMask = fillw(dHeader, 0.14);
  float markMask = fillw(dChalkMark, max(px * 2.2, 0.1));

  float sheenBand = 1.0 - smoothstep(0.05, 0.24, abs(sp.x * 0.75 + sp.y * 0.65 - (p_sheen * 1.4 - 0.7)));
  vec3 col = mix(c0, c1, slateMask * 0.85);
  col = mix(col, mix(c1, c2, checker), headerMask);
  col = mix(col, c2, clamp(markMask * 0.95 + slateMask * sheenBand * 0.34, 0.0, 1.0));
  vec3 inkedCol = inked(col, dBody);

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glow = EDGE * p_bloom * 0.35 * halo(max(dBody, 0.0), 0.14) * borderFade;
  float alpha = max(bodyMask, glow);
  vec3 glowCol = mix(c0, c2, 0.45);
  return vec4(mix(glowCol, inkedCol, clamp(bodyMask / max(alpha, 0.0001), 0.0, 1.0)), alpha);
}`,
});
