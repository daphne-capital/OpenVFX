// Shapes for wind.slalom-gate-flags: snow-anchored alpine slalom gate pole and a snapping crosswind cloth banner.
// Every animated term reads U (0..1) with integer cycle counts so looping effects wrap seamlessly.
import { defineShape } from '../core/define.ts';

/**
 * An upright alpine slalom gate pole planted in a small snow mound, flexing subtly downwind during crosswind gusts.
 * c0 = secondary striped pole shaft, c1 = core snow-dusted cap & sheen, c2 = accent snow mound & binding collars.
 */
export const slalomPole = defineShape({
  name: 'slalom-pole',
  about: 'An alpine slalom gate pole flexing in crosswind: c0 pole shaft, c1 snow cap & sheen, c2 snow mound & collars.',
  params: {
    gust: 1,
    flex: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Seamless gust wave peaking in the middle of each 2 s loop and easing back to a calm lull at U = 0 and U = 1.
  float gustWave = 0.5 - 0.5 * cos(TURN * U);
  float bendAmt = clamp(p_gust, 0.2, 2.2) * p_flex * 0.075 * gustWave;

  // Pole stands from y = -0.74 (snow base) to y = +0.72 (rounded cap), anchored horizontally at x = -0.48.
  float hT = clamp((uv.y + 0.74) / 1.46, 0.0, 1.0);
  float poleX = -0.48 + bendAmt * hT * hT;
  float poleW = 0.056;

  // Main slender pole shaft.
  float dShaft = max(abs(uv.x - poleX) - poleW, max(uv.y - 0.71, -0.74 - uv.y));
  // Rounded snow-dusted cap at the very top of the pole.
  vec2 capPos = vec2(-0.48 + bendAmt, 0.72);
  float dCap = length(uv - capPos) - 0.072;

  // Two accented flag-tie collars holding the banner's top and bottom corners to the shaft.
  float topY = 0.6;
  float botY = 0.04;
  float topX = -0.48 + bendAmt * pow((topY + 0.74) / 1.46, 2.0);
  float botX = -0.48 + bendAmt * pow((botY + 0.74) / 1.46, 2.0);
  float dCollar1 = max(abs(uv.x - topX) - 0.074, abs(uv.y - topY) - 0.034);
  float dCollar2 = max(abs(uv.x - botX) - 0.074, abs(uv.y - botY) - 0.034);
  float dCollars = min(dCollar1, dCollar2);

  // Packed snow mound anchoring the foot of the pole.
  vec2 moundRel = (uv - vec2(-0.48, -0.74)) / vec2(0.32, 0.115);
  float dMound = (length(moundRel) - 1.0) * 0.115;
  dMound = max(dMound, -0.77 - uv.y);

  float covShaft = fillw(dShaft, 0.09);
  float covCap = fillw(dCap, 0.09);
  float covCollars = fillw(dCollars, 0.08);
  float covMound = fillw(dMound, 0.12);

  // Alternating racing pole bands + crisp cylindrical sheen, keeping c0 (secondary) strong across the pole & mound.
  float band = step(0.5, fract(hT * 5.0));
  float cylSheen = 1.0 - smoothstep(0.0, poleW * 0.75, abs(uv.x - poleX + poleW * 0.25));
  vec3 shaftCol = mix(c0 * 0.88, mix(c0, c2, 0.22), band);
  shaftCol = mix(shaftCol, c1, clamp(mix(cylSheen * 0.5, step(0.54, cylSheen) * 0.5, S), 0.0, 1.0));

  vec3 moundCol = mix(c0 * 0.9, mix(c0, c1, 0.52), smoothstep(-0.78, -0.63, uv.y));
  vec3 capCol = mix(c2, c1, 0.72);

  float tot = max(max(covShaft, covCap), max(covCollars, covMound));
  vec3 col = shaftCol;
  col = mix(col, c2, covCollars);
  col = mix(col, capCol, covCap);
  col = mix(col, moundCol, covMound);

  float dAll = min(min(dShaft, dCap), min(dCollars, dMound));
  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * 0.3 * halo(max(dAll, 0.0), 0.1) * quadFade;
  float aSoft = clamp(max(tot * 0.97, edgeGlow), 0.0, 1.0);
  float aFlat = tot * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A rectangular slalom racing banner attached to the gate pole that snaps outward with travelling cloth ripples
 * during crosswind gusts and sags calmly back toward the pole during the lull between gusts.
 * c0 = primary flag cloth, c1 = accent racing chevron & hem trim, c2 = core sunlit cloth fold crests.
 */
export const slalomFlag = defineShape({
  name: 'slalom-flag',
  about: 'A snapping slalom gate flag with travelling cloth waves and lull sag: c0 cloth, c1 stripe/hem, c2 fold crests.',
  params: {
    ripple: 1,
    gust: 1,
    stiff: 0.45,
    cycles: 3,
    width: 1,
    flex: 1,
    phase: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float gustWave = 0.5 - 0.5 * cos(TURN * U);
  float gustAmt = clamp(p_gust, 0.25, 2.0);
  float stiff = clamp(p_stiff, 0.05, 1.0);
  float lift = clamp(0.28 + 0.72 * pow(gustWave, 0.75) * clamp(gustAmt * 0.85, 0.35, 1.35), 0.24, 1.0);
  // Stiffer cloth stays outstretched even in lulls; soft cloth sags closer toward the pole.
  float ext = mix(mix(0.52, 0.92, stiff), 1.0, lift);
  float flagLen = clamp(p_width, 0.55, 1.5) * 0.65 * ext;

  // Pole attachment line shifts slightly with pole flex so flag stays riveted to the shaft.
  float bendAmt = gustAmt * p_flex * 0.075 * gustWave;
  float hT = clamp((uv.y + 0.74) / 1.46, 0.0, 1.0);
  float attachX = -0.43 + bendAmt * hT * hT;

  // Local cloth coordinate fx = 0 at pole, 1 at fluttering outer fly hem.
  float fx = (uv.x - attachX) / max(flagLen, 0.05);
  float fxC = clamp(fx, 0.0, 1.0);

  // Gravity sag between gusts pulls the outer hem downward; gusts lift and snap it flat.
  float sag = (1.0 - lift) * (1.0 - 0.72 * stiff) * 0.36 * fxC * fxC;

  // Travelling cloth waves run from pole (fx = 0) to fly hem (fx = 1) with integer cycles per 2 s period.
  float snaps = max(1.0, floor(p_cycles + 0.5));
  float ripAmp = clamp(p_ripple, 0.2, 2.0) * (0.045 + 0.065 * lift) * (1.15 - 0.55 * stiff);
  float wavePhase = fxC * (5.2 + 2.4 * clamp(p_ripple, 0.2, 2.0)) - U * snaps * TURN + p_phase * TURN;
  float wave1 = sin(wavePhase);
  float wave2 = sin(wavePhase * 1.9 + 1.1) * 0.35;
  float dispY = (wave1 + wave2) * ripAmp * pow(fxC, 1.15);

  // Flag vertical bounds (y = +0.04 .. +0.60 at the pole) displaced smoothly by sag and travelling wave.
  float centerY = 0.32 - sag + dispY;
  float halfH = 0.275 * (1.0 - 0.08 * (1.0 - lift) * fxC);
  float fy = (uv.y - centerY) / max(halfH, 0.05);

  // Slight horizontal wave flutter at the free outer hem.
  float hemFlutter = 0.03 * ripAmp * cos(wavePhase + fy * 1.6);
  float dX = max(attachX - uv.x, uv.x - (attachX + flagLen + hemFlutter));
  float dY = abs(uv.y - centerY) - halfH;
  float dFlag = max(dX, dY);
  float cov = fillw(dFlag, 0.11);

  // Racing slalom banner graphics: bold primary cloth, diagonal accent racing chevron + stitched hem border.
  float hemBand = step(0.84, fxC) + step(0.82, abs(fy));
  float stripeDist = abs(fy - (fxC - 0.5) * 0.65);
  float stripe = 1.0 - smoothstep(0.14, 0.21, stripeDist);

  // 3D cloth fold shading from the derivative of the travelling wave: bright crests, shadowed troughs.
  float foldSlope = cos(wavePhase) * fxC * clamp(p_ripple, 0.2, 2.0) * (0.45 + 0.55 * lift);
  float shade = clamp(0.76 + 0.28 * foldSlope, 0.45, 1.15);
  float crest = clamp(foldSlope * 0.65, 0.0, 1.0);

  vec3 clothCol = mix(c0, c1, clamp(max(stripe * 0.92, clamp(hemBand, 0.0, 1.0) * 0.85), 0.0, 1.0));
  clothCol = clothCol * shade;
  clothCol = mix(clothCol, c2, clamp(mix(crest * 0.58, step(0.42, crest) * 0.65, S), 0.0, 1.0));

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * 0.36 * halo(max(dFlag, 0.0), 0.11) * quadFade;
  float aSoft = clamp(max(cov * 0.97, edgeGlow), 0.0, 1.0);
  float aFlat = cov * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, clothCol, clamp(cov / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(clothCol, dFlag), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
