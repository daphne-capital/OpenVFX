// Shapes for rippling water caustics on a floor or wall: a cellular light web whose cells stretch, split
// and rejoin seamlessly over every loop period, plus a soft ambient pool-light wash underneath.
import { defineShape } from '../core/define.ts';

/**
 * A rippling net of caustic light lines generated from wave-warped cellular Voronoi ridges.
 * Feature points orbit on closed paths over U * 2π * cycles (integer cycles) so looping layers repeat with
 * zero seam. c0 is the hot ridge core and bright knots, c1 the main caustic band, c2 the outer glow.
 */
export const causticWeb = defineShape({
  name: 'caustic-web',
  about: 'A shifting cellular web of bright water-caustic lines that stretches, splits and rejoins seamlessly.',
  params: {
    cells: 3.2, cycles: 1, width: 0.14, warp: 1, strength: 1, spin: 0, offset: 0, radius: 0.86,
  },
  glsl: `vec2 causticPoint(vec2 cell, float ph, float seedOff) {
  vec2 c = mod(cell + 40.0, 80.0);
  float h0 = hash21(c + seedOff);
  float h1 = hash21(c + seedOff + 17.3);
  float dir = h1 > 0.5 ? 1.0 : -1.0;
  float a0 = h0 * 6.2831853 + ph * dir;
  float a1 = h1 * 6.2831853 - ph * dir;
  return cell + 0.5 + 0.38 * vec2(cos(a0), sin(a1));
}
// Distance to the nearest Voronoi cell border (d2 - d1) and knot proximity (d3 - d1).
// Outer loop runs 3 steps; inner 3 offsets are unrolled to stay well within the shader loop cap.
vec2 causticCell(vec2 p, float ph, float seedOff) {
  vec2 g = floor(p);
  float d1 = 9.0;
  float d2 = 9.0;
  float d3 = 9.0;
  for (int j = -1; j <= 1; j++) {
    float fj = float(j);
    vec2 p0 = causticPoint(g + vec2(-1.0, fj), ph, seedOff) - p;
    float l0 = dot(p0, p0);
    if (l0 < d1) { d3 = d2; d2 = d1; d1 = l0; } else if (l0 < d2) { d3 = d2; d2 = l0; } else if (l0 < d3) { d3 = l0; }

    vec2 p1 = causticPoint(g + vec2(0.0, fj), ph, seedOff) - p;
    float l1 = dot(p1, p1);
    if (l1 < d1) { d3 = d2; d2 = d1; d1 = l1; } else if (l1 < d2) { d3 = d2; d2 = l1; } else if (l1 < d3) { d3 = l1; }

    vec2 p2 = causticPoint(g + vec2(1.0, fj), ph, seedOff) - p;
    float l2 = dot(p2, p2);
    if (l2 < d1) { d3 = d2; d2 = d1; d1 = l2; } else if (l2 < d2) { d3 = d2; d2 = l2; } else if (l2 < d3) { d3 = l2; }
  }
  float r1 = sqrt(d1);
  return vec2(sqrt(d2) - r1, sqrt(d3) - r1);
}
vec4 shape(vec2 uv) {
  float on = step(0.008, p_width) * step(0.01, p_strength);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float cycles = floor(p_cycles + 0.5);
  float ph = U * 6.2831853 * cycles;

  // Softly undulating patch boundary that vanishes well inside uv = ±1 so the quad never clips.
  float edgeWave = 0.04 * sin(ang * 4.0 + ph + PLAY * 6.283) + 0.024 * cos(ang * 7.0 - ph);
  float rMask = r + edgeWave;
  float softMask = 1.0 - smoothstep(p_radius * 0.42, p_radius + 0.06, rMask);
  // T belongs to the play, so the boundary opens only once even as U repeats.
  // Ease the area of the patch over the first few stepped drawings.
  float spread = p_radius * sqrt(smoothstep(0.0, 0.42, T));
  float hardMask = fillw(rMask - spread * 0.92, 0.25) * smoothstep(0.0, 0.08, spread);
  float mask = mix(hardMask, softMask, EDGE) * (1.0 - smoothstep(0.92, 0.99, max(abs(uv.x), abs(uv.y))));

  // When there are only a few pixels per cell, ease the frequency down as well
  // as keeping a full stroke. A very dense flat net would otherwise become a solid disc.
  float pixelSpan = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float density = pixelSpan * p_cells * (1.0 - 0.35 * EDGE);
  float cells = p_cells / sqrt(1.0 + 49.0 * density * density);
  vec2 q = rot2(p_spin) * uv * cells;
  // Liquid two-frequency wave warp bends straight cell walls into flowing, organic water caustics.
  float wAmp = p_warp * 0.42;
  vec2 flow = vec2(
    sin(q.y * 1.45 + ph + PLAY * 6.283) * 0.65 + cos(q.x * 1.15 - q.y * 0.7 - ph) * 0.35,
    cos(q.x * 1.45 - ph + PLAY * 11.3) * 0.65 + sin(q.y * 1.15 + q.x * 0.7 + ph) * 0.35
  );
  vec2 p = q + flow * wAmp;

  float seedOff = mod(PLAY * 43.0 + p_offset * 19.7, 61.0);
  vec2 cell = causticCell(p, ph, seedOff);
  float edge = cell.x;
  float knot = cell.y;

  // The difference of the two nearest distances changes by up to twice the
  // travelled distance. Keep a connected ridge even in a tiny hard-edged patch.
  float lineWeight = mix(0.45 + 0.55 * p_strength, 1.0, EDGE);
  float brush = p_width * lineWeight;
  float span = pixelSpan * cells * mix(2.08, 0.88, EDGE);
  float w = sqrt(brush * brush + span * span);

  // Soft themes: glowing wavy filaments with bright hot cores and luminous ridge intersections.
  float softRibbon = pow(clamp(1.0 - edge / max(w * 2.15, 0.001), 0.0, 1.0), 1.85);
  float softCore = pow(clamp(1.0 - edge / max(w * 0.82, 0.001), 0.0, 1.0), 2.3);
  float softKnot = pow(clamp(1.0 - knot / max(w * 2.5, 0.001), 0.0, 1.0), 2.1);

  // Flat themes (toon & pixel): crisp cel-shaded water-light ribbons with bright core knots, no fog.
  float flatRibbon = fillw((edge - w * 0.62) / max(cells, 1.0), 0.08);
  float flatCore = fillw((edge - w * 0.26) / max(cells, 1.0), 0.06);
  float flatKnot = fillw((knot - w * 1.1) / max(cells, 1.0), 0.08);

  float ribbon = mix(flatRibbon, softRibbon, EDGE);
  float core = mix(max(flatCore, flatKnot * 0.9), clamp(softCore + softKnot * 0.75, 0.0, 1.0), EDGE);
  float haloA = EDGE * 0.42 * pow(clamp(1.0 - edge / max(w * 4.0, 0.001), 0.0, 1.0), 2.0);

  float cover = clamp(max(ribbon, haloA) * mix(1.0, p_strength, EDGE), 0.0, 1.0) * mask * on;
  vec3 lineRgb = mix(c1, c0, clamp(core / max(ribbon, 0.05), 0.0, 1.0));
  vec3 rgb = mix(c2, lineRgb, clamp(ribbon / max(max(ribbon, haloA), 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A subtle ambient pool of refracted light beneath the caustic web. Drawn on soft themes as a gentle
 * luminous wash; fades smoothly to zero well inside the quad border.
 */
export const causticPool = defineShape({
  name: 'caustic-pool',
  about: 'A soft shimmering floor pool wash sitting beneath water caustic webs.',
  params: { radius: 0.84, cycles: 1, glow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float on = step(0.01, p_radius) * step(0.01, p_glow);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = U * 6.2831853 * floor(p_cycles + 0.5);
  float wobble = 0.035 * sin(ang * 4.0 + ph + PLAY * 6.283) + 0.02 * cos(ang * 7.0 - ph);
  float a = (1.0 - smoothstep(0.0, p_radius + 0.08, r + wobble))
          * (0.42 + 0.58 * (1.0 - smoothstep(0.1, p_radius, r)))
          * 0.34 * p_glow * (1.0 - smoothstep(0.90, 0.99, max(abs(uv.x), abs(uv.y)))) * on;
  vec3 rgb = mix(c1, c0, 1.0 - smoothstep(0.0, p_radius, r));
  return vec4(rgb, a);
}`,
});
