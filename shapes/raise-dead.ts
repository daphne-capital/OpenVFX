// Shapes for summon.raise-dead: the spreading necrotic floor pool and the clawing skeletal hand-spikes.
import { defineShape } from '../core/define.ts';

/**
 * A dark, sickly summoning pool spreading across the floor (ground space).
 * Features a ragged eerie rim, glowing necrotic cracks/veins, a deep dark pit centre and an arrival flare.
 * c0: sickly rim & vein light (bad), c1: swirling eerie body (secondary), c2: deep pit centre (dark).
 */
export const necroticPool = defineShape({
  name: 'necrotic-pool',
  about: 'A dark, sickly floor pool with glowing veins and a ragged rim that spreads, flares and shrinks shut.',
  params: {
    /** Outer radius as a fraction of the quad half-size, 0..0.85. */
    radius: 0.78,
    /** Arrival flare boost 0..1 at 1.1 s. */
    flare: 0,
    /** Swirling motion scale (0 in reduced motion). */
    swirl: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rad = clamp(p_radius, 0.0, 0.86);
  if (rad <= 0.015) return vec4(0.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float turn = U * 4.0 * p_swirl;
  float edgeWobble = (0.05 * sin(ang * 5.0 - turn + PLAY * 6.2831853)
    + 0.03 * cos(ang * 9.0 + turn * 1.3 + PLAY * 12.56637)) * rad;
  float effR = rad + edgeWobble;
  float d = r - effR;
  float rn = clamp(r / max(effR, 0.05), 0.0, 1.5);

  // Swirling necrotic veins and creeping ground cracks inside the dark pit.
  float spiral = ang * 4.0 + log(max(rn, 0.06)) * 3.0 - turn * 1.4 + PLAY * 6.2831853;
  float veinA = pow(max(0.0, 0.5 + 0.5 * cos(spiral)), 5.0);
  float veinB = 0.5 + 0.5 * sin(rn * 11.0 - U * 5.5 * p_swirl + ang * 2.0);
  float rimBand = smoothstep(0.68, 0.98, rn) * (1.0 - smoothstep(0.98, 1.06, rn));
  float pit = 1.0 - smoothstep(0.04, 0.68, rn);

  if (EDGE > 0.2) {
    float mask = fillw(d, 0.42);
    float outerHalo = EDGE * 0.58 * halo(max(d, 0.0), 0.16 + 0.06 * p_flare);
    vec3 body = mix(c1, c2, pit * 0.88);
    float glowAmt = clamp(rimBand * 0.9 + veinA * (0.55 + 0.35 * veinB) * (1.0 - pit * 0.45) + p_flare * 0.62, 0.0, 1.0);
    vec3 col = mix(body, c0, glowAmt);
    float a = max(mask * (0.86 + 0.12 * rimBand), outerHalo * (0.65 + 0.35 * p_flare));
    return vec4(col, clamp(a, 0.0, 0.96));
  }

  float mask = fillw(d, 0.3);
  float rimStep = step(0.75, rn);
  float veinStep = step(0.64 - 0.2 * p_flare, veinA * (0.65 + 0.35 * veinB)) * (1.0 - pit * 0.65);
  vec3 col = mix(c1, c2, step(0.36, pit) * 0.82);
  col = mix(col, c0, clamp(max(rimStep * 0.92, veinStep * 0.88) + p_flare * 0.45, 0.0, 1.0));
  return vec4(inked(col, d), mask);
}`,
});

/**
 * Thin, bony, hand-like spikes reaching up out of the summoning pool and clawing at the air.
 * Draws up to 5 asymmetric gnarled skeletal hands (wrist + flared knuckle palm + 4 uneven curved talons).
 * c0: pale bony tips & fingers (core), c1: spectral aura & knuckle glow (accent), c2: shadowed lower bone (bad).
 */
export const skeletalClaws = defineShape({
  name: 'skeletal-claws',
  about: 'Thin bony hand-like spikes reaching upward from a summoning pool and flexing gnarled clawed fingers.',
  params: {
    /** Number of hand-like claw clusters, 1..5. */
    count: 3,
    /** Horizontal room around the hands, matched by the quad. */
    pad: 1,
    /** Fraction of the full palm spread that fits inside the pool. */
    anchor: 1,
    /** Vertical reach progress, 0..1 (0 hidden in ground, 1 fully raised). */
    reach: 1,
    /** Claw flex/grasping motion phase, 0..1. */
    flex: 0.5,
  },
  glsl: `
float sdTaper(vec2 p, vec2 a, vec2 b, float r0, float r1) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r0, r1, h);
}

vec4 shape(vec2 uv) {
  uv.x *= p_pad;
  float reach = clamp(p_reach, 0.0, 1.0);
  if (reach <= 0.02) return vec4(0.0);
  float n = clamp(floor(p_count + 0.5), 1.0, 5.0);
  float minD = 9.0;
  float bestH = 0.0;
  float baseY = -0.76;
  float hard = 1.0 - smoothstep(0.15, 0.4, EDGE);
  float flatBoost = 1.16 + 0.52 * hard;
  float fan = mix(1.0, 1.23, hard) * (n > 3.0 ? 0.8 : 1.0);

  // Fixed 5-slot loop (zero break/continue) masked cleanly by step(fi, n - 0.5).
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi, n - 0.5);
    float frac = n > 1.0 ? (fi / max(1.0, n - 1.0)) * 2.0 - 1.0 : 0.0;
    float seed = hash21(vec2(fi + 2.1, floor(PLAY * 83.0) + 4.3));
    float bx = frac * (n > 3.0 ? 0.68 : 0.47) + (seed - 0.5) * (n > 3.0 ? 0.05 : 0.1);
    // Fit each fan to the space between adjacent palms, keeping its wrist planted.
    float squeeze = 1.0 + 0.24 * max(0.0, n - 3.0);
    float root = bx * p_anchor;
    float centre = mix(root, bx, smoothstep(0.0, 0.85, reach));
    vec2 fingerUv = vec2(bx + (uv.x - centre) * squeeze, uv.y);
    // Asymmetric heights so outer hands crouch lower and centre hand reaches higher, well inside quad borders.
    float hFactor = (0.56 + 0.36 * (1.0 - abs(frac) * 0.65) + (seed - 0.5) * 0.14);
    // Stagger the inner pair lower when five palms would otherwise touch edge to edge.
    float stagger = n > 4.0 && abs(abs(frac) - 0.5) < 0.1 ? 0.25 : 0.0;
    float tall = (hFactor - stagger) * reach;
    float curl = sin(p_flex * 6.2831853 + fi * 1.65 + seed * 3.14) * 0.5 + 0.5;
    // Fan hands organically outward, curving slightly inward as they grasp.
    float tilt = frac * (n > 3.0 ? 0.19 : 0.24) + (seed - 0.5) * 0.12;
    float sway = (curl - 0.5) * 0.08;
    float handDir = frac < -0.05 ? 1.0 : (frac > 0.05 ? -1.0 : (seed < 0.5 ? 1.0 : -1.0));

    // Gnarled forearm rising into a small bony palm.
    // Anchor the base even on a very narrow pool. The hand fans out above it as the forearm rises.
    vec2 p0 = vec2(bx + (root - centre) * squeeze, baseY);
    vec2 p1 = vec2(mix(p0.x, bx, 0.48) + tilt * 0.45 + sway * 0.4, baseY + tall * 0.48);
    vec2 palm = vec2(bx + tilt * 0.85 + sway, baseY + tall * 0.82);
    float w0 = max(0.05 * flatBoost, PIXEL * 0.7);
    float w1 = max(0.036 * flatBoost, PIXEL * 0.58);
    float palmR = max(0.056 * flatBoost, PIXEL * 0.72);
    float dHand = min(sdTaper(fingerUv, p0, p1, w0, w1), sdTaper(fingerUv, p1, palm, w1, palmR));

    // A lower thumb and three hooked talons fan out from the palm.
    float fLen = tall * 0.54;
    float tipR = max(0.013 + 0.026 * hard, PIXEL * 0.54);
    float knkR = max(0.026 + 0.034 * hard, PIXEL * 0.62);

    // Thumb / outer talon (lower, sharper angle)
    vec2 k0 = palm + vec2(-handDir * fan * (0.2 + 0.025 * (1.0 - curl)), fLen * 0.24);
    vec2 t0 = k0 + vec2(handDir * (0.04 + 0.05 * curl), fLen * (0.32 - 0.08 * curl));
    dHand = min(dHand, min(sdTaper(fingerUv, palm, k0, knkR * 1.15, knkR * 0.8), sdTaper(fingerUv, k0, t0, knkR * 0.8, tipR)));

    // Index talon (curved sharply inward)
    vec2 k1 = palm + vec2(-handDir * fan * (0.1 + 0.03 * (1.0 - curl)), fLen * 0.62);
    vec2 t1 = k1 + vec2(handDir * (0.045 + 0.085 * curl), fLen * (0.42 - 0.14 * curl));
    dHand = min(dHand, min(sdTaper(fingerUv, palm, k1, knkR * 1.1, knkR * 0.82), sdTaper(fingerUv, k1, t1, knkR * 0.82, tipR)));

    // Tall middle talon (longest reaching bony spike)
    vec2 k2 = palm + vec2(handDir * fan * 0.045, fLen * 0.78);
    vec2 t2 = k2 + vec2(handDir * (0.1 + 0.09 * curl), fLen * (0.48 - 0.16 * curl));
    dHand = min(dHand, min(sdTaper(fingerUv, palm, k2, knkR * 1.15, knkR * 0.84), sdTaper(fingerUv, k2, t2, knkR * 0.84, tipR)));

    // Outer pinky talon (shorter, splaying out then hooking in)
    vec2 k3 = palm + vec2(handDir * fan * (0.19 + 0.045 * (1.0 - curl)), fLen * 0.5);
    vec2 t3 = k3 + vec2(-handDir * (0.005 - 0.058 * curl), fLen * (0.36 - 0.12 * curl));
    dHand = min(dHand, min(sdTaper(fingerUv, palm, k3, knkR, knkR * 0.75), sdTaper(fingerUv, k3, t3, knkR * 0.75, tipR)));

    float masked = mix(9.0, dHand, on);
    float hNorm = clamp((uv.y - baseY) / max(0.2, tall * 1.38), 0.0, 1.0);
    if (masked < minD) {
      minD = masked;
      bestH = hNorm;
    }
  }

  float floorCut = smoothstep(-0.88, -0.74, uv.y);

  if (EDGE > 0.2) {
    // Crisp tight bone silhouette rim-lit by sickly necrotic aura.
    float body = fillw(minD, 0.14);
    float aura = EDGE * 0.7 * halo(max(minD, 0.0), 0.1);
    vec3 col = mix(c2, c1, smoothstep(0.05, 0.55, bestH));
    col = mix(col, c0, clamp(body * (0.35 + 0.65 * smoothstep(0.22, 0.82, bestH)), 0.0, 1.0));
    float a = max(body, aura * 0.85) * floorCut;
    return vec4(col, clamp(a, 0.0, 0.98));
  }

  float body = fillw(minD, 0.22) * step(-0.76, uv.y);
  vec3 col = mix(c1, c0, smoothstep(0.36, 0.84, bestH));
  // Thin bony fingers are narrower than a full-quad ink band, so scale the ink distance proportionally to keep pale bone visible inside the ink.
  return vec4(inked(col, minD * 1.28), body);
}`,
});
