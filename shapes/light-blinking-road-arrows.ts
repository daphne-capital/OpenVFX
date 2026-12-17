// Custom shapes for light.blinking-road-arrows: a roadwork arrow-sign housing with diagonal hazard end stripes,
// a row of bold blinking LED road arrows pointing along +x, and dual top-corner warning strobe beacons.
import { defineShape } from '../core/define.ts';

/**
 * Roadwork arrow-sign board housing (`objects` part: `signBoard`).
 * Draws a horizontal rounded chassis frame (`c0`), recessed lamp matrix bed (`c0` shaded), diagonal caution
 * stripes along both vertical end caps (`c1`), and an inner trim bezel (`c2`), all comfortably inside [-0.84, 0.84].
 */
export const roadArrowBoard = defineShape({
  name: 'road-arrow-board',
  about: 'A horizontal roadwork arrow-sign panel with recessed matrix bed, mounting lugs and diagonal caution end stripes.',
  params: {
    scale: 1,
    pulse: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);
  float s = max(p_scale, 0.001);
  vec2 q = uv / s;

  // Main rounded sign housing inside [-0.84, 0.84] x [-0.52, 0.52]
  vec2 outerHalf = vec2(0.84, 0.52);
  vec2 bo = abs(q) - (outerHalf - vec2(0.06));
  float dBox = length(max(bo, vec2(0.0))) + min(max(bo.x, bo.y), 0.0) - 0.06;

  // Top beacon mounting pedestals (aligned directly under cornerBeacons at |x|=0.66) & bottom support feet
  vec2 topLug = vec2(abs(q.x) - 0.66, q.y - 0.54);
  vec2 bt = abs(topLug) - vec2(0.065, 0.045);
  float dTopLugs = length(max(bt, vec2(0.0))) + min(max(bt.x, bt.y), 0.0);

  vec2 botLug = vec2(abs(q.x) - 0.54, q.y + 0.55);
  vec2 bb = abs(botLug) - vec2(0.08, 0.045);
  float dBotLugs = length(max(bb, vec2(0.0))) + min(max(bb.x, bb.y), 0.0);

  float dOuter = min(dBox, min(dTopLugs, dBotLugs)) * s;

  // Recessed dark matrix bed where the arrows sit
  vec2 innerHalf = vec2(0.64, 0.41);
  vec2 bi = abs(q) - (innerHalf - vec2(0.03));
  float dInner = (length(max(bi, vec2(0.0))) + min(max(bi.x, bi.y), 0.0) - 0.03) * s;

  // Crisp inner accent bezel trim ring around the recessed lamp bed
  float dTrim = abs(dInner) - 0.026 * s;

  // Bold diagonal hazard caution stripes along left and right end caps (0.665 <= |q.x| <= 0.815, |q.y| <= 0.45)
  vec2 capPos = vec2(abs(q.x) - 0.74, q.y);
  float dCap = max(abs(capPos.x) - 0.075, abs(capPos.y) - 0.44) * s;
  float diag = fract((abs(q.x) + q.y) * 3.0);
  float stripe = step(0.40, diag);

  // Subtle horizontal louver grooves across the recessed panel
  float louver = smoothstep(0.30, 0.5, abs(fract(q.y * 8.0) - 0.5));

  float vis = step(0.08, p_scale);
  float cOuter = fill(dOuter) * vis;
  float cInner = fillw(dInner, 0.14 * s) * vis;
  float cTrim = fillw(dTrim, 0.06 * s) * cOuter;
  float cCap = fillw(dCap, 0.08 * s) * cOuter * stripe;

  float bloom = (1.0 - flatMode) * EDGE * (0.10 + 0.12 * p_pulse) * vis
    * halo(max(dOuter, 0.0), 0.055)
    * (1.0 - smoothstep(0.86, 0.97, max(abs(uv.x), abs(uv.y))));

  float cover = max(cOuter, bloom);

  // Chassis frame (c0), deep recessed lamp bed so amber arrows pop strongly on dark & light, hazard stripes & bezel (c1), corner accents (c2)
  float bedShade = mix(0.32, 0.40, flatMode);
  vec3 bedCol = c0 * (bedShade + 0.06 * louver + 0.05 * p_pulse);
  vec3 col = mix(c0 * mix(0.75, 0.92, flatMode), bedCol, clamp(cInner, 0.0, 1.0));
  col = mix(col, c1, clamp(cCap, 0.0, 1.0));
  col = mix(col, mix(c1, c2, 0.30), clamp(cTrim * (0.72 + 0.25 * p_pulse), 0.0, 1.0));

  vec3 inkedCol = inked(col, dOuter * 1.12);
  vec3 rgb = mix(c2, inkedCol, clamp(cOuter / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * Row of bold directional blinking LED road arrows (`→ → →`) pointing along +x.
 * Each arrow has a sturdy horizontal shaft, a crisp triangular arrowhead (exact Euclidean SDF in aspect-balanced
 * coordinates), and embedded glowing LED bulb dots. `p_phase` drives seamless periodic blinking, `p_chase` blends
 * unison blinking (0) into a sequential left-to-right cascade (1), and `p_duty` sets how long each blink holds lit.
 */
export const roadArrowMatrix = defineShape({
  name: 'road-arrow-matrix',
  about: 'A row of bold blinking LED road arrows pointing along +x with unison or sequential cascade timing.',
  params: {
    count: 3,
    phase: 0,
    chase: 0.55,
    duty: 0.58,
    minLit: 0.14,
    bulbMix: 0.78,
    scale: 1,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);
  float s = max(p_scale, 0.001);
  vec2 q = uv / s;

  float count = clamp(floor(p_count + 0.5), 2.0, 5.0);
  float span = 1.26;
  float pitch = span / count;

  float rawIdx = floor((q.x + span * 0.5) / pitch);
  float idx = clamp(rawIdx, 0.0, count - 1.0);
  float cellX = -span * 0.5 + (idx + 0.5) * pitch;

  // Aspect-balanced coordinates so shafts, arrowheads and LED dots keep true proportions at any boardWidth/Height
  float asp = max(ASPECT, 1.0);
  vec2 lc = vec2((q.x - cellX) * asp, abs(q.y));
  float cellHalfX = pitch * 0.5 * asp;

  float halfX = cellHalfX * 0.85;
  float halfY = 0.34;

  // 1. Horizontal arrow shaft from -halfX to +0.16 * halfX
  float shaftH = halfY * 0.35;
  vec2 sCenter = vec2(-halfX * 0.42, 0.0);
  vec2 sHalf = vec2(halfX * 0.58, shaftH);
  vec2 sb = abs(lc - sCenter) - sHalf;
  float dShaft = length(max(sb, vec2(0.0))) + min(max(sb.x, sb.y), 0.0);

  // 2. Crisp right-pointing triangular arrowhead: base at baseX, tip at +halfX
  float baseX = -halfX * 0.04;
  float tipX = halfX;
  vec2 vTop = vec2(baseX, halfY);
  vec2 vTip = vec2(tipX, 0.0);
  vec2 vMid = vec2(baseX, 0.0);
  vec2 hypN = normalize(vec2(halfY, tipX - baseX));
  float dEdge = min(sdSeg(lc, vTop, vTip), sdSeg(lc, vMid, vTop));
  float insideTri = step(baseX, lc.x) * step(dot(lc - vTip, hypN), 0.0);
  float dHead = mix(dEdge, -dEdge, insideTri) - 0.014;

  // Union of shaft and arrowhead, converted back to quad uv scale
  float scaleBack = s / sqrt(asp);
  float dArrow = min(dShaft, dHead) * scaleBack;

  // 3. Embedded LED bulb dots along the shaft and arrowhead (readable in neon/toon, cleanly merged in pixel)
  float bulbR = min(halfX * 0.145, 0.056);
  float dB1 = length(lc - vec2(-halfX * 0.72, 0.0)) - bulbR;
  float dB2 = length(lc - vec2(-halfX * 0.30, 0.0)) - bulbR;
  float dB3 = length(lc - vec2(baseX + (tipX - baseX) * 0.24, halfY * 0.46)) - bulbR;
  float dB4 = length(lc - vec2(baseX + (tipX - baseX) * 0.62, 0.0)) - bulbR;
  float dBulbs = min(min(dB1, dB2), min(dB3, dB4)) * scaleBack;

  // 4. Blinking / sequential cascade phase per arrow
  float normIdx = idx / max(count - 1.0, 1.0);
  float stagger = clamp(p_chase, 0.0, 1.0) * 0.42;
  float lp = fract(p_phase - normIdx * stagger + 1.0);
  float duty = clamp(p_duty, 0.25, 0.88);
  float rise = smoothstep(0.0, 0.06, lp);
  float drop = 1.0 - smoothstep(duty, min(0.98, duty + 0.08), lp);
  float blink = clamp(rise * drop, 0.0, 1.0);
  float lit = mix(p_minLit, 1.0, blink);

  // Subtle inward shrink when unlit in flat themes so the blink reads dramatically without transparency ghosts
  float flatOffShrink = flatMode * (1.0 - blink) * 0.025 * s;
  float dShape = dArrow + flatOffShrink;

  float vis = step(0.08, p_scale);
  float bodyCov = fillw(dShape, max(0.09 * s, 0.06)) * vis;
  float bulbCov = fillw(dBulbs, max(0.045 * s, 0.03)) * bodyCov * step(PIXEL, 0.035);

  // Pure rich amber halo around lit arrows (soft themes only, tapered safely before quad edge)
  float bloom = (1.0 - flatMode) * EDGE * (0.12 + 0.86 * blink) * vis
    * halo(max(dArrow, 0.0), 0.04 + 0.08 * blink)
    * (1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y))));

  float cover = max(bodyCov, bloom);

  // Unlit standby sockets show crisp recessed amber/accent; lit arrows blaze rich gold (c0) with bright core LED dots (c1)
  vec3 standbyCol = mix(c0, c2, 0.30) * mix(0.42, 0.60, flatMode);
  vec3 litCol = mix(c0, c1, clamp(p_bulbMix * bulbCov, 0.0, 0.82));
  vec3 arrowCol = mix(standbyCol, litCol, smoothstep(0.18, 0.82, lit));

  float inkD = dShape * max(1.0, 0.11 / max(0.055 * s, 0.018));
  vec3 inkedCol = inked(arrowCol, inkD);
  vec3 rgb = mix(c0, inkedCol, clamp(bodyCov / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * Dual top-corner roadwork warning strobe beacons flanking the arrow board.
 * Draws left and right circular Fresnel lamp domes with crisp 4-point flare spikes that alternate against the
 * arrow blink beat. Uses c0 (accent), c1 (gold), c2 (core).
 */
export const cornerBeacons = defineShape({
  name: 'corner-beacons',
  about: 'Two top-corner roadwork warning strobe lamps with alternating flare glints.',
  params: {
    phase: 0,
    alt: 0.5,
    minLit: 0.2,
    scale: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);
  float s = max(p_scale, 0.001);
  vec2 q = uv / s;

  float asp = max(ASPECT, 1.0);
  float side = step(0.0, q.x);
  vec2 center = vec2(mix(-0.66, 0.66, side), 0.63);
  vec2 lc = vec2((q.x - center.x) * asp, q.y - center.y);

  // Alternate left/right strobe phase (offset against arrow blink so beacons punctuate the dark beat)
  float ph = fract(p_phase + 0.5 + side * clamp(p_alt, 0.0, 0.5));
  float pulse = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.42, 0.56, ph));
  float lit = mix(p_minLit, 1.0, pulse);

  // Circular Fresnel lamp dome
  float lampR = (0.15 + 0.04 * pulse) * (1.0 + 0.12 * flatMode);
  float dLamp = (length(lc) - lampR) * s / sqrt(asp);

  // Crisp 4-point strobe star spikes when lit
  vec2 a = abs(lc);
  float spikeLen = (0.18 + 0.18 * pulse);
  float spikeW = 0.028 + 0.014 * flatMode;
  float dH = max(a.x - spikeLen, a.y - spikeW * (1.0 - clamp(a.x / max(spikeLen, 0.01), 0.0, 0.85)));
  float dV = max(a.y - spikeLen, a.x - spikeW * (1.0 - clamp(a.y / max(spikeLen, 0.01), 0.0, 0.85)));
  float dStar = min(dH, dV) * s / sqrt(asp);
  float dFull = min(dLamp, mix(dLamp, dStar, step(0.35, pulse)));

  float vis = step(0.08, p_scale);
  float solid = fillw(dFull, max(0.08 * s, 0.05)) * vis;

  float bloom = (1.0 - flatMode) * EDGE * (0.24 + 0.76 * pulse) * vis
    * halo(max(dLamp, 0.0), 0.06 + 0.09 * pulse)
    * (1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y))));

  float cover = max(solid, bloom);

  float coreFrac = smoothstep(lampR * 0.65, 0.0, length(lc)) * lit;
  vec3 standbyCol = mix(c0, c1, 0.18) * 0.68;
  vec3 activeCol = mix(mix(c0, c1, 0.20), c2, clamp(0.12 + 0.68 * coreFrac, 0.0, 0.85));
  vec3 col = mix(standbyCol, activeCol, smoothstep(0.2, 0.85, lit));

  vec3 inkedCol = inked(col, dFull * 1.15);
  vec3 rgb = mix(c0, inkedCol, clamp(solid / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});
