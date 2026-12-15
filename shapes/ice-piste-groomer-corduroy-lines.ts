// Custom shapes for ice.piste-groomer-corduroy-lines: a tilted alpine ski-slope snow swath carved into crisp
// sunlit-and-shadowed parallel corduroy ridges behind an advancing comb-shaped tiller drag bar, plus a low-angle
// twin-beam dusk groomer headlamp fan illuminating untouched snow ahead.
// Every shader reads U (0..1) and p_phase (from fx.rand) for seamless unidirectional looping, uses only c0/c1/c2,
// keeps generous quad margins against clipping, and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

const PISTE_GLSL = `
float pisteSwathSdf(vec2 q, float phase) {
  // Slightly tapered alpine ski-run swath with soft drifted snow-bank sides so it feels like a real mountain piste.
  float taper = 1.0 - 0.13 * q.x;
  float bankWave = 0.02 * sin(q.x * 5.0 + phase * 6.2831853) + 0.012 * cos(q.x * 8.5 - phase * 3.1);
  vec2 b = vec2(0.74, 0.44 * taper + bankWave);
  vec2 d = abs(q) - b + vec2(0.055);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.055;
}
float pisteCombPhase(float u, float passes, float phase) {
  return fract(floor(passes + 0.5) * u + phase);
}
float pisteCombX(float ph) {
  // Sweeps unidirectionally from left edge (-0.74) to right edge (+0.74) over exact span 1.48 for seamless wrap.
  return -0.74 + 1.48 * ph;
}
float pisteCombLift(float ph) {
  // Smoothly sets the comb down at entry (ph -> 0) and lifts it off at exit (ph -> 1) so loops never jump.
  return smoothstep(0.0, 0.085, ph) * (1.0 - smoothstep(0.915, 1.0, ph));
}
`;

export const pisteCorduroySwath = defineShape({
  name: 'piste-corduroy-swath',
  about:
    'A broad alpine snow slope carved into parallel sunlit-and-shadowed corduroy ridges behind an advancing comb drag.',
  params: {
    /** Spacing between parallel corduroy ridges (0.5 fine tight ribs .. 1.8 broad furrows). */
    spacing: 1.0,
    /** Relief depth and crispness of the carved ridges (0.3..1.8). */
    depth: 1.0,
    /** Light-to-shadow contrast across each ridge slope (0.25..1.75). */
    shade: 1.0,
    /** Slope tilt angle in radians. */
    tilt: -0.14,
    /** Whole grooming passes per 2 s period; 0 holds comb poised steadily on the slope. */
    passes: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.45,
  },
  glsl: `${PISTE_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_tilt) * uv;
  float dSwath = pisteSwathSdf(q, p_phase);

  float ph = pisteCombPhase(U, p_passes, p_phase);
  float combX = pisteCombX(ph);

  // Cyclic distance behind the comb across the 1.48-wide swath: strictly periodic in ph (zero loop jump).
  // Freshly carved razor corduroy appears immediately behind the comb teeth, then softly drifts back into smooth powder
  // well ahead of the next pass so the comb always visibly converts soft snow into crisp parallel stripes.
  float behind = fract((combX - q.x) / 1.48);
  float freshEdge = smoothstep(0.0, 0.04, behind);
  float driftFade = 1.0 - smoothstep(0.60, 0.93, behind);
  float staticGroomed = 1.0 - smoothstep(combX - 0.05, combX + 0.04, q.x);
  float groomed = p_passes < 0.5 ? staticGroomed : (freshEdge * driftFade);
  float ridgeMix = 0.10 + 0.90 * groomed;

  // Parallel corduroy sawtooth ridges stacked across y at pitch p_spacing.
  float pitch = clamp(0.088 * p_spacing, 0.044, 0.165);
  float ry = (q.y + 0.52) / pitch;
  float fracY = fract(ry);
  // Crisp asymmetric low-angle-sun ridge profile:
  //   0.04..0.38 = sunlit snow slope (c0), 0.30..0.46 = thin grazing crest highlight (c2), 0.48..0.94 = deep furrow shadow (c1).
  float litSide = smoothstep(0.04, 0.34, fracY) * (1.0 - smoothstep(0.36, 0.48, fracY));
  float crestEdge = smoothstep(0.28, 0.40, fracY) * (1.0 - smoothstep(0.41, 0.50, fracY));
  float shadowSide = smoothstep(0.47, 0.58, fracY) * (1.0 - smoothstep(0.90, 0.99, fracY));

  float depthK = clamp(p_depth, 0.3, 1.8);
  float shadeK = clamp(p_shade, 0.25, 1.75);
  float snowTex = vnoise(q * 10.0 + vec2(p_phase * 7.3, 2.1));

  // Subtle fresh snow-berm lip pushed aside along the top and bottom edges of the piste lane.
  float bermLip = smoothstep(-0.08, -0.028, dSwath) * (1.0 - smoothstep(-0.012, 0.008, dSwath));
  float bankShadow = smoothstep(-0.09, 0.0, dSwath) * 0.44;

  float bodyA = fillw(dSwath, 0.20);
  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.36 * halo(max(dSwath, 0.0), 0.11) * edgeGuard;
  float a = max(bodyA, haloA);

  // Three-role alpine corduroy palette:
  // c0 = bright untouched powder & sunlit ridge face, c1 = deep shadowed furrow & banked berm edge, c2 = thin grazing crest light.
  float powderBase = 0.62 + 0.16 * snowTex + 0.10 * q.y;
  float shadowAmt = clamp(shadowSide * (0.48 + 0.42 * shadeK) * (0.55 + 0.45 * depthK) * ridgeMix, 0.0, 0.96);
  float litAmt = clamp(litSide * 0.38 * depthK * ridgeMix + bermLip * 0.22, 0.0, 0.95);
  vec3 col = mix(c1, c0, clamp(powderBase - shadowAmt + litAmt, 0.0, 1.0));

  // Thin luminous edge of low light catching every carved ridge crest in c2 (accent).
  float crestLight = clamp(crestEdge * (0.52 + 0.42 * shadeK) * (0.55 + 0.45 * depthK) * ridgeMix, 0.0, 0.96);
  col = mix(col, c2, crestLight);
  col = mix(col, c1, bankShadow * (1.0 - 0.55 * bermLip));

  vec3 finalRgb = mix(c0, inked(col, dSwath), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const groomerCombBar = defineShape({
  name: 'groomer-comb-bar',
  about:
    'A comb-shaped snow-groomer tiller drag bar with a row of carving teeth aligned to the corduroy ridges and twin tow-hitch struts.',
  params: {
    /** Ridge spacing matching pisteCorduroySwath so every comb tooth rakes a corduroy furrow. */
    spacing: 1.0,
    /** Tooth length & carving depth multiplier (0.3..1.8). */
    depth: 1.0,
    /** Slope tilt angle in radians. */
    tilt: -0.14,
    /** Whole grooming passes per 2 s period; 0 holds steady on the slope. */
    passes: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.45,
    /** Bar thickness scale (animate to 0 on stop for clean flat-theme close). */
    width: 1.0,
  },
  glsl: `${PISTE_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_tilt) * uv;
  float ph = pisteCombPhase(U, p_passes, p_phase);
  float combX = pisteCombX(ph);
  float lift = pisteCombLift(ph);
  float wScale = p_width * lift;

  float taper = 1.0 - 0.13 * combX;
  float barHalfH = 0.44 * taper;

  // Local coordinates relative to the rolling comb drag bar.
  vec2 lp = vec2(q.x - combX, q.y);
  float barW = 0.036 * wScale;
  float dBar = max(abs(lp.x) - barW, abs(lp.y) - barHalfH);

  // Row of distinct carving comb teeth trailing behind (-x) matched 1:1 to corduroy pitch & furrow troughs.
  float pitch = clamp(0.088 * p_spacing, 0.044, 0.165);
  // Align tooth centers directly to the furrow troughs (fracY ~ 0.70 in pisteCorduroySwath).
  float cellY = (fract((q.y + 0.52) / pitch - 0.20) - 0.5) * pitch;
  float toothLen = (0.062 + 0.058 * clamp(p_depth, 0.3, 1.8)) * wScale;
  float toothHalfW = pitch * 0.21;
  float dTooth = max(
    max(max(-(lp.x + barW + toothLen), lp.x + barW * 0.25), -(q.x + 0.77)),
    max(abs(cellY) - toothHalfW, abs(lp.y) - (barHalfH - 0.025))
  );

  // Twin side snow-guard wing caps at top and bottom of the comb bar.
  float dCaps = max(abs(lp.x + 0.018 * wScale) - (barW + 0.042 * wScale), abs(abs(lp.y) - barHalfH) - 0.028 * wScale);

  // Forward A-frame tow-hitch bracket (+x) suggesting the groomer's rear finishing tiller linkage.
  float hx = clamp(lp.x / max(0.115 * wScale, 0.01), 0.0, 1.0);
  float strutY = 0.18 * (1.0 - hx);
  float dStrut = max(max(-lp.x, lp.x - 0.115 * wScale), abs(abs(lp.y) - strutY) - 0.018 * wScale);
  float dHitchPin = length(vec2(lp.x - 0.115 * wScale, lp.y)) - 0.026 * wScale;

  float dComb = min(min(dBar, dTooth), min(dCaps, min(dStrut, dHitchPin)));

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, barW);

  float combA = fillw(dComb, 0.15) * vis;
  float toothMask = fillw(dTooth, 0.14) * vis;
  float barMask = fillw(dBar, 0.14) * vis;
  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.44 * halo(max(dComb, 0.0), 0.085) * vis * edgeGuard;
  float a = max(combA, haloA);

  // Crisp metallic / high-contrast comb read: dark shadow backing (c2), bright bevelled spine (c1), glowing teeth (c0).
  float spineSheen = (1.0 - smoothstep(0.0, max(barW, 0.014), abs(lp.x))) * barMask;
  vec3 col = mix(c2, c0, clamp(0.35 + 0.60 * toothMask, 0.0, 1.0));
  col = mix(col, c1, clamp(spineSheen * 0.85, 0.0, 1.0));
  vec3 finalRgb = mix(c0, inked(col, dComb), clamp(combA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const duskLampCone = defineShape({
  name: 'dusk-lamp-cone',
  about:
    'A low-angle twin-beam alpine groomer headlamp fan illuminating untouched snow ahead of the advancing comb drag.',
  params: {
    /** Slope tilt angle in radians. */
    tilt: -0.14,
    /** Whole grooming passes per 2 s period; 0 holds steady on the slope. */
    passes: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.45,
    /** Beam intensity / reach multiplier (animate to 0 on stop for clean flat-theme close). */
    beam: 1.0,
  },
  glsl: `${PISTE_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_tilt) * uv;
  float dSwath = pisteSwathSdf(q, p_phase);
  float ph = pisteCombPhase(U, p_passes, p_phase);
  float combX = pisteCombX(ph);
  float lift = pisteCombLift(ph);
  float bScale = p_beam * lift;

  // Twin headlamp cones fan forward (+x) from the groomer bar across the untouched snow ahead.
  vec2 lp = vec2(q.x - (combX + 0.03), q.y);
  float coneLen = 0.44 * bScale;
  float coneHalfY = 0.14 + 0.56 * max(lp.x, 0.0);
  float dCone = max(max(-lp.x, lp.x - coneLen), abs(lp.y) - coneHalfY);
  float dClipped = max(dCone, dSwath);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.60 * px, coneLen * 0.18);

  // Twin diverging headlamp wedges clipped inside the snow swath (crisp in flat themes, silky grazing wash in soft themes).
  float flatMask = step(EDGE, 0.2);
  float rayW = (0.022 + 0.075 * clamp(lp.x / max(coneLen, 0.05), 0.0, 1.0)) * bScale;
  float dRayTop = abs(lp.y - (0.15 + lp.x * 0.24)) - rayW;
  float dRayBot = abs(lp.y + (0.15 + lp.x * 0.24)) - rayW;
  float dRays = max(min(dRayTop, dRayBot), dClipped);

  float rayA = fillw(dRays, 0.16) * vis;
  float distFrac = clamp(lp.x / max(coneLen, 0.05), 0.0, 1.0);
  float softFalloff = (1.0 - distFrac) * (1.0 - distFrac * 0.45);
  float softA = EDGE * 0.46 * softFalloff * fillw(dClipped, 0.24) * vis;
  float a = max(rayA * (0.55 + 0.45 * flatMask), softA);

  vec3 col = mix(c2, c0, 0.58);
  col = mix(col, c1, clamp((1.0 - distFrac) * 0.78, 0.0, 1.0));
  return vec4(col, a);
}`,
});
