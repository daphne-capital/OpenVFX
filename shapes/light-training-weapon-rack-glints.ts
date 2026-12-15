// Shapes for light.training-weapon-rack-glints: swinging hall lamp wash, perspective stave shadows,
// hornbeam wall rack with pegged practice staves, travelling wood-grain glints, and hanging lantern.
import { defineShape } from '../core/define.ts';

const SD_HELPERS = `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdSegT(vec2 p, vec2 a, vec2 b, out float t) {
  vec2 pa = p - a, ba = b - a;
  t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * t);
}
float sdBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
`;

/** Warm sweeping cone of lamplight thrown across the plaster wall behind the hornbeam rack. */
export const rackLampWash = defineShape({
  name: 'rack-lamp-wash',
  about: 'A sweeping cone of lamplight across plaster, pivoting with a hanging lantern.',
  params: {
    cx: 0, cy: 0, qw: 2.2, qh: 1.8,
    lampX: 0.9, lampY: 0.4, aimX: -0.3, aimY: -0.1,
    spread: 0.72, reach: 2.8, flat: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  vec2 lamp = vec2(p_lampX, p_lampY);
  vec2 toP = p - lamp;
  float dist = length(toP);
  vec2 aim = normalize(vec2(p_aimX - p_lampX, p_aimY - p_lampY));
  vec2 dir = toP / max(dist, 1e-4);

  // Signed angle around the beam axis so flat light shafts fan cleanly from the lamp.
  vec2 perp = vec2(-aim.y, aim.x);
  float sAng = atan(dot(dir, perp), dot(dir, aim));
  float ang = abs(sAng);
  float halfCone = clamp(p_spread, 0.22, 1.15);

  // Subtle vertical plaster texture.
  float grain = vnoise(vec2(p.x * 2.4 + PLAY * 7.0, p.y * 5.2)) * 0.14 - 0.07;

  // Keep the fan strictly inside the quad with a generous margin so no straight quad border ever cuts it.
  float edgeMask = 1.0 - smoothstep(0.72, 0.96, max(abs(uv.x), abs(uv.y)));
  float radNorm = dist / max(p_reach, 0.2);

  if (p_flat > 0.5 || EDGE <= 0.2) {
    // Flat/toon/pixel styles: three crisp graphic light shafts radiating from the lamp, with NO heavy ink border
    // and bounded cleanly inside the quad so they taper into neat points instead of a slab or oversized circle.
    float shaftA = abs(sAng + halfCone * 0.42) - halfCone * 0.15 * (1.0 - 0.55 * radNorm);
    float shaftB = abs(sAng) - halfCone * 0.20 * (1.0 - 0.45 * radNorm);
    float shaftC = abs(sAng - halfCone * 0.42) - halfCone * 0.13 * (1.0 - 0.55 * radNorm);
    float dShafts = min(shaftB, min(shaftA, shaftC));
    float maxR = mix(0.78, 0.58, clamp(ang / max(halfCone, 0.1), 0.0, 1.0));
    float dFan = max(dShafts, radNorm - maxR);
    // Tight radiant collar strictly inside the beam mouth near the lantern, never a giant moon behind it.
    float dCore = max(dist / max(p_reach * 0.12, 0.06) - 1.0, ang - halfCone * 0.92);

    float aFan = fillw(dFan, 0.28) * step(0.18, edgeMask);
    float aCore = fillw(dCore, 0.25) * step(0.18, edgeMask);
    float cover = max(aFan, aCore);
    float midBand = fillw(abs(sAng) - halfCone * 0.22, 0.25);
    vec3 col = mix(c1, c0, clamp(midBand * 0.85 + (1.0 - radNorm) * 0.45, 0.0, 1.0));
    col = mix(col, c2, clamp(aCore * 0.9, 0.0, 1.0));
    return vec4(col, cover);
  }

  // Soft themes: warm volumetric light cone with faint shaft rays and soft lamp halo.
  float rays = 0.86 + 0.14 * cos(sAng / max(halfCone * 0.32, 0.1) * 3.14159);
  float angFall = 1.0 - smoothstep(halfCone * 0.30, halfCone * 1.10, ang);
  float radFall = pow(clamp(1.0 - radNorm, 0.0, 1.0), 1.25);
  float nearGlow = halo(dist, p_reach * 0.34);
  float body = clamp((angFall * radFall * rays * (0.85 + grain) + nearGlow * 0.58) * edgeMask, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.10, 0.62, body));
  col = mix(col, c2, clamp(nearGlow * 0.85, 0.0, 1.0));
  return vec4(col, body * 0.80);
}`,
});

/** Perspective shadows of the pegged practice staves cast across the plaster wall. */
export const rackShadows = defineShape({
  name: 'rack-shadows',
  about: 'Long cast shadows of pegged wall-rack staves that slide and shorten as a hanging lamp swings.',
  params: {
    cx: 0, cy: 0, qw: 2.2, qh: 1.8,
    rackCx: -0.3, rackW: 0.9, rackH: 1.0,
    slots: 4, lampX: 0.9, lampY: 0.4,
    shLen: 1.0, swing: 0, flat: 0,
  },
  glsl: `${SD_HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  vec2 lamp = vec2(p_lampX, p_lampY);

  // Perspective shadow stretch: long dramatic shadows when the lamp swings wide (+1),
  // sliding back and shortening closely beneath the staves when the lamp swings back (-1).
  float swNorm = 0.5 + 0.5 * clamp(p_swing, -1.0, 1.0);
  float stretch = mix(0.22, 1.0, swNorm);
  float kProj = 0.34 * p_shLen * stretch;
  float minThick = max(PIXEL * p_qh * 0.95, 0.036 * p_rackW);
  float staveHalfT = max(minThick, 0.056 * p_rackW);

  float dMin = 10.0;
  float rimAmt = 0.0;
  float alongBest = 0.0;

  // Cast shadows of each horizontal practice stave (at most 6 loops).
  float count = clamp(p_slots, 1.0, 6.0);
  float span = p_rackW * 0.96;
  for (int i = 0; i < 6; i++) {
    if (float(i) < count - 0.5) {
      float f = count > 1.5 ? (float(i) / (count - 1.0) - 0.5) : 0.0;
      float sy = f * p_rackH * 1.16;
      vec2 a = vec2(p_rackCx - span, sy);
      vec2 b = vec2(p_rackCx + span, sy);

      // Perspective projection from hanging lamp: far left tip sweeps much further than near right tip,
      // and downward drop shifts cleanly with the lamp's pendulum height and horizontal swing.
      vec2 rayA = a - lamp;
      vec2 rayB = b - lamp;
      vec2 sa = a + vec2(rayA.x * kProj * 1.05, rayA.y * kProj * 0.72 - 0.14 * p_rackW * p_shLen * stretch);
      vec2 sb = b + vec2(rayB.x * kProj * 0.78, rayB.y * kProj * 0.62 - 0.10 * p_rackW * p_shLen * stretch);

      float tSeg = 0.0;
      // Tapered shadow silhouette: slightly wider/softer toward the far cast tip.
      float dBar = sdSegT(p, sa, sb, tSeg) - mix(staveHalfT * 1.32, staveHalfT * 0.85, tSeg);
      if (dBar < dMin) {
        dMin = dBar;
        alongBest = tSeg;
        vec2 shDir = normalize(sb - sa);
        vec2 shNorm = vec2(-shDir.y, shDir.x);
        float side = dot(p - mix(sa, sb, tSeg), shNorm);
        rimAmt = smoothstep(-staveHalfT * 0.25, staveHalfT * 0.95, side);
      }
    }
  }

  // Subtle shadow of the far vertical upright so the cast silhouette feels anchored to the wall rack.
  float upX0 = p_rackCx - 0.54 * p_rackW;
  float upY = p_rackH * 0.84;
  vec2 u0a = vec2(upX0, -upY), u0b = vec2(upX0, upY);
  vec2 sU0a = u0a + vec2((u0a.x - lamp.x) * kProj * 0.92, (u0a.y - lamp.y) * kProj * 0.68 - 0.12 * p_rackW * p_shLen * stretch);
  vec2 sU0b = u0b + vec2((u0b.x - lamp.x) * kProj * 0.92, (u0b.y - lamp.y) * kProj * 0.68 - 0.12 * p_rackW * p_shLen * stretch);
  float dPost = sdSeg(p, sU0a, sU0b) - staveHalfT * 0.75;
  dMin = min(dMin, dPost);

  // Keep cleanly inside quad so no flat clipping occurs.
  float quadFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float dUv = dMin / max(p_qh, 0.2);

  // Darken the theme's secondary colour slightly so the cast shadows read unmistakably as shadows behind
  // the lit staves on both dark and light backdrops, while still carrying the game's recolour cleanly.
  vec3 shadowDeep = c0 * 0.54;
  vec3 shadowMid = mix(shadowDeep, c1 * 0.82, rimAmt * 0.42);
  vec3 shadowCol = mix(shadowMid, c2 * 0.88, smoothstep(0.65, 1.0, alongBest) * rimAmt * 0.38);

  if (p_flat > 0.5 || EDGE <= 0.2) {
    float a = fillw(dUv, 0.22) * step(0.10, quadFade);
    return vec4(shadowCol, a);
  }

  float a = fillw(dUv, 0.30 + 0.16 * (1.0 - alongBest)) * quadFade;
  float penumbra = halo(max(dUv, 0.0), 0.05) * 0.32 * quadFade;
  float cover = max(a * 0.88, penumbra);
  return vec4(shadowCol, cover);
}`,
});

/** The hornbeam wall rack: notched vertical uprights, wall lamp bracket, pegs, and wooden practice staves. */
export const weaponRack = defineShape({
  name: 'weapon-rack',
  about: 'A hornbeam wall rack with notched uprights, curved pegs, wall lamp bracket, and horizontal practice staves.',
  params: {
    cx: 0, cy: 0, qw: 1.9, qh: 1.4,
    rackCx: -0.3, rackW: 0.9, rackH: 1.0,
    slots: 4, lampX: 0.9, lampY: 0.4,
    pivotX: 0.9, pivotY: 1.05,
  },
  glsl: `${SD_HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  vec2 lamp = vec2(p_lampX, p_lampY);
  float minPx = PIXEL * p_qh * 0.95;

  float postW = max(minPx, 0.068 * p_rackW);
  float upX0 = p_rackCx - 0.54 * p_rackW;
  float upX1 = p_rackCx + 0.54 * p_rackW;
  float upH = p_rackH * 0.92;
  float rightTop = max(upH, p_pivotY);

  // Hornbeam uprights with rounded caps + sturdy top & bottom wall rails.
  float dLeft = sdSeg(p, vec2(upX0, -upH), vec2(upX0, upH)) - postW;
  float dRight = sdSeg(p, vec2(upX1, -upH), vec2(upX1, rightTop)) - postW;
  float railH = max(minPx, 0.052 * p_rackW);
  float dTopRail = sdBox(p - vec2(p_rackCx, upH * 0.88), vec2(0.58 * p_rackW, railH));
  float dBotRail = sdBox(p - vec2(p_rackCx, -upH * 0.88), vec2(0.58 * p_rackW, railH));

  // Sturdy hornbeam wall lamp bracket arm + diagonal brace + hook ring.
  vec2 armStart = vec2(upX1, p_pivotY);
  vec2 armEnd = vec2(p_pivotX + 0.05 * p_rackW, p_pivotY);
  float dArm = sdSeg(p, armStart, armEnd) - max(minPx, 0.052 * p_rackW);
  float dBrace = sdSeg(p, vec2(upX1, p_pivotY - 0.36 * p_rackW), vec2(mix(upX1, p_pivotX, 0.64), p_pivotY)) - max(minPx, 0.040 * p_rackW);
  float dHook = length(p - vec2(p_pivotX, p_pivotY - 0.04 * p_rackW)) - max(minPx, 0.055 * p_rackW);

  float dFrame = min(min(dLeft, dRight), min(dTopRail, dBotRail));
  dFrame = min(dFrame, min(dArm, min(dBrace, dHook)));

  // Horizontal practice staves (bo / wooden training spears) with wrapped grips, end ferrules, and curved pegs.
  float count = clamp(p_slots, 1.0, 6.0);
  float span = p_rackW * 0.96;
  float staveR = max(minPx, 0.055 * p_rackW);
  float pegR = max(minPx, 0.064 * p_rackW);

  float dStaves = 10.0;
  float dPegs = 10.0;
  float dWraps = 10.0;
  float staveLight = 0.0;

  for (int i = 0; i < 6; i++) {
    if (float(i) < count - 0.5) {
      float f = count > 1.5 ? (float(i) / (count - 1.0) - 0.5) : 0.0;
      float sy = f * p_rackH * 1.16;
      float lenVar = 0.93 + 0.10 * hash21(vec2(float(i) * 3.1, floor(PLAY * 47.0)));
      vec2 a = vec2(p_rackCx - span * lenVar, sy);
      vec2 b = vec2(p_rackCx + span * lenVar, sy);
      float tS = 0.0;
      // Subtle tapered practice staff profile: slightly thicker middle, refined tapered tips.
      float profile = mix(0.76, 1.12, sin(clamp(tS, 0.0, 1.0) * 3.14159));
      float dSt = sdSegT(p, a, b, tS) - staveR * profile;
      if (dSt < dStaves) {
        dStaves = dSt;
        float distL = length(p - lamp);
        float nearL = clamp(1.15 - distL / (p_rackW * 2.5), 0.0, 1.0);
        float topRim = smoothstep(-staveR, staveR * 0.85, p.y - sy);
        staveLight = clamp(nearL * 0.68 + topRim * 0.48, 0.0, 1.0);
      }
      // Wrapped cord grip band and butt ferrule accent.
      float gx = mix(a.x, b.x, 0.70);
      float dWrap = sdBox(p - vec2(gx, sy), vec2(0.12 * p_rackW, staveR * 1.18));
      float dButt = sdBox(p - vec2(b.x - 0.05 * p_rackW, sy), vec2(0.045 * p_rackW, staveR * 1.08));
      dWraps = min(dWraps, min(dWrap, dButt));

      // Curved hornbeam pegs cradling each staff at both uprights.
      float dP0 = sdSeg(p, vec2(upX0, sy - staveR * 0.9), vec2(upX0, sy + staveR * 0.55)) - pegR;
      float dP1 = sdSeg(p, vec2(upX1, sy - staveR * 0.9), vec2(upX1, sy + staveR * 0.55)) - pegR;
      dPegs = min(dPegs, min(dP0, dP1));
    }
  }

  float dAll = min(min(dFrame, dStaves), min(dPegs, dWraps));
  float dUv = dAll / max(p_qh, 0.2);
  float a = fillw(dUv, 0.16);

  // Subtle horizontal wood grain texture.
  float grain = vnoise(vec2(p.x * 3.2 + PLAY * 11.0, p.y * 16.0)) * 0.16 - 0.08;
  float frameLit = clamp(1.05 - length(p - lamp) / (p_rackW * 2.6), 0.0, 1.0);

  // Distinct bright lit staves vs deeper hornbeam uprights so the weapons pop cleanly off the rack and shadows.
  vec3 frameCol = mix(c1, c0, clamp(frameLit * 0.75 + 0.15 + grain, 0.0, 1.0));
  vec3 staveCol = mix(c0 * 0.88, c0, clamp(staveLight + grain, 0.0, 1.0));
  staveCol = mix(staveCol, c2, smoothstep(0.50, 0.95, staveLight) * 0.78);
  vec3 pegCol = mix(c0, c2, 0.72);
  vec3 wrapCol = mix(c1, c2, 0.45);

  vec3 col = frameCol;
  col = mix(col, staveCol, step(dStaves, dFrame + 0.002));
  col = mix(col, wrapCol, step(dWraps, min(dStaves, dFrame) + 0.001));
  col = mix(col, pegCol, step(dPegs, min(dStaves, dWraps) + 0.001));

  // Crisp comic outline kept slim so slender staves retain rich colour.
  col = inked(col, dUv * 2.15);
  return vec4(col, a);
}`,
});

/** Travelling specular wood-grain glints and 4-point star flares along the pegged staves. */
export const rackGlints = defineShape({
  name: 'rack-glints',
  about: 'Polished-grain glints and 4-point star sparkles sliding along wooden rack staves as a lamp swings.',
  params: {
    cx: 0, cy: 0, qw: 1.9, qh: 1.4,
    rackCx: -0.3, rackW: 0.9, rackH: 1.0,
    slots: 4, lampX: 0.9, lampY: 0.4,
    glintSize: 1.0, swing: 0,
  },
  glsl: `${SD_HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  vec2 lamp = vec2(p_lampX, p_lampY);
  float count = clamp(p_slots, 1.0, 6.0);
  float span = p_rackW * 0.88;
  float minPx = PIXEL * p_qh * 0.95;
  float gScale = p_glintSize * p_rackW;

  float streakCov = 0.0;
  float starCov = 0.0;
  float coreCov = 0.0;

  for (int i = 0; i < 6; i++) {
    if (float(i) < count - 0.5) {
      float f = count > 1.5 ? (float(i) / (count - 1.0) - 0.5) : 0.0;
      float sy = f * p_rackH * 1.16;
      // Each stave's specular reflection glides across its polished grain as the lamp swings.
      float h = hash21(vec2(float(i) * 5.7, floor(PLAY * 61.0)));
      float slide = clamp(0.14 + 0.66 * (0.5 + 0.5 * p_swing) + (h - 0.5) * 0.28, 0.08, 0.92);
      float gx = mix(p_rackCx - span, p_rackCx + span, slide);
      vec2 gp = vec2(gx, sy + 0.022 * p_rackW);

      float prox = clamp(1.28 - length(gp - lamp) / (p_rackW * 2.5), 0.40, 1.0);
      float pulse = 0.78 + 0.22 * sin(slide * 3.14159 + float(i) * 1.1);
      float sz = gScale * (0.17 + 0.09 * prox) * pulse;

      // 1. Gleaming specular grain highlight sliding along the upper ridge of the staff.
      float streakHalf = sz * 1.45;
      float streakThick = max(minPx * 0.85, 0.032 * gScale);
      float dStreak = sdSeg(p, gp - vec2(streakHalf, 0.0), gp + vec2(streakHalf, 0.0)) - streakThick;
      float sC = fillw(dStreak / max(p_qh, 0.2), 0.16);

      // 2. Crisp 4-point star glint centred on the polished wood ridge.
      vec2 q = abs(p - gp);
      float armX = max(q.x - sz * 1.15, q.y - max(minPx * 0.8, sz * 0.20 * (1.0 - clamp(q.x / max(sz * 1.15, 0.01), 0.0, 0.88))));
      float armY = max(q.y - sz * 0.98, q.x - max(minPx * 0.8, sz * 0.20 * (1.0 - clamp(q.y / max(sz * 0.98, 0.01), 0.0, 0.88))));
      float dStar = min(armX, armY);
      float stC = fillw(dStar / max(p_qh, 0.2), 0.14);
      float softHalo = EDGE * 0.62 * halo(max(length(p - gp) - sz * 0.12, 0.0), sz * 1.25);

      float dHeart = length(p - gp) - max(minPx * 0.75, sz * 0.26);
      float hC = fillw(dHeart / max(p_qh, 0.2), 0.14);

      streakCov = max(streakCov, sC);
      starCov = max(starCov, max(stC, softHalo));
      coreCov = max(coreCov, hC);
    }
  }

  float cover = max(streakCov, starCov);
  vec3 col = mix(c2, c0, clamp(starCov * 1.15, 0.0, 1.0));
  col = mix(col, c1, clamp(coreCov, 0.0, 1.0));
  if (EDGE <= 0.2) {
    float flatA = step(0.32, cover);
    return vec4(col, flatA);
  }
  return vec4(col, clamp(cover, 0.0, 1.0));
}`,
});

/** The swinging hanging lamp housing at the end of the hornbeam rack: hood, frame, glowing mantle and core. */
export const hangingLamp = defineShape({
  name: 'hanging-lamp',
  about: 'A hanging hall lantern with peaked hood, side struts, glowing mantle and bright inner flame.',
  params: { flicker: 0.5 },
  glsl: `${SD_HELPERS}
vec4 shape(vec2 uv) {
  float fl = 0.92 + 0.08 * sin(p_flicker * 6.2831853);

  // Peaked lantern hood + top bail ring.
  float dCap = sdBox(uv - vec2(0.0, 0.44), vec2(0.40 - max(0.0, uv.y - 0.34) * 0.95, 0.12));
  float dRing = abs(length(uv - vec2(0.0, 0.63)) - 0.085) - 0.036;
  // Base plate & bottom finial.
  float dBase = sdBox(uv - vec2(0.0, -0.44), vec2(0.36, 0.09));
  float dFinial = length(uv - vec2(0.0, -0.58)) - 0.07;
  // Side struts framing the glowing lantern body.
  float dStrutL = sdBox(uv - vec2(-0.30, 0.0), vec2(0.052, 0.42));
  float dStrutR = sdBox(uv - vec2(0.30, 0.0), vec2(0.052, 0.42));
  float dFrame = min(min(dCap, dRing), min(min(dBase, dFinial), min(dStrutL, dStrutR)));

  // Glowing translucent lantern mantle & inner teardrop flame.
  float dGlass = sdBox(uv - vec2(0.0, 0.0), vec2(0.28, 0.38));
  vec2 fp = (uv - vec2(0.0, -0.02)) * vec2(1.40, 1.0);
  float dFlame = length(fp) - 0.22 * fl;

  float aFrame = fillw(dFrame, 0.25);
  float aGlass = fillw(dGlass, 0.28);
  float aFlame = fillw(dFlame, 0.24);

  float r = length(uv);
  float glowA = EDGE * 0.68 * halo(max(dGlass, 0.0), 0.58) * (1.0 - smoothstep(0.80, 1.0, r));

  float solidA = max(aFrame, aGlass);
  float cover = max(solidA, glowA);

  vec3 glassCol = mix(c0, c1, clamp(aFlame * 0.95 + (1.0 - clamp(length(uv) / 0.40, 0.0, 1.0)) * 0.35, 0.0, 1.0));
  vec3 frameCol = c2;
  vec3 bodyCol = mix(glassCol, frameCol, step(dFrame, dGlass + 0.01));
  float dBody = min(dFrame, dGlass);
  bodyCol = inked(bodyCol, dBody * 1.55);

  vec3 col = mix(c0, bodyCol, clamp(solidA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
