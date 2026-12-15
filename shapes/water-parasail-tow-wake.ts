// Shapes for water.parasail-tow-wake: a wet boat stern deck & foaming wake base, a gust sweeping under the
// folded canopy edge, and a multi-panel ripstop parasail canopy that inflates panel-by-panel from a flat deck
// bundle into a full arched dome standing open over the stern.
//
// All colours come strictly from c0, c1, c2 and inked(). Zero loops over 8 steps, 100% WGSL-portable.
import { defineShape } from '../core/define.ts';

/** Wet boat stern transom platform, brass tow ring, and foaming stern wake water bands. */
export const parasailSternDeck = defineShape({
  name: 'parasail-stern-deck',
  about: 'Wet boat stern transom deck with tow cleat and foaming V-wake water bands: c0 stern deck and water, c1 foaming wake crests, c2 deck trim and brass tow ring.',
  params: {
    /** Width multiplier of the foaming stern wake (0.5..1.65). */
    wakeWidth: 1,
    /** Gust strength stirring the foam crests (0.35..1.85). */
    gust: 1,
    /** Per-play seed offset for foam ripple variation. */
    phase: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float psBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 psOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  // Local effect-unit coords matching quad half-size (1.35 * wakeWidth, 0.42).
  float W = 1.35 * clamp(p_wakeWidth, 0.5, 1.65);
  vec2 p = uv * vec2(W, 0.42);
  float normS = 0.42;

  // Foaming stern wake chevron / water surface bands spreading behind the boat transom.
  float wakeSpan = 0.92 * W;
  float waveRipple = 0.025 * sin(p.x * 7.5 - U * 9.0 + p_phase * 6.2831853) * clamp(0.6 + 0.4 * p_gust, 0.5, 1.6);
  float dWater = psBox(p - vec2(0.0, -0.14 + waveRipple * 0.5), vec2(wakeSpan, 0.14), 0.11);
  float dWaterN = dWater / normS;
  float waterA = fillw(dWaterN, 0.28);

  // Bright curling foam bands across the stern wake in c1.
  float foamWave = sin(abs(p.x) * 8.0 - U * 10.0 + p_phase * 5.0);
  float dFoam1 = abs(p.y + 0.12 - waveRipple) - 0.028 * (0.7 + 0.3 * foamWave);
  float dFoam2 = abs(p.y + 0.21 + waveRipple * 0.6) - 0.022;
  float foamA = fillw(min(dFoam1, dFoam2) / normS, 0.30) * waterA * step(abs(p.x), wakeSpan * 0.92);
  vec3 waterCol = mix(c0, c1, clamp(foamA * 0.85, 0.0, 0.92));

  vec4 col = vec4(inked(waterCol, dWaterN), waterA);
  // Subtle wake glow on soft themes only.
  float haloA = (1.0 - S) * EDGE * 0.26 * halo(max(dWaterN, 0.0), 0.14);
  col = psOver(col, vec4(c1, haloA));

  // Wet curved stern deck platform sitting right on the waterline.
  float deckW = min(0.76, W * 0.66);
  float dDeck = psBox(p - vec2(0.0, 0.04), vec2(deckW, 0.12), 0.055);
  float dDeckN = dDeck / normS;
  float deckA = fillw(dDeckN, 0.26);
  // Wet deck sheen & plank grooves.
  float plank = 0.5 + 0.5 * sin(p.x * 22.0 + p_phase * 4.0);
  vec3 deckCol = mix(c0, c1, clamp(0.22 * plank + smoothstep(-0.08, 0.14, p.y) * 0.28, 0.0, 0.55));
  // Stern trim bar and central brass tow-harness ring in c2 (accent).
  float dTrim = psBox(p - vec2(0.0, 0.11), vec2(deckW * 0.88, 0.032), 0.015);
  float dRing = abs(length(p - vec2(0.0, 0.16)) - 0.075) - 0.028;
  float dAccent = min(dTrim, dRing);
  float accA = fillw(dAccent / normS, 0.28);

  col = psOver(vec4(inked(deckCol, dDeckN), deckA), col);
  col = psOver(vec4(inked(c2, dAccent / normS), accA), col);
  return col;
}`,
});

/** Folding-to-inflated multi-panel ripstop parasail dome blooming panel-by-panel from the wet deck. */
export const parasailCanopy = defineShape({
  name: 'parasail-canopy',
  about: 'Multi-panel ripstop parasail canopy morphing from a flat folded deck bundle into an inflated arched dome: c0 odd panels, c1 sunlit seams and rim highlight, c2 even panels.',
  params: {
    /** Overall inflation progress 0 (folded flat on deck) to 1 (full open dome). */
    bloom: 0.8,
    /** Number of alternating ripstop panels across the dome (5..11). Rounded. */
    panels: 7,
    /** Vertical arch curvature and scalloped puff depth (0.55..1.55). */
    arch: 1,
    /** Gust strength adding subtle fabric ripple billow (0.35..1.85). */
    gust: 1,
    /** Per-play seed offset for fabric billow phase. */
    phase: 0,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 pcOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float PI = 3.14159265;
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float N = clamp(floor(p_panels + 0.5), 5.0, 11.0);
  float b = clamp(p_bloom, 0.0, 1.0);
  float archK = clamp(p_arch, 0.55, 1.55);

  // Local effect-unit coords matching quad half-size (1.30, 0.92).
  vec2 p = uv * vec2(1.30, 0.92);
  float normS = 0.92;

  // Canopy width widens smoothly as it lifts from folded deck bundle (0.58) to full span (1.14).
  float halfSpan = mix(0.56, 1.14, smoothstep(0.0, 0.85, b));
  float xNorm = clamp(p.x / max(halfSpan, 0.1), -1.2, 1.2);
  float xAbs = abs(xNorm);

  // Sequential panel-by-panel inflation wave: centre panels fill first, outer wingtips snap open next!
  float panelT = clamp((b * 1.48 - xAbs * 0.52) / 0.62, 0.0, 1.0);
  float panelEase = 1.0 - (1.0 - panelT) * (1.0 - panelT) * (1.0 - panelT);

  // Radial parasail gore perspective: seams converge gracefully toward the top vent crown as the dome inflates!
  float domeCurve = sqrt(max(1.0 - min(xNorm * xNorm, 1.0), 0.0));
  float crownH = mix(0.14, 0.66 * (0.72 + 0.28 * archK), panelEase);
  float mouthLift = mix(0.0, 0.24 * (0.7 + 0.3 * archK), panelEase);
  float yMid = -0.26 + (crownH + mouthLift) * 0.35;
  float vHeight = clamp((p.y - (-0.34)) / max(crownH + 0.16, 0.15), 0.0, 1.0);
  float radialX = xNorm / mix(1.0, max(0.58, 1.0 - 0.38 * vHeight * vHeight * panelEase), 0.65);

  // Panel coordinate across [-1, +1] -> N discrete scalloped ripstop cells.
  float uPan = (radialX * 0.5 + 0.5) * N;
  float panIdx = floor(uPan);
  float panLocal = fract(uPan) - 0.5; // -0.5..+0.5 inside each panel
  // Puff cushion bulge per panel (stronger once that panel has filled with wind!).
  float cellPuff = cos(panLocal * PI) * (0.048 + 0.048 * archK) * panelEase;

  // Gentle wind flutter ripple while inflating (damped once taut & calm in reduced motion).
  float ripple = (1.0 - C) * (1.0 - b * 0.55) * 0.032 * clamp(p_gust, 0.35, 1.85)
               * sin(xNorm * 8.0 - U * 14.0 + p_phase * 6.2831853) * (1.0 - xAbs * 0.4);

  // Top dome profile: flat folded cloth at b=0 -> bold rounded parasail crown at b=1.
  float yTop = -0.18 + crownH * pow(domeCurve, 0.68) + cellPuff + ripple;

  // Lower arched mouth lip: flat on deck at b=0 -> gracefully vaulted scalloped underside arch at b=1.
  float yBot = -0.34 + mouthLift * pow(domeCurve, 1.1) - cellPuff * 0.72 + ripple * 0.5;

  // Canopy outer SDF: bounded horizontally by [-halfSpan, +halfSpan] and vertically by [yBot, yTop].
  float dX = abs(p.x) - halfSpan;
  float dY = max(p.y - yTop, yBot - p.y);
  float dCanopy = length(max(vec2(dX, dY), 0.0)) + min(max(dX, dY), 0.0) - 0.025;
  float dCanopyN = dCanopy / normS;
  float canopyA = fillw(dCanopyN, 0.24);

  // Under-canopy shadowed cavity lip visible as the mouth opens to scoop wind.
  float mouthY = yBot + (yTop - yBot) * 0.23;
  float inMouth = smoothstep(mouthY + 0.04, mouthY - 0.03, p.y) * panelEase;

  // Alternating vibrant ripstop panel colours: even panels c0 (primary), odd panels c2 (accent)!
  float alt = mod(panIdx, 2.0);
  vec3 panelBase = mix(c0, c2, alt);

  // Stitched ripstop seam lines between panels + crisp upper vent arc near the crown.
  float seamD = abs(panLocal) - 0.44;
  float seamMask = smoothstep(-0.04, 0.03, seamD) * step(xAbs, 0.98);
  float ventArc = (1.0 - smoothstep(0.0, 0.045, abs(vHeight - 0.76))) * panelEase * step(xAbs, 0.85);
  // Subtle sunlit ripstop nylon translucency & crown highlight in c1 (core).
  float sunCrown = smoothstep(-0.15, 0.52, p.y - yBot) * (0.55 + 0.45 * cos(panLocal * PI)) * (0.45 + 0.55 * panelEase);
  float specBand = (1.0 - smoothstep(0.0, 0.22, abs((p.x + 0.22) * 0.65 - (p.y - 0.12)))) * panelEase;
  float hiAmt = clamp(sunCrown * 0.30 + specBand * 0.42 + max(seamMask, ventArc * 0.7) * 0.52, 0.0, 0.84);
  hiAmt = mix(hiAmt, step(0.48, hiAmt) * 0.78, S);

  // Under-belly shading (darkening the panel's own colour cleanly so recolours keep 100% pure hue!).
  vec3 shadedPanel = mix(panelBase, panelBase * 0.58, inMouth * 0.82);
  vec3 finalCol = mix(shadedPanel, c1, hiAmt);

  // Subtle folded crease lines when still flat on deck (fading out cleanly as panels fill).
  float crease = (1.0 - panelEase) * (0.5 + 0.5 * sin(p.x * 24.0 + p.y * 12.0));
  finalCol = mix(finalCol, panelBase * 0.72, crease * 0.45);

  vec4 col = vec4(inked(finalCol, dCanopyN), canopyA);
  // Luminous sunlit nylon edge halo on soft themes only.
  float haloA = (1.0 - S) * EDGE * (0.24 + 0.24 * panelEase) * halo(max(dCanopyN, 0.0), 0.12);
  col = pcOver(col, vec4(mix(c0, c1, 0.5), haloA));
  return col;
}`,
});

/** Aerodynamic gust slipping along the wet deck and curling up into the opening canopy mouth. */
export const parasailGust = defineShape({
  name: 'parasail-gust',
  about: 'Wind gust ribbons slipping under the canopy edge and curling upward into the dome: c0 gust body, c1 bright leading curl, c2 trailing air streak.',
  params: {
    /** Progress along the gust sweep 0..1. */
    progress: 0.4,
    /** Gust strength scaling ribbon breadth and curl (0.35..1.85). */
    gust: 1,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes (crisp solid tapering wind curls), 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float pgSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float g = clamp(p_gust, 0.35, 1.85);
  float pr = clamp(p_progress, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Local effect-unit coords matching quad half-size (1.30, 0.85).
  vec2 p = uv * vec2(1.30, 0.85);
  float normS = 0.85;

  // Clean fade/thin envelope peaking mid-gust and reaching 0 at both ends.
  float env = smoothstep(0.0, 0.16, pr) * (1.0 - smoothstep(0.55, 0.96, pr));
  float headX = mix(-1.15, 0.95, pr);
  float tailX = max(-1.22, headX - (0.75 + 0.38 * g));

  // Two sweeping wind stream paths that skim low across the deck then curl UP under the canopy mouth!
  float x1 = clamp(p.x, tailX, headX);
  float t1 = (x1 - tailX) / max(headX - tailX, 0.05);
  float curlLift = (0.34 + 0.18 * g) * pow(smoothstep(-0.35, 0.85, x1), 1.6);
  float y1 = -0.44 + curlLift + 0.06 * sin(x1 * 4.2 - pr * 5.0 * (1.0 - C));
  float y2 = -0.26 + curlLift * 1.15 + 0.05 * cos(x1 * 3.8 - pr * 4.0 * (1.0 - C));

  float inSpan = step(tailX, p.x) * step(p.x, headX);
  float taper = sin(clamp(t1, 0.0, 1.0) * 3.14159);
  float w1 = (0.036 + 0.022 * g) * env * taper;
  float w2 = (0.026 + 0.016 * g) * env * taper;

  float d1 = abs(p.y - y1) - w1;
  float d2 = abs(p.y - y2) - w2;
  // Tightly cut at tailX and headX.
  float dEnd = max(tailX - p.x, p.x - headX);
  float dGust = max(min(d1, d2), dEnd);
  float dGustN = dGust / normS;

  // Hide cleanly once thinner than ~1 pixel in flat themes so zero hairline/dither ghosts remain.
  float on = step(mix(0.004, max(0.014, 0.85 * px * normS), S), w1);
  float a = max(fillw(dGustN, 0.28), (1.0 - S) * EDGE * 0.55 * halo(max(dGustN, 0.0), 0.12)) * on * inSpan;

  vec3 colRgb = mix(c2, c0, t1);
  colRgb = mix(colRgb, c1, smoothstep(0.55, 1.0, t1) * 0.72);
  return vec4(inked(colRgb, mix(1.0, dGustN * 1.4, S)), clamp(a, 0.0, 1.0));
}`,
});
