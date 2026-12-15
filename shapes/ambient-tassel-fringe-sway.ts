// Custom shapes for ambient.tassel-fringe-sway: the curved woven caravan saddle girth strap with geometric kilim
// diamond embroidery, and the row of brass bead / wool knot collars riding the top of each hanging tassel strand.
// All GLSL ES 3.00 and WGSL-portable. Every animated term reads U (0..1 per 2 s period) with integer cycles.
import { defineShape } from '../core/define.ts';

/**
 * Curved woven caravan saddle girth band arching softly across the upper frame and bobbing rhythmically with each
 * pack-camel stride: displays braided outer trim borders, geometric diamond kilim weave embroidery, and bottom
 * attachment loops for the hanging wool tassels.
 * c0: main woven wool strap body (primary), c1: braided leather borders & saddle backing (secondary), c2: geometric diamond weave & eyelet trim (accent).
 */
export const camelGirthStrap = defineShape({
  name: 'camel-girth-strap',
  about: 'A curved woven saddle girth band with geometric diamond embroidery that bobs gently with each stride.',
  params: {
    /** Half-width of the girth band in shared quad uv (0.4..0.82). */
    halfW: 0.72,
    /** Half-thickness of the woven strap in uv (0.06..0.16). */
    bandH: 0.115,
    /** Vertical arch sag at the ends relative to centre in uv. */
    arch: 0.11,
    /** Vertical centre offset Y of the strap in uv. */
    baseY: 0.34,
    /** Integer camel stride cycles per 2 s loop (1..4, rounded). */
    steps: 2,
    /** Vertical stride bob amplitude in uv. */
    bobUv: 0.14,
    /** 1 enables stride wave; 0 holds calm for reduced motion. */
    animate: 1,
    /** Number of decorative diamond motifs / tassel stations across the band (4..9, rounded). */
    strands: 6,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.05) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float hw = max(0.08, p_halfW * cl);
  float bh = max(0.024, p_bandH * cl);
  if (min(hw, bh) <= max(0.018, 0.65 * px)) return vec4(0.0);

  // Smooth catenary/saddle arch + exact traveling stride lift wave so brass beads stay 100% locked to the girth edge!
  float nx = clamp(uv.x / hw, -1.0, 1.0);
  float frac = nx * 0.5 + 0.5;
  float cyc = max(1.0, floor(p_steps + 0.5));
  float ph = U * cyc * TURN - frac * 1.45;
  float lift = p_animate * p_bobUv * pow(0.5 + 0.5 * sin(ph), 1.65);
  float archY = (p_baseY + p_arch * (nx * nx - 0.35) + lift) * cl;

  vec2 q = vec2(abs(uv.x) - hw, abs(uv.y - archY) - bh);
  float dBand = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - min(0.03 * cl, bh * 0.35);

  float body = fillw(dBand, 0.32);
  float haloA = (1.0 - S) * EDGE * 0.36 * halo(max(dBand, 0.0), 0.09);

  // Normalized local coordinates along strap: s in 0..1 across width, ly in -1..1 across thickness.
  float s = (uv.x / hw) * 0.5 + 0.5;
  float ly = clamp((uv.y - archY) / bh, -1.0, 1.0);

  // Braided top & bottom saddle-trim borders in c1 (secondary).
  float borderMask = step(0.58, abs(ly)) * body;
  float stitchLine = stroke(abs(abs(ly) - 0.62) * bh, max(0.008 * cl, 0.55 * PIXEL)) * body;

  // Geometric kilim diamond weave motif repeating cleanly across the strands stations.
  float N = clamp(floor(p_strands + 0.5), 4.0, 9.0);
  float cellX = fract(s * N) * 2.0 - 1.0;
  float cellY = ly * 1.35;
  float diamD = (abs(cellX) + abs(cellY)) * 0.5;
  float diamond = step(diamD, 0.44) * step(abs(ly), 0.56) * body;
  float diamCore = step(diamD, 0.2) * body;

  // Subtle woven warp texture stripes.
  float weave = 0.5 + 0.5 * sin(s * N * 12.566 + ly * 3.0);

  // Assemble colours: rich c0 (primary) wool body, c1 (secondary) braided leather borders, c2 (accent) diamond embroidery!
  vec3 col = mix(c1, c0, 0.68 + 0.16 * weave);
  col = mix(col, c1, borderMask * 0.85);
  col = mix(col, c2, stitchLine * 0.72);
  col = mix(col, c2, diamond * 0.92);
  col = mix(col, c1, diamCore * 0.55);

  float inkD = dBand * max(1.0, 0.085 / max(bh, 1e-4));
  float alpha = clamp(max(body, haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * Row of sculpted brass bead bells and cinched wool tassel neck-collars hanging directly beneath the woven girth strap,
 * each bobbing and swinging slightly in exact sync with its hanging wool tassel ribbon.
 * c0: burnished brass collar beads & tassel caps (accent), c1: knotted cord shadow (secondary), c2: warm sunlit glint (core/primary).
 */
export const tasselKnotBeads = defineShape({
  name: 'tassel-knot-beads',
  about: 'A row of brass beads and knotted wool tassel collars bobbing in a gentle traveling wave beneath a girth strap.',
  params: {
    /** Half-width of the tassel row in shared quad uv. */
    halfW: 0.68,
    /** Vertical arch sag matching camelGirthStrap. */
    arch: 0.11,
    /** Vertical Y offset right below the girth strap bottom edge in uv. */
    neckY: 0.22,
    /** Number of hanging tassel stations (4..9, rounded). */
    strands: 6,
    /** Integer camel stride cycles per 2 s loop (1..4, rounded). */
    steps: 2,
    /** Vertical bob amplitude in uv. */
    bobUv: 0.12,
    /** Horizontal sway amplitude of the neck bead in uv. */
    swayUv: 0.05,
    /** 1 enables stride wave; 0 holds calm for reduced motion. */
    animate: 1,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.06) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = max(0.08, p_halfW * cl);
  float N = clamp(floor(p_strands + 0.5), 4.0, 9.0);
  float stepX = (2.0 * hw) / max(N - 1.0, 1.0);
  float beadR = min(0.058 * cl, stepX * 0.27);
  if (beadR <= max(0.014, 0.55 * px)) return vec4(0.0);

  // Snap to nearest tassel station index i in 0..N-1.
  float rawIdx = ((uv.x + hw) / max(2.0 * hw, 1e-4)) * (N - 1.0);
  float idx = clamp(floor(rawIdx + 0.5), 0.0, N - 1.0);
  float frac = idx / max(N - 1.0, 1.0);
  float nx = frac * 2.0 - 1.0;

  // Seamless integer-cycle stride lift + gentle traveling ripple along the row!
  float cyc = max(1.0, floor(p_steps + 0.5));
  float ph = U * cyc * TURN - frac * 1.45;
  // Asymmetric camel stride: smooth lift + gentle settle rest between steps!
  float lift = p_animate * p_bobUv * pow(0.5 + 0.5 * sin(ph), 1.65);
  float sway = p_animate * p_swayUv * cos(ph - 0.65);

  vec2 center = vec2(nx * hw + sway * cl, (p_neckY + p_arch * (nx * nx - 0.35) + lift) * cl);
  vec2 p = uv - center;

  // Brass bead orb + cinched tassel collar band just below it.
  float dBead = length(p) - beadR;
  vec2 cp = p - vec2(0.0, -beadR * 0.95);
  vec2 cq = abs(cp) - vec2(beadR * 0.85, beadR * 0.42);
  float dCollar = length(max(cq, 0.0)) + min(max(cq.x, cq.y), 0.0) - beadR * 0.16;

  float dAll = min(dBead, dCollar);
  float body = fillw(dAll, 0.28);
  float haloA = (1.0 - S) * EDGE * 0.45 * halo(max(dAll, 0.0), beadR * 1.6 + 0.03);

  // Sunlit metallic specular highlight on upper-left of each brass bead.
  float spec = fillw(length(p - vec2(-beadR * 0.3, beadR * 0.32)) - beadR * 0.34, 0.24) * fillw(dBead, 0.3);
  float collarMask = fillw(dCollar, 0.3);

  vec3 col = mix(c1, c0, 0.65 + 0.3 * clamp(1.0 - length(p) / max(beadR, 1e-4), 0.0, 1.0));
  col = mix(col, c1, collarMask * 0.42);
  col = mix(col, c2, spec * 0.85);

  float inkD = dAll * max(1.0, 0.08 / max(beadR, 1e-4));
  float alpha = clamp(max(body, haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});
