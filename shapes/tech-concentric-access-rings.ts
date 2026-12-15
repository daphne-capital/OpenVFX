// Shapes for tech.concentric-access-rings: nested breathing access-tier rings, glowing central core, and orbiting key-glyph nodes.
// Every animated term reads U (layer time 0..1) with integer cycle counts per period, so sustained loops close seamlessly.
import { defineShape } from '../core/define.ts';

/**
 * Nested concentric access-tier rings around the origin. Each ring breathes radially open and closed,
 * rotates alternating segmented security gates, brightens inward, and settles out from outermost to innermost on close.
 * c0: inner/mid rings (primary); c1: outer tiers & structural bands (secondary); c2: key-gate ticks & alignment notches (accent).
 */
export const accessTierRings = defineShape({
  name: 'access-tier-rings',
  about:
    'Nested concentric access-tier rings with breathing gaps, segmented gates and outer-to-inner settle close: c0 inner rings, c1 outer rings, c2 alignment ticks.',
  params: {
    /** Number of concentric rings (3..7, rounded). */
    count: 5,
    /** Innermost ring radius in uv units (0.12..0.35). */
    inner: 0.20,
    /** Outermost ring radius in uv units (0.65..0.88). */
    outer: 0.80,
    /** Base ring stroke width in uv units. */
    width: 0.036,
    /** Breathing amplitude as a fraction of ring spacing (0..2). */
    breath: 1,
    /** Whole turns per period (-2..2, rounded). */
    spin: 1,
    /** Width of segmented security-gate openings (0..2; 0 is unbroken rings). */
    gates: 1,
    /** Constant per-play angle offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
    /** Opening cascade progress 0..1 (innermost ring expands first, outermost last). */
    open: 1,
    /** Standing activity 1..0 (1 = full stack active; scaled down to 0 by close.p so outermost ring settles first). */
    settle: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float openP = clamp(p_open, 0.0, 1.0);
  float settleP = 1.0 - clamp(p_settle, 0.0, 1.0);
  if (openP <= 0.02 || settleP >= 0.96) return vec4(0.0);

  float count = clamp(floor(p_count + 0.5), 3.0, 7.0);
  float spin = floor(p_spin + 0.5);
  float ph = fract(p_phase);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Smooth breathing wave: expands gaps gently outward and draws them back in once per period.
  float breathWave = 0.5 - 0.5 * cos(TURN * U);
  float breathAmt = clamp(p_breath, 0.0, 2.0);
  float gateAmt = clamp(p_gates, 0.0, 2.0);
  float minW = mix(0.002, max(0.022, 0.60 * px), S);

  float dMin = 10.0;
  float bestTier = 0.0;
  float bestTick = 0.0;
  float bestAlpha = 0.0;
  float bestW = p_width;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < count) {
      float tierFrac = fi / max(count - 1.0, 1.0);

      // Opening cascade: innermost ring opens first, outermost follows smoothly.
      float openLocal = clamp((openP - tierFrac * 0.35) / 0.65, 0.0, 1.0);
      // Settling close cascade: outermost ring (tierFrac = 1) dims/thins FIRST, innermost last!
      float closeLocal = clamp((settleP - (1.0 - tierFrac) * 0.48) / 0.36, 0.0, 1.0);
      float lifeVis = openLocal * (1.0 - closeLocal);

      if (lifeVis > mix(0.02, 0.14, S)) {
        // Radius breathes open and closed; outer tiers breathe slightly wider than inner ones.
        float baseR = mix(p_inner, p_outer, tierFrac);
        float breatheOffset = (0.045 * breathAmt) * (0.35 + 0.65 * tierFrac) * (breathWave - 0.5);
        float ri = (baseR + breatheOffset) * mix(0.35, 1.0, openLocal);

        // Each ring is a little thinner or crisper outward; closing thins the ring cleanly in place.
        float wTier = p_width * (1.16 - 0.28 * tierFrac) * mix(0.65 + 0.35 * lifeVis, lifeVis, S);
        float wSafe = max(wTier, mix(0.0, 0.72 * PIXEL * step(0.18, lifeVis), S));

        if (wSafe > minW) {
          // Alternating rotation direction per tier, exact integer turns per period -> 100% seamless.
          float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
          float rotAng = ang - (U * spin * dir + ph + fi * 0.19) * TURN;

          // Segmented security-gate gaps (2 or 3 gaps per ring) that breathe slightly open & closed.
          float segs = mod(fi, 2.0) < 0.5 ? 2.0 : 3.0;
          float segPhase = abs(fract(rotAng / TURN * segs) - 0.5) * 2.0; // 0 at gap center, 1 at arc center
          float gapArc = gateAmt * (0.065 + 0.035 * breathWave * (0.4 + 0.6 * breathAmt));
          float dRing = abs(r - ri) - wSafe * 0.5;
          // Smooth signed distance into the arc gap (in uv units along circumference).
          float dGap = (gapArc - segPhase) * (ri * TURN / (segs * 2.0));
          float dk = gateAmt > 0.02 ? max(dRing, dGap) : dRing;

          // Key-glyph alignment ticks at the edges of each gate opening and cardinal markers.
          float nearGateEdge = step(0.02, gateAmt) * (1.0 - smoothstep(0.0, 0.09, abs(segPhase - gapArc)));
          float cardTick = 1.0 - smoothstep(0.0, 0.055, abs(fract(rotAng / TURN * 4.0 + 0.5) - 0.5));
          float tickMask = clamp(nearGateEdge * 0.95 + cardTick * 0.72, 0.0, 1.0);

          if (dk < dMin) {
            dMin = dk;
            bestTier = tierFrac;
            bestTick = tickMask;
            // Inner rings glow brightest; outermost ring dims subtly as it sits at the rim.
            float tierBright = mix(1.0, 0.74, tierFrac * (1.0 - S * 0.6));
            bestAlpha = lifeVis * tierBright;
            bestW = wSafe;
          }
        }
      }
    }
  }

  if (dMin > 5.0) return vec4(0.0);

  float body = fill(dMin);
  // Color progression: inner rings c0 (primary), outer rings c1 (secondary), gate tips & cardinal ticks c2 (accent).
  float outerMix = mix(smoothstep(0.18, 0.85, bestTier), step(0.45, bestTier), S);
  vec3 ringCol = mix(c0, c1, outerMix);
  ringCol = mix(ringCol, c2, mix(bestTick * 0.85, step(0.42, bestTick) * 0.92, S));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = (1.0 - S) * EDGE * 0.56 * halo(max(dMin, 0.0), bestW * 2.2 + 0.04) * boxMask * bestAlpha;

  float bodyA = body * mix(bestAlpha, 1.0, S);
  float cover = max(bodyA, haloA);
  // Scale ink distance so thin concentric rings keep vivid colour inside a crisp thin outline on toon/pixel.
  float inkD = dMin * max(1.0, 0.11 / max(bestW, 0.018));
  vec3 bodyInked = inked(ringCol, inkD);
  vec3 finalRgb = mix(ringCol, bodyInked, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Small bright geometric access hub at the center of the concentric tier stack, with cardinal reticle chevrons.
 * c0: hub bezel ring (primary); c1: bright central jewel core (core); c2: cardinal pointer chevrons (accent).
 */
export const accessCore = defineShape({
  name: 'access-core',
  about:
    'A bright octagonal access-hub core with bezel and four cardinal pointers: c0 bezel, c1 hot core, c2 cardinal pointers.',
  params: {
    /** Hub radius in uv units. */
    radius: 0.42,
    /** Breathing pulse strength (0..2). */
    breath: 1,
    /** Whole turns per period (-2..2, rounded). */
    spin: 1,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
    /** Solid open/close scale (0..1). */
    open: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  float spin = floor(p_spin + 0.5);
  float pulseW = 1.0 + 0.08 * clamp(p_breath, 0.0, 2.0) * (0.5 - 0.5 * cos(TURN * U));
  float R = p_radius * op * pulseW;

  vec2 p = rot2(-(U * spin + p_phase) * TURN) * uv;
  vec2 ap = abs(p);
  // Crisp faceted octagonal hub SDF.
  float oct = max(max(ap.x, ap.y), (ap.x + ap.y) * 0.7071068);
  float dHub = oct - R;

  // Four cardinal triangular reticle pointers outside the core bezel.
  vec2 cp = vec2(max(ap.x, ap.y), min(ap.x, ap.y));
  vec2 tp = cp - vec2(R * 1.48, 0.0);
  float dPtr = max(tp.x - R * 0.24, max(-tp.x - R * 0.28, abs(tp.y) - max(0.0, (R * 0.24 - tp.x) * 0.48)));

  float d = min(dHub, dPtr);
  float body = fill(d);

  // Inner bright jewel (c1 core), faceted bezel (c0 primary), cardinal pointers (c2 accent).
  float isPtr = step(dPtr, dHub + 0.001);
  float innerCore = 1.0 - smoothstep(R * 0.35, mix(R * 0.72, R * 0.55, S), oct);
  vec3 hubRgb = mix(c0, c1, mix(innerCore, step(0.45, innerCore), S));
  vec3 col = mix(hubRgb, c2, isPtr);

  float boxMask = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float haloA = (1.0 - S) * EDGE * 0.72 * halo(max(d, 0.0), 0.26) * boxMask * op;

  float cover = max(body, haloA);
  vec3 bodyInked = inked(col, d * 1.15);
  vec3 finalRgb = mix(c1, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Orbiting diamond access-glyph nodes riding each concentric ring's track in lockstep with breathing and settle-out.
 * c0: diamond glyph fill (accent); c1: hot glint center (core); c2: outer bevel (primary).
 */
export const tierGlyphNodes = defineShape({
  name: 'tier-glyph-nodes',
  about:
    'Orbiting diamond access nodes riding concentric tier tracks: c0 glyph body, c1 bright core, c2 outer rim.',
  params: {
    /** Number of concentric tiers (3..7, rounded). */
    count: 5,
    /** Innermost track radius in uv units. */
    inner: 0.20,
    /** Outermost track radius in uv units. */
    outer: 0.80,
    /** Node diamond radius in uv units. */
    nodeSize: 0.055,
    /** Breathing amplitude matching accessTierRings (0..2). */
    breath: 1,
    /** Whole turns per period (-2..2, rounded). */
    spin: 1,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
    /** Opening progress 0..1. */
    open: 1,
    /** Standing activity 1..0 (1 = active; scaled to 0 by close.p so outermost nodes settle first). */
    settle: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float openP = clamp(p_open, 0.0, 1.0);
  float settleP = 1.0 - clamp(p_settle, 0.0, 1.0);
  if (openP <= 0.05 || settleP >= 0.94) return vec4(0.0);

  float count = clamp(floor(p_count + 0.5), 3.0, 7.0);
  float spin = floor(p_spin + 0.5);
  float ph = fract(p_phase);
  float breathWave = 0.5 - 0.5 * cos(TURN * U);
  float breathAmt = clamp(p_breath, 0.0, 2.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minR = mix(0.004, max(0.018, 0.6 * px), S);

  float dMin = 10.0;
  float bestCore = 0.0;
  float bestVis = 0.0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < count) {
      float tierFrac = fi / max(count - 1.0, 1.0);
      float openLocal = clamp((openP - tierFrac * 0.35) / 0.65, 0.0, 1.0);
      float closeLocal = clamp((settleP - (1.0 - tierFrac) * 0.48) / 0.34, 0.0, 1.0);
      float vis = openLocal * (1.0 - closeLocal);
      float nR = p_nodeSize * (0.95 + 0.15 * sin(fi * 2.1)) * vis;

      if (nR > minR) {
        float baseR = mix(p_inner, p_outer, tierFrac);
        float breatheOffset = (0.045 * breathAmt) * (0.35 + 0.65 * tierFrac) * (breathWave - 0.5);
        float ri = (baseR + breatheOffset) * mix(0.35, 1.0, openLocal);

        float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
        // Two opposite diamond nodes on each tier track.
        float a0 = (U * spin * dir + ph + fi * 0.27) * TURN;
        vec2 cA = ri * vec2(cos(a0), sin(a0));
        vec2 cB = -cA;
        vec2 qA = abs(uv - cA);
        vec2 qB = abs(uv - cB);
        float dA = (qA.x + qA.y) * 0.7071068 - nR;
        float dB = (qB.x + qB.y) * 0.7071068 - nR;
        float dk = min(dA, dB);

        if (dk < dMin) {
          dMin = dk;
          bestCore = clamp(1.0 - (dk + nR) / max(nR * 0.72, 0.01), 0.0, 1.0);
          bestVis = vis;
        }
      }
    }
  }

  if (dMin > 5.0) return vec4(0.0);

  float body = fill(dMin);
  vec3 col = mix(c2, c0, mix(smoothstep(-0.02, 0.01, -dMin), 0.85, S));
  col = mix(col, c1, mix(bestCore * 0.88, step(0.42, bestCore) * 0.92, S));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, length(uv));
  float haloA = (1.0 - S) * EDGE * 0.60 * halo(max(dMin, 0.0), 0.10) * boxMask * bestVis;

  float cover = max(body * mix(bestVis, 1.0, S), haloA);
  vec3 bodyInked = inked(col, dMin * 1.25);
  vec3 finalRgb = mix(c0, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
