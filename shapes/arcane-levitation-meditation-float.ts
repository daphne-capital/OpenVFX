// Custom shapes for arcane.levitation-meditation-float: a psychic zabuton cushion with an animated central dent,
// a separating ground shadow that thins as the hover rises, and a serene hovering lotus meditation emblem.
import { defineShape } from '../core/define.ts';

/**
 * A grounded, axis-aligned rounded-square psychic zabuton cushion (`space: 'ground'`).
 * Draws an outer quilted cushion frame (c0), a recessed central dent basin whose depth and inner ripple respond to
 * `p_dent` (c1), four corner tuft accents (c2), and four subtle rotating harmonic dent ticks inside the basin.
 * Adapts cleanly to flat themes (EDGE < 0.2): solid coverage, scaled ink outlines so bands keep their colour, and
 * zero semi-transparent fills that would ghost or dither.
 */
export const zabutonCushion = defineShape({
  name: 'zabuton-cushion',
  about: 'A rounded-square meditation cushion on the ground with a compressing central dent and four corner tufts.',
  params: {
    size: 0.76,
    round: 0.22,
    dent: 0.65,
    pulse: 0,
    width: 0.095,
    spin: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Keep the zabuton fabric itself grounded and square; only inner psychic dent ticks turn softly.
  vec2 q = uv;
  float halfBox = max(p_size - p_round, 0.05);
  vec2 b = abs(q) - vec2(halfBox);
  float dBox = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - p_round;

  // Outer cushion border frame
  float w = max(p_width, 0.001);
  float dRim = abs(dBox + w * 0.45) - w * 0.5;

  // Recessed central dent contour that contracts and deepens with p_dent, then pulses outward on lift
  float r = length(q);
  float dentR = p_size * (0.58 - 0.17 * p_dent) + p_pulse * 0.16;
  float dentW = w * (0.72 + 0.42 * p_dent);
  float dDent = abs(r - dentR) - dentW * 0.5;

  // Four rotating psychic alignment notches riding the dent rim
  vec2 qs = rot2(p_spin) * q;
  float notchA = atan(qs.y, qs.x);
  float cell = 1.5707963;
  float ka = floor(notchA / cell + 0.5) * cell;
  vec2 np = qs - dentR * vec2(cos(ka), sin(ka));
  float dNotch = length(np) - (0.045 + 0.025 * p_dent);

  // Inner cushion pad area
  float inside = fill(dBox + w * 0.25);

  // Four corner tufts positioned symmetrically near the zabuton corners
  vec2 cornerPos = vec2(p_size * 0.62);
  vec2 tc = abs(q) - cornerPos;
  float dTuft = (abs(tc.x) + abs(tc.y)) * 0.7071 - (0.072 + 0.03 * p_dent);

  float flatMode = step(EDGE, 0.2);
  float minW = max(w * 0.5, 0.75 * PIXEL);
  float cRim = fill(dRim) * step(0.65 * px, minW);
  float cDent = fill(dDent) * step(0.65 * px, max(dentW * 0.5, 0.75 * PIXEL));
  float cTuft = fillw(dTuft, 0.14);
  float cNotch = fillw(dNotch, 0.11);

  // Soft interior glow well in soft themes; crisp recessed pad ring in flat themes (zero semi-transparent ghosting)
  float dentWellSoft = (1.0 - flatMode) * inside * (0.16 + 0.36 * p_dent * smoothstep(dentR + 0.24, max(dentR - 0.1, 0.01), r));
  float rimBloom = (1.0 - flatMode) * EDGE * 0.48 * halo(max(dRim, 0.0), w * 1.8 + 0.04) * (1.0 - smoothstep(0.88, 1.0, r));
  float dentBloom = (1.0 - flatMode) * EDGE * 0.48 * p_dent * halo(max(dDent, 0.0), dentW * 1.6 + 0.03) * (1.0 - smoothstep(0.88, 1.0, r));

  float solid = max(max(cRim, cDent), max(cTuft, cNotch));
  float cover = max(solid, max(dentWellSoft, max(rimBloom, dentBloom)));

  float inkRim = dRim * max(1.0, 0.11 / max(w * 0.5, 1e-4));
  float inkDent = dDent * max(1.0, 0.11 / max(dentW * 0.5, 1e-4));

  vec3 colRim = inked(c0, inkRim);
  vec3 colDent = inked(mix(c1, c2, 0.3 * p_dent), inkDent);
  vec3 colTuft = inked(c2, dTuft * 1.5);
  vec3 colNotch = inked(c2, dNotch * 1.8);

  vec3 rgb = mix(c1, colRim, clamp(cRim + rimBloom * 0.5, 0.0, 1.0));
  rgb = mix(rgb, colDent, clamp(cDent, 0.0, 1.0));
  rgb = mix(rgb, colNotch, clamp(cNotch, 0.0, 1.0));
  rgb = mix(rgb, colTuft, clamp(cTuft, 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * The separating ground shadow beneath a levitating body (`space: 'ground'`).
 * At `p_sep = 0` it sits as a compact recessed pad; as `p_sep` increases toward 1 the shadow contracts and opens a
 * clear inner air-gap halo (c1/c2) while the outer shadow band (c0) thins cleanly away.
 */
export const hoverShadow = defineShape({
  name: 'hover-shadow',
  about: 'A ground shadow pool that separates and thins into a delicate ring as the body levitates above it.',
  params: {
    radius: 0.54,
    sep: 0,
    width: 0.14,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float flatMode = step(EDGE, 0.2);

  float outerR = max(p_radius * (1.0 - 0.26 * p_sep), 0.04);
  float innerHole = outerR * clamp(p_sep * 0.80, 0.0, 0.85);
  float bandW = max((outerR - innerHole) * 0.5, 0.001);

  float dBand = max(r - outerR, innerHole - r);
  float visible = step(0.65 * px, min(bandW, p_width * 0.5 + bandW));

  float gapW = max(p_width * (0.32 + 0.34 * p_sep), 0.001);
  float dGap = abs(r - innerHole) - gapW * 0.5;
  float gapMask = smoothstep(0.08, 0.32, p_sep) * step(0.65 * px, max(gapW * 0.5, 0.75 * PIXEL));

  float cBand = fill(dBand) * visible;
  float cGap = fill(dGap) * gapMask;
  float softHalo = (1.0 - flatMode) * EDGE * 0.38 * gapMask * halo(max(dGap, 0.0), gapW * 1.8 + 0.03) * (1.0 - smoothstep(0.88, 1.0, r));

  float cover = max(max(cBand, cGap), softHalo);

  float inkBand = dBand * max(1.0, 0.11 / max(bandW, 1e-4));
  float inkGap = dGap * max(1.0, 0.11 / max(gapW * 0.5, 1e-4));

  float radialT = smoothstep(innerHole, max(outerR, innerHole + 0.01), r);
  vec3 bandRgb = inked(mix(c1, c0, 0.35 + 0.65 * radialT), inkBand);
  vec3 gapRgb = inked(mix(c1, c2, 0.55), inkGap);

  vec3 rgb = mix(bandRgb, gapRgb, clamp(cGap + softHalo * 0.7, 0.0, 1.0));
  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * A serene four-petal lotus-diamond meditation emblem hovering at the lift apex.
 * Distinct filled-petal star silhouette (no outer circle to clash with ascending light rings): four sculpted petals
 * (c0/c2) cradling a bright diamond meditation core (c1).
 */
export const lotusSeal = defineShape({
  name: 'lotus-seal',
  about: 'A serene four-petal lotus-diamond meditation emblem with a luminous core.',
  params: {
    radius: 0.78,
    width: 0.12,
    spin: 0,
    petals: 4,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float flatMode = step(EDGE, 0.2);

  // Sculpted pointed 4-lobe lotus star SDF
  float a = atan(q.y, q.x);
  float lobe = abs(cos(a * max(p_petals, 2.0) * 0.5));
  float starR = p_radius * (0.28 + 0.66 * pow(lobe, 1.45));
  float dStar = r - starR;

  // Inner rotated secondary diamond petals (45 degrees offset, slightly smaller)
  vec2 q2 = rot2(0.785398) * q;
  float a2 = atan(q2.y, q2.x);
  float lobe2 = abs(cos(a2 * max(p_petals, 2.0) * 0.5));
  float innerStarR = p_radius * (0.22 + 0.42 * pow(lobe2, 1.6));
  float dInner = r - innerStarR;

  // Bright diamond centre core
  float coreR = max(p_radius * 0.25, p_width * 0.9);
  float dCore = (abs(q.x) + abs(q.y)) * 0.7071 - coreR;

  float wVis = step(0.65 * px, max(p_width * 0.5, 0.75 * PIXEL));
  float cStar = fill(dStar) * wVis;
  float cInner = fill(dInner) * wVis;
  float cCore = fill(dCore) * wVis;

  float bloom = (1.0 - flatMode) * EDGE * 0.58 * max(
    halo(max(dStar, 0.0), p_width * 1.9 + 0.05),
    halo(max(dCore, 0.0), coreR * 1.4 + 0.06)
  ) * (1.0 - smoothstep(0.88, 1.0, r));

  float solid = max(max(cStar, cInner), cCore);
  float cover = max(solid, bloom);

  vec3 colStar = inked(mix(c0, c2, smoothstep(0.15, p_radius, r)), dStar * 1.15);
  vec3 colInner = inked(c2, dInner * 1.25);
  vec3 colCore = inked(c1, dCore * 1.35);

  vec3 rgb = mix(c0, colStar, clamp(cStar, 0.0, 1.0));
  rgb = mix(rgb, colInner, clamp(cInner * (1.0 - cCore), 0.0, 1.0));
  rgb = mix(rgb, colCore, clamp(cCore, 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});
