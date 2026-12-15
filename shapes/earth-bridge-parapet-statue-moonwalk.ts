// Shapes for earth.bridge-parapet-statue-moonwalk:
// - wardenSentinel: carved hooded bridge sentinel silhouette (drawn as stone body and/or moonlit rim-halo)
// - wardenLantern: cold gothic lantern held in the sentinel's clasped hands
// - parapetPlinth: carved stone parapet pedestal with frost rim and glowing step-cracks (space: 'ground')
import { defineShape } from '../core/define.ts';

const SENTINEL_SDF = `
float sdBox2(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundBox2(vec2 p, vec2 b, float r) {
  return sdBox2(p, b - vec2(r)) - r;
}
float sminPoly(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
  return min(a, b) - h * h * k * 0.25;
}
float sentinelSdf(vec2 uv, float sway, out vec2 sp) {
  // Grounded stone feet stay planted at uv.y = -0.80 while torso, draped shoulders and hood sway gently with each step.
  float ht = clamp((uv.y + 0.80) / 1.52, 0.0, 1.0);
  sp = vec2(uv.x - sway * ht * ht, uv.y);

  // Stately draped stone cloak column: grounded hem tapering slightly toward waist, then widening into mantle
  float skirtT = clamp((sp.y + 0.80) / 0.96, 0.0, 1.0);
  float robeHalfW = mix(0.38, 0.30, smoothstep(0.0, 0.65, skirtT));
  float dRobe = sdRoundBox2(sp - vec2(0.0, -0.34), vec2(robeHalfW, 0.46), 0.06);

  // Gracefully sloped Gothic mantle shoulders (sloping downward outward, never boxy)
  vec2 shP = vec2(sp.x, sp.y + abs(sp.x) * 0.28);
  float dShoulders = sdRoundBox2(shP - vec2(0.0, 0.22), vec2(0.45, 0.14), 0.12);
  // Draped cloak folds hanging cleanly from the outer shoulders
  float dDrapeL = sdRoundBox2(sp - vec2(-0.34, -0.05), vec2(0.11, 0.24), 0.08);
  float dDrapeR = sdRoundBox2(sp - vec2(0.34, -0.05), vec2(0.11, 0.24), 0.08);
  float dCape = sminPoly(dShoulders, min(dDrapeL, dDrapeR), 0.09);

  // Carved stone cowl/hood with clear neck indentation and softly arched Gothic crown
  float hy = clamp((sp.y - 0.34) / 0.36, 0.0, 1.0);
  float hoodR = mix(0.215, 0.115, hy * hy);
  vec2 hp = vec2(sp.x, sp.y - clamp(sp.y, 0.38, 0.57));
  float dHood = length(hp) - hoodR;

  float d = sminPoly(dRobe, dCape, 0.075);
  d = sminPoly(d, dHood, 0.045);

  // Carved stone foot parting arch at the hem
  float dFeetGap = length(vec2(sp.x - sway * 0.18, sp.y + 0.86)) - 0.105;
  return max(d, -dFeetGap);
}`;

export const wardenSentinel = defineShape({
  name: 'warden-sentinel',
  about:
    'A carved hooded bridge sentinel silhouette. Set body=1, rimAmt=0 for the shaded stone mantle (c0 stone, c1 shoulder light, c2 eye glints), ' +
    'or body=0, rimAmt=1 for its crisp cold moonlit rim-halo (c0 rim, c1 hot crest, c2 outer shimmer).',
  params: {
    /** Lateral stepping sway amplitude in uv units, synced to U (1 cycle per period). */
    sway: 0.05,
    /** Width of the moonlit rim band in uv units. */
    rim: 0.048,
    /** 1 to draw the carved stone sentinel body, 0 to omit it. */
    body: 1,
    /** 1 to draw the moonlit rim-halo, 0 to omit it. */
    rimAmt: 0,
    /** Visibility of the two cold eye glints inside the shadowed hood. */
    eyes: 1,
    /** Phase offset in turns (0..1) for the sway cycle. */
    phase: 0,
  },
  thin: '',
  glsl: `${SENTINEL_SDF}
vec4 shape(vec2 uv) {
  float sway = p_sway * sin(6.2831853 * (U + p_phase));
  vec2 sp;
  float d = sentinelSdf(uv, sway, sp);

  if (p_body > 0.5) {
    float bodyA = fill(d);
    // Deep carved cloak folds and subtle masonry chisel lines
    float folds = 0.5 + 0.5 * cos(sp.x * 22.0 + sin(sp.y * 3.8) * 0.45);
    float strata = 0.5 + 0.5 * sin(sp.y * 14.0 + sp.x * 1.4);
    float depthShade = mix(0.28, 0.58, folds * 0.72 + strata * 0.28);
    vec3 stone = c0 * depthShade;
    float shoulderCatch = smoothstep(-0.08, 0.58, sp.y) * smoothstep(0.14, 0.44, abs(sp.x) + max(0.0, sp.y - 0.34));
    stone = mix(stone, c1 * 0.80, 0.34 * shoulderCatch);

    // Shadowed hood face recess and two cold carved eye-socket glints
    float dFace = length(vec2(sp.x * 1.15, (sp.y - 0.445) * 0.92)) - 0.135;
    float inFace = fillw(dFace, 0.14);
    stone = mix(stone, c0 * 0.14, inFace * 0.90);
    float eyeR = max(0.025, PIXEL * 0.85);
    float dEyes = min(length(sp - vec2(-0.052, 0.46)), length(sp - vec2(0.052, 0.46))) - eyeR;
    float eyeA = fillw(dEyes, 0.05) * p_eyes;
    stone = mix(stone, c2, eyeA);

    return vec4(inked(stone, d), bodyA * p_body);
  }

  // Crisp etched cold moonlit rim-halo tracing hood, sloped shoulders and cloak edge
  float topWeight = smoothstep(-0.78, 0.20, sp.y);
  float dirSign = sway >= 0.0 ? 1.0 : -1.0;
  float leanBias = 0.76 + 0.24 * clamp(sp.x * dirSign * 2.2 + 0.35, 0.0, 1.0);
  float rimScale = mix(0.40, 1.0, topWeight) * leanBias;
  float rw = max(p_rim * rimScale, PIXEL * 1.25);
  float dRim = abs(d + rw * 0.20) - rw * 0.44;
  // fillw keeps the rim band crisp in soft themes instead of blurring it into fog
  float band = fillw(dRim, max(rw * 1.65, 0.09));

  float edgeGuard = 1.0 - smoothstep(0.78, 0.98, max(abs(uv.x), abs(uv.y)));
  float outerGlow = EDGE * 0.46 * halo(max(d, 0.0), p_rim * 1.75 + 0.055) * (0.38 + 0.62 * topWeight) * edgeGuard;
  float a = clamp(max(band, outerGlow), 0.0, 1.0) * p_rimAmt;

  float hot = 1.0 - smoothstep(0.0, max(rw * 0.5, 0.01), abs(d + rw * 0.14));
  // Upper hood catches moonlight (c0); lower mantle catches the cold lantern glow (c2)
  vec3 edgeBase = mix(c2, c0, smoothstep(-0.55, 0.25, sp.y));
  vec3 rimCol = mix(edgeBase, c1, hot * (0.50 + 0.38 * topWeight));
  return vec4(rimCol, a);
}`,
});

export const wardenLantern = defineShape({
  name: 'warden-lantern',
  about: 'A cold gothic parapet lantern: faceted glass core (c0), bright filament (c1), outer cold halo (c2) and carved cap.',
  params: {
    /** Lantern glass radius in uv units. */
    radius: 0.32,
    /** Strength of the cold outer halo and inner brilliance. */
    glow: 1.0,
    /** Breath/flicker depth synced to U (2 beats per period). */
    pulse: 0.14,
  },
  thin: '',
  glsl: `
float sdLanternBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float beat = 1.0 + p_pulse * cos(6.2831853 * U * 2.0);
  float r = p_radius * beat;
  // Crisp gothic lantern glass housing
  vec2 g = vec2(abs(uv.x) * 1.32, abs(uv.y) * 0.86);
  float dGlass = max(g.x + g.y * 0.68 - r * 1.02, sdLanternBox(uv, vec2(r * 0.64, r * 0.94)));
  float dCap = sdLanternBox(uv - vec2(0.0, r * 0.96), vec2(r * 0.48, max(r * 0.15, PIXEL * 0.75)));
  float dBase = sdLanternBox(uv - vec2(0.0, -r * 0.94), vec2(r * 0.40, max(r * 0.13, PIXEL * 0.75)));
  float dBody = min(dGlass, min(dCap, dBase));

  float bodyA = fill(dBody);
  float dCore = length(vec2(uv.x * 1.3, uv.y * 0.85)) - r * 0.36;
  float coreA = fillw(dCore, max(r * 0.45, 0.08));

  // Controlled atmospheric halo on soft themes; crisp outer beacon ring in flat themes
  float edgeGuard = 1.0 - smoothstep(0.74, 0.98, length(uv));
  float softHalo = EDGE * 0.50 * p_glow * halo(max(dGlass, 0.0), r * (0.95 + 0.52 * p_glow) + 0.05) * edgeGuard;
  float flatRing = (1.0 - step(0.2, EDGE)) * fill(abs(dGlass - r * 0.26) - max(r * 0.11 * p_glow, PIXEL * 0.85)) * step(0.4, p_glow);
  float a = clamp(max(bodyA, max(softHalo, flatRing)), 0.0, 1.0);

  vec3 glassCol = mix(c0, c1, coreA * 0.65);
  float inGlass = step(dGlass, min(dCap, dBase));
  vec3 bodyCol = mix(c2 * 0.55, glassCol, inGlass);
  bodyCol = inked(bodyCol, dBody);

  vec3 haloCol = mix(c0, c2, 0.30);
  vec3 col = mix(haloCol, bodyCol, clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const parapetPlinth = defineShape({
  name: 'parapet-plinth',
  about: 'A carved stone bridge parapet pedestal for space: "ground", with solid carved stone slab (c0), frost rim (c1) and glowing step-seams (c2).',
  params: {
    /** Outer octagon half-size in uv units. */
    radius: 0.76,
    /** Frost rim band width in uv units. */
    rim: 0.08,
    /** Width of the glowing stone-shift crack seams. */
    crack: 0.036,
    /** Pulse amplitude of the step seams over U. */
    pulse: 0.35,
  },
  thin: '',
  glsl: `
float sdOct(vec2 p, float r) {
  vec2 q = abs(p);
  return max(max(q.x, q.y), (q.x + q.y) * 0.70710678) - r;
}
vec4 shape(vec2 uv) {
  float dOct = sdOct(uv, p_radius);
  float dInner = sdOct(uv, p_radius * 0.68);
  float rw = max(p_rim, PIXEL * 1.25);
  float dRim = abs(dOct + rw * 0.45) - rw * 0.45;
  float dCurb = max(dOct, -dInner);

  // Carved radial stone joints + inner step-ring inlay pulsing gently with each step
  float stepBeat = 0.75 + p_pulse * (0.5 + 0.5 * cos(6.2831853 * U * 2.0));
  float cw = max(p_crack * stepBeat, PIXEL * 0.95);
  float r = length(uv);
  vec2 dDiag = vec2(abs(uv.x - uv.y), abs(uv.x + uv.y)) * 0.70710678;
  float dSeam = min(min(abs(uv.x), abs(uv.y)), min(dDiag.x, dDiag.y)) - cw * 0.55;
  float seamMask = smoothstep(p_radius * 0.20, p_radius * 0.34, r) * (1.0 - smoothstep(p_radius * 0.88, p_radius * 0.97, r));
  float dInlay = abs(dInner) - max(cw * 0.95, PIXEL * 0.9);
  float seamA = max(fillw(dSeam, 0.07) * seamMask, fillw(dInlay, 0.08));

  float curbA = fill(dCurb);
  float slabA = fill(dOct);
  float rimA = fill(dRim);
  float edgeGuard = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float bloom = EDGE * 0.42 * halo(max(dOct, 0.0), 0.14) * edgeGuard;
  float a = clamp(max(slabA, bloom), 0.0, 1.0);

  // Solid recessed carved stone platform inside the curb so flat/light themes never show a hollow hole
  vec3 stone = c0 * mix(0.36, 0.68, curbA);
  stone = mix(stone, c1, rimA * 0.92);
  stone = mix(stone, c2, seamA * 0.95);
  vec3 col = mix(c1, inked(stone, dOct), clamp(slabA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
