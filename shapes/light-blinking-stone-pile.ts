// Shapes for light.blinking-stone-pile: a stacked mound of chiseled faceted stones catching
// bounce light, discrete blinking lights nestled in the stone crevices, four-point star flares
// popping off lit bulbs, and a sleek pulsing ground light pool beneath the cairn.
import { defineShape } from '../core/define.ts';

/**
 * Stacked mound of up to 8 chiseled angular fieldstones/boulders arranged in three tiers.
 * Uses PLAY (fixed per play) so the stones stay rock-steady across loop periods while varying by seed.
 * c0: shadowed lower rock face & crevices, c1: lit upper stone facet, c2: blinking rim bounce light.
 */
export const stonePileMound = defineShape({
  name: 'stone-pile-mound',
  about: 'A layered pile of chiseled stones with bevel shading and blinking rim-light bounce.',
  params: {
    stones: 7,
    blinkRate: 2,
    duty: 0.42,
    calm: 0,
    vis: 1,
    bloom: 0.3,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(c0, 0.0);

  float nStones = max(4.0, floor(p_stones + 0.5));
  float cycles = max(1.0, floor(p_blinkRate + 0.5));
  float duty = clamp(p_duty, 0.18, 0.82);
  float flipX = PLAY > 0.5 ? -1.0 : 1.0;

  vec3 outCol = c0;
  float outA = 0.0;
  float minD = 10.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float enabled = step(fi + 0.5, nStones);
    if (enabled > 0.5) {
      vec2 pos = vec2(-0.44, -0.34);
      vec2 rad = vec2(0.32, 0.21);
      float tilt = 0.08;
      float facetPhase = 0.4;

      if (i == 1) {
        pos = vec2(0.43, -0.35);
        rad = vec2(0.32, 0.20);
        tilt = -0.07;
        facetPhase = 1.7;
      } else if (i == 2) {
        pos = vec2(-0.01, -0.35);
        rad = vec2(0.35, 0.23);
        tilt = -0.02;
        facetPhase = 2.9;
      } else if (i == 3) {
        pos = vec2(0.01, 0.03);
        rad = vec2(0.30, 0.21);
        tilt = 0.05;
        facetPhase = 4.1;
      } else if (i == 4) {
        pos = vec2(-0.31, -0.03);
        rad = vec2(0.26, 0.19);
        tilt = 0.14;
        facetPhase = 5.2;
      } else if (i == 5) {
        pos = vec2(0.32, -0.04);
        rad = vec2(0.27, 0.18);
        tilt = -0.11;
        facetPhase = 0.9;
      } else if (i == 6) {
        pos = vec2(-0.01, 0.34);
        rad = vec2(0.23, 0.16);
        tilt = -0.04;
        facetPhase = 2.2;
      } else if (i == 7) {
        pos = vec2(0.64 * flipX, -0.43);
        rad = vec2(0.19, 0.13);
        tilt = -0.14 * flipX;
        facetPhase = 3.6;
      }

      // Deterministic per-play micro-variation so each seed stacks a slightly distinct stone pile.
      vec2 jOff = vec2(
        hash21(vec2(fi + 1.3, floor(PLAY * 97.0) + 0.5)) - 0.5,
        hash21(vec2(fi + 7.1, floor(PLAY * 83.0) + 1.5)) - 0.5
      ) * 0.045;
      pos += jOff;
      vec2 sRad = rad * vis * (0.94 + 0.12 * hash21(vec2(fi + 3.7, floor(PLAY * 61.0) + 2.5)));

      vec2 d = uv - pos;
      float ca = cos(tilt);
      float sa = sin(tilt);
      vec2 lp = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
      vec2 n = lp / max(sRad, vec2(0.008));

      // Grounded chiseled boulder: angular rock facets and flattened seating base.
      float ang = atan(n.y, n.x);
      float facet = 1.0
        + 0.092 * cos(3.0 * ang + facetPhase + PLAY * 6.2831853)
        + 0.058 * cos(5.0 * ang - facetPhase * 1.4)
        + 0.025 * cos(7.0 * ang + facetPhase * 0.7);
      vec2 nf = n;
      nf.y += 0.10 * (nf.x * nf.x - 0.35);
      if (nf.y < -0.28) {
        nf.y = mix(nf.y, -0.28 + (nf.y + 0.28) * 1.45, 0.52);
      }
      float sd = (length(nf) - facet) * min(sRad.x, sRad.y);
      minD = min(minD, sd);

      float on = step(max(0.01, 1.2 * px), min(sRad.x, sRad.y));
      float cov = fill(sd) * on;

      if (cov > 0.001) {
        // Local blink pulse bouncing light onto this boulder's upper facet edge.
        float phi = fract(fi * 0.618034 + PLAY * 0.73);
        float lit = 0.0;
        if (p_calm > 0.5) {
          lit = 0.35 + 0.65 * (0.5 - 0.5 * cos(6.2831853 * (U + phi)));
        } else {
          float ph = fract(U * cycles + phi);
          lit = smoothstep(0.0, 0.07, ph) * (1.0 - smoothstep(duty, min(0.97, duty + 0.10), ph));
        }

        // Chiseled two-plane rock shading: upper-left facet lit, lower-right belly shadowed,
        // plus a crisp edge highlight along rock ridges.
        float ridge = n.y - 0.24 * n.x + 0.12 * sin(n.x * 4.2 + facetPhase);
        float topBevel = smoothstep(-0.20, 0.30, ridge);
        float seamEdge = smoothstep(-0.07, -0.004, sd);
        float rimZone = smoothstep(-0.02, 0.72, n.y) * seamEdge;
        float bounceMask = rimZone * (0.22 + 0.78 * lit);

        vec3 rockCol;
        if (EDGE <= 0.2) {
          float celFace = step(0.45, topBevel);
          float celRim = step(0.45, bounceMask);
          rockCol = mix(c0, c1, celFace);
          rockCol = mix(rockCol, c2, celRim * 0.85);
        } else {
          // Crisp rock facet contrast in soft themes so stacked boulders stay legible on dark & light backgrounds.
          float seamShade = smoothstep(0.0, 0.045, -sd);
          vec3 deepRock = mix(c0 * 0.58, c0, seamShade * smoothstep(-0.65, 0.25, n.y));
          rockCol = mix(deepRock, c1, topBevel * 0.86 + 0.08);
          rockCol = mix(rockCol, c2, clamp(bounceMask * 0.72, 0.0, 0.85));
        }

        float inkD = sd * max(1.0, 0.075 / max(min(sRad.x, sRad.y), 0.02));
        rockCol = inked(rockCol, inkD);

        outCol = mix(outCol, rockCol, cov);
        outA = max(outA, cov);
      }
    }
  }

  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float haloA = EDGE > 0.2 ? EDGE * p_bloom * 0.20 * halo(max(minD, 0.0), 0.09) * edgeFade * vis : 0.0;
  float cover = max(outA, haloA);
  vec3 rgb = mix(c1, outCol, clamp(outA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Discrete blinking lights nestled across the stone pile crevices and ledges.
 * Each light switches cleanly between a compact recessed socket (c1) and an expanded bright bulb
 * (c2 with c0 halo) on a staggered loop phase.
 */
export const stoneBlinkLights = defineShape({
  name: 'stone-blink-lights',
  about: 'Discrete blinking lights nestled across a stone pile with staggered ON/OFF pulses and recessed sockets.',
  params: {
    count: 6,
    blinkRate: 2,
    duty: 0.42,
    bulb: 1.0,
    calm: 0,
    bloom: 0.92,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float nLights = max(3.0, floor(p_count + 0.5));
  float cycles = max(1.0, floor(p_blinkRate + 0.5));
  float duty = clamp(p_duty, 0.18, 0.82);
  float rBase = clamp(0.088 * p_bulb, 0.044, 0.15);

  vec3 solidCol = c1;
  float solidA = 0.0;
  float glowA = 0.0;
  vec3 glowAcc = vec3(0.0);

  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float enabled = step(fi + 0.5, nLights);
    if (enabled > 0.5) {
      vec2 pos = vec2(-0.39, -0.20);
      if (i == 1) pos = vec2(0.38, -0.22);
      else if (i == 2) pos = vec2(0.01, 0.07);
      else if (i == 3) pos = vec2(-0.24, 0.05);
      else if (i == 4) pos = vec2(0.26, 0.03);
      else if (i == 5) pos = vec2(-0.01, 0.38);
      else if (i == 6) pos = vec2(-0.56, -0.34);
      else if (i == 7) pos = vec2(0.55, -0.33);

      vec2 jOff = vec2(
        hash21(vec2(fi + 2.1, floor(PLAY * 89.0) + 0.5)) - 0.5,
        hash21(vec2(fi + 5.7, floor(PLAY * 79.0) + 1.5)) - 0.5
      ) * 0.04;
      pos += jOff;

      float phi = fract(fi * 0.618034 + PLAY * 0.73);
      float lit = 0.0;
      if (p_calm > 0.5) {
        lit = 0.30 + 0.70 * (0.5 - 0.5 * cos(6.2831853 * (U + phi)));
      } else {
        float ph = fract(U * cycles + phi);
        lit = smoothstep(0.0, 0.07, ph) * (1.0 - smoothstep(duty, min(0.97, duty + 0.10), ph));
      }

      vec2 q = uv - pos;
      float dist = length(q);
      // Bold size expansion when blinking ON so ON vs OFF reads unmistakably in toon and pixel too.
      float rBulb = max(rBase * (0.42 + 0.88 * lit), 0.75 * px);
      float dBulb = dist - rBulb;
      float dRim = abs(dist - rBase * 0.66) - max(rBase * 0.16, 0.6 * px);

      float bA = fillw(dBulb, rBulb * 2.0);
      float sA = fillw(dRim, rBase * 1.6) * (1.0 - step(0.35, lit));
      float localA = max(bA, sA);

      if (localA > 0.001) {
        float centerSpot = 1.0 - smoothstep(0.0, rBulb * 0.58, dist);
        vec3 offTone = c1;
        vec3 onTone = EDGE <= 0.2
          ? mix(c0, c2, step(0.24, centerSpot))
          : mix(c0, c2, clamp(0.40 + 0.60 * centerSpot, 0.0, 1.0));
        vec3 bCol = mix(offTone, onTone, smoothstep(0.14, 0.34, lit));
        vec3 bInk = inked(bCol, dBulb * max(1.0, 0.095 / max(rBulb, 0.015)));
        vec3 sCol = inked(c1, dRim * max(1.0, 0.065 / max(rBase * 0.2, 0.015)));
        vec3 pickCol = mix(sCol, bInk, step(dBulb, dRim));

        solidCol = mix(solidCol, pickCol, localA);
        solidA = max(solidA, localA);
      }

      if (EDGE > 0.2 && p_bloom > 0.01) {
        // Focused warm bulb halo so nearby stones catch light without washing out stone edges.
        float hr = rBase * (1.1 + 1.85 * lit);
        float ga = EDGE * p_bloom * (0.05 + 0.95 * lit) * 0.72 * halo(max(dBulb, 0.0), hr) * edgeFade;
        glowA = max(glowA, ga);
        glowAcc += mix(c0, c2, lit * 0.74) * ga;
      }
    }
  }

  float cover = max(solidA, glowA);
  vec3 glowCol = glowA > 0.001 ? clamp(glowAcc / max(glowA, 0.001), 0.0, 1.0) : c0;
  vec3 rgb = mix(glowCol, solidCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Crisp four-point starlight flares popping off whichever stone-pile lights are currently blinked ON.
 * c0: star flare arms (accent), c1: hot diamond centre (core/accent), c2: outer ray tint (primary).
 */
export const stoneBlinkFlares = defineShape({
  name: 'stone-blink-flares',
  about: 'Four-point diamond star flares popping off each active blinking light on the stone pile.',
  params: {
    count: 6,
    blinkRate: 2,
    duty: 0.42,
    flare: 1.0,
    calm: 0,
    bloom: 0.88,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float nLights = max(3.0, floor(p_count + 0.5));
  float cycles = max(1.0, floor(p_blinkRate + 0.5));
  float duty = clamp(p_duty, 0.18, 0.82);

  vec3 solidCol = c0;
  float solidA = 0.0;
  float glowA = 0.0;
  vec3 glowAcc = vec3(0.0);

  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float enabled = step(fi + 0.5, nLights);
    if (enabled > 0.5) {
      vec2 pos = vec2(-0.39, -0.20);
      if (i == 1) pos = vec2(0.38, -0.22);
      else if (i == 2) pos = vec2(0.01, 0.07);
      else if (i == 3) pos = vec2(-0.24, 0.05);
      else if (i == 4) pos = vec2(0.26, 0.03);
      else if (i == 5) pos = vec2(-0.01, 0.38);
      else if (i == 6) pos = vec2(-0.56, -0.34);
      else if (i == 7) pos = vec2(0.55, -0.33);

      vec2 jOff = vec2(
        hash21(vec2(fi + 2.1, floor(PLAY * 89.0) + 0.5)) - 0.5,
        hash21(vec2(fi + 5.7, floor(PLAY * 79.0) + 1.5)) - 0.5
      ) * 0.04;
      pos += jOff;

      float phi = fract(fi * 0.618034 + PLAY * 0.73);
      float lit = 0.0;
      if (p_calm > 0.5) {
        lit = 0.40 + 0.60 * (0.5 - 0.5 * cos(6.2831853 * (U + phi)));
      } else {
        float ph = fract(U * cycles + phi);
        lit = smoothstep(0.0, 0.07, ph) * (1.0 - smoothstep(duty, min(0.97, duty + 0.10), ph));
      }

      float onAmp = smoothstep(0.22, 0.52, lit);
      float baseLen = EDGE <= 0.2 ? 0.24 : 0.21;
      float armLen = clamp(baseLen * p_flare, 0.08, 0.35) * onAmp;

      if (armLen > max(0.02, 1.3 * px)) {
        float rotAng = mod(fi, 2.0) * 0.35;
        float ca = cos(rotAng);
        float sa = sin(rotAng);
        vec2 q = uv - pos;
        vec2 rq = abs(vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y));

        // Pinching four-point star SDF (horizontal & vertical spiked diamond rays).
        float armW = max(armLen * (EDGE <= 0.2 ? 0.28 : 0.22), 1.0 * px);
        float dH = max(rq.y / max(armW, 0.005) + rq.x / max(armLen, 0.005) - 1.0, rq.x - armLen);
        float dV = max(rq.x / max(armW, 0.005) + rq.y / max(armLen, 0.005) - 1.0, rq.y - armLen);
        float dStar = min(dH, dV) * min(armW, armLen);

        float cov = fillw(dStar, armLen * 2.0) * edgeFade;
        if (cov > 0.001) {
          float coreMask = 1.0 - smoothstep(0.0, armLen * 0.45, length(rq));
          // Never ink thin flare arms: toon's fixed-uv outline would turn bright starlight rays black.
          vec3 starRgb = EDGE <= 0.2
            ? mix(c0, c1, step(0.42, coreMask))
            : mix(mix(c2, c0, 0.72), c1, coreMask * 0.92);
          solidCol = mix(solidCol, starRgb, cov);
          solidA = max(solidA, cov);
        }

        if (EDGE > 0.2 && p_bloom > 0.01) {
          float ga = EDGE * p_bloom * 0.52 * onAmp * halo(max(dStar, 0.0), armLen * 0.48) * edgeFade;
          glowA = max(glowA, ga);
          glowAcc += mix(c2, c0, 0.65) * ga;
        }
      }
    }
  }

  float cover = max(solidA, glowA);
  vec3 glowCol = glowA > 0.001 ? clamp(glowAcc / max(glowA, 0.001), 0.0, 1.0) : c0;
  vec3 rgb = mix(glowCol, solidCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Ground-plane elliptical pool of pulsing bounced light resting snugly underneath the stone pile.
 * Draws a soft luminous puddle in soft themes and a crisp low stepped ground shadow/rim in flat themes.
 * c0: primary pool tint, c1: inner bounce highlight (accent), c2: outer rim (secondary).
 */
export const stoneGroundPool = defineShape({
  name: 'stone-ground-pool',
  about: 'A low elliptical ground pool of bounced light resting beneath the blinking stone pile.',
  params: {
    radius: 0.86,
    pulse: 0.5,
    bloom: 0.82,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float outerR = clamp(p_radius * (0.88 + 0.12 * p_pulse), 0.1, 0.95);
  float innerR = outerR * (0.50 + 0.18 * p_pulse);

  if (EDGE <= 0.2) {
    float dOuter = r - outerR;
    float dInner = r - innerR;
    float covO = fill(dOuter);
    float covI = fill(dInner);
    vec3 col = mix(c2, c0, step(0.28, 1.0 - r / max(outerR, 0.05)));
    col = mix(col, c1, covI);
    col = inked(col, dOuter * max(1.0, 0.10 / max(outerR * 0.35, 0.02)));
    return vec4(col, covO);
  }

  float falloff = clamp(1.0 - r / max(outerR, 0.05), 0.0, 1.0);
  float soft = pow(falloff, 1.75) * (0.54 + 0.36 * p_pulse) * p_bloom;
  float core = pow(clamp(1.0 - r / max(innerR, 0.05), 0.0, 1.0), 1.45);
  vec3 col = mix(mix(c2, c0, smoothstep(0.0, 0.55, falloff)), c1, core * 0.72);
  return vec4(col, clamp(soft, 0.0, 1.0));
}`,
});
