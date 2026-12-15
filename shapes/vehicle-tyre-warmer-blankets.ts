// Shape for vehicle.tyre-warmer-blankets: a circular racing slick wrapped in a padded, quilted
// thermal tyre warmer blanket whose embedded heating element pulses beneath bold stitch seams.
import { defineShape } from '../core/define.ts';

export const tyreBlanket = defineShape({
  name: 'tyre-blanket',
  about:
    'A circular quilted tyre-warmer blanket strapped around a racing slick: padded c1 fabric baffles, ' +
    'pulsing c0 embedded heating elements glowing through the weave, and bold c2 stitch seams and cinch straps.',
  params: {
    /** Outer blanket radius inside uv (-1..1), kept <= 0.72 so soft halo never clips the quad. */
    radius: 0.7,
    /** Inner wheel rim cutout radius inside uv. */
    hole: 0.3,
    /** Whole heating swell pulses per period U for seamless loops. */
    cycles: 1,
    /** Strength of the internal heating element swell (0.4..1.8). */
    glowLevel: 1,
    /** Sharpness and prominence of the quilted stitch seams (0.3..2.0). */
    weave: 1,
    /** Number of radial quilted baffle panels around the blanket (6..16). */
    panels: 10,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float outerR = clamp(p_radius, 0.3, 0.72);
  float innerR = clamp(p_hole, 0.14, outerR * 0.65);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Seamless thermal pulse swell driven strictly by U and integer cycles (0 cool trough .. 1 hot peak).
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float swell = 0.5 - 0.5 * cos(U * 6.2831853 * cyc);
  float heat = clamp(p_glowLevel, 0.35, 1.9);
  float weaveC = clamp(p_weave, 0.25, 2.2);
  float nPanels = max(6.0, floor(p_panels + 0.5));

  // Quilted scallop around the outer blanket contour so it reads as padded fabric around a racing slick.
  float panelArg = (ang / 6.2831853 + 0.5) * nPanels;
  float panelFrac = fract(panelArg);
  float puff = 0.022 * sin(panelFrac * 3.14159265);
  float dOuter = r - (outerR + puff);
  float dInner = innerR - r;
  float d = max(dOuter, dInner);

  // Normalised radial position across the blanket width (0 inner rim .. 1 outer tread edge).
  float rNorm = clamp((r - innerR) / max(outerR - innerR, 0.08), 0.0, 1.0);

  // Bold quilted baffle stitch grid: radial seams + concentric channel seam + subtle diamond bias.
  float seamScale = 0.75 + 0.35 * clamp(weaveC, 0.3, 2.0);
  float radSeamD = min(panelFrac, 1.0 - panelFrac) * (6.2831853 * max(r, innerR) / nPanels);
  float radSeam = fillw(radSeamD - max(0.03 * seamScale, PIXEL * 1.05), 0.14);

  float ringCoord = rNorm * 2.0;
  float ringFrac = fract(ringCoord);
  float circSeamD = abs(rNorm - 0.5) * (outerR - innerR);
  float circSeam = fillw(circSeamD - max(0.028 * seamScale, PIXEL * 1.0), 0.14);

  float stitchMask = clamp(max(radSeam, circSeam), 0.0, 1.0);

  // Three radial cinch straps holding the warmer snug around the slick.
  float strapWave = abs(sin((ang + 0.52) * 1.5));
  float strapMask = (1.0 - smoothstep(0.055, 0.125, strapWave)) * smoothstep(0.04, 0.14, rNorm);

  // Embedded heating element glows brightly inside each quilted pocket during the pulse rise, then sinks.
  float coreBand = sin(rNorm * 3.14159265);
  float pocketPillow = 0.58 + 0.42 * sin(panelFrac * 3.14159265) * sin(ringFrac * 3.14159265);
  float pulseHeat = clamp((0.16 + 0.84 * swell) * heat * coreBand * pocketPillow, 0.0, 1.0);

  // Fabric shading: deeper c1 padded fabric warming dramatically to bright c0 heating coils as pulse rises.
  vec3 baseFabric = mix(c1 * 0.52, c1, 0.38 + 0.42 * pocketPillow);
  vec3 col = mix(baseFabric, c0, clamp(pulseHeat * 1.05, 0.0, 1.0));

  // Stitch lines stand out sharply in c2 during the rise, controlled directly by weaveContrast.
  float stitchLift = clamp(stitchMask * (0.28 + 0.72 * swell) * (0.48 + 0.45 * weaveC), 0.0, 1.0);
  col = mix(col, c2, stitchLift);

  // Crisp inner lace-hem binding and outer rim seam for strong wheel silhouette.
  float hemRim = (1.0 - smoothstep(0.0, 0.14, rNorm)) + smoothstep(0.88, 1.0, rNorm);
  col = mix(col, mix(c1, c2, 0.62), clamp(hemRim * 0.68, 0.0, 1.0));
  col = mix(col, mix(c1 * 0.7, c2, 0.32 + 0.42 * swell), strapMask * 0.78);

  // Soft thermal aura on soft themes; crisp solid cel-shaded quilted blanket on flat themes.
  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float a = max(fill(d), softGlow * clamp(0.24 + 0.42 * swell * heat, 0.14, 0.68) * halo(max(d, 0.0), 0.11));

  return vec4(inked(col, d), a);
}
`,
});
