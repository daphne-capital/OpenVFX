// Shapes for water.depression-flood-sea-inlet:
// - sluiceSeaBand: the churning band of dark-to-bright sea water revealed behind the rising rim gate.
// - sluiceGate: rigid twin iron struts, top gantry beam, sill bar, ribbed rising gate slab and shedding grit curtain.
// - inflowFront: the foaming sea inflow fan surging across the dry basin floor from the sill opening.
import { defineShape } from '../core/define.ts';

/**
 * Churning sea water visible through the opening behind a lifting sluice gate.
 * Padded well inside uv -1..1 (sill at y = -0.66, top gantry at y = +0.66) so soft neon halos never clip the quad.
 * c0 is the mid sea water (primary), c1 is the deep trough water (secondary), c2 is the bright sill foam (core).
 */
export const sluiceSeaBand = defineShape({
  name: 'water-depression-flood-sea-inlet-sea',
  about: 'Churning layered sea water revealed inside a sluice gate opening, dark at the top and foaming at the sill.',
  thin: '',
  params: { openW: 0.58, openH: 0.0, foam: 0.24, flow: 1.0, close: 1.0 },
  glsl: `float sBoxSea(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  float hw = p_openW;
  float h = p_openH * cl;
  if (hw < 0.015 || h < 0.016) return vec4(c0, 0.0);

  float sillY = -0.66;
  vec2 boxC = vec2(0.0, sillY + h * 0.5);
  vec2 boxH = vec2(hw, h * 0.5);
  float d = sBoxSea(uv - boxC, boxH);

  float cov = fillw(d, 0.28);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.42 * halo(max(d, 0.0), 0.13) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Vertical coordinate 0 at foaming sill lip, 1 at deep dark sea band tucked right under the rising gate.
  float vy = clamp((uv.y - sillY) / max(h, 0.02), 0.0, 1.0);
  float scroll = T * (2.8 * p_flow);
  float n1 = vnoise(vec2(uv.x * 6.2 + SEED * 13.0, vy * 4.2 + scroll));
  float n2 = vnoise(vec2(uv.x * 13.0 - scroll * 0.45, vy * 8.0 + scroll * 1.5));
  float bands = sin(vy * 16.0 + n1 * 3.4 + scroll * 1.4) * 0.5 + 0.5;
  float wave = sin(uv.x * 11.5 + n1 * 3.0 - scroll * 1.2) * 0.5 + 0.5;

  // Pronounced dark sea band behind the upper opening, turbulent bright current below, frothy cascade at the sill.
  float deepBand = smoothstep(0.22, 0.76, vy + (n1 - 0.5) * 0.14);
  float crest = smoothstep(0.56, 0.88, wave * 0.55 + bands * 0.45) * (1.0 - vy * 0.45);
  float foamCut = p_foam * 0.92 + 0.14 + (n2 - 0.5) * 0.16;
  float lipFoam = 1.0 - smoothstep(foamCut * 0.42, foamCut, vy);
  lipFoam = mix(lipFoam, step(0.45, lipFoam), hard * 0.88);
  crest = mix(crest, step(0.52, crest), hard * 0.88);

  vec3 deepCol = mix(c1 * 0.5, c1 * 0.92, 0.25 + 0.55 * bands);
  vec3 waterCol = mix(c0, deepCol, deepBand);
  waterCol = mix(waterCol, c2, clamp(lipFoam * 0.95 + crest * 0.48, 0.0, 1.0));

  vec3 outRgb = mix(c1, c0, 0.55);
  vec3 bodyRgb = inked(waterCol, d * 1.25);
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Rim sluice gate assembly: rigid twin vertical iron struts, top gantry beam, sill bar, ribbed rising gate slab
 * and a falling curtain of grit shedding off its lower edge.
 * Padded inside uv -1..1 (sill at y = -0.66, top at y = +0.66) so halos never clip the quad edge.
 * c0 is the heavy gate slab (secondary), c1 is the struts/trim/grit (accent), c2 is metallic highlights (core).
 */
export const sluiceGate = defineShape({
  name: 'water-depression-flood-sea-inlet-gate',
  about: 'Rigid twin iron struts, gantry beam and ribbed sluice gate rising vertically while shedding a sheet of grit.',
  thin: '',
  params: { openW: 0.58, strutW: 0.075, lift: 0.0, slabH: 0.26, rise: 1.0, grit: 0.0 },
  glsl: `float sBoxG(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float rz = clamp(p_rise, 0.0, 1.0);
  if (rz < 0.025) return vec4(c0, 0.0);

  float sillY = -0.66;
  float fullTopY = 0.66;
  float wScale = smoothstep(0.0, 0.22, rz);
  float topY = mix(sillY + 0.035, fullTopY, rz);
  float ow = p_openW * wScale;
  float sw = max(p_strutW * wScale, PIXEL * 1.15);
  float strutX = ow + sw * 0.85;
  float frameMidY = (sillY + topY) * 0.5;
  float frameHH = max((topY - sillY) * 0.5, 0.014);

  // Straight, rigid twin vertical iron struts with subtle horizontal structural collar bands.
  vec2 sp = vec2(abs(uv.x) - strutX, uv.y - frameMidY);
  float dStrut = sBoxG(sp, vec2(sw * 0.5, frameHH));

  // Top gantry crossbeam + twin hoist winch housings above the struts.
  float beamH = max(0.054 * wScale, PIXEL * 1.1);
  float dBeam = sBoxG(uv - vec2(0.0, topY - beamH * 0.55), vec2(strutX + sw * 1.15, beamH));
  float dCap = sBoxG(vec2(abs(uv.x) - strutX, uv.y - (topY + beamH * 0.2)), vec2(sw * 0.88, beamH * 0.85));

  // Heavy rim sill bar anchoring the sluice to the basin threshold.
  float sillH = max(0.042 * wScale, PIXEL * 1.0);
  float dSill = sBoxG(uv - vec2(0.0, sillY - sillH * 0.35), vec2(strutX + sw * 1.45, sillH));
  float dFrame = min(min(dStrut, dBeam), min(dCap, dSill));

  // Rising ribbed sluice gate slab between the struts, clipped cleanly inside the emerging/retracting gantry.
  float slabFullH = p_slabH * 2.0;
  float maxTravel = max((fullTopY - 0.054 * 1.25) - (sillY + slabFullH), 0.0);
  float botY = sillY + clamp(p_lift, 0.0, 1.0) * maxTravel;
  float visTop = min(botY + slabFullH, topY - beamH * 0.55);
  float visBot = min(botY, visTop);
  float visHH = max((visTop - visBot) * 0.5, 0.0);
  float dSlab = 9.0;
  if (visHH > 0.014) {
    float slabHW = ow + sw * 0.14;
    dSlab = sBoxG(uv - vec2(0.0, (visBot + visTop) * 0.5), vec2(slabHW, visHH));
  }

  float dMetal = min(dFrame, dSlab);
  float covMetal = fillw(dMetal, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);

  // Shade heavy ribbed gate slab (c0) vs lighter pale iron struts (mix c0 -> c1 + c2 glint).
  float onSlab = step(dSlab, dFrame + 0.002);
  float ly = clamp((uv.y - botY) / max(slabFullH, 0.02), 0.0, 1.0);
  float rib = smoothstep(0.42, 0.84, sin(ly * 21.99) * 0.5 + 0.5);
  float slabHWRef = max(ow + sw * 0.14, 0.05);
  float seam = 1.0 - smoothstep(0.0, 0.032, abs(abs(uv.x) - slabHWRef * 0.38));
  float botLip = 1.0 - smoothstep(0.03, 0.14, ly);
  float topEdge = smoothstep(0.84, 0.96, ly);

  vec3 slabCol = mix(c0 * 0.78, c0, 0.5 + 0.5 * rib);
  slabCol = mix(slabCol, c1, 0.32 * seam + 0.52 * botLip);
  slabCol = mix(slabCol, c2, 0.45 * topEdge + 0.38 * botLip * (1.0 - hard * 0.25));

  // Rigid pale iron struts with crisp bolt/brace bands and vertical specular edge.
  float strutHl = 1.0 - smoothstep(0.0, sw * 0.58, abs(abs(uv.x) - strutX + sw * 0.16));
  float collar = smoothstep(0.78, 0.95, sin((uv.y - sillY) * 26.0) * 0.5 + 0.5);
  vec3 frameCol = mix(c0, c1, 0.68);
  frameCol = mix(frameCol, c0 * 0.82, 0.24 * collar);
  frameCol = mix(frameCol, c2, 0.42 * strutHl);

  vec3 metalRgb = mix(frameCol, slabCol, onSlab);
  float inkScale = max(1.0, 0.095 / max(sw, 0.018));
  metalRgb = inked(metalRgb, dMetal * inkScale);

  // Shedding sheet of rust-coloured grit hanging directly beneath the rising gate's lower lip.
  float gritA = 0.0;
  float gapH = visBot - sillY;
  if (p_grit > 0.01 && gapH > 0.025 && rz > 0.4) {
    float gTop = visBot + 0.018;
    float gBot = max(sillY, visBot - min(gapH, 0.52));
    float gMid = (gTop + gBot) * 0.5;
    float gHH = max((gTop - gBot) * 0.5, 0.01);
    float dGritBox = sBoxG(uv - vec2(0.0, gMid), vec2(ow * 0.94, gHH));
    float gy = clamp((gTop - uv.y) / max(gTop - gBot, 0.02), 0.0, 1.0);
    float streaks = vnoise(vec2(uv.x * 18.0 + SEED * 29.0, uv.y * 5.5 + T * 7.2));
    float grain = vnoise(vec2(uv.x * 30.0 - SEED * 17.0, uv.y * 14.0 + T * 9.5));
    float mask = smoothstep(0.26 + gy * 0.34, 0.62 + gy * 0.24, streaks * 0.72 + grain * 0.35);
    float sheet = fillw(dGritBox, 0.24) * mask * (1.0 - gy * 0.62) * p_grit;
    gritA = mix(sheet, step(0.36, sheet), hard);
  }

  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.3 * halo(max(dMetal, 0.0), 0.1) * edgeFade;
  float a = max(max(covMetal, gritA), gl);
  if (a < 0.004) return vec4(c0, 0.0);

  vec3 gritCol = mix(c1, c2, 0.25);
  vec3 rgb = mix(gritCol, metalRgb, clamp(covMetal / max(max(covMetal, gritA), 1e-4), 0.0, 1.0));
  if (covMetal < 0.01 && gritA < 0.01) rgb = mix(c1, c0, 0.5);
  return vec4(rgb, a);
}`,
});

/**
 * Advancing foaming sea inflow front spreading out from the sluice threshold across the dry basin floor.
 * Curves organically outward from the gate opening (p_width) with no artificial flat horizontal wings,
 * and stays padded well inside uv -1..1 so halos never clip.
 * c0 is the main rushing water (primary), c1 is the deeper surging trough (secondary), c2 is the white foam crest (core).
 */
export const inflowFront = defineShape({
  name: 'water-depression-flood-sea-inlet-inflow',
  about: 'A surging fan of sea water with a scalloped foaming front curving organically out of a sluice opening.',
  thin: '',
  params: { reach: 0.0, recede: 0.0, foam: 0.24, width: 0.44, flow: 1.0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = clamp(p_reach, 0.0, 1.0);
  float rec = clamp(p_recede, 0.0, 1.0);
  float eff = r * (1.0 - rec);
  if (eff < 0.025) return vec4(c0, 0.0);

  // Sill line sits at uv.y = +0.58; water pours forward toward -y and fans organically outward in +-x.
  vec2 q = vec2(uv.x, uv.y - 0.58);
  float mouthW = clamp(p_width, 0.14, 0.68);
  float rx = mix(mouthW * 0.72, 0.76, eff);
  float ry = mix(0.08, 1.24, eff);
  vec2 e = vec2(q.x / max(rx, 0.05), min(q.y, 0.0) / max(ry, 0.05));
  float ang = atan(e.y, e.x);
  float scroll = T * 3.8 * p_flow;
  float nEdge = vnoise(vec2(ang * 4.5 + SEED * 19.0, eff * 4.0 - scroll * 0.6));
  float scallop = 0.058 * sin(ang * 10.0 + scroll + SEED * 6.283) + 0.062 * (nEdge - 0.5);
  float rad = (length(e) - (1.0 + scallop)) * min(rx, ry);

  // Organic shoulder curve outside the gate struts: flush with the sill inside |x| <= mouthW,
  // then curving smoothly downward outside the struts so wide surges never form sharp horizontal shelves.
  float pastMouth = max(abs(uv.x) - mouthW * 0.96, 0.0);
  float shoulderFrac = clamp(pastMouth / max(rx - mouthW * 0.75, 0.14), 0.0, 1.5);
  float shoulderDrop = 0.62 * ry * pow(shoulderFrac, 1.55);
  float topEdge = q.y + shoulderDrop - 0.035 * smoothstep(0.0, 0.25, eff);

  // Smooth intersection (soft max) between the outer scalloped fan and the curved sill shoulder.
  float kSmooth = 0.065;
  float hSm = clamp(0.5 + 0.5 * (topEdge - rad) / kSmooth, 0.0, 1.0);
  float d = mix(rad, topEdge, hSm) + kSmooth * hSm * (1.0 - hSm);

  float cov = fillw(d, 0.28);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.38 * halo(max(d, 0.0), 0.12) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Distance inward from the leading scalloped edge.
  float distIn = max(-d, 0.0);
  float fW = max(p_foam * 0.44 * (0.4 + 0.6 * eff), 0.028);
  float nFoam = vnoise(vec2(uv.x * 8.5 + SEED * 7.0, uv.y * 8.5 + scroll * 1.1));
  float nStream = vnoise(vec2(uv.x * 5.0, uv.y * 9.5 + scroll * 1.6));

  // Thick bright leading foam crest + secondary foaming surge bands racing outward from the sill.
  float leadFoam = 1.0 - smoothstep(fW * 0.35, fW * (1.05 + 0.55 * nFoam), distIn);
  float trailBand = smoothstep(0.60, 0.86, sin(length(e) * 14.0 - scroll * 1.7 + nStream * 2.6) * 0.5 + 0.5)
    * smoothstep(0.22, 0.86, length(e)) * (1.0 - rec * 0.6);
  float foamMask = clamp(leadFoam + trailBand * 0.52, 0.0, 1.0);
  foamMask = mix(foamMask, step(0.45, foamMask), hard * 0.88);

  // Deeper surging trough near the sill mouth (c1) transitioning to bright rushing water (c0) and foam crest (c2).
  float trough = 1.0 - smoothstep(0.10, 0.72, length(e) + (nStream - 0.5) * 0.16);
  vec3 waterRgb = mix(c0, c1, trough * 0.75);
  waterRgb = mix(waterRgb, c2, foamMask * 0.94);

  vec3 bodyRgb = inked(waterRgb, d * 1.25);
  vec3 glowRgb = mix(c0, c2, 0.42);
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
