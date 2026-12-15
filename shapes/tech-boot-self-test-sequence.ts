// Shapes for tech.boot-self-test-sequence:
// - capacitorBank: a row of 2..6 cylindrical capacitors with fluted bodies, brass top caps, terminal studs and bottom bus rail.
// - chargeRings: luminous climbing rings of pale light wrapping each capacitor cylinder with harmonic charge fill.
// - capAfterglow: the short white snap-shut flash at each brass cap followed by its thin lingering cap rim afterglow.
import { defineShape } from '../core/define.ts';

/**
 * Row of 2..6 brass-capped capacitors mounted on a horizontal power bus bar.
 * Uses ASPECT-corrected coordinates and keeps geometry padded inside uv [-0.78, +0.78] so halos never clip.
 * Loop runs fixed 6 steps (under the 8-step cap) with branchless `live` gating to preserve screen-space derivatives.
 * c0 is cylinder body & chassis (secondary), c1 is brass top caps & bus trim (accent), c2 is specular metal glint (core).
 */
export const capacitorBank = defineShape({
  name: 'tech-boot-self-test-sequence-bank',
  about: 'A row of cylindrical capacitors with bevelled brass top caps, terminal posts and a shared power bus rail.',
  thin: '',
  params: { cells: 4, spanX: 0.7, bodyH: 0.54, rise: 1.0, glowCap: 0.0 },
  glsl: `float sBoxC(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float rz = clamp(p_rise, 0.0, 1.0);
  if (rz < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float count = clamp(floor(p_cells + 0.5), 2.0, 6.0);
  float span = p_spanX * asp;
  float baseY = -p_bodyH;
  float topY = mix(baseY + 0.04, p_bodyH, rz);
  float curH = max(topY - baseY, 0.02);
  float midY = (baseY + topY) * 0.5;
  float wScale = smoothstep(0.0, 0.25, rz);

  float pitch = (2.0 * span) / max(count, 2.0);
  float cylHW = min(pitch * 0.34, 0.24) * wScale;
  float cylHH = curH * 0.5;
  float capHH = min(0.11, curH * 0.22) * wScale;
  float studHW = cylHW * 0.34;
  float studHH = capHH * 0.45;

  // Shared bottom power bus bar linking every capacitor in the row.
  float railHH = max(0.072 * wScale, PIXEL * 1.15);
  float dRail = sBoxC(p - vec2(0.0, baseY - railHH * 0.55), vec2(span + cylHW * 0.4, railHH), min(0.025, railHH * 0.4));

  float dBodyAll = 9.0;
  float dCapAll = 9.0;
  float localX = 0.0;
  float localY = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float live = fi < count ? 1.0 : 0.0;
    float cx = -span + pitch * (fi + 0.5);
    vec2 qp = p - vec2(cx, midY);

    float dTube = sBoxC(qp, vec2(cylHW, cylHH), min(0.035, cylHW * 0.35));
    vec2 qCap = p - vec2(cx, topY - capHH * 0.35);
    float dCap = sBoxC(qCap, vec2(cylHW * 1.16, capHH), min(0.035, capHH * 0.4));
    vec2 qStud = p - vec2(cx, topY + capHH * 0.65 + studHH * 0.45);
    float dStud = sBoxC(qStud, vec2(studHW, studHH), 0.014);
    float dBrass = min(dCap, dStud);

    vec2 qFoot = p - vec2(cx, baseY + capHH * 0.28);
    float dFoot = sBoxC(qFoot, vec2(cylHW * 1.1, capHH * 0.48), 0.015);
    dBrass = min(dBrass, dFoot);

    float maskOff = (1.0 - live) * 9.0;
    float dt = dTube + maskOff;
    float db = dBrass + maskOff;
    if (min(dt, db) < min(dBodyAll, dCapAll)) {
      localX = (p.x - cx) / max(cylHW, 0.02);
      localY = clamp((p.y - baseY) / max(curH, 0.02), 0.0, 1.0);
    }
    dBodyAll = min(dBodyAll, dt);
    dCapAll = min(dCapAll, db);
  }

  float dMetal = min(dRail, min(dBodyAll, dCapAll));
  float cov = fillw(dMetal, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.3 * halo(max(dMetal, 0.0), 0.1) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  float onCap = step(dCapAll, min(dBodyAll, dRail) + 0.002);
  float onRail = step(dRail, min(dBodyAll, dCapAll) + 0.002) * (1.0 - onCap);

  float cylShade = 0.55 + 0.45 * cos(clamp(localX, -1.0, 1.0) * 1.45);
  float specStripe = 1.0 - smoothstep(0.08, 0.32, abs(localX + 0.42));
  float ticks = smoothstep(0.76, 0.94, sin(localY * 25.13) * 0.5 + 0.5) * (1.0 - smoothstep(0.25, 0.55, abs(localX)));
  vec3 tubeCol = mix(c0 * 0.52, c0 * 0.96, cylShade);
  tubeCol = mix(tubeCol, c1, 0.22 * ticks);
  tubeCol = mix(tubeCol, c2, 0.32 * specStripe * (1.0 - hard * 0.25));

  float capSpec = 1.0 - smoothstep(0.1, 0.42, abs(localX + 0.35));
  vec3 brassCol = mix(c1 * 0.78, c1, 0.55 + 0.45 * cylShade);
  brassCol = mix(brassCol, c2, clamp(0.45 * capSpec + 0.38 * clamp(p_glowCap, 0.0, 1.0), 0.0, 1.0));

  float railStripe = 1.0 - smoothstep(railHH * 0.18, railHH * 0.52, abs(p.y - (baseY - railHH * 0.55)));
  vec3 railCol = mix(c0 * 0.72, c1, 0.62 * railStripe);
  railCol = mix(railCol, c2, 0.22 * railStripe);

  vec3 col = mix(tubeCol, brassCol, onCap);
  col = mix(col, railCol, onRail);

  float inkScale = max(1.0, 0.09 / max(min(cylHW, railHH), 0.02));
  vec3 bodyRgb = inked(col, dMetal * inkScale);
  vec3 outRgb = mix(c1, c0, 0.5);
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Climbing rings of pale light wrapping each capacitor cylinder, with harmonic standing-wave charge fill beneath.
 * After snapping shut at the top, the interior fill cleanly settles down (`p_settle`) so the thin cap afterglow
 * takes centre stage cleanly without ink muddiness in toon or pixel dither.
 * c0 is luminous charge fill (primary), c1 is harmonic fringe (accent), c2 is bright pale climbing ring (core).
 */
export const chargeRings = defineShape({
  name: 'tech-boot-self-test-sequence-rings',
  about: 'Climbing luminous charge rings and harmonic glow columns rising inside a row of capacitors.',
  thin: '',
  params: { cells: 4, spanX: 0.7, bodyH: 0.54, prog: 0.0, level: 0.92, ringW: 0.14, hum: 1.0, settle: 1.0 },
  glsl: `float sBoxR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float st = clamp(p_settle, 0.0, 1.0);
  if (st < 0.025 || p_prog < 0.01) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float count = clamp(floor(p_cells + 0.5), 2.0, 6.0);
  float span = p_spanX * asp;
  float baseY = -p_bodyH;
  float fullH = p_bodyH * 2.0;
  float pitch = (2.0 * span) / max(count, 2.0);
  float cylHW = min(pitch * 0.34, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));

  float ringCov = 0.0;
  float fillCov = 0.0;
  float waveSum = 0.0;
  float dMin = 9.0;

  float humFreq = 10.0 + 18.0 * p_hum;
  float humSpeed = 4.0 + 8.0 * p_hum;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float live = fi < count ? 1.0 : 0.0;
    float cx = -span + pitch * (fi + 0.5);
    float delay = (fi / max(count - 1.0, 1.0)) * 0.16;
    float cProg = clamp((p_prog - delay) / max(1.0 - delay, 0.2), 0.0, 1.0);
    float easeP = 1.0 - (1.0 - cProg) * (1.0 - cProg);
    float peakH = fullH * clamp(p_level, 0.25, 1.0) * 0.84;
    float ringY = baseY + 0.08 + easeP * peakH;

    // Prominent curved pale light ring wrapping slightly wider than the glass cylinder, snapping shut at cProg = 1.
    float snapShrink = 1.0 - smoothstep(0.9, 1.0, cProg);
    float rW = max(p_ringW * 0.38 * (0.35 + 0.65 * snapShrink), PIXEL * 1.25);
    float rHW = cylHW * 1.34 * (0.18 + 0.82 * snapShrink);
    float dxn = clamp((p.x - cx) / max(rHW, 0.02), -1.0, 1.0);
    float bend = (1.0 - dxn * dxn) * 0.042;
    float dRing = sBoxR(vec2(p.x - cx, p.y - (ringY - bend)), vec2(rHW, rW), min(rW * 0.85, 0.045));

    // Luminous charge column rising behind the ring, settling cleanly downward once p_settle drops after the flash.
    float colH = max((ringY - baseY - 0.04) * st, 0.0);
    float colW = cylHW * 0.78 * smoothstep(0.0, 0.25, st);
    float dCol = sBoxR(vec2(p.x - cx, p.y - (baseY + 0.04 + colH * 0.5)), vec2(colW, colH * 0.5), 0.02);

    float maskOff = (1.0 - live) * 9.0;
    float dr = dRing + maskOff;
    float dc = dCol + maskOff;

    float rVis = live * smoothstep(0.0, 0.06, cProg) * step(0.02, snapShrink) * st;
    float fVis = live * smoothstep(0.02, 0.1, cProg) * step(0.03, colH);
    float rc = fillw(dr, 0.22) * rVis;
    float fc = fillw(dc, 0.24) * fVis;

    float relY = clamp((p.y - baseY) / max(fullH, 0.05), 0.0, 1.0);
    float harmonic = sin(relY * humFreq - T * humSpeed + fi * 1.3) * 0.5 + 0.5;
    float hBand = smoothstep(0.45, 0.88, harmonic);
    hBand = mix(hBand, step(0.55, hBand), hard * 0.85);

    if (rc > ringCov) ringCov = rc;
    if (fc > fillCov) {
      fillCov = fc;
      waveSum = hBand;
    }
    dMin = min(dMin, min(dr + (1.0 - rVis) * 9.0, dc + (1.0 - fVis) * 9.0));
  }

  // Luminous light inside glass tubes: crisp solid colour in flat themes (no dark ink smudge!), rich bloom in neon.
  float bodyFill = fillCov * mix(0.7, 1.0, hard);
  float solid = max(ringCov, bodyFill);
  float gl = EDGE * 0.65 * st * halo(max(dMin, 0.0), 0.16) * edgeFade;
  float a = max(solid, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  vec3 fillCol = mix(c0 * 0.88, c1, 0.45 * waveSum);
  vec3 col = mix(fillCol, c2, clamp(ringCov * 0.94 + waveSum * 0.2, 0.0, 1.0));
  vec3 glowRgb = mix(c0, c2, 0.52);
  vec3 rgb = mix(glowRgb, col, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Top-cap snap-shut white flash and thin lingering cap rim afterglow for every capacitor in the row.
 * Plays per-cell in the exact same staggered cascade as `chargeRings` and thins cleanly to 0 before the bank retracts,
 * so the afterglow sits flush on each brass cap and never floats in empty air!
 * c0 is afterglow rim colour (primary), c1 is warm cap halo (accent), c2 is white-hot snap flash (core).
 */
export const capAfterglow = defineShape({
  name: 'tech-boot-self-test-sequence-capglow',
  about: 'Short white snap-shut flash at each capacitor top cap followed by a thin luminous cap afterglow.',
  thin: '',
  params: { cells: 4, spanX: 0.7, bodyH: 0.54, tSec: 0.0, snapAt: 0.82, level: 0.92, glowStr: 1.0, fadeOut: 1.0 },
  glsl: `float sBoxA(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float fo = clamp(p_fadeOut, 0.0, 1.0);
  if (fo < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float count = clamp(floor(p_cells + 0.5), 2.0, 6.0);
  float span = p_spanX * asp;
  float baseY = -p_bodyH;
  float fullH = p_bodyH * 2.0;
  float pitch = (2.0 * span) / max(count, 2.0);
  float cylHW = min(pitch * 0.34, 0.24);
  float peakY = baseY + 0.08 + fullH * clamp(p_level, 0.25, 1.0) * 0.84;
  float capY = p_bodyH - 0.02;
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gStr = clamp(p_glowStr, 0.25, 2.0);

  float flashCov = 0.0;
  float rimCov = 0.0;
  float glowA = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float live = fi < count ? 1.0 : 0.0;
    float cx = -span + pitch * (fi + 0.5);
    float cellSnap = p_snapAt + (fi / max(count - 1.0, 1.0)) * 0.11;
    float dt = p_tSec - cellSnap;

    // 1. Short crisp snap-shut white flash (0..0.17 s after each cell peaks).
    float flEnv = live * step(0.0, dt) * (1.0 - smoothstep(0.02, 0.17, dt));
    if (flEnv > 0.02) {
      vec2 fp = p - vec2(cx, mix(peakY, capY, 0.55));
      float rFl = (0.11 + 0.1 * gStr) * (0.35 + 0.65 * flEnv);
      float dDisc = length(fp) - rFl * 0.72;
      float dCrossH = sBoxA(fp, vec2(rFl * 1.42, max(0.03 * flEnv, PIXEL * 1.15)), 0.01);
      float dCrossV = sBoxA(fp, vec2(max(0.03 * flEnv, PIXEL * 1.15), rFl * 1.02), 0.01);
      float dFl = min(dDisc, min(dCrossH, dCrossV));
      float fc = fillw(dFl, 0.22) * mix(flEnv, step(0.28, flEnv), hard);
      flashCov = max(flashCov, fc);
      glowA = max(glowA, EDGE * 0.78 * flEnv * halo(max(dFl, 0.0), 0.16 * gStr) * edgeFade);
    }

    // 2. Thin luminous afterglow ringing the brass cap collar right after the flash, thinning cleanly before bank retracts!
    float agEnv = live * smoothstep(0.0, 0.04, dt) * fo;
    if (agEnv > 0.03) {
      float rimH = max(0.034 * (0.55 + 0.45 * gStr) * agEnv, PIXEL * 1.15);
      float rimW = cylHW * 1.24 * smoothstep(0.0, 0.25, fo);
      float dRim = sBoxA(p - vec2(cx, capY + 0.01), vec2(rimW, rimH), min(rimH * 0.7, 0.025));
      float rc = fillw(dRim, 0.24) * mix(agEnv, step(0.28, agEnv), hard);
      rimCov = max(rimCov, rc);
      glowA = max(glowA, EDGE * 0.54 * agEnv * halo(max(dRim, 0.0), 0.14 * gStr) * edgeFade);
    }
  }

  float solid = max(flashCov, rimCov);
  float a = max(solid, glowA);
  if (a < 0.004) return vec4(c0, 0.0);

  vec3 col = mix(c1, c0, 0.55);
  col = mix(col, c2, clamp(flashCov * 0.96 + rimCov * 0.72, 0.0, 1.0));
  vec3 glowRgb = mix(c0, c2, clamp(flashCov * 0.8 + 0.3, 0.0, 1.0));
  vec3 rgb = mix(glowRgb, col, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
