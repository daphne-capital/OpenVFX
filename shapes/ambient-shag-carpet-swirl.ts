// Custom shapes for ambient.shag-carpet-swirl: a long-pile seventies shag carpet patch whose fibres lean inward around
// a pressed heel dent and spring back upright tuft by tuft, a sculpted heel depression collar, and an overhead lamp
// sheen that glints across the brushed pile.
import { defineShape } from '../core/define.ts';

// Shared heel-print SDF: an organic rounded shoe-heel oval rotated by p_angle, slightly fuller at the heel pad.
const HEEL_GLSL = `
float shagHeelDist(vec2 p, float rDent, float ang) {
  vec2 q = rot2(ang) * p;
  float rSafe = max(rDent, 0.04);
  float taper = 0.82 + 0.12 * clamp(q.y / rSafe, -1.0, 1.0);
  vec2 s = vec2(q.x / taper, q.y / 1.18);
  return length(s) - rDent;
}
`;

export const shagCarpetPile = defineShape({
  name: 'shag-carpet-pile',
  about:
    'A tufted long-pile shag rug patch whose swirled yarn strands lean inward around a heel dent and spring back ' +
    'upright tuft by tuft. Painted with c0 main yarn, c1 shaded roots/pressed pile, and c2 lifted tuft tips.',
  thin: '',
  params: {
    /** Outer patch radius in quad uv units (leave margin for shaggy edge fringe). */
    radius: 0.78,
    /** Heel dent radius in quad uv units. */
    dentRadius: 0.34,
    /** Current press strength 0..1 (scales inward lean and root darkening). */
    press: 0.85,
    /** Staggered tuft recovery progress 0..1.25 (each tuft pops upright when recover passes its threshold). */
    recover: 0,
    /** Fibre pile length multiplier 0.45..1.75 (grows fringe scallop and yarn strand reach). */
    pile: 1,
    /** Spiral swirl twist of the leaning fibres around the dent (-1.5..1.5). */
    swirl: 0.75,
    /** Heel print rotation in radians. */
    angle: 0.25,
    /** Dent depth contrast 0.25..1.0. */
    depth: 0.75,
  },
  glsl: `${HEEL_GLSL}
vec4 shape(vec2 uv) {
  float rad = length(uv);
  float ang = atan(uv.y, uv.x);
  float playAng = PLAY * 6.2831853;

  // Plush rounded yarn-tuft perimeter: soft scalloped shag clumps (never sawtooth spikes).
  float lobe1 = pow(0.5 + 0.5 * cos(ang * 16.0 + playAng), 0.55);
  float lobe2 = pow(0.5 + 0.5 * cos(ang * 24.0 - playAng * 1.3 + 1.1), 0.65);
  float lobeVar = 0.72 + 0.28 * vnoise(vec2(cos(ang) * 2.6 + 3.1, sin(ang) * 2.6 + 1.9));
  float fringeAmp = (0.022 + 0.026 * p_pile) * lobeVar;
  float outerR = p_radius + fringeAmp * (0.65 * lobe1 + 0.35 * lobe2 - 0.45);
  float dPatch = rad - outerR;
  float patchA = fill(dPatch);

  // Distance to the heel dent hollow.
  float dHeel = shagHeelDist(uv, p_dentRadius, p_angle);
  float rNorm = clamp(rad / max(p_radius, 0.05), 0.0, 1.0);

  // Polar-ring tuft grid so strands radiate and curl smoothly around the dent.
  float dr = 0.135 / (0.74 + 0.26 * p_pile);
  float ringF = rad / max(dr, 0.05);
  float ringIdx = floor(ringF);
  float ringLocal = fract(ringF);
  float nTufts = max(7.0, floor(6.2831853 * (ringIdx + 0.65) * 1.15));

  // Swirl bends the tufts tangentially as they lean strongly inward toward the heel hollow.
  float dentPull = (1.0 - smoothstep(-0.06, p_radius * 0.92, dHeel)) * p_press;
  float swirlOff = p_swirl * (0.44 + 0.65 * dentPull) * (1.0 - 0.50 * rNorm);
  float sAng = ang + swirlOff;
  float cellF = sAng * nTufts / 6.2831853;
  float cellIdx = mod(floor(cellF), nTufts);
  float cellLocal = fract(cellF);

  // Deterministic staggered lift threshold per tuft: outer tufts start earlier, each pops on its own beat.
  float rnd = hash21(vec2(ringIdx * 1.37 + 0.5, cellIdx * 0.81 + floor(PLAY * 53.0) * 0.17));
  float liftAt = mix(0.06, 0.94, clamp(0.58 * rnd + 0.42 * (1.0 - rNorm), 0.0, 1.0));
  float lifted = smoothstep(liftAt - 0.08, liftAt + 0.06, p_recover);
  // Crisp spring-up pop highlight as each tuft lifts upright out of the dent.
  float pop = 4.0 * lifted * (1.0 - lifted) * (1.0 - smoothstep(0.0, p_radius * 0.88, max(dHeel, 0.0)));
  float stillBent = dentPull * (1.0 - lifted);

  // Each yarn tuft sits in its polar cell; leaning inward pulls its tip toward the hollow.
  // Near the very centre, blend smoothly into a plush cluster of upright yarn rather than a polar pinwheel.
  float centerBlend = 1.0 - smoothstep(dr * 0.25, dr * 1.05, rad);
  float leanShift = stillBent * (0.32 + 0.20 * p_pile) * (1.0 - centerBlend);
  float tipPos = clamp(ringLocal + leanShift, 0.0, 1.0);
  float across = abs(cellLocal - 0.5) * 2.0;
  float strandWidth = mix(0.76, 0.52, stillBent * 0.65) * (0.86 + 0.16 * p_pile);
  float strandD = max(across - strandWidth, abs(tipPos - 0.52) - 0.45) * dr;
  float centerPlush = 0.55 + 0.45 * vnoise(uv * (11.0 + 4.0 * p_pile) + vec2(PLAY * 9.0, 3.1));
  float strandFill = mix(fillw(strandD, 0.18), smoothstep(0.28, 0.72, centerPlush), centerBlend);

  // Fine swirled yarn texture layered over the tuft cells so the pile feels thick and cozy.
  float yarnGrain = 0.5 + 0.5 * sin(sAng * nTufts * 1.0 + rad * (13.0 + 7.0 * p_pile) + rnd * 6.283);
  float microNap = vnoise(rot2(p_swirl * 0.5) * uv * (8.0 + 3.5 * p_pile) + vec2(PLAY * 7.0, 2.3));

  // Colour composition using ONLY c0 (primary), c1 (secondary), c2 (accent):
  // - Shaded yarn roots & troughs in c1
  // - Lush main shag strands in c0
  // - Upright sunlit tips, combed rim curls & spring-back recovery pops in c2
  vec3 rootCol = c1 * (0.68 + 0.22 * microNap);
  vec3 mainCol = mix(c1, c0, 0.48 + 0.52 * strandFill);
  float tipMask = smoothstep(0.55, 0.90, tipPos) * strandFill * (0.45 + 0.55 * lifted);
  float rimAccent = smoothstep(0.56, 0.96, rNorm) * (0.42 + 0.58 * yarnGrain) * 0.46;
  float accentMix = clamp(tipMask * 0.72 + pop * 0.92 + rimAccent * (0.36 + 0.34 * p_pile), 0.0, 1.0);
  vec3 col = mix(rootCol, mainCol, 0.42 + 0.58 * strandFill);
  col = mix(col, c2, accentMix);

  // Inward-pressed depression darkening inside and around the unrecovered heel dent.
  float hollowMask = (1.0 - smoothstep(-0.06, 0.15, dHeel)) * p_press * (1.0 - lifted * 0.95);
  col = mix(col, c1 * (0.46 - 0.18 * p_depth), clamp(hollowMask * (0.58 + 0.38 * p_depth), 0.0, 0.88));

  // Crisp tonal separation on flat themes so toon and pixel read as chunky plush shag tufts.
  if (EDGE < 0.2) {
    float band = smoothstep(0.32, 0.68, strandFill * 0.72 + yarnGrain * 0.28);
    vec3 flatPile = mix(c1, c0, band);
    flatPile = mix(flatPile, c2, step(0.45, accentMix));
    flatPile = mix(flatPile, c1 * 0.54, step(0.44, hollowMask * p_depth));
    col = flatPile;
  }

  float softHalo = EDGE * 0.20 * halo(max(dPatch, 0.0), 0.12) * smoothstep(-0.02, 0.0, dPatch);
  float a = max(patchA, softHalo);
  return vec4(inked(col, dPatch), a);
}`,
});

export const shagHeelDent = defineShape({
  name: 'shag-heel-dent',
  about:
    'The dark pressed heel hollow and inward-combed fibre collar that stamps into the carpet and fills back in ' +
    'tuft by tuft. Painted with c0 deep shadow role, c1 collar body, and c2 bent rim ridge.',
  thin: '',
  params: {
    /** Base heel dent radius in quad uv units. */
    dentRadius: 0.36,
    /** Press depth 0..1. */
    depth: 0.75,
    /** Recovery progress 0..1.25 (shrinks and breaks up the dent tuft by tuft from outer rim inward). */
    recover: 0,
    /** Fibre swirl twist (-1.5..1.5). */
    swirl: 0.75,
    /** Pile length 0.45..1.75 (widens the inward-leaning collar around the dent). */
    pile: 1,
    /** Heel rotation in radians. */
    angle: 0.25,
  },
  glsl: `${HEEL_GLSL}
vec4 shape(vec2 uv) {
  float rad = length(uv);
  float ang = atan(uv.y, uv.x);
  float playSeed = floor(PLAY * 41.0) * 0.19;

  // Smooth organic tuft reclamation: multi-scale tuft undulations reclaim the dark heel hollow from
  // outside inward with a continuous distance field (no discontinuous cell jumps or stray ink cracks).
  float smoothBite = vnoise(rot2(p_swirl * 0.45) * uv * 5.8 + vec2(playSeed, 1.7));
  float angBite =
    0.55 * (0.5 + 0.5 * cos(ang * 9.0 + p_swirl * 1.8 + PLAY * 6.283)) +
    0.45 * (0.5 + 0.5 * sin(ang * 15.0 - PLAY * 8.0));
  float biteNoise = 0.62 * smoothBite + 0.38 * angBite;

  float shrink = clamp(p_recover * (0.76 + 0.52 * biteNoise), 0.0, 1.35);
  float curR = p_dentRadius * max(0.0, 1.0 - shrink);

  // Disappear cleanly once recovered (zero ghost pixels in any theme).
  float alive = smoothstep(0.015, 0.048, curR);
  float dHollow = shagHeelDist(uv, curR, p_angle);

  // Inward-leaning collar ring of bent strands surrounding the heel hollow.
  float collarW = (0.10 + 0.08 * p_pile) * (0.55 + 0.45 * p_depth) * alive;
  float dCollar = abs(dHollow - collarW * 0.44) - collarW * 0.54;
  float crease = 0.5 + 0.5 * sin(ang * (14.0 + 4.0 * p_pile) + p_swirl * (2.8 - rad * 2.4));

  float hollowA = fill(dHollow) * alive;
  float collarA = fillw(dCollar, 0.28) * (0.62 + 0.38 * crease) * alive;
  float a = max(hollowA, collarA * 0.90);

  // Darken c0 inside the heel pit (preserving the game's hue when recoloured).
  float pitDepth = clamp(-dHollow / max(curR, 0.06), 0.0, 1.0);
  vec3 hollowCol = c0 * mix(0.60, 0.28, pitDepth * (0.45 + 0.55 * p_depth));

  // Collar shows c1 bent strands combed inward, with c2 catching light on the folded lip.
  vec3 collarCol = mix(c1, c2, smoothstep(0.32, 0.84, crease) * 0.68);
  vec3 col = mix(collarCol, hollowCol, hollowA);

  if (EDGE < 0.2) {
    col = hollowA > 0.5 ? (c0 * 0.40) : mix(c1, c2, step(0.52, crease));
    a = max(hollowA, step(0.45, collarA));
  }

  return vec4(inked(col, min(dHollow, dCollar)), a);
}`,
});

export const shagLampSheen = defineShape({
  name: 'shag-lamp-sheen',
  about:
    'A soft, tapered living-room lamp sheen pool that bends around the heel dent and settles across the recovered ' +
    'shag pile as brushed-nap glints. Painted with c0 warm accent sheen, c1 bright lamp core, and c2 pile tint.',
  thin: 'bandWidth',
  params: {
    /** Outer rug clip radius in quad uv units. */
    radius: 0.76,
    /** Thickness of the tapered lamp sheen pool (animates to 0 to close cleanly on flat themes). */
    bandWidth: 0.30,
    /** Gentle sweep offset across the pile (-0.35..0.35). */
    sweep: 0,
    /** How deeply the unrecovered dent shadows/splits the sheen (0..1). */
    dentShadow: 0.85,
    /** Current dent shadow radius. */
    dentRadius: 0.34,
    /** Swirl angle for brushed-nap shimmer flecks. */
    swirl: 0.75,
    /** Heel angle in radians. */
    angle: 0.25,
  },
  glsl: `${HEEL_GLSL}
vec4 shape(vec2 uv) {
  float rad = length(uv);
  float ang = atan(uv.y, uv.x);
  float dClip = rad - p_radius;
  float inside = fill(dClip);

  // Soft curved crescent lamp pool grazing the upper arc of the plush pile (tapered smoothly at both horns).
  vec2 q = rot2(-0.52 + PLAY * 0.28) * uv;
  float bw = max(p_bandWidth, 0.0);
  float rx = max(p_radius * 0.72, 0.12);
  float ry = max(bw * 0.52, 0.015);
  // Offset subtly toward the overhead lamp side and bowed along the round rug contour.
  float bowY = q.y - (0.14 + p_sweep) - 0.26 * (q.x * q.x - 0.16);
  vec2 lp = vec2(q.x / rx, bowY / ry);
  float ellDist = (length(lp) - 1.0) * ry;

  // Brushed shag-nap shimmer: breaks the sheen into glistening tufted highlights along the swirled fibres.
  float nap = 0.5 + 0.5 * sin(ang * 16.0 + p_swirl * 2.2 * (1.0 - rad) + rad * 18.0);
  float tuftSparkle = vnoise(rot2(p_swirl * 0.4) * uv * 9.5 + vec2(PLAY * 5.0, 1.3));
  float glint = smoothstep(0.25, 0.85, 0.6 * nap + 0.4 * tuftSparkle);

  // Shadow cutout over the depressed heel dent: the sheen splits around the dent and reunites once tufts lift.
  float dHeel = shagHeelDist(uv, max(p_dentRadius, 0.02), p_angle);
  float dentCut = 1.0 - p_dentShadow * (1.0 - smoothstep(-0.04, 0.15, dHeel));

  float poolSoft = halo(max(ellDist + ry * 0.25, 0.0), max(ry * 1.45, 0.08));
  float poolCore = fillw(ellDist, 0.35);
  float a = inside * mix(poolCore * 0.72, max(poolCore * 0.55, poolSoft * 0.85), EDGE) * dentCut * (0.55 + 0.45 * glint);
  a *= smoothstep(0.006, 0.032, bw);

  // Colour: c2 warm fringe -> c0 accent sheen -> c1 bright lamp highlight core.
  float centerHot = clamp(1.0 - length(lp), 0.0, 1.0);
  vec3 col = mix(c2, c0, 0.50 + 0.50 * glint);
  col = mix(col, c1, centerHot * centerHot * (0.65 + 0.35 * glint));

  if (EDGE < 0.2) {
    // On flat themes (toon/pixel): draw two organic tapered plush-highlight arcs (a main crescent & a soft
    // companion glint) clipped neatly inside the rug rather than an opaque strap across the diameter.
    float mainArc = fillw(ellDist, 0.22);
    vec2 lp2 = vec2((q.x + 0.10) / (rx * 0.56), (bowY - ry * 1.18) / max(ry * 0.45, 0.012));
    float subArc = fillw((length(lp2) - 1.0) * ry * 0.45, 0.18);
    float tuftBreak = step(0.26, 0.55 * nap + 0.45 * tuftSparkle + centerHot * 0.45);
    float flatA = inside * max(mainArc * tuftBreak, subArc) * step(0.44, dentCut);
    a = flatA * smoothstep(0.018, 0.045, bw);
    col = mix(c0, c1, step(0.42, centerHot));
  }

  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
