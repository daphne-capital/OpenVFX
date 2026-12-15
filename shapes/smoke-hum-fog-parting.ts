// Shapes for smoke.hum-fog-parting: a chiseled bare mountain stone ridge spine glowing softly with harmonic
// wind resonance along its crest, plus two billowing banks of mist parted outward along the mountain flanks.
import { defineShape } from '../core/define.ts';

/**
 * Bare mountain stone ridge spine: crisp multi-peak alpine rock ridgeline tapering naturally to left and right
 * shoulders with sunlit windward vs shaded leeward crag faces and a glowing harmonic shiver along its spine.
 * Painted in c2 (secondary) chiseled basalt rock faces, c0 (primary) wind-scoured glowing crest rim,
 * and c1 (core) silver harmonic vibration thread right along the ridge spine.
 */
export const hummingRidgeSpine = defineShape({
  name: 'humming-ridge-spine',
  about:
    'A chiseled multi-peak bare stone ridgeline whose crest shimmers with a harmonic wind-drone glow along its spine.',
  params: {
    /** Seamless loop phase in radians (exact multiple of TAU across loop). */
    phase: 0.0,
    /** Harmonic wave frequency along the ridge spine (1..4). */
    pitch: 2.0,
    /** Wind gust strength brightening the vibrating ridge spine (0.35..1.75). */
    gust: 1.0,
    /** Overall entry/exit scale (0..1.15). */
    scale: 1.0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `float peakTri(float x, float cx, float h, float w) {
  float d = abs(x - cx) / max(w, 0.01);
  // Crisp alpine crag ridge with subtly concave scree slopes tapering cleanly to 0 at w.
  float t = clamp(1.0 - d, 0.0, 1.0);
  return h * t * (0.72 + 0.28 * t);
}

float ridgeProfile(float x) {
  float pMain = peakTri(x, -0.02, 0.46, 0.56);
  float pLeft = peakTri(x, -0.44, 0.30, 0.40);
  float pRight = peakTri(x, 0.43, 0.34, 0.42);
  float ridgeH = max(pMain, max(pLeft, pRight));
  return -0.48 + ridgeH;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float gust = clamp(p_gust, 0.35, 1.75);
  float pitch = clamp(p_pitch, 1.0, 4.0);

  float baseLine = -0.48;
  float crestY = ridgeProfile(p.x);
  // Natural mountain silhouette: tapers to zero height at the flanks (no boxy side cutoffs!).
  float dTop = (p.y - crestY) * 0.80;
  float dBot = baseLine - p.y;
  float dBound = abs(p.x) - 0.85;
  float dRidge = max(max(dTop, dBot), dBound);

  if (dRidge > 0.26) return vec4(0.0);

  // Geological windward/leeward rock-facet shading derived from the actual slope of each peak!
  float slope = (ridgeProfile(p.x + 0.025) - ridgeProfile(p.x - 0.025)) * 20.0;
  float litFace = smoothstep(-0.18, 0.22, slope);
  // Subtle vertical crag rib crease under the central peak.
  float ribLine = 1.0 - smoothstep(0.0, 0.045, abs(p.x + 0.02 - (crestY - p.y) * 0.14));

  // Harmonic shimmer running along the ridge spine at pitch frequency.
  float shiver = 0.5 + 0.5 * sin(p.x * (4.2 + pitch * 2.2) - p_phase);
  float crestProx = 1.0 - smoothstep(0.0, 0.085, abs(p.y - crestY));
  float heightFade = smoothstep(baseLine + 0.03, baseLine + 0.14, crestY);
  float spineGlow = crestProx * heightFade * (0.45 + 0.55 * shiver) * clamp(0.65 + 0.30 * gust, 0.6, 1.25);

  vec3 rockShadow = c2 * 0.42;
  vec3 rockLit = c2 * 0.84;

  if (p_solid > 0.5) {
    float cov = fillw(dRidge, 0.24);
    if (cov < 0.002) return vec4(0.0);
    vec3 rockCol = mix(rockShadow, rockLit, step(0.45, litFace));
    rockCol = mix(rockCol, c2 * 0.62, step(0.65, ribLine) * 0.5);
    // Wind-scoured c0 primary crest rim + silver c1 harmonic spine thread.
    rockCol = mix(rockCol, c0, step(0.30, spineGlow));
    rockCol = mix(rockCol, c1, step(0.72, spineGlow));
    return vec4(inked(rockCol, dRidge), cov);
  }

  float bodyCov = fillw(dRidge, 0.18);
  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));

  // Soft harmonic mist-glint halo lifting just off the stone crest.
  float crestHalo = EDGE * (0.28 + 0.22 * gust) * (0.5 + 0.5 * shiver) * halo(max(dRidge, 0.0), 0.14) * heightFade * quadGuard;
  float alpha = clamp(max(bodyCov * 0.96, crestHalo), 0.0, 1.0);

  float hiAmt = mix(0.82, 0.30, step(0.5, p_onLight));
  vec3 rockCol = mix(rockShadow, rockLit, litFace * 0.9);
  rockCol = mix(rockCol, c0, clamp(spineGlow * 0.90 + ribLine * 0.12, 0.0, 0.92));
  rockCol = mix(rockCol, c1, clamp(pow(spineGlow, 1.55) * hiAmt, 0.0, 0.90));

  vec3 haloCol = mix(c0, c1, 0.35 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(haloCol, rockCol, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * Two billowing parted banks of valley fog pushed outward to the left and right mountain flanks,
 * leaving the central bare crag crest open while the silver harmonic wind ribbons soar across the gap.
 * Painted in c0 (accent) luminous parted fog curls, c1 (core) silver mist crests, c2 (secondary) cool fog underside.
 */
export const partedFogBanks = defineShape({
  name: 'parted-fog-banks',
  about:
    'Twin billowing banks of valley fog parted outward along the left and right flanks of the bare stone ridge.',
  params: {
    /** Seamless loop phase in radians. */
    phase: 0.0,
    /** How wide the fog banks are pushed apart by the wind drone (0.35..1.75). */
    parting: 1.0,
    /** Overall entry/exit scale (0..1.15). */
    scale: 1.0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops. */
    onLight: 0,
  },
  glsl: `float sminFog(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float partAmt = clamp(p_parting, 0.35, 1.75);
  // Wide parted flank corridor framing the bare central mountain peak cleanly with quad margin.
  float gapShift = mix(0.28, 0.45, clamp((partAmt - 0.35) / 1.4, 0.0, 1.0)) + 0.02 * sin(p_phase);

  float sideSign = p.x < 0.0 ? -1.0 : 1.0;
  float ax = abs(p.x);
  float phaseSide = p_phase + sideSign * 0.9;

  // 4 overlapping cloud puffs nested along each lower-to-mid mountain flank curling gracefully outward.
  vec2 cA = vec2(gapShift + 0.04, -0.34 + 0.025 * sin(phaseSide));
  vec2 cB = vec2(gapShift + 0.18, -0.20 + 0.035 * cos(phaseSide + 0.7));
  vec2 cC = vec2(gapShift + 0.26, -0.02 + 0.03 * sin(phaseSide + 1.5));
  vec2 cD = vec2(gapShift + 0.14, 0.10 + 0.025 * cos(phaseSide + 2.1));

  float d = length(vec2(ax, p.y) - cA) - 0.155;
  d = sminFog(d, length(vec2(ax, p.y) - cB) - 0.175, 0.095);
  d = sminFog(d, length(vec2(ax, p.y) - cC) - 0.145, 0.095);
  d = sminFog(d, length(vec2(ax, p.y) - cD) - 0.115, 0.085);

  if (d > 0.30) return vec4(0.0);

  // Inner edge facing the humming central crag catches the brightest silver mist rim.
  float innerRim = (1.0 - smoothstep(0.0, 0.22, ax - gapShift)) * smoothstep(-0.44, 0.14, p.y);
  float topCrest = smoothstep(-0.38, 0.14, p.y);

  if (p_solid > 0.5) {
    float cov = fillw(d, 0.24);
    if (cov < 0.002) return vec4(0.0);
    vec3 col = mix(c2, c0, step(0.26, topCrest + innerRim * 0.45));
    col = mix(col, c1, step(0.76, innerRim * 0.7 + topCrest * 0.45));
    return vec4(inked(col, d), cov);
  }

  float bodyCov = fillw(d, 0.30);
  float quadGuard = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float mistHalo = EDGE * 0.55 * halo(max(d, 0.0), 0.18) * quadGuard;
  float alpha = clamp(max(bodyCov * 0.86, mistHalo), 0.0, 1.0);

  float hiAmt = mix(0.68, 0.22, step(0.5, p_onLight));
  vec3 bankCol = mix(c2, c0, clamp(0.38 + 0.62 * topCrest, 0.0, 1.0));
  bankCol = mix(bankCol, c1, clamp(innerRim * hiAmt, 0.0, 0.85));
  vec3 haloCol = mix(c0, c1, 0.25 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(haloCol, bankCol, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
