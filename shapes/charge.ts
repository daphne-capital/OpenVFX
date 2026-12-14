// Shapes for charge effects: a growing, flickering energy orb that reads cleanly in glowing, inked and pixel themes.
import { defineShape } from '../core/define.ts';

/**
 * A flickering ball of gathered energy: a hot inner core (c1) with subtle starburst scintillation, a plasma body (c0)
 * shaded toward a deeper outer rim (c2), organic flickering corona ripples along its edge, and a soft outer halo on
 * glowing themes. Loop phases are whole turns per `cycles` so a 1 s growing copy (`cycles: 1`) hands off seamlessly to
 * a 2 s standing copy (`cycles: 2`). Keep `cool` at 1 while holding and scale toward 0 via `close.p` to flare white-hot.
 */
export const chargeOrb = defineShape({
  name: 'charge-orb',
  about: 'A flickering energy orb with a hot c1 core, c0 plasma body, c2 outer rim and soft halo on glowing themes.',
  params: {
    /** Base orb radius as a fraction of the quad half-size; leaves room outside for corona flicker and soft glow. */
    radius: 0.54,
    /** Hot inner core radius as a fraction of the orb radius. */
    core: 0.52,
    /** Flicker and corona agitation strength; 0 draws a calm, smooth orb. */
    flicker: 1,
    /** Primary harmonic count for corona flicker; rounded to a whole number so the circle has no seam. */
    lobes: 5,
    /** Whole flicker cycles per layer period: 1 for a 1 s intro, 2 for a 2 s loop keeps speed and phase matched. */
    cycles: 2,
    /** 1 while gathering normally; scale toward 0 via close.p to flare the orb white-hot before it pops. */
    cool: 1,
    /** Constant per-play phase offset, 0..1. */
    phase: 0,
    /** Soft outer halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float soft = smoothstep(0.15, 0.5, EDGE);
  float lobes = max(3.0, floor(p_lobes + 0.5));
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float t1 = 6.2831853 * (U * cyc + p_phase);
  float t2 = 6.2831853 * (U * cyc * 2.0 - p_phase * 1.37);
  float t3 = 6.2831853 * (U * cyc * 3.0 + p_phase * 0.73);
  float flare = clamp(1.0 - p_cool, 0.0, 1.0);
  float flk = p_flicker;

  // Irregular plasma flicker along the rim: asymmetric harmonics avoid a stiff gear-like polygon in flat themes.
  float w1 = sin(ang * lobes + t1) * (0.65 + 0.35 * sin(ang * 2.0 - t2));
  float w2 = sin(ang * (lobes + 3.0) - t2) * 0.65;
  float w3 = sin(ang * 3.0 + t3) * 0.45;
  float pulse = 0.6 * sin(t2) + 0.4 * sin(t3 + 1.1);
  // Keep silhouette perturbation subtler on flat inked themes so the orb reads as a hot round ball, not a flower.
  float rimScale = mix(0.032, 0.052, soft);
  float rimBump = (w1 + 0.6 * w2 + 0.45 * w3) * rimScale * flk * p_radius;
  float rad = p_radius * (1.0 + 0.06 * flk * pulse) + rimBump;
  float d = r - rad;

  // Hot flickering inner core with subtle star-like scintillation as energy compresses.
  float glint = pow(max(0.0, cos(ang * 4.0 + t1 * 0.5)), 6.0) * 0.12 * clamp(flk, 0.0, 1.5);
  float coreR = p_radius * clamp(p_core * (1.0 + 0.1 * flk * pulse + glint) + 0.46 * flare, 0.14, 0.98);
  float dCore = r - coreR;

  // Crisp filled body in every theme, plus a soft outer halo on glowing themes that tapers before the quad edge.
  float body = fill(d);
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);
  float glowA = soft * p_bloom * 0.68 * halo(max(d, 0.0), max(0.36, 0.96 - p_radius)) * edgeFade;
  float a = max(body, glowA);

  // Colour bands: smooth incandescent gradient on soft themes, crisp stepped core and rim on flat themes.
  float tCore = mix(fillw(dCore, 0.55), 1.0 - smoothstep(coreR * 0.22, rad * 0.9, r), soft);
  float tRim = smoothstep(rad * 0.55, rad, r);
  vec3 bodyCol = mix(c0, c2, tRim * 0.7 * (1.0 - flare));
  bodyCol = mix(bodyCol, c1, clamp(tCore + flare * 0.72, 0.0, 1.0));

  // Subtle churning energy inside the ball on soft themes, zero at r=0 to avoid any origin pinch.
  float swirl = 0.5 + 0.5 * sin(ang * 3.0 + r * 9.0 - t1);
  bodyCol = mix(bodyCol, c1, soft * 0.22 * swirl * clamp(flk, 0.0, 1.5) * smoothstep(0.0, rad * 0.35, r) * (1.0 - tRim));

  vec3 col = mix(c0, inked(bodyCol, d), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
