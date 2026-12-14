// Ground stomp shapes: a radial impact fracture ring (`stompCrack`) under a giant's foot, and a
// thin dual-pulse seismic wave (`tremorRing`) travelling outward along the floor.
//
// Loop-free analytical SDFs, WGSL-safe identifiers, no literal colours, and a `solid` mode for flat
// themes (toon, pixel) so every shape leaves by thinning cleanly to zero with no alpha ghosts.
import { defineShape } from '../core/define.ts';

export const stompCrack = defineShape({
  name: 'stomp-crack',
  about:
    'Radial ground fractures and an impact rim under a heavy footstep: c0 crack body, c1 rim highlight, c2 inner fissure accent.',
  params: {
    /** Outer reach of the cracks as a share of the quad half-size. */
    reach: 0.78,
    /** Inner stomp rim radius as a share of the quad half-size. */
    rim: 0.24,
    /** Number of radial cracks around the foot (0 draws the impact rim only). Rounded to a whole number. */
    cracks: 7,
    /** Half-width of the cracks and rim in quad uv units; animate down to 0 to close cleanly. */
    width: 0.024,
    /** Constant per-play rotation/seed offset, 0..1. */
    phase: 0,
    /** 1 for flat themes with no see-through paint; 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float edgeFade = 1.0 - smoothstep(0.88, 0.98, r);
  float wOn = step(0.0022, p_width);

  // Stomp footprint compression rim right under the foot.
  float dRim = abs(r - p_rim);
  float wRim = max(p_width * 1.15, mix(0.0, max(1.35 * px, 0.85 * PIXEL), S));
  float aRim = mix(
    max(stroke(dRim, p_width * 1.15), EDGE * 0.55 * halo(dRim, p_width * 3.8 + 0.02)),
    stroke(dRim, wRim),
    S
  );

  // Radial jagged cracks folded into angular sectors (loop-free, supports any crack count).
  float cnt = floor(p_cracks + 0.5);
  float hasCracks = step(0.5, cnt);
  float ang = atan(uv.y, uv.x) + p_phase * 6.2831853;
  float sec = 6.2831853 / max(cnt, 1.0);
  float idx = floor(ang / sec + 0.5);
  float localA = ang - idx * sec;

  // Deterministic per-crack length and angular zigzag kink so fractures read as jagged stone cracks.
  float h1 = hash21(vec2(mod(idx + 32.0, 64.0), floor(p_phase * 97.0)));
  float h2 = hash21(vec2(mod(idx + 51.0, 64.0), floor(p_phase * 73.0) + 11.0));
  float len = p_reach * (0.68 + 0.32 * h1);
  float zig = (abs(fract(r * 3.4 + h2) - 0.5) - 0.25) * 0.14;
  float kink = zig * smoothstep(p_rim * 0.65, p_rim * 1.6, r);
  float perp = abs(localA * max(r, 0.01) + kink);

  // Taper crack width from bold near the foot to a sharp tip at len.
  float along = clamp((r - p_rim * 0.75) / max(len - p_rim * 0.75, 0.05), 0.0, 1.0);
  float inSpan = step(p_rim * 0.68, r) * step(r, len);
  float tip = 1.0 - along * 0.72;
  float wCrack = p_width * 0.95 * tip;
  float wCrackS = max(wCrack, max(1.25 * px, 0.82 * PIXEL));

  float aCrackSoft = max(stroke(perp, wCrack), EDGE * 0.52 * halo(perp, wCrack * 3.2 + 0.016)) * (1.0 - smoothstep(len - 0.08, len, r)) * smoothstep(p_rim * 0.55, p_rim * 0.85, r);
  float aCrackFlat = stroke(perp, wCrackS) * inSpan * step(0.0025, wCrack);
  float aCrack = mix(aCrackSoft, aCrackFlat, S) * hasCracks;

  float aTot = clamp(max(aRim, aCrack) * wOn * edgeFade, 0.0, 1.0);
  vec3 crackCol = mix(c2, c0, smoothstep(0.0, 0.55, along));
  vec3 rimCol = mix(c1, c0, 0.42);
  vec3 col = mix(crackCol, rimCol, clamp(aRim / max(max(aRim, aCrack), 1e-4), 0.0, 1.0));
  float dInk = min(dRim - wRim, perp - wCrackS);
  float inkD = dInk * max(1.0, 0.09 / max(wRim, 1e-4));
  return vec4(inked(col, inkD), aTot);
}`,
});

export const tremorRing = defineShape({
  name: 'tremor-ring',
  about:
    'A thin seismic shockwave travelling outward along the floor, with a delicate trailing tremor ring behind it.',
  params: {
    /** Leading seismic ring radius as a share of the quad half-size. */
    radius: 0.75,
    /** Half-width of the leading ring in quad uv units; animate to 0 to leave cleanly in flat themes. */
    width: 0.024,
    /** Radial gap behind the leading wave for the secondary tremor ripple. */
    trailGap: 0.14,
    /** 1 for flat themes with no see-through paint; 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float edgeFade = 1.0 - smoothstep(0.90, 0.99, r);
  float on = step(0.0024, p_width);

  // Leading thin seismic ring: unbroken in flat themes until cut cleanly to zero.
  float dLead = abs(r - p_radius);
  float wLead = max(p_width, mix(0.0, max(1.75 * px, 0.85 * PIXEL), S));
  float aLead = mix(
    max(stroke(dLead, p_width), EDGE * 0.60 * halo(dLead, p_width * 4.0 + 0.022)),
    stroke(dLead, wLead),
    S
  );

  // Subtle trailing tremor ripple behind the main wave.
  float rTrail = max(0.0, p_radius - p_trailGap);
  float trailOn = step(0.08, rTrail) * step(0.0040, p_width);
  float dTrail = abs(r - rTrail);
  float wTrail = max(p_width * 0.60, mix(0.0, max(1.50 * px, 0.80 * PIXEL), S));
  float aTrail = mix(
    max(stroke(dTrail, p_width * 0.60), EDGE * 0.45 * halo(dTrail, p_width * 3.0 + 0.016)) * 0.72,
    stroke(dTrail, wTrail),
    S
  ) * trailOn;

  float aTot = clamp(max(aLead, aTrail) * on * edgeFade, 0.0, 1.0);
  float coreBand = 1.0 - smoothstep(0.0, max(wLead * 0.65, 1e-4), dLead);
  vec3 leadCol = mix(c0, c2, coreBand * 0.55);
  vec3 col = mix(c1, leadCol, clamp(aLead / max(max(aLead, aTrail), 1e-4), 0.0, 1.0));
  float dInk = min(dLead - wLead, dTrail - wTrail);
  float inkD = dInk * max(1.0, 0.095 / max(wLead, 1e-4));
  return vec4(inked(col, inkD), aTot);
}`,
});
