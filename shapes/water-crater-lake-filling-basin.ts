// Shapes for water.crater-lake-filling-basin: sculpted terraced crater bowl and deep mirror-smooth lake sheet.
// Pure WGSL-portable GLSL ES 3.00: no loops over 8 steps, no textures, no NaN/Inf, colours purely from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Bowl-shaped volcanic crater with sculpted radial cliff gullies and stepped inner terraces that light up in sequence
 * as each creeping water band climbs the wall.
 * c0: deep shadowed terraced rock wall (secondary), c1: sunlit outer crater rim & upper ledges (primary), c2: illuminated wet terrace lip (accent).
 */
export const craterBasinRim = defineShape({
  name: 'crater-basin-rim',
  about:
    'A sculpted bowl-shaped crater rim with radial gullies and stepped inner ledges that catch pale light as rising water bands climb. ' +
    'c0 is the shadowed rocky bowl wall, c1 the sunlit rim crest and terrace flats, c2 the illuminated wet band climbing each ledge.',
  params: {
    /** Outer crater rim radius in uv units. */
    radius: 0.92,
    /** Inner lake shoreline radius as a share of outer rim radius (0.38..0.82). */
    level: 0.62,
    /** Number of stepped inner crater ledges (2..7). */
    terraces: 4,
    /** Whole creeping rise cycles per loop period (rounded to integer for seamless looping). */
    cycles: 2,
    /** Brightness of the illuminated wet terrace rim line (0.25..1.8). */
    sheen: 1,
    /** Per-play organic crater irregularity seed 0..1. */
    phase: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
// Organic volcanic crater silhouette factor around angle a.
float crRimMod(float a, float s) {
  return 0.92
    + 0.048 * sin(3.0 * a + s * 6.2831853)
    + 0.032 * cos(5.0 * a - s * 4.712389)
    + 0.02 * sin(9.0 * a + s * 9.424778);
}

vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float modR = crRimMod(ang, p_phase);
  float outerR = p_radius * modR;
  float waterR = outerR * clamp(p_level, 0.35, 0.86);

  float dOuter = r - outerR;
  float body = fillw(dOuter, 0.45);
  float softOuter = (1.0 - S) * EDGE * 0.16 * halo(max(dOuter, 0.0), 0.055);
  float a = max(body, softOuter);
  if (a < 0.005) return vec4(c0, 0.0);

  // Normalized radius from lake shoreline (0) to outer crater rim crest (1).
  float h = clamp(r / max(outerR, 0.1), 0.0, 1.0);
  float wallSpan = max(outerR - waterR, 0.08);
  float wallT = clamp((r - waterR) / wallSpan, 0.0, 1.0);
  float steps = clamp(floor(p_terraces + 0.5), 2.0, 7.0);

  // Stepped geological ledges ringing the inner wall: distinct dark riser face + lighter terrace shelf.
  float ledgePos = wallT * steps;
  float ledgeFrac = fract(ledgePos);
  float ledgeIdx = floor(ledgePos) / steps;
  // Crisp terrace step riser (shadowed drop-off) vs flat shelf.
  float riser = smoothstep(0.06, 0.24, ledgeFrac) * (1.0 - smoothstep(0.45, 0.65, ledgeFrac));
  float ledgeRimW = max(0.08, 1.35 * px * steps / max(wallSpan, 0.15));
  float ledgeLip = 1.0 - smoothstep(0.0, ledgeRimW, abs(ledgeFrac - 0.18));

  // Sculpted radial crater gullies & rock facets descending down the inner wall.
  float gully = 0.5 + 0.5 * sin(ang * 14.0 + vnoise(uv * 6.5 + vec2(p_phase * 9.0, 2.3)) * 2.6);
  float rockFacet = vnoise(uv * 12.0 + vec2(p_phase * 15.0, 4.7));

  // Bowl 3D lighting: sun from upper-left illuminates the lower-right inner wall and darkens the upper-left inner cliff.
  vec2 dir = uv / max(r, 1e-4);
  float innerSun = 0.5 + 0.5 * dot(dir, vec2(0.62, -0.78));
  float outerRimCrest = smoothstep(0.82, 0.93, wallT) * (1.0 - smoothstep(0.95, 1.0, wallT));

  // Creeping wet band climbs smoothly up the inner crater wall an integer number of times per loop period.
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float creep = fract(U * cyc);
  float creepT = mix(0.04, 0.92, creep);
  float wetZone = 1.0 - smoothstep(creepT - 0.05, creepT + 0.05, wallT);
  float bandW = max(0.11, 1.85 * px / max(wallSpan, 0.15));
  float creepLine = (1.0 - smoothstep(0.0, bandW, abs(wallT - creepT))) * (0.25 + 0.75 * sin(creep * 3.14159265));
  float wallMask = smoothstep(0.0, 0.05, wallT) * (1.0 - smoothstep(0.95, 1.0, wallT));

  // Base sculpted crater wall: dark shadowed stone (c0) stepping up to sunlit upper rim ledges (c1).
  float bowlShade = clamp(
    0.12 + 0.34 * ledgeIdx + 0.22 * innerSun * (0.4 + 0.6 * wallT) + 0.14 * gully * (1.0 - S * 0.4) + 0.08 * rockFacet,
    0.0,
    0.82
  );
  // Darken each terrace riser so concentric stepped walls read boldly even at small sizes.
  bowlShade *= (1.0 - 0.36 * riser);
  // Wet rock below the creeping meniscus turns slightly deeper and glossier.
  bowlShade *= (1.0 - 0.22 * wetZone * wallMask);
  vec3 col = mix(c0, c1, bowlShade);

  // Sunlit rocky rim crest ridge along the outer crater edge.
  col = mix(col, c1, outerRimCrest * (0.35 + 0.45 * (1.0 - innerSun)));

  // Luminous pale creeping waterline lighting up each stepped terrace lip in c2 (accent) as it climbs.
  float sheenAmt = clamp(p_sheen, 0.25, 1.8);
  float terraceCatch = ledgeLip * (0.34 + 0.66 * creepLine) * wallMask * clamp(sheenAmt * 0.92, 0.35, 1.25);
  float waveGlow = creepLine * wallMask * clamp(0.75 * sheenAmt, 0.42, 1.0);
  // In flat/pixel themes quantize the creeping light band into a crisp readable stroke.
  float lit = mix(clamp(terraceCatch + waveGlow, 0.0, 0.96), step(0.3, terraceCatch + waveGlow) * 0.95, S);
  col = mix(col, c2, lit);

  return vec4(inked(col, dOuter), a);
}
`,
});

/**
 * Mirror-smooth glassy lake sheet filling the crater floor with crisp slanted sky-reflection bands,
 * dark mirrored inner crater cliffs, and luminous concentric waterline bands creeping outward.
 * c0: deep calm mirror water (primary), c1: crisp sky-reflection sheen & meniscus highlight (core), c2: creeping waterline glow & luminous sky tint (accent).
 */
export const craterGlassSheet = defineShape({
  name: 'crater-glass-sheet',
  about:
    'A deep mirror-smooth crater lake sheet reflecting the sky and cliffs, with crisp creeping meniscus rings and slanted glass sheen. ' +
    'c0 is the deep mirror water, c1 the bright sky-reflection sheen, c2 the creeping pale waterline and sky reflection edge.',
  params: {
    /** Outer water shoreline radius in uv units. */
    radius: 0.58,
    /** Strength and breadth of the slanted sky-reflection sheen (0.25..1.8). */
    sheen: 1,
    /** Whole creeping meniscus wave cycles per loop period (rounded to integer for seamless looping). */
    cycles: 2,
    /** Strength of gentle cliff-reflection wobble and inflow wave rings (0..2). */
    ripples: 1,
    /** Per-play organic shoreline irregularity seed 0..1 (matches craterBasinRim). */
    phase: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float crWaterMod(float a, float s) {
  return 0.92
    + 0.048 * sin(3.0 * a + s * 6.2831853)
    + 0.032 * cos(5.0 * a - s * 4.712389)
    + 0.02 * sin(9.0 * a + s * 9.424778);
}

vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float shoreR = p_radius * crWaterMod(ang, p_phase);

  // Visible creeping swell as the mirror sheet pushes a finger's width higher up the crater wall each wave.
  float creep = fract(U * cyc);
  float swell = 0.035 * sin(creep * 3.14159265);
  float activeR = shoreR + swell;
  float d = r - activeR;

  float body = fillw(d, 0.42);
  float rimHalo = (1.0 - S) * EDGE * 0.42 * halo(max(d, 0.0), 0.055 * clamp(p_sheen, 0.3, 1.8));
  float a = max(body, rimHalo);
  if (a < 0.005) return vec4(c0, 0.0);

  float rn = clamp(r / max(activeR, 0.1), 0.0, 1.0);
  vec2 q = uv / max(activeR, 0.1);

  // Subtle depth gradient: deeper calmer glass in the middle, brighter shallow reflection toward the meniscus shore.
  float depth = smoothstep(0.0, 0.92, rn);
  vec3 col = mix(c0 * 0.78, c0, 0.35 + 0.65 * depth);

  // Inverted inner crater cliff silhouette reflected along the upper curved half of the mirror lake.
  float ripAmt = clamp(p_ripples, 0.0, 2.0);
  float wobble = 0.032 * ripAmt * sin(q.y * 9.0 - TAU * U * cyc + p_phase * TAU);
  float cliffRidge = 0.22 + 0.14 * sin(q.x * 5.2 + p_phase * TAU) + 0.08 * cos(q.x * 11.0 - p_phase * 5.0);
  float cliffRefl = smoothstep(cliffRidge - 0.06, cliffRidge + 0.08, q.y + wobble) * smoothstep(0.32, 0.85, rn);
  col = mix(col, c0 * 0.56, cliffRefl * 0.62);

  // Crisp slanted glass sky-reflection sheen bands gliding smoothly across the mirror water.
  float sheenAmt = clamp(p_sheen, 0.2, 2.0);
  float along = dot(q, vec2(0.55, 0.835));
  float sweep = sin(TAU * U) * 0.28;
  float wMain = 0.09 + 0.085 * sheenAmt;
  float wSub = 0.038 + 0.025 * sheenAmt;
  float band1 = 1.0 - smoothstep(wMain * 0.3, wMain, abs(along - (0.08 + sweep) + wobble));
  float band2 = 1.0 - smoothstep(wSub * 0.3, wSub, abs(along + 0.36 - sweep * 0.6 - wobble * 0.8));
  float sheenMask = mix(
    clamp(band1 * 0.82 + band2 * 0.55, 0.0, 1.0),
    clamp(step(0.45, band1) * 0.9 + step(0.5, band2) * 0.6, 0.0, 1.0),
    S
  ) * clamp(0.35 + 0.5 * sheenAmt, 0.22, 0.95);

  // Two phased luminous meniscus rings rolling smoothly outward across the lake toward the crater rim.
  float w1 = fract(U * cyc);
  float w2 = fract(U * cyc + 0.5);
  float ringW = max(0.038, 1.45 * px / max(activeR, 0.15));
  float ring1 = (1.0 - smoothstep(0.0, ringW, abs(rn - mix(0.14, 0.97, w1)))) * sin(w1 * 3.14159265);
  float ring2 = (1.0 - smoothstep(0.0, ringW, abs(rn - mix(0.14, 0.97, w2)))) * sin(w2 * 3.14159265);
  float creepRings = clamp((ring1 + ring2) * (0.45 + 0.45 * ripAmt), 0.0, 1.0);
  creepRings = mix(creepRings, step(0.38, creepRings), S);

  // Apply creeping sky-tinted water rings in c2 (accent).
  col = mix(col, c2, clamp(creepRings * 0.82, 0.0, 0.9));

  // Apply slanted mirror sky-reflection bands in c2->c1 (keeps deep water contrasty without blowing out).
  vec3 sheenCol = mix(c2, c1, clamp(0.35 + 0.4 * sheenAmt, 0.0, 0.9));
  col = mix(col, sheenCol, clamp(sheenMask * 0.85, 0.0, 0.92));

  // Crisp luminous meniscus rim hugging the exact waterline where glass meets crater wall.
  float menW = max(0.052, 1.55 * px);
  float meniscus = 1.0 - smoothstep(0.0, menW, abs(d + menW * 0.42));
  float menGlint = 0.5 + 0.5 * cos(ang - TAU * U + p_phase * TAU);
  vec3 rimCol = mix(c2, c1, clamp(0.25 + 0.68 * menGlint * clamp(sheenAmt * 0.85, 0.35, 1.0), 0.0, 0.95));
  col = mix(col, rimCol, clamp(meniscus * 0.95, 0.0, 0.98));

  float inkD = d * max(1.0, 0.1 / max(menW, 1e-4));
  return vec4(inked(col, inkD), a);
}
`,
});
