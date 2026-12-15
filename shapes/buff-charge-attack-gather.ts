// Shapes for buff.charge-attack-gather: a swirling pulsing charge orb and a surrounding crown of converging intake arcs.
// Both shapes read U (0..1 per layer period) with whole-turn spin so sustained loops repeat without a jump.
import { defineShape } from '../core/define.ts';

/**
 * A pulsing charge orb: swirling plasma in c0 and c1, a hot pulsing c2 core, and a soft outer corona on glowing themes.
 * Flat themes draw a crisp inked sphere with clean energy bands and no see-through halo.
 */
export const chargeOrb = defineShape({
  name: 'buff-charge-attack-gather-charge-orb',
  about: 'A swirling, pulsing energy orb with c0 plasma, c1 swirl bands and shell, and a hot c2 core.',
  params: {
    /** Orb edge as a fraction of the quad half-size; leaves room outside for the soft corona. */
    radius: 0.62,
    /** Hot inner core radius as a fraction of radius. */
    core: 0.36,
    /** Number of swirling plasma bands. Rounded to a whole number. */
    arms: 3,
    /** How tightly the plasma bands spiral inward. */
    swirl: 3.6,
    /** Whole turns per layer period, read from U. Keep integer for seamless loops. */
    spin: 1,
    /** Extra angle offset in turns, animated on opening or closing. */
    turn: 0,
    /** Constant per-play angle in turns. */
    phase: 0,
    /** Strength of the soft outer corona on glowing themes. */
    glow: 1,
    /** Extra heat expansion of the core, 0..1. */
    hot: 0.4,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = max(p_radius, 0.01);
  float rn = r / rad;
  float ang = atan(uv.y, uv.x);
  float arms = max(1.0, floor(p_arms + 0.5));
  float rot = 6.2831853 * (p_spin * U + p_turn + p_phase);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  // Swirling inward energy bands inside the sphere.
  float wave = 0.5 + 0.5 * cos(arms * (ang - rot) - p_swirl * log(max(rn, 0.04)));
  vec2 puv = rot2(-rot) * uv * 2.6 + 2.3;
  float n = fbm(puv);

  float d = r - rad;
  float bodyA = fill(d);

  // Secondary bands and containment shell give c1 a clear share on both soft and flat themes.
  float bandFlat = step(0.46, wave * 0.74 + rn * 0.32);
  float bandSoft = smoothstep(0.28, 0.72, wave * 0.76 + rn * 0.30);
  float band = mix(bandFlat, bandSoft, softOn);
  float shell = mix(step(0.75, rn), smoothstep(0.64, 0.94, rn), softOn);
  float secMix = clamp(max(band * 0.85, shell * 0.92), 0.0, 1.0);
  vec3 body = mix(c0, c1, secMix);

  // Subtle churning texture inside the plasma.
  float tex = mix(0.92 + 0.16 * step(0.48, n), 0.76 + 0.44 * n, softOn);
  body *= tex;

  // Hot incandescent nucleus.
  float coreR = p_core * (0.78 + 0.36 * p_hot);
  float coreFlat = fill((rn - coreR) * rad);
  float coreSoft = 1.0 - smoothstep(coreR * 0.38, coreR * 1.48, rn);
  float coreMask = mix(coreFlat, coreSoft, softOn);
  vec3 col = mix(body, c2, clamp(coreMask * (0.88 + 0.25 * p_hot), 0.0, 1.0));

  // Soft outer corona only on glowing themes, fading to zero well before the quad edge.
  float edgeFade = 1.0 - smoothstep(0.82, 0.98, r);
  float corona = softOn * p_glow * 0.72 * halo(max(d, 0.0), 0.32) * edgeFade;
  float a = max(bodyA, corona);
  vec3 haloCol = mix(c0, c1, smoothstep(0.0, 0.32, max(d, 0.0)));
  vec3 rgb = mix(haloCol, inked(col, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Converging energy crown around the charge orb: orbital intake arcs with inward-pointing darts in c0 and c2,
 * backed by a soft c1/c0 palm glow cushion on glowing themes. Flat themes draw crisp inked arcs that vanish
 * cleanly as width thins to zero.
 */
export const chargeCrown = defineShape({
  name: 'charge-crown',
  about: 'Curved intake arcs with inward darts around a charge orb, plus a soft palm glow on glowing themes.',
  params: {
    /** Radius of the orbital arcs as a fraction of the quad half-size. */
    radius: 0.72,
    /** Full thickness of the arcs in quad half-size units. */
    width: 0.085,
    /** Number of orbital arcs around the orb. Rounded to a whole number. */
    arcs: 3,
    /** Fraction of each sector covered by an arc (0.12..0.42). */
    span: 0.28,
    /** Length of the inward-pointing energy dart at the midpoint of each arc. */
    spike: 0.16,
    /** Whole turns per layer period, read from U. Keep integer for seamless loops. */
    spin: -1,
    /** Extra angle offset in turns. */
    turn: 0,
    /** Constant per-play angle in turns. */
    phase: 0,
    /** Strength of the soft radial palm glow cushion on glowing themes. */
    aura: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float arcs = max(2.0, floor(p_arcs + 0.5));
  float rot = 6.2831853 * (p_spin * U + p_turn + p_phase);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  // Sector-local angle wrapped to [-cell/2, cell/2].
  float cell = 6.2831853 / arcs;
  float a = mod(ang - rot + cell * 0.5, cell) - cell * 0.5;
  float absA = abs(a);
  float span = cell * clamp(p_span, 0.12, 0.42);

  // Exact SDF to the circular arc segment at radius p_radius.
  vec2 pArc = vec2(r * cos(absA), r * sin(absA));
  vec2 sc = vec2(cos(span), sin(span));
  float dArc = (absA < span) ? abs(r - p_radius) : length(pArc - p_radius * sc);
  float tip = 1.0 - 0.42 * pow(clamp(absA / max(span, 0.01), 0.0, 1.0), 2.0);
  float hw = max(p_width * 0.5 * tip, 0.5 * PIXEL);
  float dBand = dArc - hw;

  // Inward-pointing energy dart at the middle of each arc.
  float dartX = p_radius - r;
  float dartLen = max(p_spike, 0.01);
  float dartT = clamp(dartX / dartLen, 0.0, 1.0);
  float dartW = max(p_width * 0.55 * (1.0 - dartT), 0.35 * PIXEL);
  float inFront = step(0.0, cos(a));
  float dDartRaw = max(abs(r * sin(a)) - dartW, max(-dartX, dartX - dartLen));
  float dDart = mix(2.0, dDartRaw, inFront);

  float dShape = min(dBand, dDart);

  // Drop sub-pixel scraps cleanly on flat themes, and hide zero-width arcs cleanly on soft themes.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float solidVis = mix(step(0.65 * px, p_width * 0.5), smoothstep(0.0, 0.006, p_width), softOn);
  float bodyA = fill(dShape) * solidVis;

  // Soft halo around the arcs and a radial palm glow cushion (soft themes only).
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float arcHalo = softOn * 0.58 * halo(max(dShape, 0.0), p_width * 2.2 + 0.05) * edgeFade * solidVis;
  float palmAura = softOn * p_aura * 0.46 * pow(clamp(1.0 - r / 0.95, 0.0, 1.0), 1.65) * edgeFade;
  float alpha = clamp(max(bodyA, max(arcHalo, palmAura)), 0.0, 1.0);

  // Keep ink outline proportional so thin arcs stay coloured in toon.
  float inkD = dShape * max(1.0, 0.085 / max(p_width * 0.5, 1e-4));
  float hotCore = clamp(1.0 - dArc / max(hw, 0.001), 0.0, 1.0) * 0.45;
  vec3 arcCol = inked(mix(c0, c2, hotCore), inkD);
  // Arc halo stays vivid c0 (accent) so a three-colour recolour shows its third colour prominently.
  vec3 auraCol = mix(c0, c1, 0.35 * smoothstep(0.25, 0.85, r));
  float arcWeight = clamp(max(bodyA, arcHalo) / max(alpha, 1e-4), 0.0, 1.0);
  vec3 haloRgb = mix(auraCol, c0, clamp(arcHalo / max(alpha, 1e-4), 0.0, 1.0));
  vec3 rgb = mix(haloRgb, arcCol, clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0) * arcWeight);
  return vec4(rgb, alpha);
}`,
});
