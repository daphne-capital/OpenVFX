// Shapes for the selenium sepia toning effect: an archival albumen print plate with a vintage oval portrait
// mat, fine silver-halide paper grain and a visible warming wave sweeping from highlights into shadows,
// delicate slanted windowsill sunlight shafts, and vintage photo-mount corner clips.
import { defineShape } from '../core/define.ts';

/** Vintage albumen print plate: c0 deep shadow vignette & mount, c1 warming tonal print body, c2 paper highlights & inner rule. */
export const albumenPlate = defineShape({
  name: 'albumen-plate',
  about: 'A portrait albumen print plate with vintage oval mat vignette, silver-halide grain and a warm toning wave sweeping from highlights into shadows.',
  params: {
    /** Print half-width in uv units (portrait aspect ratio ~0.72 x 0.86). */
    halfW: 0.72,
    /** Print half-height in uv units. */
    halfH: 0.86,
    /** Depth of the warm toning shift spreading across highlights and midtones. */
    warm: 1,
    /** Whole toning wave cycles per layer period (rounded so loops stay seamless). */
    cycles: 1,
    /** Coarseness and contrast of the silver-halide paper grain. */
    grain: 1,
    /** Depth of the inward-creeping archival shadow vignette. */
    vignette: 0.85,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play constant grain & tonal pattern seed offset. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_halfW, p_halfH);
  vec2 seedOff = vec2(fract(p_phase * 13.7) * 5.0, fract(p_phase * 7.9) * 5.0);

  // Subtly deckled archival print edge using smooth noise.
  float deckle = 0.012 * (vnoise(uv * 7.5 + seedOff) - 0.5);
  vec2 q = abs(uv) - b;
  float dPlate = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) + deckle;

  // Inner archival print window inset inside the cream mount border.
  vec2 innerB = b - vec2(0.11, 0.12);
  vec2 iq = abs(uv) - innerB;
  float dInner = length(max(iq, 0.0)) + min(max(iq.x, iq.y), 0.0);
  float dRule = abs(dInner) - max(0.015, 0.55 * PIXEL);

  // Seamless toning wave sweeping from the bright highlights into the deeper shadows.
  float cyc = floor(p_cycles + 0.5);
  float waveT = cyc < 0.5 ? 0.52 : 0.5 - 0.5 * cos(TURN * (cyc * U + p_phase * 0.2));

  // Vintage cabinet-card composition inside the print: sunlit oval vignette + soft distant horizon ridge.
  vec2 ovalP = (uv - vec2(0.0, 0.04)) / vec2(innerB.x * 0.86, innerB.y * 0.84);
  float ovalR = length(ovalP);
  float vigDepth = clamp(p_vignette, 0.25, 1.6);
  float vigMask = smoothstep(1.18 - 0.34 * vigDepth, 0.32, ovalR);
  // Subtle archival horizon hills & sunlit sky gradient inside the albumen print.
  float hillLine = -0.14 + 0.12 * sin(uv.x * 3.8 + p_phase * 6.28) + 0.08 * (fbm(vec2(uv.x * 2.5, 1.3) + seedOff) - 0.5);
  float skyMask = smoothstep(hillLine - 0.12, hillLine + 0.14, uv.y);

  // Fine archival silver-halide paper grain.
  float grainFreq = PIXEL > 0.0 ? 8.0 : (14.0 + 7.0 * clamp(p_grain, 0.2, 2.0));
  float gTex = vnoise(uv * grainFreq + seedOff * 2.3) * 0.65 + vnoise(uv * grainFreq * 1.9 - seedOff) * 0.35;
  float grainAmt = (gTex - 0.5) * (0.28 + 0.24 * clamp(p_grain, 0.2, 2.0));

  // Diagonal toning creep front moving visibly across the photo from upper-left highlight into lower-right shadow.
  float diag = uv.y * 0.65 - uv.x * 0.55;
  float creepFront = mix(-0.65, 0.75, waveT);
  float tonalField = clamp(0.45 * skyMask + 0.35 * vigMask + 0.4 * smoothstep(creepFront - 0.45, creepFront + 0.45, diag) * clamp(p_warm, 0.3, 1.8) + grainAmt * 0.55, 0.0, 1.0);

  float flatStep = step(0.5, S);
  float warmZone = mix(smoothstep(0.28, 0.76, tonalField), step(0.48, tonalField), flatStep);
  float hiZone = mix(smoothstep(0.66, 0.94, tonalField), step(0.76, tonalField), flatStep);

  // Rich non-blown-out colour painting: c0 deep sepia shadows/foreground, c1 warm albumen midtone, c2 restrained paper highlight.
  float inMount = step(0.0, dInner);
  vec3 shadowCol = c0 * (0.58 + 0.32 * vigMask);
  vec3 midCol = mix(c0 * 0.78, c1 * 0.88, clamp(warmZone, 0.0, 1.0));
  vec3 imgCol = mix(shadowCol, midCol, clamp(0.28 + 0.72 * vigMask, 0.0, 1.0));
  imgCol += imgCol * grainAmt * (1.0 - 0.45 * S);
  imgCol = mix(imgCol, c2, clamp(hiZone * (0.38 - 0.06 * S), 0.0, 1.0));

  // Archival mount border keeps rich contrast between c0 outer deckle and c1 warm paper margin.
  vec3 mountCol = mix(c0 * 0.72, c1 * 0.78, clamp(0.35 + 0.35 * waveT, 0.0, 1.0));
  vec3 col = mix(imgCol, mountCol, inMount);
  float onRule = fillw(dRule, 0.045);
  col = mix(col, c2, onRule * 0.72);

  float bodyA = fill(dPlate);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.25 * halo(max(dPlate, 0.0), 0.12);
  float a = max(bodyA, haloA);
  vec3 outCol = mix(c1, inked(col, dPlate), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Slanted windowsill sunlight shafts crossing the inner albumen print (c0 accent light, c1 core highlight, c2 primary edge). */
export const windowLight = defineShape({
  name: 'ambient-selenium-sepia-toning-window-light',
  about: 'Delicate diagonal windowsill sunlight shafts separated by a sash bar, drifting smoothly across the print.',
  params: {
    /** Tilt angle of the sunlight bars in radians. */
    angle: 0.55,
    /** Whole drift cycles per period (rounded so loops stay seamless). */
    cycles: 1,
    /** Strength/width of the sunlit bands. */
    warm: 1,
    /** Inner print window half-width clip bound. */
    halfW: 0.61,
    /** Inner print window half-height clip bound. */
    halfH: 0.74,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Per-play phase offset. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_halfW, p_halfH);
  vec2 q = abs(uv) - b;
  float dClip = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

  // Rotate coordinates along the angled windowsill sunbeam.
  float cyc = floor(p_cycles + 0.5);
  float drift = cyc < 0.5 ? 0.0 : 0.18 * sin(TURN * (cyc * U + p_phase));
  vec2 ru = rot2(p_angle) * uv;
  float wScale = mix(1.0, 0.55, S);
  float bandW = (0.12 + 0.045 * clamp(p_warm, 0.25, 1.8)) * wScale;
  // Two sunlit window panes separated by a crisp sash-bar shadow gap.
  float dPane1 = abs(ru.x - (0.21 + drift)) - bandW;
  float dPane2 = abs(ru.x - (-0.21 + drift)) - bandW * 0.65;
  float dBeams = max(min(dPane1, dPane2), dClip);

  // Soft themes draw gentle luminous warm glaze (no white blowout); flat themes draw crisp graphic accent sun-slashes.
  float solidBand = fillw(dBeams, max(bandW * 1.2, 0.05));
  float softGlow = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.36 * halo(max(dBeams, 0.0), 0.14) * fill(dClip - 0.04);
  float softAlpha = clamp(0.26 + 0.14 * clamp(p_warm, 0.25, 1.8), 0.18, 0.52);
  float bandMask = mix(max(solidBand * softAlpha, softGlow), solidBand, S);

  float hotCore = 1.0 - smoothstep(0.0, bandW * 0.85, min(abs(ru.x - (0.21 + drift)), abs(ru.x - (-0.21 + drift))));
  // Keep c0 (accent) bold and clean on flat themes and rich on soft themes.
  vec3 col = mix(c0, c1, clamp(hotCore * (0.38 - 0.26 * S), 0.0, 1.0));
  vec3 outCol = mix(mix(c0, c2, 0.25), inked(col, dBeams), clamp(solidBand / max(bandMask, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(bandMask, 0.0, 1.0));
}`,
});

/** Four vintage archival photo-mount corner clips & toning frame brackets (c0 accent, c1 secondary, c2 core). */
export const toningCorners = defineShape({
  name: 'toning-corners',
  about: 'Four archival photo-mount corner triangles framing the print plate, breathing softly with the toning cycle.',
  params: {
    /** Print half-width in uv units. */
    halfW: 0.72,
    /** Print half-height in uv units. */
    halfH: 0.86,
    /** Size of each corner photo-mount clip in uv units. */
    corner: 0.26,
    /** Outward expansion offset for opening/closing breath. */
    expand: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_halfW, p_halfH) + vec2(p_expand);
  float cs = max(0.02, p_corner);
  // Mirror into top-right quadrant for four identical corner mount clips.
  vec2 a = abs(uv);
  vec2 c = a - b;
  // Right-triangle corner clip hugging each outer corner of the print plate.
  float outsidePlate = max(c.x - 0.04, c.y - 0.04);
  float diagCut = (b.x - a.x) + (b.y - a.y) - cs;
  float dClip = max(outsidePlate, diagCut);
  // Subtle diagonal crease highlight along the inside lip of each corner mount.
  float dLip = abs(diagCut) - max(0.018, 0.6 * PIXEL);

  float bodyA = fill(dClip);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.35 * halo(max(dClip, 0.0), 0.12);
  float alpha = max(bodyA, haloA);

  float lipMask = fillw(dLip, 0.04) * bodyA;
  vec3 col = mix(c0, c1, 0.2 * smoothstep(-cs, 0.0, c.x + c.y));
  col = mix(col, c2, lipMask * (0.62 - 0.35 * S));
  vec3 outCol = mix(c0, inked(col, dClip), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(alpha, 0.0, 1.0));
}`,
});
