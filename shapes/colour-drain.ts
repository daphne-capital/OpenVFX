// Screen shapes for screen.colour-drain: a desaturating sombre wash that creeps inward from the screen edges
// and clears back out from the centre, under a soft dark perimeter vignette, atmospheric sweeping front, and mist.
// uv spans -1..1 across the screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, effect-centred coordinates.
import { defineShape } from '../core/define.ts';

// Shared GLSL helpers: luminance without literal vec3 colour constructors, plus organic creeping radius coverage.
const DRAIN_COMMON = `
float drainLum(vec3 c) {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}
vec3 drainTone(vec3 c, float sat) {
  float l = drainLum(c);
  return mix(vec3(l), c, sat);
}
float drainReach() {
  return length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
}
float drainNoise(vec2 q, float drift) {
  float s1 = fract(SEED * 19.37 + PLAY * 7.13);
  float s2 = fract(SEED * 37.91 + PLAY * 11.53);
  vec2 rq = rot2(s1 * 6.2831853) * q;
  return fbm(rq * 2.1 + vec2(drift * 0.38 + s1 * 11.3, s2 * 8.7 - drift * 0.22));
}
`;

/**
 * The desaturating sombre wash: sweeps inward from the screen edges (`open` 1 -> 0), holds softly over the view
 * while keeping the scene visible underneath, then clears outward from the centre (`clear` 0 -> 1).
 */
export const drainWash = defineShape({
  name: 'drain-wash',
  about: 'A desaturating screen wash that creeps in from the edges (open 1 to 0) and clears from the centre (clear 0 to 1).',
  params: {
    /** 1 = clear at start, 0 = fully drained inward to centre. */
    open: 1,
    /** 0 = held, 1 = fully cleared outward from centre. */
    clear: 0,
    /** Edge feather width in screen-height units. */
    feather: 0.38,
    /** How much colour tint remains (0 = stark grey, 1 = full role colour). */
    sat: 0.35,
    /** 1 when the effect is recoloured by the game or a variant, keeping full colour fidelity. */
    recol: 0,
    /** Organic turbulence amount on the creeping edge, 0..1. */
    mist: 0.55,
    /** Darkening mix toward ink on plain play so the wash reads sombre and stays flash-free on dark backdrops. */
    dim: 0.48,
    /** Animation drift phase. */
    drift: 0,
  },
  glsl: `${DRAIN_COMMON}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = drainReach();
  float r = length(q);
  float n = drainNoise(q, p_drift);
  float warp = (n - 0.5) * 0.42 * p_mist;

  // Inward sweep from edges (open 1 -> 0) and outward return from centre (clear 0 -> 1), closing cleanly past 0.
  float f = max(0.06, p_feather * reach * 0.48);
  float rIn = mix(-f, reach + f, p_open);
  float rOut = mix(-f, reach + f, p_clear);
  float maskIn = p_open <= 0.001 ? 1.0 : smoothstep(rIn - f, rIn + f, r + warp);
  float maskOut = p_clear <= 0.001 ? 1.0 : (p_clear >= 0.999 ? 0.0 : smoothstep(rOut - f, rOut + f, r - warp));
  float cov = maskIn * maskOut;

  // Radial blend of c0 (primary), c1 (secondary) and subtle c2 (accent) across the view.
  float rad = clamp(r / max(reach, 0.01), 0.0, 1.0);
  vec3 raw = mix(c0, c1, smoothstep(0.22, 0.92, rad));
  raw = mix(raw, c2, 0.22 * smoothstep(0.32, 0.78, n));

  // On plain play, desaturate toward sombre ash/slate; on recolour, preserve the game's hues cleanly.
  float sat = max(p_sat, p_recol * 0.92);
  vec3 toned = drainTone(raw, sat);
  vec3 col = mix(mix(INK, toned, p_dim), toned, p_recol);

  // Subtle organic depth across the held wash while keeping the game scene clearly legible underneath.
  float alpha = cov * (0.86 + 0.14 * n);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * The soft dark perimeter vignette framing the drained screen, keeping the centre clear and legible.
 */
export const drainVignette = defineShape({
  name: 'drain-vignette',
  about: 'A soft dark perimeter vignette in c0 (secondary) deepening toward ink at the screen corners.',
  params: {
    /** Inner clear radius as a fraction of screen reach. */
    inner: 0.28,
    /** Outer full radius as a fraction of screen reach. */
    outer: 1.02,
    /** Colour retention 0..1. */
    sat: 0.35,
    /** 1 when recoloured by the game or variant. */
    recol: 0,
    /** Subtle edge irregularity from mist. */
    mist: 0.55,
    /** Animation drift phase. */
    drift: 0,
  },
  glsl: `${DRAIN_COMMON}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = drainReach();
  float r = length(q) / max(reach, 0.01);
  float n = drainNoise(q * 0.9, p_drift);
  float vig = smoothstep(p_inner, p_outer, r + (n - 0.5) * 0.16 * p_mist);
  vig = vig * (0.65 + 0.35 * vig);

  vec3 deep = mix(c0, c1, 0.18 * (1.0 - vig));
  vec3 plain = mix(INK, drainTone(deep, p_sat), 0.28);
  vec3 col = mix(plain, drainTone(deep, max(p_sat, 0.94)), p_recol);
  return vec4(col, clamp(vig, 0.0, 1.0));
}`,
});

/**
 * The sweeping misty boundary front: travels inward as colour drains away, softens into a faint outer corner
 * veil during the hold (never leaving a target donut ring), and blooms outward from the centre as colour returns.
 */
export const drainFront = defineShape({
  name: 'drain-front',
  about: 'A soft atmospheric mist band riding along the moving colour-drain boundary in c0 (accent) and c1 (primary).',
  params: {
    /** Radius of the moving wave front as a fraction of screen reach (0..1.18). */
    pos: 0.8,
    /** Half-width of the sweeping mist band as a fraction of screen reach. */
    band: 0.22,
    /** Colour retention 0..1. */
    sat: 0.45,
    /** 1 when recoloured by the game or variant. */
    recol: 0,
    /** Organic wispiness along the front. */
    mist: 0.55,
    /** Animation drift phase. */
    drift: 0,
  },
  glsl: `${DRAIN_COMMON}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = drainReach();
  float r = length(q) / max(reach, 0.01);
  float n = drainNoise(q * 1.4, p_drift * 1.4);
  float warp = (n - 0.5) * 0.26 * p_mist;

  float d = abs((r + warp) - p_pos);
  float w = max(0.05, p_band);
  float ringA = smoothstep(w, 0.0, d);
  // Smooth taper at centre and corners so the boundary never pops or forms a hard circle.
  float spanMask = smoothstep(0.0, 0.14, p_pos) * (1.0 - smoothstep(1.04, 1.22, p_pos));
  float alpha = ringA * ringA * (0.62 + 0.58 * n) * spanMask;

  vec3 raw = mix(c0, c1, smoothstep(0.25, 0.85, n));
  float sat = max(p_sat, p_recol * 0.95);
  vec3 plain = mix(INK, drainTone(raw, sat), 0.48);
  vec3 col = mix(plain, drainTone(raw, sat), p_recol);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * Subtle drifting sombre mist wisps across the drained view, adding gentle melancholic depth during the hold.
 */
export const drainMist = defineShape({
  name: 'drain-mist',
  about: 'Slow drifting atmospheric wisps across the drained screen in c0 (accent) and c2 (secondary).',
  params: {
    /** Inward drain coverage matching drainWash. */
    open: 1,
    /** Outward return coverage matching drainWash. */
    clear: 0,
    /** Feather softness. */
    feather: 0.38,
    /** Colour retention 0..1. */
    sat: 0.4,
    /** 1 when recoloured. */
    recol: 0,
    /** Drift phase. */
    drift: 0,
  },
  glsl: `${DRAIN_COMMON}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = drainReach();
  float r = length(q);
  float s1 = fract(SEED * 31.19 + PLAY * 13.7);
  float s2 = fract(SEED * 47.23 + PLAY * 5.31);
  vec2 rq = rot2(s1 * 6.2831853) * q;

  float f = max(0.06, p_feather * reach * 0.48);
  float rIn = mix(-f, reach + f, p_open);
  float rOut = mix(-f, reach + f, p_clear);
  float maskIn = p_open <= 0.001 ? 1.0 : smoothstep(rIn - f, rIn + f, r);
  float maskOut = p_clear <= 0.001 ? 1.0 : (p_clear >= 0.999 ? 0.0 : smoothstep(rOut - f, rOut + f, r));
  float cov = maskIn * maskOut;

  // Two slow overlapping atmospheric sheets drifting gently across the drained frame.
  float w1 = fbm(rq * 2.2 + vec2(p_drift * 0.30 + s1 * 9.1, -p_drift * 0.16 + s2 * 4.3));
  float w2 = fbm(rq * 4.4 - vec2(p_drift * 0.20 - s2 * 5.7, p_drift * 0.26 + s1 * 8.2));
  float wisps = smoothstep(0.40, 0.80, w1 * 0.62 + w2 * 0.38);

  // Stronger around mid-to-outer screen so the centre stays clear and readable.
  float radBias = 0.42 + 0.58 * smoothstep(0.18, 0.92, r / max(reach, 0.01));
  float alpha = cov * wisps * radBias;

  vec3 raw = mix(c2, c0, smoothstep(0.20, 0.65, w2));
  float sat = max(p_sat, p_recol * 0.95);
  vec3 plain = mix(INK, drainTone(raw, sat), 0.46);
  vec3 col = mix(plain, drainTone(raw, sat), p_recol);
  return vec4(col, clamp(alpha, 0.0, 1.0));
}`,
});
