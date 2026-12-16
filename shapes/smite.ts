// Sacred weapon, four-point star glint/flash and upward light-ray shapes for holy smites.
import { defineShape } from '../core/define.ts';

/**
 * A sharp four-point star glint or impact burst with optional smaller diagonal crosslet.
 * Animate `horiz`, `vert` and `thick` down to 0 so flat themes (toon, pixel) leave no faint ghost.
 * c0 is the radiant body, c1 the hot centre core, c2 the outer tint.
 */
export const holyStar = defineShape({
  name: 'holy-star',
  about: 'A sharp four-point celestial star glint or impact flash with tapered cardinal spikes and optional diagonal crosslet.',
  params: {
    horiz: 0.85,
    vert: 0.85,
    thick: 0.14,
    diag: 0.28,
    core: 0.16,
    bloom: 1,
  },
  glsl: `float smiteArm(vec2 p, float len, float halfW) {
  float x = abs(p.x);
  float y = abs(p.y);
  float l = max(len, 1e-4);
  float w = max(halfW, 1e-4);
  vec2 e = vec2(l, -w);
  vec2 q = vec2(x, y - w);
  float t = clamp(dot(q, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 c = vec2(0.0, w) + e * t;
  float d = length(vec2(x, y) - c);
  float inside = (x / l + y / w) <= 1.0 ? -1.0 : 1.0;
  return d * inside;
}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.004);
  float edgeMask = 1.0 - smoothstep(0.86, 0.98, max(abs(uv.x), abs(uv.y)));
  float vis = step(px * 0.4, max(p_horiz, p_vert)) * step(px * 0.25, p_thick);

  float dh = smiteArm(uv, p_horiz, p_thick);
  float dv = smiteArm(uv.yx, p_vert, p_thick);
  float dCard = min(dh, dv);
  float dDiag = 1e3;
  if (p_diag > 0.01) {
    vec2 duv = rot2(0.78539816) * uv;
    dDiag = min(smiteArm(duv, p_diag, p_thick * 0.62), smiteArm(duv.yx, p_diag, p_thick * 0.62));
  }
  float d = min(dCard, dDiag);
  if (p_core > 0.005) {
    d = min(d, length(uv) - p_core);
  }

  float body = fill(d * 1.45) * vis * edgeMask;
  float hot = fill((d + p_thick * 0.42) * 1.6) * vis * edgeMask;
  float glowA = EDGE * p_bloom * 0.72 * halo(max(d, 0.0), 0.22) * vis * edgeMask;

  float a = max(body, glowA);
  float isDiag = step(dDiag, dCard) * step(0.01, p_diag);
  vec3 baseRgb = mix(c0, c2, isDiag);
  vec3 fillRgb = mix(baseRgb, c1, clamp(hot / max(body, 1e-4), 0.0, 1.0));
  vec3 inkedRgb = inked(fillRgb, d * 1.25);
  vec3 glowRgb = mix(c2, c0, clamp(halo(max(d, 0.0), 0.14), 0.0, 1.0));
  vec3 rgb = mix(glowRgb, inkedRgb, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A huge sword or spear of holy light pointing straight down, with optional winged crossguard and upward dissolution.
 * Place the quad so its bottom margin `pad` sits just below the tip, and pass `hw`, `hh`, `pad`, `len`, `bw` in units.
 * `guard` 0 produces a sleek holy spear; 1 produces a paladin sword; >1 a wide seraphic greatsword.
 * `dissolve` 0..1 erodes the blade from the ground tip upward into rising light wisps with no alpha ghost.
 */
export const holyBlade = defineShape({
  name: 'holy-blade',
  about: 'A vertical sword or spear of holy light pointing straight down, with configurable crossguard and bottom-to-top dissolution.',
  params: {
    hw: 1.6,
    hh: 2.3,
    pad: 0.55,
    len: 3.1,
    bw: 0.52,
    guard: 1.0,
    dissolve: 0.0,
    bloom: 1.0,
  },
  glsl: `float bladeBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float bladeDiamond(vec2 p, float a, float b) {
  float x = abs(p.x);
  float y = abs(p.y);
  float la = max(a, 1e-4);
  float lb = max(b, 1e-4);
  vec2 e = vec2(la, -lb);
  vec2 q = vec2(x, y - lb);
  float t = clamp(dot(q, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 c = vec2(0.0, lb) + e * t;
  float d = length(vec2(x, y) - c);
  float inside = (x / la + y / lb) <= 1.0 ? -1.0 : 1.0;
  return d * inside;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_hw, (uv.y + 1.0) * p_hh - p_pad);
  float edgeMask = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));
  float s0 = 4.0 + fract(PLAY * 19.1 + SEED * 7.7) * 53.0;
  float px = max(PIXEL * max(p_hw, p_hh), 0.008);

  float L = max(p_len, 0.5);
  float bw = max(p_bw, 0.12);
  float guardY = L * 0.74;

  // 1) Main double-edged blade pointing straight down to tip (0, 0).
  float tipH = L * 0.21;
  float yClamped = clamp(p.y, 0.0, guardY);
  float tipFrac = clamp(yClamped / max(tipH, 0.05), 0.0, 1.0);
  float shaftFrac = clamp((yClamped - tipH) / max(guardY - tipH, 0.05), 0.0, 1.0);
  float halfW = bw * mix(0.02, 0.45, pow(tipFrac, 0.72)) * (1.0 + 0.20 * shaftFrac);
  float dBladeX = abs(p.x) - halfW;
  float dBladeY = max(-p.y, p.y - guardY);
  float dBlade = max(dBladeX, dBladeY);
  if (p.y < 0.0) dBlade = length(vec2(max(abs(p.x) - bw * 0.03, 0.0), -p.y));
  if (p.y > guardY) dBlade = length(vec2(max(abs(p.x) - halfW, 0.0), p.y - guardY));

  // 2) Winged crossguard (guard = 0 collapses into a sleek spear collar).
  float gAmt = max(p_guard, 0.0);
  float wingSweep = abs(p.x) * 0.15 * min(gAmt, 1.0);
  float gw = bw * (0.48 + 1.38 * gAmt);
  float gh = bw * (0.21 + 0.15 * min(gAmt, 1.2));
  float dGuard = gAmt > 0.03
    ? bladeDiamond(vec2(p.x, p.y - guardY - wingSweep), gw, gh)
    : bladeDiamond(vec2(p.x, p.y - guardY), bw * 0.58, bw * 0.26);

  // 3) Slender hilt & connected diamond pommel above the crossguard.
  float hiltH = L * 0.17;
  float dHilt = bladeBox(vec2(p.x, p.y - (guardY + hiltH * 0.5)), vec2(bw * 0.18, hiltH * 0.52));
  float dPommel = bladeDiamond(vec2(p.x, p.y - (guardY + hiltH + bw * 0.10)), bw * 0.34, bw * 0.34);

  float dFurn = min(dGuard, min(dHilt, dPommel));
  float d = min(dBlade, dFurn);

  // Bottom-to-top dissolution into rising shimmering wisps; glow vanishes cleanly with the eroded body.
  float yNorm = clamp(p.y / L, 0.0, 1.0);
  float wisp = vnoise(vec2(p.x * 4.5 / max(bw, 0.25) + s0, p.y * 2.2 - p_dissolve * 6.5));
  float front = p_dissolve * 1.48 - 0.22;
  float erode = max(front - yNorm + (wisp - 0.5) * 0.32, 0.0);
  float erodeOff = erode * bw * 1.75;
  float dEroded = d + erodeOff;
  float intact = 1.0 - smoothstep(0.0, 0.55, erode);
  float vis = step(p_dissolve, 0.992) * step(px * 0.35, bw * (1.0 - erode * 1.45));

  float invScale = 1.0 / max(max(p_hw, p_hh), 0.5);
  float dUv = dEroded * invScale;
  // Bright central fuller spine down the blade and luminous jewel at the crossguard heart.
  float dSpine = dBlade + erodeOff + max(halfW * 0.56, 0.03);
  float dGem = length(vec2(p.x, p.y - guardY)) - bw * 0.22 + erodeOff;
  float dCore = min(dSpine, dGem) * invScale;

  float body = fill(dUv * 2.4) * vis * edgeMask;
  float core = fill(dCore * 2.6) * vis * edgeMask;
  float glowA = EDGE * p_bloom * 0.78 * halo(max(dEroded, 0.0) * invScale, 0.17) * intact * vis * edgeMask;

  float a = max(body, glowA);
  float isFurn = step(dFurn, dBlade);
  float hotMix = clamp(core / max(body, 1e-4), 0.0, 1.0);
  vec3 baseRgb = mix(c0, c2, isFurn);
  vec3 bladeRgb = mix(baseRgb, c1, hotMix);
  bladeRgb = inked(bladeRgb, dUv * 1.45);
  vec3 glowRgb = mix(c2, baseRgb, clamp(halo(max(dEroded, 0.0) * invScale, 0.11), 0.0, 1.0));
  vec3 rgb = mix(glowRgb, bladeRgb, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Upward-fanning shafts of divine light radiating from the impact point.
 * `rays` sets the number of rays across the fan; `reach` grows them outward and `width` thins them to 0 cleanly.
 * Flat themes draw bold geometric golden wedges with crisp scaled outlines; soft themes add soft atmospheric fade.
 */
export const holyRays = defineShape({
  name: 'holy-rays',
  about: 'Tapered shafts of holy light fanning upward from the strike point.',
  params: {
    rays: 7,
    fan: 1.12,
    reach: 0.85,
    width: 0.48,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Origin sits near the bottom-centre of the quad so rays fan strictly upward into y > 0.
  vec2 q = vec2(uv.x, uv.y + 0.82);
  float r = length(q);
  float edgeMask = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));
  float s0 = 7.0 + fract(PLAY * 11.3 + SEED * 5.9) * 47.0;
  float px = max(PIXEL, 0.005);

  // Angle measured from straight up (+y).
  float ang = atan(q.x, max(q.y, 1e-4));
  float inFan = step(0.0, q.y) * step(abs(ang), p_fan);
  float n = max(1.0, floor(p_rays + 0.5));
  float stepA = (2.0 * p_fan) / max(n, 1.0);
  float idx = clamp(floor((ang + p_fan) / stepA), 0.0, n - 1.0);
  float localA = (ang + p_fan) - (idx + 0.5) * stepA;

  // Per-ray deterministic length variation so the crown of rays feels organic rather than mechanical.
  float h = hash21(vec2(idx, s0));
  float rayLen = (1.05 + 0.52 * h) * p_reach;
  float rNorm = clamp(r / max(rayLen, 0.05), 0.0, 1.0);

  // Taper wedge cleanly to a sharp tip at r = rayLen so flat themes never leave grey translucent tips.
  float taper = pow(max(1.0 - rNorm, 0.0), 0.72);
  float halfW = stepA * 0.5 * p_width * max(r, 0.14) * taper;
  float dSide = abs(localA) * max(r, 0.14) - halfW;
  float dEnds = max(0.06 - r, r - rayLen);
  float d = max(dSide, dEnds);

  // Soft themes also fade smoothly toward the tips; flat themes keep crisp solid fill.
  float tipFade = mix(1.0, smoothstep(0.04, 0.22, r) * (1.0 - smoothstep(rayLen * 0.55, rayLen, r)), EDGE);
  float vis = step(0.012, p_width) * step(0.06, p_reach) * step(px * 0.45, halfW) * inFan;

  float body = fill(d * 2.4) * tipFade * vis * edgeMask;
  float core = fill((d + halfW * 0.56) * 2.6) * tipFade * vis * edgeMask;
  float glowA = EDGE * p_bloom * 0.52 * halo(max(d, 0.0), 0.085) * tipFade * vis * edgeMask;

  float a = max(body, glowA);
  vec3 rayBase = mix(c0, c2, mod(idx, 2.0));
  vec3 fillRgb = mix(rayBase, c1, clamp(core / max(body, 1e-4), 0.0, 1.0));
  // Keep ink outlines proportional to the wedge width so narrow rays stay bright gold, not dark needles.
  float inkD = d * max(1.0, 0.12 / max(halfW, 0.01));
  vec3 bodyRgb = inked(fillRgb, inkD);
  vec3 rgb = mix(rayBase, bodyRgb, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
