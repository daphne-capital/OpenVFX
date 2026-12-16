// Layered feathered wing pair for holy.wings: two symmetrical wings sweeping outward and upward from the shoulders,
// composed of curved, tapered feather strokes that unfold, beat smoothly with shoulder-to-tip flex, and fold shut.
import { defineShape } from '../core/define.ts';

export const holyWings = defineShape({
  name: 'holy-wings',
  about:
    'A symmetrical pair of layered, feathered wings sweeping out from the shoulders. Brightest at the roots (c1), ' +
    'shading across the plumes (c0) to the tips (c2). Draw once with tier 0 for the sweeping primaries and once with ' +
    'tier 1 for the bright inner coverts.',
  params: {
    /** 0 = folded tightly behind the shoulders, 1 = fully unfolded majestic wingspan. */
    open: 1,
    /** Whole wingbeats per layer period, read from U. Keep integer for seamless loops; 0 holds poised. */
    beats: 1,
    /** Vertical sweep strength of each wingbeat. */
    beatAmp: 0.28,
    /** Number of feather strokes per wing, 4..8. Rounded to a whole number. */
    feathers: 7,
    /** How steeply the wing crests arch skyward: 0.4 wide and level, 1.6 soaring high. */
    arch: 1,
    /** 0 = outer sweeping primary feathers, 1 = shorter brighter inner covert plumes over the roots. */
    tier: 0,
    /** Brightness of the soft outer halo in glowing themes. */
    bloom: 1,
  },
  glsl: `
float sminWing(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.0001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  // Mirror across x into isotropic coordinates: right wing spans x in 0..ASPECT, y in -1..1.
  vec2 p = vec2(abs(uv.x) * ASPECT, uv.y);
  float count = clamp(floor(p_feathers + 0.5), 4.0, 8.0);
  float isCovert = step(0.5, p_tier);
  float beats = floor(p_beats + 0.5);
  float beatAngle = 6.2831853 * beats * U;
  float arch = p_arch;
  float openAmt = clamp(p_open, 0.0, 1.0);

  float d = 10.0;
  float bestS = 0.0;
  float bestQuill = 0.0;
  float bestF = 0.0;

  // Build layered, curved feather blades fanning from a soaring arched wing bone.
  // Fixed 8-step loop with no break/continue so GPU screen derivatives stay smooth everywhere.
  for (int i = 0; i < 8; i += 1) {
    float fi = float(i);
    float on = step(fi, count - 0.5);
    float f = fi / max(1.0, count - 1.0);

    // Outer primaries unfurl right after inner feathers for a sweeping, majestic fan motion.
    float o = clamp(openAmt * 1.24 - f * 0.24, 0.0, 1.0);
    o = o * o * (3.0 - 2.0 * o);

    // Shoulder-to-tip phase lag so outer tips flex gracefully behind the shoulder beat.
    float lag = f * 0.62;
    float flap = sin(beatAngle - lag) * p_beatAmp * (0.16 + 0.84 * f) * o;

    // Wing arch anchor A: rises smoothly from the shoulder root to a high regal crest, then rounds outward.
    float axFold = 0.14 + 0.05 * f;
    float ayFold = -0.16 + 0.30 * f;
    float axOpen = mix(0.16, 0.62, pow(f, 0.84)) * mix(1.0, 0.80, isCovert);
    float crestCurve = 0.42 * sin(f * 2.08) + 0.16 * f;
    float ayOpen = -0.05 + crestCurve * arch * mix(1.0, 0.90, isCovert);
    vec2 A = vec2(mix(axFold, axOpen, o), mix(ayFold, ayOpen, o) + flap * 0.34);

    // Feather length: full lower secondaries, sweeping long outer primaries; shorter bright coverts.
    float lenBase = mix(0.36, 0.82, pow(f, 0.68));
    float lenCovert = mix(0.24, 0.50, pow(f, 0.72));
    float len = mix(lenBase, lenCovert, isCovert) * (0.22 + 0.78 * o);

    // Feather sweep angle: tucked down when folded -> fanning seamlessly from lower secondaries to soaring upper tips.
    float angFold = -1.38 + 0.22 * f;
    float angOpen = mix(-0.84, 0.20 * arch + 0.08, pow(f, 0.72)) + flap * 0.64 - isCovert * 0.10;
    float ang = mix(angFold, angOpen, o);

    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 perp = vec2(-dir.y, dir.x);
    vec2 rel = p - A;
    float s = dot(rel, dir) / max(len, 0.001);
    float sc = clamp(s, 0.0, 1.0);

    // Graceful S-arch along each feather blade (arched up near root, gently sweeping outward at tip).
    float bend = (0.085 + 0.04 * f) * o * (1.0 - 0.38 * flap);
    float lat = dot(rel, perp) - bend * sin(sc * 3.1415926) * len;

    // Plump sculpted feather profile: full enough to carry rich colour inside cartoon ink outlines, tapering to crisp tips.
    float wScale = mix(0.082, 0.112, f) * mix(1.0, 0.86, isCovert) * (0.52 + 0.48 * o);
    float profile = sin(pow(sc, 0.54) * 2.86 + 0.24);
    float w = max(wScale * profile, PIXEL * 0.7);

    float dx = (s - sc) * len;
    float df = length(vec2(dx, lat)) - w;
    float quill = exp(-abs(lat) / max(0.014, w * 0.36)) * (1.0 - sc * 0.78);

    // Track nearest feather for quill highlight and root-to-tip shading.
    float closer = on * step(df, d);
    bestS = mix(bestS, sc, closer);
    bestQuill = mix(bestQuill, quill, closer);
    bestF = mix(bestF, f, closer);

    // Smooth blend along the wing spine, crisp feather-tip separation along the trailing edge.
    float mergeK = (1.0 - smoothstep(0.18, 0.56, sc)) * 0.068;
    float merged = sminWing(d, df, mergeK);
    d = mix(d, merged, on);
  }

  // Luminous shoulder bridge joining the feather bases cleanly along the upper arch.
  vec2 rootPt = vec2(0.18 + 0.16 * openAmt, -0.02 + 0.14 * arch * openAmt);
  float dRoot = length((p - rootPt) * vec2(0.92, 0.76)) - (0.085 + 0.075 * openAmt) * mix(1.0, 0.88, isCovert);
  d = sminWing(d, dRoot, 0.065);

  // Fade halo cleanly before the quad border so the quad edge never clips the glow.
  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));

  float body = fillw(d, 0.14);
  float glowA = EDGE * p_bloom * 0.42 * halo(max(d, 0.0), 0.11) * edgeFade;
  float alpha = max(body, glowA) * edgeFade;

  // Brightest at the shoulder roots and quills (c1), warm radiant main colour across inner plumes (c0), sweeping secondary shade across outer primaries (c2).
  float rootDist = length((p - vec2(0.16, 0.04)) * vec2(1.05, 1.15));
  float rootBright = exp(-rootDist * 4.2) * (0.62 + 0.38 * isCovert) * (0.35 + 0.65 * openAmt);
  float tipMix = mix(
    smoothstep(0.24, 0.80, bestS) * (0.72 + 0.24 * bestF),
    smoothstep(0.45, 0.96, bestS) * (0.28 + 0.20 * bestF),
    isCovert
  );
  vec3 plumeCol = mix(c0, c2, tipMix);
  float hotMix = clamp(rootBright * 0.58 + bestQuill * (0.22 + 0.16 * isCovert) + isCovert * 0.06, 0.0, 0.72);
  vec3 col = mix(plumeCol, c1, hotMix);

  // Apply crisp ink outlines on flat themes, keeping outer halos soft on glowing themes.
  vec3 inkedCol = inked(col, d);
  vec3 finalCol = mix(col, inkedCol, clamp(body / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(finalCol, alpha);
}`,
});
