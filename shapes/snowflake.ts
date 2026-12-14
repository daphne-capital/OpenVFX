// Six-armed crystalline snowflake shape with sequential arm-tip glints and a seamless six-arm spin-apart break on stop.
import { defineShape } from '../core/define.ts';

/**
 * A six-armed snowflake turning smoothly by `turns` whole revolutions per period, split into two composable passes via
 * `layer`: `0` draws the hex hub, main crystal arms and V-branches (`c0`/`c2`), and `1` draws the six diamond tips,
 * inner crystal facet ring and sequential arm-tip star glints (`c0`/`c1`), so games can colour or toggle them apart.
 * Driving `split` above 0.005 (via `close.p.split` on stop) breaks all six arms outward and spins them cleanly away.
 */
export const snowflake = defineShape({
  name: 'snowflake',
  about: 'A six-armed crystalline snowflake with separate arm body (layer 0) and diamond tips/glints (layer 1) that split and spin away on stop.',
  params: {
    /** Outer arm reach as a share of the quad half-size. */
    radius: 0.72,
    /** Whole turns the snowflake makes per layer period (read from U for seamless loops). */
    turns: 1,
    /** Constant per-play starting rotation, in turns. */
    phase: 0,
    /** Relative thickness of the arms and V-branches (0.55..1.8). */
    thickness: 1,
    /** Relative length of the V-shaped side crystal barbs (0.35..1.6). */
    branches: 1,
    /** Strength of the sequential star glints flashing at each arm tip (0..2). */
    glint: 1,
    /** Whole cycles the tip glint completes round the six arms per period. */
    glintCycles: 1,
    /** Which pass to draw: 0 is the arms and hub, 1 is the diamond tips, inner facet ring and sequential tip glints. */
    layer: 0,
    /**
     * Break-apart progress (0..1). Keep a tiny standing sentinel (0.001, ignored below 0.005) so `close.p.split` can
     * crack the flake cleanly into six outward-spinning arms when stopped.
     */
    split: 0.001,
    /** Soft glow strength on glowing themes (0..1). */
    bloom: 1,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec2 spinVec(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float split = p_split > 0.005 ? clamp(p_split, 0.0, 1.0) : 0.0;

  // Rotate whole snowflake smoothly over the period (whole turns guarantee a seamless loop).
  float rot = 6.2831853 * (p_turns * U + p_phase);
  vec2 p = spinVec(uv, -rot);

  // Fold all six 60-degree sectors onto the +x axis while recording which arm (0..5) we are in.
  float sector = 1.04719755; // TAU / 6
  float ang = atan(p.y, p.x);
  float idx = mod(floor(ang / sector + 0.5) + 6.0, 6.0);
  float midAng = idx * sector;
  vec2 q = spinVec(p, -midAng);

  // Shrink arms cleanly to nothing before the release ends, and counter-scale the quad expansion during split.
  float quadGrow = 1.0 + 0.55 * split;
  float shrink = 1.0 - smoothstep(0.38, 0.96, split);
  float armScale = shrink / quadGrow;
  float r = max(p_radius, 0.1) * armScale;
  float visible = step(0.05, shrink);

  // On stop, each arm detaches from the hub, moves radially outward and spins on its own midpoint.
  float pivot = r * 0.5;
  float sep = split * 0.44;
  vec2 armP = q - vec2(pivot + sep, 0.0);
  float spinAng = split * split * 3.8;
  armP = spinVec(armP, -spinAng) + vec2(pivot, 0.0);
  vec2 aq = vec2(armP.x, abs(armP.y));

  float w = max(r * 0.068 * p_thickness, PIXEL * 0.58);
  float edgeFade = (1.0 - smoothstep(0.88, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.88, 1.0, abs(uv.y)));

  // ---- Pass 1: six jewel diamond tips, inner hex facet ring, and sequential tip star glints (c0 accent, c1 core).
  if (p_layer > 0.5) {
    vec2 tipP = aq - vec2(r * 0.94, 0.0);
    float tipR = max(w * 2.05, PIXEL * 0.95);
    float dTip = (abs(tipP.x) + abs(tipP.y) * 1.18) * 0.72 - tipR;

    // Crisp hex crystal ring hugging the outer hub (fades as the arms separate).
    float hubKeep = 1.0 - smoothstep(0.0, 0.14, split);
    vec2 hp = abs(q);
    float hexD = max(hp.x, hp.x * 0.5 + hp.y * 0.8660254);
    float dRing = abs(hexD - r * 0.27) - max(w * 0.58, PIXEL * 0.52);
    float dMarks = hubKeep > 0.02 ? min(dTip, dRing) : dTip;
    float markCover = (PIXEL > 0.0 ? step(dMarks, 0.0) : fillw(dMarks, max(tipR * 2.2, 0.08))) * visible;

    // Sequential star glint stepping around the six arm tips (0..5) once per glintCycle.
    float gPhase = fract(U * p_glintCycles - idx / 6.0);
    float gPulse = exp(-pow(min(gPhase, 1.0 - gPhase) * 7.0, 2.0));
    float glintAmp = clamp(p_glint, 0.0, 2.0) * gPulse * (1.0 - smoothstep(0.0, 0.22, split)) * visible;

    vec2 gRel = armP - vec2(r * 0.94, 0.0);
    float gLen = max(r * (0.28 + 0.16 * clamp(p_glint, 0.0, 2.0)) * gPulse, px * 1.6);
    float gW = max(gLen * 0.22, PIXEL * 0.65);
    float dStar = min(
      max(abs(gRel.x) - gLen, abs(gRel.y) - gW * max(0.25, 1.0 - abs(gRel.x) / max(gLen, 1e-4))),
      max(abs(gRel.y) - gLen, abs(gRel.x) - gW * max(0.25, 1.0 - abs(gRel.y) / max(gLen, 1e-4)))
    );
    float starMask = step(0.16, glintAmp);
    float starCover = (PIXEL > 0.0 ? step(dStar, 0.0) : fillw(dStar, gLen * 1.4)) * starMask;

    float tipGlow = EDGE * 0.68 * p_bloom * halo(max(dMarks, 0.0), 0.13) * edgeFade * visible;
    float glintGlow = EDGE * 0.9 * p_bloom * glintAmp * halo(length(gRel), max(gLen * 1.7, 0.14)) * edgeFade;
    float solidCover = max(markCover, starCover);
    float cover = max(solidCover, max(tipGlow, glintGlow));

    float inkD = dMarks * max(1.0, 0.09 / max(w, 1e-4));
    vec3 jewel = inked(mix(c0, c1, clamp(0.22 + glintAmp * 0.45, 0.0, 0.72)), inkD);
    vec3 starRgb = mix(c0, c1, 0.55);
    vec3 solidRgb = mix(jewel, starRgb, clamp(starCover, 0.0, 1.0));
    vec3 glowRgb = mix(c0, c1, clamp(glintAmp * 0.4, 0.0, 0.6));
    vec3 outRgb = mix(glowRgb, solidRgb, clamp(solidCover / max(cover, 1e-4), 0.0, 1.0));
    return vec4(outRgb, cover);
  }

  // ---- Pass 0: six crystalline arms, V-shaped side barbs and central hex hub (c0 primary, c2 secondary, c1 core).
  float dSpine = segDist(aq, vec2(r * 0.12, 0.0), vec2(r * 0.92, 0.0)) - w;
  float bLen = r * 0.25 * p_branches;
  vec2 b1a = vec2(r * 0.44, 0.0);
  vec2 b1b = b1a + vec2(0.55, 0.835) * bLen;
  vec2 b2a = vec2(r * 0.71, 0.0);
  vec2 b2b = b2a + vec2(0.55, 0.835) * (bLen * 0.72);
  float wBranch = max(w * 0.78, PIXEL * 0.52);
  float dB1 = segDist(aq, b1a, b1b) - wBranch;
  float dB2 = segDist(aq, b2a, b2b) - wBranch;
  float dArm = min(dSpine, min(dB1, dB2));

  float hubKeep = 1.0 - smoothstep(0.0, 0.14, split);
  vec2 hp = abs(q);
  float hubR = r * 0.22 * hubKeep;
  float dHub = max(hp.x, hp.x * 0.5 + hp.y * 0.8660254) - hubR;
  float dFlake = hubKeep > 0.02 ? min(dArm, dHub) : dArm;

  float bodyCover = (PIXEL > 0.0 ? step(dFlake, 0.0) : fillw(dFlake, max(w * 3.0, 0.08))) * visible;
  float glowA = EDGE * 0.62 * p_bloom * halo(max(dFlake, 0.0), 0.16) * edgeFade * visible;
  float cover = max(bodyCover, glowA);

  float inkD = dFlake * max(1.0, 0.085 / max(w, 1e-4));
  // Rich secondary-to-primary crystal gradient from central hub outward along the arms and branches.
  float radial = smoothstep(0.18, 0.78, clamp(armP.x / max(r, 1e-4), 0.0, 1.0));
  vec3 crystal = mix(c2, c0, radial);
  float ridge = clamp(1.0 - max(0.0, dFlake + w) / max(w * 1.15, 1e-4), 0.0, 1.0);
  crystal = mix(crystal, c1, ridge * (0.2 + 0.16 * EDGE));
  vec3 inkedRgb = inked(crystal, inkD);
  vec3 glowRgb = mix(c2, c0, 0.45);
  vec3 outRgb = mix(glowRgb, inkedRgb, clamp(bodyCover / max(cover, 1e-4), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
