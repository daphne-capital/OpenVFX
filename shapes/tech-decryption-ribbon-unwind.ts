// Shapes for tech.decryption-ribbon-unwind: a turned spool, a 3D-wrapped sigil helix ribbon, and a cipher lock ring.
import { defineShape } from '../core/define.ts';

/**
 * A stylised turned spool standing vertically: central cylindrical shaft with subtle vertical flutes and bevelled
 * top & bottom flanged end-caps. Drawn between the rear and front helix passes for true wrap-around depth.
 */
export const decryptionSpool = defineShape({
  name: 'decryption-spool',
  about: 'A vertical turned spool with central cylinder shaft and flanged end-caps.',
  params: { shaftR: 0.24, capR: 0.54, halfH: 0.78, spin: 0, shrink: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(0.0);
  vec2 q = uv / p_shrink;

  float capH = 0.095;
  float shaftH = max(p_halfH - capH, 0.12);

  // Central wooden/metal cylinder shaft
  vec2 sq = abs(q) - vec2(p_shaftR, shaftH);
  float dShaft = length(max(sq, 0.0)) + min(max(sq.x, sq.y), 0.0) - 0.025;

  // Top & bottom flanged spool caps + small axle pins
  vec2 cq = vec2(abs(q.x), abs(abs(q.y) - (p_halfH - capH * 0.55))) - vec2(p_capR, capH * 0.52);
  float dCaps = length(max(cq, 0.0)) + min(max(cq.x, cq.y), 0.0) - 0.032;

  vec2 pq = vec2(abs(q.x), abs(abs(q.y) - (p_halfH + 0.045))) - vec2(p_shaftR * 0.42, 0.045);
  float dPin = length(max(pq, 0.0)) + min(max(pq.x, pq.y), 0.0) - 0.015;

  float dSpool = min(min(dShaft, dCaps), dPin) * p_shrink;
  float body = fillw(dSpool, 0.5);

  // Cylindrical shading & turning flutes across shaft and cap rims
  float nx = clamp(q.x / max(p_shaftR, 0.05), -1.0, 1.0);
  float cylShade = 0.68 + 0.32 * cos(nx * 1.45);
  float flute = sin((nx * 2.2 + p_spin) * 6.2831853) * 0.5 + 0.5;
  float isCap = 1.0 - smoothstep(-0.01, 0.01, dCaps - dShaft);

  // Cap inlay groove in accent (c1) and specular bevel in core (c2)
  float capGroove = stroke((abs(abs(q.y) - (p_halfH - capH * 0.55))) * p_shrink, 0.022 * p_shrink) * isCap * body;
  float highlight = smoothstep(0.55, 0.98, 1.0 - abs(q.x / max(p_capR, 0.1) + 0.25)) * 0.38;

  vec3 shaftRgb = mix(c0 * (0.76 + 0.24 * flute), c2, highlight * 0.6) * cylShade;
  vec3 capRgb = mix(c0 * 1.05, c1, 0.35 + 0.55 * capGroove);
  capRgb = mix(capRgb, c2, highlight * 0.45);
  vec3 col = mix(shaftRgb, capRgb, isCap);

  vec3 filledRgb = inked(col, dSpool * max(1.15, 0.34 / max(p_shrink, 0.25)));

  if (EDGE < 0.2) {
    return vec4(filledRgb, body);
  }
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float bloom = EDGE * 0.32 * halo(max(dSpool, 0.0), 0.18) * edgeFade;
  float cover = max(body, bloom);
  vec3 rgb = mix(c0, filledRgb, clamp(body / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A 3D cylinder-wrapped helical vellum ribbon printed edge-to-edge with geometric sigils.
 * Drawn in two passes (p_pass = -1 rear turns behind the spool, p_pass = +1 front turns over the spool).
 * As p_merge rises from 0 to 1, the printed sigils broaden and fuse into one continuous deep spiral cipher band.
 */
export const vellumSigilHelix = defineShape({
  name: 'vellum-sigil-helix',
  about: 'A helical strip of sigil-printed vellum wrapping around a cylinder, tightening until its symbols merge into one spiral band.',
  params: {
    turns: 4,
    radius: 0.72,
    halfH: 0.7,
    width: 0.56,
    glyphs: 6,
    spin: 0,
    merge: 0,
    pass: 1,
    shrink: 1,
  },
  thin: '',
  glsl: `float sigilPattern(vec2 p, float id, float merge) {
  float k = floor(hash21(vec2(mod(id, 47.0), 3.7)) * 4.0);
  vec2 ap = abs(p);
  float thick = mix(0.105, 0.32, merge);
  float d = 1.0;

  if (k < 0.5) {
    // Diamond cipher + centre bar
    float dia = abs(ap.x + ap.y - 0.34) - thick;
    float bar = max(ap.x - 0.25, ap.y - thick * 0.85);
    d = min(dia, bar);
  } else if (k < 1.5) {
    // Ring sigil + vertical stem
    float ring = abs(length(p) - 0.26) - thick;
    float stem = max(ap.x - thick * 0.85, ap.y - 0.36);
    d = min(ring, stem);
  } else if (k < 2.5) {
    // Stacked chevron / rune bars
    float topB = max(ap.x - 0.35, abs(p.y - 0.17) - thick * 0.9);
    float botB = max(ap.x - 0.35, abs(p.y + 0.17) - thick * 0.9);
    float diag = abs(p.x - p.y * 0.72) - thick * 0.85;
    d = min(min(topB, botB), max(diag, max(ap.x, ap.y) - 0.35));
  } else {
    // Crossed fork glyph
    float hBar = max(ap.x - 0.35, ap.y - thick * 0.9);
    float vBar = max(ap.x - thick * 0.9, ap.y - 0.35);
    float dotC = length(ap - vec2(0.24, 0.24)) - thick * 1.1;
    d = min(min(hBar, vBar), dotC);
  }
  // As merge approaches 1, sigils expand horizontally to fuse into one unified continuous spiral band
  float fusedBand = abs(p.y) - mix(0.0, 0.45, smoothstep(0.32, 1.0, merge));
  return min(d, fusedBand);
}

vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(0.0);
  vec2 q = uv / p_shrink;

  float R = max(p_radius, 0.12);
  float halfH = max(p_halfH, 0.15);
  float turns = max(p_turns, 1.0);
  float pitch = (2.0 * halfH) / turns;

  float nx = clamp(q.x / R, -0.999, 0.999);
  float baseAng = asin(nx);
  float isFront = step(0.0, p_pass);
  float ang = mix(3.14159265 - baseAng, baseAng, isFront);

  // Helical coordinate along the spool: integer turn index + fractional offset across one pitch
  float yn = (q.y / halfH) * 0.5 + 0.5;
  float phase = yn * turns - ang / 6.2831853 - p_spin;
  float turnIdx = floor(phase + 0.5);
  float v = fract(phase + 0.5) - 0.5;

  // Ribbon widens subtly as turns tighten & merge
  float bandFrac = clamp(p_width * (1.0 + 0.24 * p_merge), 0.18, 0.94);
  float halfBandW = bandFrac * 0.5 * pitch;
  float dBand = abs(v) * pitch - halfBandW;
  float dSide = abs(q.x) - R;
  float dCaps = abs(q.y) - halfH;
  float dRib = max(dBand, max(dSide, dCaps)) * p_shrink;

  float body = fillw(dRib, 0.42);

  // Edge border trim along top/bottom of the vellum strip
  float vNorm = clamp(v / max(bandFrac * 0.5, 0.08), -1.0, 1.0);
  float rimLine = smoothstep(0.72, 0.96, abs(vNorm));

  // Procedural printed sigils along the ribbon
  float sPos = (turnIdx + ang / 6.2831853 + p_spin) * max(p_glyphs, 1.0);
  float gid = floor(sPos);
  vec2 gp = vec2(fract(sPos) - 0.5, vNorm * 0.48);
  float dSigil = sigilPattern(gp, gid, p_merge);
  float sigilCov = fillw(dSigil, 0.28) * body;

  // Cylindrical depth lighting: bright pale vellum facing camera, deeper rear wrap behind spool
  float facing = sqrt(max(0.0, 1.0 - nx * nx));
  float depthShade = mix(0.46 + 0.18 * facing, 0.72 + 0.28 * facing, isFront);

  // Pale vellum (c0 primary + c1 core sheen), crisp sigil ink & merged dark spiral band (c2 accent)
  vec3 vellumRgb = mix(c0, c1, (0.48 * (1.0 - 0.72 * p_merge) + 0.2 * rimLine) * isFront) * depthShade;
  vec3 sigilRgb = c2 * mix(0.55, 0.92 - 0.28 * p_merge, isFront) * (0.76 + 0.24 * facing);
  vec3 col = mix(vellumRgb, sigilRgb, sigilCov * (0.9 + 0.1 * p_merge));
  col = mix(col, c1, rimLine * 0.22 * isFront * (1.0 - sigilCov * 0.6));

  vec3 filledRgb = inked(col, dRib * max(1.35, 0.4 / max(p_shrink, 0.25)));

  if (EDGE < 0.2) {
    return vec4(filledRgb, body);
  }

  float edgeFade = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float bloom = EDGE * isFront * (0.24 + 0.24 * p_merge) * halo(max(dRib, 0.0), 0.16) * edgeFade;
  float cover = max(body, bloom);
  vec3 haloRgb = mix(c0, c2, 0.3 + 0.55 * p_merge);
  vec3 rgb = mix(haloRgb, filledRgb, clamp(body / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp cipher-dial lock ring with radial alignment ticks that snaps around the spool as the helix merges.
 */
export const cipherLockRing = defineShape({
  name: 'cipher-lock-ring',
  about: 'A segmented cipher lock ring with radial index ticks encircling a decryption spool.',
  params: { radius: 0.72, width: 0.08, ticks: 12, spin: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w < 0.003) return vec4(0.0);
  if (EDGE < 0.2 && w < 0.65 * px) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_spin;
  float dRing = abs(r - p_radius) - max(w, 0.65 * PIXEL);

  // Radial cipher ticks around the ring
  float n = max(p_ticks, 4.0);
  float stepA = 6.2831853 / n;
  float cellA = floor(ang / stepA + 0.5) * stepA;
  vec2 ca = vec2(cos(cellA), sin(cellA));
  vec2 ta = vec2(-ca.y, ca.x);
  vec2 local = vec2(dot(uv, ca) - p_radius, dot(uv, ta));
  float dTick = max(abs(local.x) - w * 2.1, abs(local.y) - max(w * 0.75, 0.65 * PIXEL));

  float d = min(dRing, dTick);
  float solid = fillw(d, 0.34);
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
  float bloom = EDGE * 0.32 * halo(max(d, 0.0), p_width * 1.5 + 0.03) * edgeFade;
  float cover = EDGE < 0.2 ? solid : max(solid, bloom);

  float isTick = 1.0 - smoothstep(-0.01, 0.01, dTick - dRing);
  vec3 base = mix(c0, c1, 0.25 + 0.55 * isTick);
  float inkD = d * max(1.0, 0.14 / max(w, 0.001));
  vec3 rgb = mix(c0, inked(base, inkD), clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
