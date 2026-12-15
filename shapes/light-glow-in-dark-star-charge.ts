// Shapes for light.glow-in-dark-star-charge: a backing sheet card, an angled cool desk-lamp hood and
// light cone, and a sheet of moulded five-pointed plastic glow stars that soak up light and surge bright
// when the lamp switches off.
import { defineShape } from '../core/define.ts';

/**
 * Rounded rectangular cardboard backing sheet holding the plastic glow stars.
 * c0: backing card body (secondary), c1: lit border & desk light pool (primary), c2: lamp specular wash (core).
 */
export const starBackingSheet = defineShape({
  name: 'glowstar-backing-sheet',
  about:
    'A tilted cardboard backing card that catches a cool desk lamp pool and dims quietly after lamp switch-off: ' +
    'c0 card body, c1 lit rim/pool, c2 lamp highlight.',
  params: {
    /** 1 while desk lamp shines, 0 once switched off. */
    lampOn: 1,
    /** Lamp pool brightness multiplier. */
    lampBright: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier. */
    chunk: 1,
  },
  thin: '',
  glsl: `
float gsSdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Slight perspective tilt of the sticker sheet on the desk.
  vec2 q = rot2(-0.07) * uv;
  float dCard = gsSdBox(q, vec2(0.70, 0.56), 0.09);
  float dTrim = gsSdBox(q, vec2(0.62, 0.48), 0.05);

  float cov = fillw(dCard, 0.18);
  float lamp = clamp(p_lampOn, 0.0, 1.0);
  float bright = clamp(p_lampBright, 0.35, 2.0);

  // Diagonal cool lamp pool falling across the card from top-left while lamp is switched on.
  float pool = 1.0 - smoothstep(0.05, 0.95, length((q - vec2(-0.10, 0.06)) * vec2(0.95, 1.2)));
  float lit = lamp * pool * clamp(0.65 + 0.35 * bright, 0.35, 1.35);

  // Card dims noticeably once the desk lamp switches off so the charged glow stars pop dramatically.
  vec3 darkCard = mix(c0 * 0.42, c0 * 0.48, S);
  vec3 litCard = mix(c0 * 0.85, c1, clamp(0.24 + 0.36 * lit, 0.0, 0.78));
  vec3 rgb = mix(darkCard, litCard, clamp(lit, 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(lit * 0.28 * (1.0 - 0.35 * S), 0.0, 0.50));

  // Crisp inner card margin rule.
  float trimW = 0.014 * p_chunk;
  float trimLine = stroke(dTrim, max(trimW, 0.75 * PIXEL)) * cov;
  rgb = mix(rgb, mix(c1, c2, 0.35 * lamp), trimLine * (0.35 + 0.45 * lamp));

  // Subtle card alpha: slightly dimmer on soft themes once the room goes dark, always solid on flat themes.
  float a = cov * mix(0.65 + 0.32 * lamp, 1.0, S);
  rgb = inked(rgb, dCard * 1.15);
  a *= step(mix(0.0, 0.8 * px, S), 0.55);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Angled desk lamp metal hood at upper-left throwing a crisp conical beam of cool light down onto the star sheet.
 * c0: light beam cone (accent), c1: hot bulb rim & core beam (core), c2: lamp shade hood (secondary).
 */
export const deskLampBeam = defineShape({
  name: 'glowstar-desk-lamp-beam',
  about:
    'An angled desk lamp shade at upper-left casting a conical beam of cool light downward across the star sheet: ' +
    'c0 beam cone, c1 bulb lip & hot core, c2 shade hood.',
  params: {
    /** Beam intensity (1 while lamp shines, snaps to 0 on switch-off). */
    beamOn: 1,
    /** Lamp brightness multiplier. */
    bright: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier. */
    chunk: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float on = clamp(p_beamOn, 0.0, 1.0);
  float br = clamp(p_bright, 0.35, 2.0);

  // Lamp head sits at upper-left (-0.42, +0.44), aimed down-right at -52 degrees.
  vec2 headPos = vec2(-0.40, 0.42);
  vec2 rel = uv - headPos;
  // Local frame: +y along beam axis (down-right), x perpendicular to beam.
  vec2 axis = normalize(vec2(0.56, -0.83));
  vec2 perp = vec2(axis.y, -axis.x);
  float along = dot(rel, axis);
  float across = dot(rel, perp);

  // 1. Conical desk-lamp shade hood (behind along = 0, from along = -0.34 to +0.02).
  float hoodHalfW = mix(0.09, 0.24, clamp((along + 0.32) / 0.34, 0.0, 1.0));
  float dHood = max(abs(across) - hoodHalfW, max(-0.32 - along, along - 0.02));
  // Small stem cap behind the dome.
  float dCap = length(vec2(across, along + 0.34)) - 0.085;
  float dLamp = min(dHood, dCap);
  float lampCov = fillw(dLamp, 0.16);

  // Bright bulb rim along the mouth of the shade (along ≈ 0.02).
  float dMouth = max(abs(along - 0.02) - 0.028, abs(across) - 0.21);
  float mouthCov = fillw(dMouth, 0.16) * on;

  // 2. Downward conical beam of cool light (from along = 0.02 to along = 1.08), kept cleanly inside quad border!
  float beamT = clamp((along - 0.02) / 1.02, 0.0, 1.0);
  float beamW = mix(0.20, 0.56, beamT) * clamp(0.86 + 0.14 * br, 0.78, 1.06);
  float dConeSide = abs(across) - beamW;
  float dConeLen = max(0.02 - along, along - 1.04);
  float dCone = max(dConeSide, dConeLen);

  // Soft volumetric cone on soft themes; crisp cel-shaded rim rays + clean translucent-free shaft bars on flat themes.
  float falloffLen = (1.0 - smoothstep(0.32, 0.98, beamT)) * smoothstep(0.0, 0.06, beamT);
  float falloffSide = 1.0 - smoothstep(0.0, max(beamW, 0.05), abs(across));
  float beamSoft = falloffLen * pow(clamp(falloffSide, 0.0, 1.0), 1.35) * clamp(0.42 + 0.30 * br, 0.28, 0.85);

  // Flat themes: crisp outer cone edge beams + subtle centre ray (no muddy translucent smudge!).
  float rayW = (0.022 + 0.010 * br) * p_chunk * (1.0 - 0.55 * beamT);
  float raySolid = max(rayW, max(0.85 * px, 0.9 * PIXEL));
  float dEdgeRays = max(abs(abs(across) - beamW * 0.88), max(0.04 - along, along - 0.90));
  float dMidRay = max(abs(across), max(0.06 - along, along - 0.80));
  float flatRays = max(
    stroke(dEdgeRays, raySolid),
    stroke(dMidRay, max(raySolid * 0.72, 0.85 * PIXEL))
  ) * step(0.15, on);

  // Quad edge safety margin so soft glow never clips the quad border.
  float quadSafe = 1.0 - smoothstep(0.76, 0.95, max(abs(uv.x), abs(uv.y)));
  float beamCov = mix(beamSoft * quadSafe, flatRays, S) * on;

  // Shade hood colours: deep c2 (secondary) with top-edge highlight and warm bulb bounce.
  float hoodLit = clamp(0.5 - across * 2.2, 0.0, 1.0);
  vec3 hoodCol = mix(c2 * 0.72, mix(c2, c1, 0.42), hoodLit);
  vec3 beamCol = mix(c0, c1, clamp(falloffSide * 0.62 + (1.0 - beamT) * 0.35, 0.0, 1.0));

  // Composite: beam underneath, bulb mouth, lamp shade hood on top.
  vec3 rgb = beamCol;
  float a = beamCov;
  if (mouthCov > 0.01) {
    rgb = mix(rgb, c1, mouthCov);
    a = max(a, mouthCov);
  }
  if (lampCov > 0.01) {
    rgb = mix(rgb, inked(hoodCol, dLamp * 1.15), lampCov);
    a = max(a, lampCov);
  }
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Sheet of 4 to 8 moulded five-pointed plastic glow-in-the-dark stars.
 * During soak (`charge` 0..1) they take on luminous tint; when the lamp switches off (`surge` 0..1)
 * they brighten dramatically into radiant afterglow before slowly settling.
 * c0: plastic star body / charged tint (primary), c1: luminous phosphor rim & glow (accent), c2: hot star core (core).
 */
export const plasticGlowStars = defineShape({
  name: 'glowstar-plastic-stars',
  about:
    'Four to eight bevelled five-pointed plastic stars on a sheet that soak up desk-lamp light and flare into ' +
    'radiant afterglow once the lamp switches off: c0 star body, c1 phosphor glow, c2 bright star core.',
  params: {
    /** Number of stars drawn (4..8). */
    count: 7,
    /** Size multiplier for each plastic star. */
    scale: 1,
    /** Accumulated light charge, 0..1. */
    charge: 0.5,
    /** Post-switch-off afterglow surge intensity, 0..1.8. */
    surge: 0,
    /** End-of-effect clean settle/shrink (1 = full size, 0 = gone). */
    settle: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier. */
    chunk: 1,
  },
  thin: '',
  glsl: `
// Exact analytic 5-pointed star signed distance (outer radius r, inner notch ratio rf ~ 0.46), negative inside.
float gsSdStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.80901699, -0.58778525);
  const vec2 k2 = vec2(-0.80901699, -0.58778525);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float count = clamp(floor(p_count + 0.5), 4.0, 8.0);
  float starSc = clamp(p_scale, 0.5, 1.6);
  float charge = clamp(p_charge, 0.0, 1.0);
  float surge = clamp(p_surge, 0.0, 2.0);
  float settle = clamp(p_settle, 0.0, 1.0);
  float playJit = floor(PLAY * 67.0) * 0.19;

  // Apply same subtle desk tilt as the backing sheet so stars sit squarely on the card.
  vec2 q = rot2(-0.07) * uv;

  // 8 neat sticker-sheet constellation positions spread cleanly across the backing card with zero overlap on pixel art and generous quad margin.
  vec2 posList[8] = vec2[8](
    vec2( 0.00,  0.00),
    vec2(-0.42,  0.24),
    vec2( 0.42,  0.24),
    vec2(-0.40, -0.24),
    vec2( 0.40, -0.24),
    vec2( 0.00,  0.32),
    vec2( 0.02, -0.32),
    vec2(-0.52,  0.00)
  );
  float sizeList[8] = float[8](0.175, 0.145, 0.148, 0.142, 0.138, 0.128, 0.130, 0.120);

  float bestA = 0.0;
  vec3 bestRgb = c0;
  float glowSum = 0.0;
  vec3 glowRgb = c1;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < count - 0.2) {
      float rnd = hash21(vec2(fi + 3.1, playJit + 5.7));
      float ang = (rnd - 0.5) * 0.45;
      // Staggered charge absorption: upper-left stars closest to the desk lamp soak slightly earlier.
      vec2 sp = posList[i];
      float lampNear = clamp(0.65 - sp.x * 0.55 + sp.y * 0.55, 0.0, 1.0);
      float localCharge = clamp(charge * (0.78 + 0.38 * lampNear), 0.0, 1.0);
      float rad = sizeList[i] * starSc * (0.90 + 0.10 * surge * 0.5) * mix(1.0, settle, S);
      float starAlive = step(mix(0.01, 1.3 * px, S), rad) * step(0.01, settle);

      vec2 lp = rot2(ang) * (q - sp);
      float d = gsSdStar5(lp, max(rad, 0.005), 0.50);
      float body = fillw(d, 0.13) * starAlive;

      // Moulded plastic bevel dome: brighter at centre ridge, richer phosphor colour toward tips.
      float dome = clamp(1.0 - length(lp) / max(rad * 0.90, 0.01), 0.0, 1.0);
      // Uncharged matte plastic transitions smoothly into vivid charged phosphor tint, then brightens on lamp switch-off!
      vec3 matteCol = mix(c0 * 0.85, mix(c0, c2, 0.35), 0.35 + 0.55 * dome);
      vec3 chargedCol = mix(c0, c1, clamp(0.36 + 0.52 * localCharge + 0.26 * surge, 0.0, 0.95));
      vec3 starCol = mix(matteCol, chargedCol, clamp(0.28 + 0.72 * localCharge, 0.0, 1.0));
      // Hot bevel centre core brightens dramatically during the post-switch-off surge!
      float coreHot = clamp(dome * (0.28 + 0.38 * localCharge + 0.50 * surge) + 0.15 * surge * S, 0.0, 0.95);
      starCol = mix(starCol, c2, coreHot);
      // Keep ink outlines crisp and slender on toon so each 5-pointed star reads as bright glowing plastic.
      starCol = inked(starCol, d * 2.2);

      // Soft phosphor aura halo blooming around each charged star (strongest during afterglow surge).
      float haloR = rad * (0.50 + 0.52 * localCharge + 0.60 * surge);
      float hCov = (1.0 - S) * EDGE * halo(max(d, 0.0), max(haloR, 0.02)) * (0.24 * localCharge + 0.65 * surge) * settle * starAlive;
      glowSum = max(glowSum, hCov);
      glowRgb = mix(c1, c2, clamp(0.28 + 0.42 * surge, 0.0, 0.88));

      // On non-pixel flat themes (toon), add a tight crisp outer phosphor rim highlight during peak surge (skip on pixel so stars stay cleanly separated).
      float flatSurgeRing = S * step(PIXEL, 0.0001) * step(0.45, surge) * stroke(d - 0.014 * p_chunk, max(0.011 * p_chunk, 0.8 * px)) * starAlive;
      if (flatSurgeRing > bestA && body < 0.5) {
        bestA = flatSurgeRing;
        bestRgb = mix(c1, c2, 0.62);
      }
      if (body > bestA) {
        bestA = body * mix(settle, 1.0, S);
        bestRgb = starCol;
      }
    }
  }

  float quadSafe = 1.0 - smoothstep(0.80, 0.96, max(abs(uv.x), abs(uv.y)));
  float haloA = glowSum * quadSafe;
  float finalA = max(bestA, haloA);
  vec3 finalRgb = mix(glowRgb, bestRgb, clamp(bestA * 1.15, 0.0, 1.0));
  return vec4(finalRgb, clamp(finalA, 0.0, 1.0));
}`,
});
