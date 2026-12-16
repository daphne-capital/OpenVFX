// Whole-screen shapes for screen.bullet-time (fx.post): anamorphic slow-motion vignette with chromatic
// lens separation, concentric slow-mo pressure ripples, crossfire ballistic bullet-wake trails with
// curved sonic shock cones, and radial optical refraction warp.
// uv spans -1..1 across the screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, anchor-centred coordinates.
import { defineShape } from '../core/define.ts';

/**
 * Anamorphic slow-motion tunnel-vision vignette with horizontal chromatic lens separation
 * framing the screen edges while keeping the aiming centre clean and clear.
 * c0 = secondary (deep corner vignette), c1 = primary (mid lens tint), c2 = accent (chromatic fringe).
 */
export const bulletTimeVignette = defineShape({
  name: 'bullet-time-vignette',
  about: 'Anamorphic slow-motion tunnel-vision vignette with horizontal chromatic lens fringe around a clear centre.',
  params: {
    clear: 0.54,
    depth: 0.58,
    chromatic: 0.55,
    squeeze: 1,
    breath: 1,
    px: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_squeeze <= 0.001 || p_depth <= 0.001) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  // Slightly wider horizontal aspect (anamorphic cinema framing, never a circular portal).
  vec2 eq = q * vec2(0.84, 1.06);
  float r = length(eq);
  float reach = length(vec2(ASPECT * 0.84, 1.06));
  float flatStyle = step(0.5, p_solid);
  float sq = clamp(p_squeeze, 0.0, 1.0);

  // Subtle slow-motion breathing on the focus boundary (0.5 Hz over 2 s period).
  float pulse = -0.022 * p_breath * sin(U * 6.2831853);
  float inner = mix(reach * 1.22, p_clear + pulse, sq);
  float outer = reach * 1.04;

  // Smooth corner-weighted cinema vignette falloff.
  float t = clamp((r - inner * 0.86) / max(outer - inner * 0.86, 0.1), 0.0, 1.0);
  float vig = t * t * (3.0 - 2.0 * t);

  // Horizontal anamorphic chromatic lens separation (left/right edge fringe in c2 accent).
  float shift = (0.032 + 0.075 * p_chromatic) * sq;
  float rL = length((q + vec2(shift, 0.0)) * vec2(0.84, 1.06));
  float rR = length((q - vec2(shift, 0.0)) * vec2(0.84, 1.06));
  float tL = clamp((rL - inner * 0.86) / max(outer - inner * 0.86, 0.1), 0.0, 1.0);
  float tR = clamp((rR - inner * 0.86) / max(outer - inner * 0.86, 0.1), 0.0, 1.0);
  float chromaEdge = abs(tL - tR) * 2.4;
  float cornerAccent = smoothstep(0.28, 0.92, t) * (0.28 + 0.72 * p_chromatic);
  float accentMix = clamp(chromaEdge * (0.45 + 0.95 * p_chromatic) + cornerAccent * 0.35, 0.0, 0.85);

  // Subtle top/bottom cinema letterbox pressure shadow at the far outer edges.
  float bar = smoothstep(0.76, 1.0, abs(uv.y)) * 0.22 * sq;

  // Blend primary mid lens wash -> secondary deep outer frame -> accent chromatic edge split.
  vec3 col = mix(c1, c0, smoothstep(0.2, 0.85, vig));
  col = mix(col, c2, accentMix * 0.75);

  // Keep flat themes slightly lighter and crisper so trails & ripples pop cleanly over the frame.
  float gain = mix(0.74, 0.56, flatStyle);
  float a = clamp((vig * p_depth * gain + chromaEdge * p_depth * 0.28 + bar * p_depth) * sq, 0.0, 0.86);
  return vec4(col, a);
}`,
});

/**
 * Concentric slow-motion pressure-wave ripples:
 * mode 0 draws a kinetic entry shockwave or stop snap-back pressure ring with a chromatic echo.
 * mode 1 draws delicate, wide-spaced slow-mo acoustic distortion waves drifting outward from the focus zone.
 * c0 = primary (main pressure ring), c1 = core (leading inner crest), c2 = accent (chromatic echo ring).
 */
export const bulletTimeRipples = defineShape({
  name: 'bullet-time-ripples',
  about: 'Concentric slow-motion pressure-wave rings with a bright crest and chromatic trailing echo.',
  params: {
    mode: 0,
    radius: 0.5,
    count: 3,
    width: 0.015,
    clear: 0.54,
    chromatic: 0.55,
    cycles: 1,
    tOff: 0,
    pinch: 1,
    px: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_pinch <= 0.001 || p_width <= 0.0005) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float reach = length(vec2(ASPECT, 1.0)) + 0.08;
  float hard = step(0.5, p_px);
  float flatStyle = step(0.5, p_solid);
  float minW = hard > 0.5 ? max(PIXEL * 0.75, 0.006) : 0.0026;
  float baseW = max(p_width * p_pinch, minW * 0.45);

  float mainA = 0.0;
  float coreA = 0.0;
  float echoA = 0.0;

  if (p_mode < 0.5) {
    // Mode 0: crisp kinetic entry shockwave or stop snap-back pressure ring.
    float rr = p_radius;
    float w = max(baseW * 1.4, minW);
    float dMain = abs(r - rr);
    float dCore = abs(r - (rr + w * 0.35));
    float echoOff = w * (1.9 + 2.4 * p_chromatic) + 0.014 * p_chromatic;
    float dEcho = abs(r - max(0.02, rr - echoOff));

    if (hard > 0.5) {
      mainA = step(dMain, w);
      coreA = step(dCore, max(minW * 0.6, w * 0.42));
      echoA = step(dEcho, max(minW * 0.6, w * 0.62)) * (0.45 + 0.55 * p_chromatic);
    } else if (flatStyle > 0.5) {
      mainA = stroke(dMain, w);
      coreA = stroke(dCore, w * 0.42);
      echoA = stroke(dEcho, w * 0.62) * (0.45 + 0.55 * p_chromatic);
    } else {
      mainA = max(stroke(dMain, w), 0.38 * halo(max(dMain - w, 0.0), w * 3.2));
      coreA = max(stroke(dCore, w * 0.4), 0.32 * halo(max(dCore - w * 0.25, 0.0), w * 1.6));
      echoA = max(stroke(dEcho, w * 0.65), 0.28 * halo(max(dEcho - w * 0.45, 0.0), w * 2.4)) * (0.4 + 0.6 * p_chromatic);
    }
  } else {
    // Mode 1: delicate slow-motion acoustic pressure waves expanding gently through slowed air.
    float cnt = clamp(floor(p_count + 0.5), 1.0, 6.0);
    float cyc = floor(p_cycles + 0.5);
    float phaseT = (T + p_tOff) * 0.5;
    float airMod = 0.72 + 0.28 * cos(ang * 2.0 + PLAY * 6.2831853);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float isOn = step(fi, cnt - 0.5);
      float ph = cyc > 0.5 ? fract(phaseT * cyc + fi / cnt) : (fi + 0.5) / cnt;
      float eased = 1.0 - (1.0 - ph) * (1.0 - ph);
      float rr = mix(p_clear * 0.68, reach, eased);
      float env = cyc > 0.5
        ? smoothstep(0.0, 0.18, ph) * (1.0 - smoothstep(0.65, 1.0, ph))
        : 0.7;
      float w = max(baseW * 0.62 * mix(0.6, 1.05, 1.0 - ph) * mix(1.0, env, flatStyle), 0.0001);
      float dMain = abs(r - rr);
      float dCore = abs(r - (rr + w * 0.28));
      float echoOff = w * (1.8 + 2.6 * p_chromatic) + 0.015 * p_chromatic;
      float dEcho = abs(r - max(0.02, rr - echoOff));

      if (hard > 0.5) {
        float on = isOn * step(0.24, env) * step(minW * 0.5, w);
        mainA = max(mainA, on * step(dMain, max(w, minW * 0.65)) * 0.72);
        coreA = max(coreA, on * step(dCore, max(w * 0.35, minW * 0.5)) * 0.68);
        echoA = max(echoA, on * step(dEcho, max(w * 0.5, minW * 0.5)) * (0.4 + 0.6 * p_chromatic) * 0.65);
      } else if (flatStyle > 0.5) {
        float on = isOn * step(0.16, env);
        mainA = max(mainA, on * stroke(dMain, w) * 0.76 * airMod);
        coreA = max(coreA, on * stroke(dCore, w * 0.38) * 0.72);
        echoA = max(echoA, on * stroke(dEcho, w * 0.56) * (0.38 + 0.62 * p_chromatic) * 0.72);
      } else {
        float m = isOn * max(stroke(dMain, w), 0.3 * halo(max(dMain - w, 0.0), w * 2.8)) * env * 0.68 * airMod;
        float k = isOn * stroke(dCore, w * 0.4) * env * 0.62;
        float e = isOn * max(stroke(dEcho, w * 0.58), 0.24 * halo(max(dEcho - w * 0.4, 0.0), w * 2.2)) * env * (0.38 + 0.62 * p_chromatic) * 0.62;
        mainA = max(mainA, m);
        coreA = max(coreA, k);
        echoA = max(echoA, e);
      }
    }
  }

  float a = clamp(max(mainA, max(coreA, echoA * 0.85)), 0.0, 1.0);
  if (a <= 0.001) return vec4(0.0);
  vec3 col = mix(c2, c0, clamp(mainA / max(mainA + echoA * 0.85, 0.001), 0.0, 1.0));
  col = mix(col, c1, clamp(coreA * 0.88, 0.0, 0.92));
  return vec4(col, a);
}`,
});

/**
 * Suspended slow-motion ballistic bullet-wake trails slicing across all sides of the outer frame
 * in opposing crossfire trajectories (avoiding the clear aiming centre), each with a hot pointed
 * bullet slug, expanding braided Mach vapour cone, and 3 bold curved sonic-boom air ripples.
 * c0 = accent (vapour wake & shock rings), c1 = core (hot bullet slug & tracer core), c2 = primary (outer cone).
 */
export const bulletTimeTrails = defineShape({
  name: 'bullet-time-trails',
  about: 'Slow-motion crossfire ballistic bullet wakes with pointed tracer tips and curved sonic shock rings.',
  params: {
    count: 5,
    clear: 0.54,
    length: 0.62,
    width: 0.022,
    cycles: 1,
    tOff: 0,
    pinch: 1,
    px: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_pinch <= 0.001 || p_count < 0.5) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float hard = step(0.5, p_px);
  float flatStyle = step(0.5, p_solid);
  float minW = hard > 0.5 ? max(PIXEL * 0.72, 0.006) : 0.0028;
  float cnt = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float cyc = floor(p_cycles + 0.5);
  float phaseT = (T + p_tOff) * 0.5;
  float seedBase = fract(PLAY * 19.37 + 0.17);

  float wakeA = 0.0;
  float coneA = 0.0;
  float coreA = 0.0;
  float tailMix = 0.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float isOn = step(fi, cnt - 0.5);

    vec2 hk = vec2(fi * 0.213 + seedBase, 1.53 + fi * 0.37);
    float hAng = hash21(hk) - 0.5;
    float hDist = hash21(hk + vec2(3.7, 5.1));
    float hPhase = hash21(hk + vec2(9.3, 2.7));
    float hLen = hash21(hk + vec2(6.1, 11.9));

    // Evenly distribute trajectory flanks around ALL sides of the clear centre (top, bottom, left, right, diagonals),
    // alternating travel direction (+1 / -1) so shots criss-cross in dynamic crossfire rather than orbiting!
    float sideAng = (fi + 0.35) * (6.2831853 / cnt) + hAng * (1.8 / cnt) + seedBase * 6.2831853;
    float dirSign = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    vec2 nrm = vec2(cos(sideAng), sin(sideAng));
    vec2 fwd = vec2(-nrm.y, nrm.x) * dirSign;

    // Skims cleanly outside the clear aiming circle on its assigned side.
    float dist = p_clear * (1.02 + 0.36 * hDist) + 0.08;
    float perp = dot(q, nrm) - dist;
    float along = dot(q, fwd);

    // Ultra-slow ballistic drift (exact 2 s seamless cycle via phaseT).
    float ph = cyc > 0.5 ? fract(phaseT * cyc + hPhase) : fract(hPhase * 0.65 + 0.22);
    float env = cyc > 0.5
      ? smoothstep(0.0, 0.16, ph) * (1.0 - smoothstep(0.78, 1.0, ph))
      : 0.9;
    float len = max(0.28, p_length * (0.86 + 0.44 * hLen));
    float head = mix(-0.14, 0.66, ph);
    float tail = head - len;

    float s = (along - tail) / max(len, 0.001);
    float inSpan = isOn * step(0.0, s) * step(s, 1.0);

    float pinchW = p_pinch * mix(1.0, env, flatStyle);
    float dPerp = abs(perp);

    // 1. Hot pointed bullet slug & bright tracer core leading the path.
    float slug = smoothstep(0.82, 0.94, s) * (1.0 - smoothstep(0.95, 1.0, s));
    float coreTap = smoothstep(0.22, 0.92, s) * (1.0 - smoothstep(0.96, 1.0, s));
    float wCore = max(p_width * (0.28 * coreTap + 0.52 * slug) * pinchW, minW * 0.45);

    // 2. Smooth expanding Mach vapour cone trailing behind the bullet.
    float coneProfile = smoothstep(0.0, 0.26, s) * (1.0 - smoothstep(0.86, 1.0, s));
    float wakeExpand = 0.48 + 1.55 * (1.0 - s);
    float wave = 0.85 + 0.15 * sin(s * 18.0 - ph * 6.2831853);
    float wWake = max(p_width * wakeExpand * coneProfile * wave * pinchW, minW * 0.52);

    float edgeDist = abs(dPerp - wWake * 0.72);
    float edgeW = max(p_width * 0.30 * coneProfile * pinchW, minW * 0.45);

    // 3. Three iconic expanding sonic-boom cavitation rings seen in perspective behind the bullet!
    float arcHit = 0.0;
    float arcW = max(p_width * 0.34 * pinchW, minW * 0.48);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float sRing = 0.78 - fk * 0.24;
      float rPerp = p_width * (2.1 + fk * 1.15) * pinchW;
      float rAlong = max(0.018, rPerp * 0.38);
      // Perspective-foreshortened elliptical air-shock ring around the bullet's path.
      vec2 rp = vec2((s - sRing) * len / rAlong, perp / max(rPerp, 0.005));
      float dEll = abs(length(rp) - 1.0) * rAlong;
      float aCov = hard > 0.5
        ? step(dEll, max(arcW, minW * 0.55))
        : stroke(dEll, arcW);
      arcHit = max(arcHit, aCov * (1.0 - fk * 0.15));
    }

    float wCov = 0.0;
    float eCov = 0.0;
    float cCov = 0.0;
    if (hard > 0.5) {
      float on = inSpan * step(0.18, env);
      wCov = on * step(dPerp, max(wWake * 0.72, minW * 0.55)) * 0.68;
      eCov = on * max(step(edgeDist, max(edgeW, minW * 0.55)), arcHit);
      cCov = on * step(0.24, s) * step(dPerp, max(wCore, minW * 0.55));
    } else if (flatStyle > 0.5) {
      float on = inSpan * step(0.14, env);
      wCov = on * stroke(dPerp, wWake * 0.72) * 0.62;
      eCov = on * max(stroke(edgeDist, edgeW) * 0.92, arcHit * 0.94);
      cCov = on * step(0.22, s) * stroke(dPerp, wCore);
    } else {
      wCov = inSpan * max(stroke(dPerp, wWake * 0.62) * 0.52, 0.34 * halo(max(dPerp - wWake * 0.45, 0.0), wWake * 1.9)) * env;
      eCov = inSpan * max(stroke(edgeDist, edgeW) * 0.9, arcHit * 0.95) * env;
      cCov = inSpan * max(stroke(dPerp, wCore), 0.44 * halo(max(dPerp - wCore, 0.0), wCore * 2.2)) * smoothstep(0.16, 0.78, s) * env;
    }

    float totalWake = max(wCov, eCov);
    if (totalWake > wakeA) {
      wakeA = totalWake;
      tailMix = 1.0 - smoothstep(0.15, 0.78, s);
    }
    coneA = max(coneA, eCov);
    coreA = max(coreA, cCov);
  }

  float a = clamp(max(wakeA, max(coneA, coreA)), 0.0, 1.0);
  if (a <= 0.001) return vec4(0.0);
  // c0 = accent (sonic shock rings & vapour edges), c2 = primary (outer vapour cone tail), c1 = core (hot bullet slug).
  vec3 col = mix(c0, c2, tailMix * 0.65);
  col = mix(col, c0, clamp(coneA * 0.82, 0.0, 0.92));
  col = mix(col, c1, clamp(coreA * 0.94, 0.0, 0.98));
  return vec4(col, a);
}`,
});

/**
 * Radial optical refraction warp for hosts that pass a scene image: bends the picture behind
 * the expanding shockwave ring and applies subtle lens curvature around the outer frame.
 */
export const bulletTimeWarp = defineShape({
  name: 'bullet-time-warp',
  about: 'Radial shockwave ripple and subtle outer lens refraction warp for bullet-time slow motion.',
  params: {
    radius: 0.5,
    ringWidth: 0.16,
    ringStrength: 0.045,
    lensStrength: 0.018,
    clear: 0.54,
  },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q);
  vec2 dir = q / max(r, 0.0001);
  float x = (r - p_radius) / max(p_ringWidth, 0.01);
  float band = max(0.0, 1.0 - x * x);
  float ringPush = x * band * band * 3.0 * p_ringStrength;
  float edge = smoothstep(p_clear * 0.9, 1.28, r);
  float lensPush = edge * edge * p_lensStrength;
  return dir * (ringPush + lensPush);
}`,
});
