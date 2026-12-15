// Shapes for the room service cloche reveal effect: a polished pewter/silver serving dome with finial knob
// and sweeping lamp catchlight, plus a foreshortened hotel serving platter that glows warmly as it uncovers.
import { defineShape } from '../core/define.ts';

/** Pewter room-service cloche dome: c0 shaded dome metal, c1 sunlit polished body & rim, c2 lamp glint & finial catchlight. */
export const clocheDome = defineShape({
  name: 'cloche-dome',
  about: 'A classic domed room-service cloche with a flared base lip, round top finial knob and sweeping lamp reflection.',
  params: {
    /** Dome half-width in uv units (leave >=0.22 margin for halos and tilt). */
    width: 0.64,
    /** Dome height in uv units. */
    height: 0.5,
    /** Horizontal position of the sweeping dining-lamp reflection (-1..1). */
    glintPos: -0.2,
    /** Brightness/width multiplier for the specular rim and dome catchlight. */
    rimGlint: 1,
    /** How strongly the underside rim catches the lamp as the dome lifts (0..1). */
    underLit: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_width;
  float h = p_height;
  float baseY = -0.18;

  // Main semi-elliptical cloche dome above baseY.
  vec2 dP = (uv - vec2(0.0, baseY)) / vec2(w, h);
  float dEll = (length(dP) - 1.0) * min(w, h);
  float dDome = max(dEll, baseY - uv.y);

  // Flared rolled base lip hugging the bottom edge of the dome.
  vec2 lipP = abs(uv - vec2(0.0, baseY)) - vec2(w * 1.07, 0.048);
  float dLip = length(max(lipP, 0.0)) + min(max(lipP.x, lipP.y), 0.0) - 0.018;

  // Classic round finial handle knob perched on a short stem at the crown.
  float crownY = baseY + h;
  vec2 stemP = abs(uv - vec2(0.0, crownY + 0.035)) - vec2(0.045, 0.05);
  float dStem = length(max(stemP, 0.0)) + min(max(stemP.x, stemP.y), 0.0);
  float dKnob = length(uv - vec2(0.0, crownY + 0.115)) - 0.088;
  float dFinial = min(dStem, dKnob);

  float dCloche = min(min(dDome, dLip), dFinial);

  // Curved metallic shading across the pewter dome: rich c0 left/lower & rolled lip band, polished c1 sunlit crown.
  float domeCurve = smoothstep(-w * 0.25, w * 0.75, uv.x * 0.7 + (uv.y - baseY) * 0.55);
  float flatStep = step(0.5, S);
  float shadeBand = mix(domeCurve, step(0.48, domeCurve), flatStep);

  // Curved specular lamp reflection band sliding across the dome as it climbs and tilts.
  float glintAmt = clamp(p_rimGlint, 0.25, 2.0);
  float arcX = uv.x / max(w, 0.1) - p_glintPos - 0.18 * ((uv.y - baseY) / max(h, 0.1));
  float specW = 0.16 + 0.08 * glintAmt;
  float specBand = mix(1.0 - smoothstep(0.02, specW, abs(arcX)), step(abs(arcX), specW * 0.55), flatStep);
  specBand *= step(baseY + 0.02, uv.y) * smoothstep(crownY + 0.02, crownY - 0.06, uv.y);

  // Underside rim catchlight glowing brightly as the dome lifts off the plate.
  float onLip = fillw(dLip, 0.08);
  float onFinial = fillw(dFinial, 0.1);
  float underBand = smoothstep(baseY + 0.07, baseY - 0.04, uv.y) * onLip * (0.35 + 0.65 * clamp(p_underLit, 0.0, 1.0));
  float knobSpec = 1.0 - smoothstep(0.01, 0.075, length(uv - vec2(-0.025, crownY + 0.135)));

  // Colour painting: rich c0 brushed pewter base, lip & finial; c1 sunlit dome body; c2 crisp lamp catchlight.
  vec3 col = mix(c0 * 0.96, c1, clamp(shadeBand, 0.0, 1.0));
  col = mix(col, c0 * 0.94, clamp(max(onLip * 0.75, onFinial * 0.7), 0.0, 1.0));
  // Subtle decorative horizontal bead band near the lower third of the dome.
  float beadY = abs(uv.y - (baseY + 0.095)) - max(0.014, 0.55 * PIXEL);
  col = mix(col, c0 * 0.72, fillw(beadY, 0.03) * 0.55);
  // Specular lamp reflection and bright underside rim glint.
  float specMix = clamp(specBand * (0.45 + 0.2 * glintAmt) * (1.0 - 0.2 * S), 0.0, 0.9);
  col = mix(col, c2, specMix);
  col = mix(col, c2, clamp(underBand * (0.5 + 0.22 * glintAmt), 0.0, 0.88));
  col = mix(col, c2, clamp(knobSpec * 0.8, 0.0, 1.0));

  float bodyA = fill(dCloche);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.32 + 0.14 * glintAmt) * halo(max(dCloche, 0.0), 0.12);
  float edgeMask = 1.0 - smoothstep(0.88, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 outCol = mix(mix(c0, c1, 0.45), inked(col, dCloche), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Hotel serving platter & dish well: c0 gilded rim & warm dish reveal, c1 lower tray foot & shadow, c2 porcelain highlight. */
export const servingPlatter = defineShape({
  name: 'serving-platter',
  about: 'A foreshortened hotel serving platter with a decorative rim and an inner dish well that brightens as the cloche lifts.',
  params: {
    /** Platter half-width in uv units. */
    rx: 0.72,
    /** Platter half-height (foreshortened ellipse) in uv units. */
    ry: 0.22,
    /** Dish reveal warmth 0 (covered) .. 1 (fully uncovered). */
    uncover: 0.5,
    /** Rim glint multiplier. */
    rimGlint: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float rx = p_rx;
  float ry = p_ry;

  // Lower metal pedestal foot resting on the trolley linen.
  vec2 footP = (uv - vec2(0.0, -ry * 0.42)) / vec2(rx * 0.78, ry * 0.85);
  float dFoot = (length(footP) - 1.0) * ry;

  // Main upper serving platter rim ellipse.
  vec2 trayP = uv / vec2(rx, ry);
  float dTray = (length(trayP) - 1.0) * ry;

  // Inner warm dish well revealed as the dome rises.
  vec2 wellP = (uv - vec2(0.0, ry * 0.06)) / vec2(rx * 0.74, ry * 0.64);
  float dWell = (length(wellP) - 1.0) * ry;
  float dRimLine = abs(dWell) - max(0.016, 0.6 * PIXEL);

  float dPlatter = min(dFoot, dTray);
  float inTray = fillw(dTray, ry * 0.8);
  float inWell = fillw(dWell, ry * 0.55);
  float onRim = fillw(dRimLine, 0.045);

  float rev = clamp(p_uncover, 0.0, 1.0);
  float glintAmt = clamp(p_rimGlint, 0.25, 2.0);
  // Warm dish radiance brightening in the platter centre once uncovered.
  float wellGlow = (1.0 - clamp(length(wellP), 0.0, 1.0)) * rev;

  // Colour painting: c1 lower shadow foot, bold c0 gilded rim & warm uncovered dish well, c2 crisp rim highlight.
  vec3 footCol = c1 * 0.78;
  vec3 rimCol = c0 * (0.85 + 0.22 * smoothstep(-rx, rx, uv.x * 0.7 + uv.y));
  vec3 wellCol = mix(mix(c1, c0, 0.55), mix(c0, c2, 0.55), clamp(0.25 + 0.75 * wellGlow, 0.0, 1.0));

  vec3 col = mix(footCol, rimCol, inTray);
  col = mix(col, wellCol, inWell);
  col = mix(col, c2, clamp(onRim * (0.48 + 0.22 * rev * glintAmt) * (1.0 - 0.35 * S), 0.0, 0.9));

  float bodyA = fill(dPlatter);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.28 + 0.32 * rev) * halo(max(dPlatter, 0.0), 0.14);
  float edgeMask = 1.0 - smoothstep(0.88, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 outCol = mix(c0, inked(col, dPlatter), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});
