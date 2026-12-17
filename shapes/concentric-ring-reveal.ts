// Shapes for shadow.concentric-ring-reveal: staggered expanding concentric dark/luminous rings and opening iris core.
// Every colour comes from c0, c1 and c2; darkness shades the ring body while keeping recolours and per-part colours intact.
import { defineShape } from '../core/define.ts';

/**
 * Staggered concentric reveal rings expanding outward over U (0..1).
 * Each ring has a leading reveal edge (c0), a shadowed or glowing body band (c1 shaded by darkness),
 * and an inner trailing rim crest (c2), thinning cleanly to zero before the end so flat themes leave no ghost.
 */
export const concentricRevealRings = defineShape({
  name: 'concentric-reveal-rings',
  about:
    'Staggered expanding concentric reveal rings with shadowed or glowing band bodies, smoky or crystalline edges, and crisp rims.',
  params: {
    /** Number of concentric rings (2..7, rounded). */
    count: 4,
    /** Base band thickness in uv units. */
    width: 0.062,
    /** How dark the ring body interior is (0 luminous snow/glow rings, 1 deep shadowed dark reveal bands). */
    darkness: 0.8,
    /** Stagger spread between consecutive rings (0.35..1.65). */
    stagger: 1.0,
    /** Organic wisp / crystalline edge ripple detail (0 smooth .. 1.8 textured). */
    detail: 0.8,
    /** Angular swirl speed (-1.5..1.5). */
    spin: 0.6,
    /** Constant per-play angle offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent styles. */
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float count = clamp(floor(p_count + 0.5), 2.0, 7.0);
  float darkAmt = clamp(p_darkness, 0.0, 1.0);
  float stag = clamp(p_stagger, 0.35, 1.65);
  float det = clamp(p_detail, 0.0, 1.8);
  float ph = fract(p_phase);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Stagger window: wide enough that all rings read as cleanly separated concentric bands.
  float stagNorm = (stag - 0.35) / 1.30;
  float delaySpan = clamp(0.22 + 0.24 * stagNorm, 0.20, 0.48);
  float ringDur = min(0.58, 0.94 - delaySpan * 0.96);
  float minW = mix(0.004, max(0.020, 0.75 * px), S);
  float boxMask = 1.0 - smoothstep(0.87, 0.99, r);

  // Subtle backlit reveal field in soft themes when dark rings are active so dark bands carve clearly even on dark backdrops.
  vec3 accPremul = vec3(0.0);
  float accA = 0.0;
  if (S < 0.5 && darkAmt > 0.2) {
    float frontT = clamp(U / max(ringDur + delaySpan * 0.45, 0.25), 0.0, 1.0);
    float fieldR = mix(0.14, 0.80, 1.0 - pow(1.0 - frontT, 1.65));
    float fieldEnv = smoothstep(0.0, 0.14, U) * (1.0 - smoothstep(0.46, 0.76, U));
    float fieldMask = smoothstep(fieldR + 0.06, fieldR * 0.30, r) * smoothstep(0.04, 0.20, r);
    float fieldA = 0.15 * darkAmt * EDGE * fieldEnv * fieldMask * boxMask;
    vec3 fieldCol = mix(c0, c2, 0.5);
    accPremul += fieldCol * fieldA;
    accA = fieldA;
  }

  // Composite concentric rings cleanly from outermost (i = 0) to innermost (i = count - 1) with no Voronoi switching seams.
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < count) {
      float tier = fi / max(count - 1.0, 1.0);
      float tStart = tier * delaySpan;
      float lt = (U - tStart) / max(ringDur, 0.05);

      if (lt > 0.002 && lt < 0.975) {
        // Distinct target radii + clean ease-out keep adjacent concentric rings evenly spaced and never merged.
        float expand = 1.0 - pow(1.0 - lt, 1.65);
        float rStart = 0.06 + 0.02 * tier;
        float rEnd = mix(0.84, 0.64, tier * 0.52);
        float rBase = mix(rStart, rEnd, expand);

        // Fast swell in, steady band, then crisp thin-out to zero well before lt = 0.95 so no hairline or ghost lingers.
        float wIn = smoothstep(0.0, 0.13, lt);
        float wOut = pow(1.0 - smoothstep(0.54, 0.93, lt), 1.5);
        float tierScale = mix(1.06, 0.88, tier);
        float bandScale = mix(0.76, 1.18, darkAmt);
        float wRing = p_width * tierScale * bandScale * wIn * wOut;

        if (wRing > minW) {
          float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
          float rotA = ang - (U * p_spin * dir * 0.55 + ph + fi * 0.27) * TURN;
          vec2 trig = vec2(cos(rotA), sin(rotA));

          // Seamless periodic noise along circumference; clamped gently so band width never tears open mid-circle.
          float n1 = vnoise(trig * (2.4 + 0.35 * fi) + vec2(fi * 1.73, U * 1.2 + ph * 5.0));
          float n2 = vnoise(trig * 5.2 - vec2(U * 1.6, fi * 2.11));
          float harm = sin(rotA * (5.0 + floor(mod(fi * 2.0, 3.0))) + U * 3.0 * dir);

          float radWarp = det * (0.011 * harm + 0.018 * (n1 - 0.5)) * (0.45 + 0.55 * expand);
          float wLocal = wRing * (1.0 + det * 0.16 * (n2 - 0.5));
          float ri = rBase + radWarp;

          float signedR = r - ri;
          float dk = abs(signedR) - wLocal * 0.5;

          // Use fillw scaled to the ring's own band width so narrow rings stay crisp and readable in soft themes too.
          float body = fillw(dk, clamp(wLocal * mix(1.6, 1.15, darkAmt), 0.035, 0.32));
          float fadeOut = 1.0 - smoothstep(0.70, 0.94, lt);
          float ringVis = wIn * mix(fadeOut, 1.0, S);

          // Cross-section profile across the band (-1 inner trailing edge .. 0 dark/glowing core .. +1 outer leading lip).
          float sOff = clamp(signedR / max(wLocal * 0.5, 0.004), -1.0, 1.0);
          float tex = clamp(0.55 * n1 + 0.45 * n2, 0.0, 1.0);

          float outerLipStart = mix(0.38, 0.56, darkAmt);
          float innerRimEnd = mix(-0.36, -0.46, darkAmt);

          float leadMask = mix(
            smoothstep(outerLipStart - 0.14, outerLipStart + 0.16, sOff),
            step(outerLipStart, sOff),
            S
          );
          float trailMask = mix(
            1.0 - smoothstep(innerRimEnd - 0.16, innerRimEnd + 0.14, sOff),
            step(sOff, innerRimEnd),
            S
          );

          // Deep shadowed band interior at high darkness (tinting c1 cleanly so recolours always hold in every theme);
          // crisp radiant luminous snow body at darkness = 0.
          float centerGroove = 1.0 - clamp(abs(sOff) * 1.18, 0.0, 1.0);
          float coreMin = mix(0.10, 0.24, S);
          float shoulderMax = mix(0.38, 0.50, S);
          float darkShade = mix(shoulderMax, coreMin, centerGroove) * (0.84 + 0.32 * tex);
          vec3 darkBand = c1 * darkShade;

          float snowCenter = 0.78 + 0.22 * centerGroove;
          vec3 brightBand = mix(c1, c0, 0.54 * snowCenter + 0.20 * tex);
          vec3 bandCol = mix(brightBand, darkBand, darkAmt);

          // Crystalline/smoky crest highlights (c2) and sharp reveal rims (c0 outer, c2 inner).
          float crystalGlint = det * 0.42 * smoothstep(0.52, 0.88, tex) * (1.0 - darkAmt * 0.72);
          bandCol = mix(bandCol, c2, clamp(trailMask * 0.96 + crystalGlint, 0.0, 1.0));
          bandCol = mix(bandCol, c0, clamp(leadMask * 0.96, 0.0, 1.0));

          // Soft outer halo: radiant frosty glow for snow rings (darkness=0), tight contrast edge glow for dark rings.
          float haloStrength = mix(0.74, 0.18, darkAmt);
          float haloW = wLocal * mix(2.1, 0.95, darkAmt) + mix(0.032, 0.014, darkAmt);
          float haloA = (1.0 - S) * EDGE * haloStrength * halo(max(dk, 0.0), haloW) * boxMask * ringVis;

          float bodyA = body * ringVis;
          float layerA = max(bodyA, haloA);

          if (layerA > 0.001) {
            // Keep ink outline to a crisp thin edge (~10% of band width per side) so toon rings never bury their rim colours.
            float inkD = dk * max(1.0, 0.36 / max(wLocal, 0.02));
            vec3 bodyInked = inked(bandCol, inkD);
            vec3 haloCol = mix(c1, c0, smoothstep(-0.3, 0.4, sOff));
            haloCol = mix(haloCol, c2, 0.28 * (1.0 - darkAmt));
            vec3 layerRgb = mix(haloCol, bodyInked, clamp(bodyA / max(layerA, 1e-4), 0.0, 1.0));
            // Standard source-over composite so newer inner rings layer cleanly over outer halos.
            accPremul = layerRgb * layerA + accPremul * (1.0 - layerA);
            accA = layerA + accA * (1.0 - layerA);
          }
        }
      }
    }
  }

  if (accA <= 0.001) return vec4(0.0);
  vec3 finalRgb = accPremul / max(accA, 1e-4);
  return vec4(finalRgb, clamp(accA, 0.0, 1.0));
}`,
});

/**
 * Central unveiling iris core that parts open as the first concentric ring launches.
 * At high darkness it parts an ink-dark eclipsed disc with a hot reveal rim; at darkness=0 it blooms as a crisp frost ring.
 * c0: hot unveiling centre rim (core); c1: leading reveal ring (primary); c2: shadowed iris body (secondary).
 */
export const revealIris = defineShape({
  name: 'reveal-iris',
  about:
    'An opening eclipse iris core that parts from centre outward as concentric reveal rings launch: c0 core rim, c1 primary lip, c2 shaded body.',
  params: {
    /** Outer radius in uv units. */
    radius: 0.78,
    /** Inner clearing hole radius in uv units (negative draws a solid filled disc). */
    hole: -0.1,
    /** Darkness of the iris veil body (0 luminous .. 1 deep shadowed). */
    darkness: 0.8,
    /** Edge ripple/crystal detail (0..1.8). */
    detail: 0.8,
    /** Constant per-play phase 0..1. */
    phase: 0,
    /** 1 for flat styles, 0 for soft styles. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float darkAmt = clamp(p_darkness, 0.0, 1.0);
  float det = clamp(p_detail, 0.0, 1.8);
  float ph = fract(p_phase);

  float thick = p_radius - max(p_hole, 0.0);
  float minThick = mix(0.005, max(0.022, 0.70 * PIXEL), S);
  if (p_radius <= minThick || thick <= minThick) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  vec2 trig = vec2(cos(ang + ph * TURN), sin(ang + ph * TURN));
  float n = vnoise(trig * 3.2 + vec2(ph * 6.0, U * 1.8));
  float warp = det * (0.008 * sin(ang * 5.0 + ph * TURN) + 0.015 * (n - 0.5));

  float rOut = p_radius + warp;
  float rIn = p_hole + warp * 0.7;
  float d = max(r - rOut, rIn - r);

  float body = fill(d);
  if (body <= 0.001 && S > 0.5) return vec4(0.0);

  float span = max(rOut - max(rIn, 0.0), 0.05);
  float frac = clamp((r - max(rIn, 0.0)) / span, 0.0, 1.0);

  float bodyShade = mix(0.88, mix(0.18, 0.30, S) + 0.18 * n, darkAmt);
  vec3 midCol = mix(c1, c2 * bodyShade, mix(smoothstep(0.18, 0.72, frac), step(0.40, frac), S));
  vec3 rimCol = mix(c0, midCol, mix(smoothstep(0.0, 0.28, frac), step(0.24, frac), S));
  vec3 outerLip = mix(rimCol, c1, mix(smoothstep(0.76, 0.98, frac), step(0.82, frac), S));

  float boxMask = 1.0 - smoothstep(0.87, 0.99, r);
  float haloA = (1.0 - S) * EDGE * mix(0.55, 0.34, darkAmt) * halo(max(d, 0.0), 0.11) * boxMask;
  float cover = max(body, haloA);

  float inkD = d * max(1.0, 0.34 / max(thick, 0.025));
  vec3 finalRgb = mix(c1, inked(outerLip, inkD), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
