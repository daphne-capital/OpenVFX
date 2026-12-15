// Drag-racing braking parachute canopy shape: an inflated, ribbed gore dome viewed from the side,
// pointing along +x (open scalloped mouth on the left facing the car, billowing crown on the right).
import { defineShape } from '../core/define.ts';

export const chuteCanopy = defineShape({
  name: 'chute-canopy',
  about:
    'A billowing braking parachute canopy facing +x: alternating c0 and c1 gore panels, c2 rib seams and skirt rim, ' +
    'with a shaded open mouth on the left and animated skirt flutter.',
  params: {
    /** Inflation from 0.15 (packed cloth bundle) to 1.0 (full taut dome). */
    open: 1,
    /** Number of gore panels across the canopy height, rounded to a whole number. */
    panels: 5,
    /** Skirt flutter amplitude, 0 for steady cloth. */
    flutter: 1,
    /** Phase offset for flutter motion so pilot and main canopies ripple independently. */
    phase: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float open = clamp(p_open, 0.12, 1.15);
  float nPanels = max(2.0, floor(p_panels + 0.5));

  // Canopy proportions in uv (-1..1): stays well inside [-0.75, 0.75] so soft halo never clips the quad border.
  float ry = mix(0.15, 0.68, clamp(open, 0.0, 1.0));
  float cx = mix(-0.16, -0.28, clamp(open, 0.0, 1.0));
  float rx = mix(0.54, 0.94, clamp(open, 0.0, 1.0));

  // Normalised vertical coordinate across the canopy height (-1 bottom skirt .. +1 top skirt).
  float yN = clamp(uv.y / max(ry, 0.06), -1.0, 1.0);
  float ySq = yN * yN;

  // Aerodynamic flutter ripples fastest along the open skirt hem and fades toward the taut crown.
  float xFrac = clamp((uv.x - cx) / max(rx, 0.08), -0.4, 1.0);
  float skirtMask = 1.0 - smoothstep(0.0, 0.72, xFrac);
  float wave = sin(yN * 8.0 - U * 24.0 + p_phase * 6.2831853 + SEED * 6.2831853);
  float flut = p_flutter * 0.036 * clamp(open, 0.2, 1.0) * wave * skirtMask;

  // Subtle pillowing of each fabric gore panel between rib seams.
  float goreArg = (yN * 0.5 + 0.5) * nPanels;
  float goreFrac = fract(goreArg);
  float billow = 0.032 * clamp(open, 0.0, 1.0) * sin(goreFrac * 3.14159265);

  // Outer billowing dome SDF (elliptical dome bulging to +x).
  vec2 q = vec2((uv.x - cx) / max(rx + billow, 0.08), (uv.y + flut * 0.55) / max(ry + billow * 0.65, 0.06));
  float dDome = (length(q) - 1.0) * min(rx, ry);

  // Far rim of the open mouth on the left: curves forward slightly at the centre so the mouth looks hollow.
  float farMouthX = cx - 0.17 * rx * (1.0 - ySq) + flut;
  // Near skirt hem: curves rearward slightly with scalloped lobes between shroud attachment points.
  float scallop = 0.045 * clamp(open, 0.0, 1.0) * sin(goreFrac * 3.14159265);
  float nearSkirtX = cx + 0.2 * rx * (1.0 - ySq) - scallop + flut * 1.25;

  // Combined outer silhouette: dome clipped by the far mouth rim on the left.
  float dMouthFar = farMouthX - uv.x;
  float d = max(dDome, dMouthFar);

  // Perspective-curved gore coordinate along the 3D dome surface: panels narrow gently toward the crown apex.
  float tx = clamp((uv.x - cx) / max(rx, 0.08), 0.0, 0.96);
  float domeHalfH = ry * sqrt(max(0.09, 1.0 - tx * tx * 0.86));
  float lat = clamp((uv.y + flut * 0.45) / max(domeHalfH, 0.08), -1.0, 1.0);
  float pCoord = (lat * 0.5 + 0.5) * nPanels;
  float pIdx = floor(pCoord);
  float pF = fract(pCoord);

  // Alternating gore panel colours (c0 primary, c1 secondary), crisp on flat themes and softly shaded on dome.
  float alt = mod(pIdx, 2.0);
  vec3 panelCol = mix(c0, c1, alt);

  // Subtle 3D dome shading: brighter across the upper/front belly, slightly deeper toward the bottom fold.
  float domeShade = 0.86 + 0.2 * (1.0 - abs(lat)) * (0.55 + 0.45 * tx);
  vec3 exterior = panelCol * domeShade;

  // Crisp rib seams (c2) running between gore panels, fading smoothly before the crown vent.
  float seamD = min(pF, 1.0 - pF) * (2.0 * domeHalfH / nPanels);
  float seamW = max(0.02, PIXEL * 0.9);
  float seamMask = fillw(seamD - seamW, 0.12) * (1.0 - smoothstep(0.76, 0.94, tx));

  // Bold c2 reinforcement band along the near skirt rim and a bright vent ring near the crown apex.
  float skirtBandD = abs(uv.x - nearSkirtX) - max(0.038, PIXEL * 1.1);
  float skirtBand = fillw(skirtBandD, 0.14);

  // Crown apex vent highlight at the trailing tip of the dome.
  vec2 ventPos = vec2(cx + rx * 0.88, 0.0);
  float ventDist = length((uv - ventPos) * vec2(1.15, 1.0));
  float ventRing = fillw(abs(ventDist - 0.095 * clamp(open, 0.4, 1.0)) - max(0.024, PIXEL), 0.14);

  // Apply c2 accent trim to ribs, skirt rim, and crown vent on the exterior dome.
  float trimMask = clamp(max(max(seamMask, skirtBand), ventRing), 0.0, 1.0);
  exterior = mix(exterior, c2, trimMask);

  // Shaded open interior cavity (between farMouthX and nearSkirtX): darker mix of c1 and c0 so recolour still hits it.
  float insideMouth = fillw(uv.x - nearSkirtX, 0.12);
  vec3 interior = mix(c1, c0, 0.3) * 0.56;
  // Faint rib lines inside the mouth cavity for depth.
  interior = mix(interior, c2 * 0.72, seamMask * 0.45);

  vec3 col = mix(exterior, interior, insideMouth);
  // Keep skirt reinforcement band crisp right over the mouth-to-dome transition.
  col = mix(col, c2, skirtBand * 0.92);

  // Soft aerodynamic outer halo only on soft-edged themes; hard-edged flat themes stay crisp and solid.
  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float bodyA = fill(d);
  float a = max(bodyA, softGlow * 0.4 * halo(max(d, 0.0), 0.1));

  return vec4(inked(col, d), a);
}
`,
});
