// Custom WGSL-portable shapes for ice.ice-pack-frost-crackle: a chilled kitchen-counter frost pad,
// a translucent blue gel pack with crimped heat-sealed perimeter seams, and a pale sliding seam sheen.
import { defineShape } from '../core/define.ts';

const PACK_SDF = `
float rboxDist(vec2 q, vec2 halfExt, float r) {
  vec2 b = max(halfExt - vec2(r), vec2(0.02));
  vec2 d = abs(q) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
`;

/** Cool frosted chill pad resting on the kitchen counter beneath the blue gel pack. */
export const counterChillMat = defineShape({
  name: 'counter-chill-mat',
  about: 'A cool kitchen-counter chill mat with frosted corner plumes beneath a resting gel pack.',
  params: { hx: 0.84, hy: 0.72, frost: 1, pulse: 0, fillAmt: 0.58 },
  thin: '',
  glsl: `${PACK_SDF}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  vec2 ext = vec2(p_hx * ASPECT, p_hy);
  float cornerR = min(ext.x, ext.y) * 0.34;
  float d = rboxDist(q, ext, cornerR);
  float inside = fill(d);

  // Crisp frosted rim hugging the counter chill zone.
  float rimW = PIXEL > 0.0 ? PIXEL * 0.48 : 0.036;
  float rimCov = stroke(d + rimW * 0.35, rimW * 0.58) * inside;

  // Frost-crackle crystalline feathers radiating subtly around the chill mat border.
  float ang = atan(q.y, q.x);
  float wave = 0.5 + 0.5 * sin(ang * 10.0 + p_pulse * 6.2831853 + vnoise(q * 3.6 + vec2(PLAY * 2.3)) * 1.9);
  float outerBand = smoothstep(-0.42, -0.02, d) * inside;
  float frostPlume = outerBand * smoothstep(0.32, 0.86, wave) * p_frost;

  vec3 col = mix(c1, c2, clamp(0.28 + frostPlume * 0.72, 0.0, 1.0));
  col = mix(col, c0, clamp(rimCov * 0.84 + frostPlume * 0.25, 0.0, 1.0));

  float fillA = EDGE < 0.2 ? inside : inside * p_fillAmt;
  float a = max(max(fillA, rimCov), EDGE * 0.38 * halo(max(d, 0.0), 0.16));
  vec3 outCol = inside > 0.05 ? inked(col, d) : c0;
  return vec4(outCol, a);
}`,
});

/** Translucent blue gel pack resting on a counter: crimped heat-sealed flange + soft marbled gel pouch. */
export const gelPackBody = defineShape({
  name: 'gel-pack-body',
  about: 'A rounded blue gel pack with crimped heat-sealed plastic seams and soft marbled gel inside.',
  params: { hx: 0.78, hy: 0.74, seam: 0.14, soft: 1, phase: 0, fillAmt: 0.94 },
  thin: '',
  glsl: `${PACK_SDF}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  vec2 ext = vec2(p_hx * ASPECT, p_hy);
  float minExt = min(ext.x, ext.y);
  float cornerR = minExt * 0.20;
  float dOuter = rboxDist(q, ext, cornerR);

  // Inner pillowed gel pouch inset by the heat-sealed perimeter seam width.
  float seamSz = max(p_seam * minExt, PIXEL * 1.15);
  vec2 innerExt = max(ext - vec2(seamSz), vec2(0.08));
  float dInner = rboxDist(q, innerExt, max(cornerR * 0.62, 0.04));

  float packCov = fillw(dOuter, 0.34);
  float pouchCov = fillw(dInner, 0.32);
  float seamMask = clamp(packCov - pouchCov, 0.0, 1.0);

  // Crisp crimped heat-seal ribs along the welded perimeter flange.
  float crimpFreq = PIXEL > 0.0 ? 7.5 : 16.0;
  float onSide = step(abs(q.y) / max(ext.y, 0.05), abs(q.x) / max(ext.x, 0.05));
  float crimpCoord = mix(q.x, q.y, onSide) * crimpFreq;
  float crimp = smoothstep(0.15, 0.85, sin(crimpCoord * 6.2831853)) * seamMask;

  // Inner weld groove separating the flat crimped flange from the soft pillowed gel chamber.
  float weldW = PIXEL > 0.0 ? PIXEL * 0.46 : 0.026;
  float weldLine = stroke(dInner, weldW) * packCov;
  float outerRim = stroke(dOuter + weldW * 0.4, weldW * 0.55) * packCov;

  // Broad, soft seamless-looping marbled gel pockets undulating inside the pillow (exact period 1).
  float ang = p_phase * 6.2831853;
  vec2 drift = vec2(cos(ang), sin(ang)) * 0.28;
  float swirl1 = vnoise(q * 1.75 + drift + vec2(PLAY * 3.7, 1.4));
  float swirl2 = vnoise(q * 2.9 - drift * 0.75 + vec2(2.1, PLAY * 5.3));
  float softMix = 0.62 * swirl1 + 0.38 * swirl2;
  float marble = (EDGE < 0.2 ? smoothstep(0.46, 0.62, softMix) : smoothstep(0.35, 0.74, softMix)) * pouchCov * clamp(p_soft * 0.82, 0.18, 1.0);

  // Soft pillow bevel highlight along the upper-left curve of the plump gel chamber.
  float pillowDome = clamp(1.0 - length(q / max(innerExt, vec2(0.08))), 0.0, 1.0);
  float upperGloss = smoothstep(0.18, 0.88, (-q.x * 0.32 + q.y * 0.78) / max(minExt, 0.1)) * pillowDome * pouchCov;

  // Crisp embossed 6-ray cold-pack frost emblem in the centre of the pouch.
  float rMid = length(q / max(minExt * 0.38, 0.05));
  float hexAng = atan(q.y, q.x);
  float spoke = stroke(abs(sin(hexAng * 3.0)) * rMid, PIXEL > 0.0 ? PIXEL * 0.56 : 0.072) * step(rMid, 0.88);
  float hexRing = stroke(rMid - 0.36, PIXEL > 0.0 ? PIXEL * 0.45 : 0.065);
  float emblem = max(spoke, hexRing) * pouchCov * (EDGE < 0.2 ? 0.72 : 0.62);

  // Colour composition: crimped flange in primary/accent, gel chamber rich secondary with lush accent marbling & emblem.
  vec3 seamCol = mix(c0, c2, 0.24 + crimp * 0.42);
  vec3 gelCol = mix(c1, c2, clamp(marble * 0.86 + emblem * 0.78 + upperGloss * 0.26, 0.0, 1.0));
  gelCol = mix(gelCol, c0, clamp(upperGloss * 0.44 + (1.0 - pillowDome) * 0.16, 0.0, 1.0));

  vec3 col = mix(seamCol, gelCol, pouchCov);
  col = mix(col, c0, clamp(weldLine * 0.86 + outerRim * 0.92, 0.0, 1.0));

  float fillA = EDGE < 0.2 ? packCov : packCov * p_fillAmt;
  float a = max(max(fillA, max(weldLine, outerRim)), EDGE * 0.28 * halo(max(dOuter, 0.0), 0.11));
  vec3 outCol = packCov > 0.05 ? inked(col, dOuter) : c0;
  return vec4(outCol, a);
}`,
});

/** Soft pale sheen sliding continuously around the sealed perimeter seams of the gel pack. */
export const packSeamSheen = defineShape({
  name: 'pack-seam-sheen',
  about: 'A soft pale highlight sliding smoothly around the heat-sealed perimeter seams of a gel pack.',
  params: { hx: 0.78, hy: 0.74, seam: 0.14, travel: 0, strength: 1 },
  thin: '',
  glsl: `${PACK_SDF}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  vec2 ext = vec2(p_hx * ASPECT, p_hy);
  float minExt = min(ext.x, ext.y);
  float cornerR = minExt * 0.20;
  float seamSz = max(p_seam * minExt, PIXEL * 1.15);
  vec2 midExt = max(ext - vec2(seamSz * 0.5), vec2(0.06));
  float dMid = rboxDist(q, midExt, max(cornerR * 0.8, 0.05));

  // Seam band mask sitting directly over the sealed plastic border.
  float halfBand = max(seamSz * 0.54, PIXEL * 0.72);
  float dBand = abs(dMid) - halfBand;
  float bandCov = fillw(dBand, 0.3);

  // Two opposing smooth pale sheen arcs gliding continuously around the perimeter (exact period 1).
  float theta = atan(q.y / max(ext.y, 0.05), q.x / max(ext.x, 0.05));
  float headAng = p_travel * 6.2831853;
  float delta1 = abs(atan(sin(theta - headAng), cos(theta - headAng)));
  float delta2 = abs(atan(sin(theta - headAng + 3.14159265), cos(theta - headAng + 3.14159265)));

  float span = 0.68 + 0.24 * clamp(p_strength, 0.25, 2.0);
  float primaryArc = smoothstep(span, 0.0, delta1);
  float echoArc = smoothstep(span * 0.76, 0.0, delta2) * 0.68;
  float sheenAmt = clamp(max(primaryArc, echoArc) * p_strength, 0.0, 1.4);

  // Crisp bright highlight core right at the peak of the sliding sheen.
  float peakHot = EDGE < 0.2
    ? smoothstep(span * 0.72, span * 0.18, delta1)
    : smoothstep(span * 0.42, 0.0, delta1) * clamp(p_strength, 0.0, 1.25);
  float seamLine = stroke(dMid, PIXEL > 0.0 ? PIXEL * 0.52 : max(seamSz * 0.26, 0.02));

  float flatCut = EDGE < 0.2 ? step(0.28, sheenAmt) : clamp(sheenAmt, 0.0, 1.0);
  float cov = max(bandCov * flatCut * (EDGE < 0.2 ? 1.0 : 0.92), seamLine * flatCut);
  float softHalo = EDGE * 0.68 * clamp(sheenAmt, 0.0, 1.0) * halo(max(dBand, 0.0), halfBand * 1.85 + 0.06);

  vec3 col = mix(c2, c1, clamp(primaryArc * 0.55 + seamLine * 0.35, 0.0, 1.0));
  col = mix(col, c0, clamp(peakHot * 0.96, 0.0, 1.0));

  float a = max(cov, softHalo);
  return vec4(col, a);
}`,
});
