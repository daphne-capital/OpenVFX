// Shapes for fire.reel-edge-film-burn: a 35mm celluloid film frame with creeping corner nitrate scorch and emulsion blisters.
import { defineShape } from '../core/define.ts';

/**
 * A burning celluloid film frame: perforated film rails along both sides and a jagged nitrate scorch creeping
 * unevenly inward from a chosen corner along the adjacent edges, with a dull-amber heat shelf behind an
 * incandescent char border.
 * c0 is the incandescent char border (primary), c1 the deep charred nitrate scorch and rails (secondary),
 * c2 the hot ember filament and active glow (core).
 */
export const nitrateBurn = defineShape({
  name: 'nitrate-burn',
  about: 'A burning film frame with side sprocket rails and an uneven nitrate scorch creeping inward from one corner.',
  params: { open: 1, corner: 0, depth: 0.48, border: 0.12, pulse: 0, cycles: 2 },
  thin: '',
  glsl: `float boxD(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv;
  float px = max(PIXEL, 0.004);

  // Outer film frame sits at 0.76 of the quad so glow and ink stay safely inside quad borders.
  vec2 frameHalf = vec2(0.75, 0.71);
  float dFrameOuter = boxD(p, frameHalf);
  float dFrameInner = boxD(p, vec2(0.61, 0.61));

  // Side celluloid sprocket rails (left & right vertical bands with 5 rectangular sprocket holes per side).
  float dRail = max(dFrameOuter, -dFrameInner);
  float holeX = abs(p.x) - 0.68;
  float cellY = fract((p.y + 0.71) * 3.521) - 0.5;
  float dSprocket = boxD(vec2(holeX, cellY * 0.284), vec2(0.036, 0.066));
  float inSideRail = step(0.615, abs(p.x)) * step(abs(p.y), 0.63);
  float dRailPerf = inSideRail > 0.5 ? max(dRail, -dSprocket) : dRail;

  // Origin corner direction from p_corner (0..3 rotates smoothly around all 4 corners).
  float ang = p_corner * 1.5707963 + 0.78539816;
  vec2 cDir = vec2(cos(ang), sin(ang));
  vec2 cornerPt = sign(cDir) * frameHalf;
  float distCorner = length(p - cornerPt);
  float e1 = abs(p.x - cornerPt.x);
  float e2 = abs(p.y - cornerPt.y);
  float edgeCreep = min(e1, e2);

  // Seamless periodic flicker over the 2 s loop (whole cycles per U in 0..1).
  float phase = U * 6.2831853 * max(floor(p_cycles + 0.5), 1.0);
  float wig1 = sin(p.x * 9.5 + p.y * 7.2 + PLAY * 6.2831853) * 0.52 + cos(p.x * 16.0 - p.y * 13.0 + phase) * 0.28;
  float wig2 = sin((p.x - p.y) * 14.0 - phase) * 0.22;
  float ragged = (wig1 + wig2) * 0.088;

  // Uneven advancing nitrate scorch front eating inward from the corner and creeping along both adjacent edges.
  float reach = clamp(p_depth, 0.18, 0.85) * (0.93 + 0.09 * sin(phase) + 0.06 * p_pulse);
  float cornerFront = distCorner - (0.34 + reach * 1.06) + ragged;
  float edgeFront = max(edgeCreep - (0.09 + reach * 0.44) + ragged * 0.75, distCorner - (0.94 + reach * 0.92));
  float dScorchRaw = min(cornerFront, edgeFront);
  float dScorch = max(dFrameOuter, dScorchRaw);

  // Glowing incandescent char border hugging the inner eating front of the scorch.
  float bw = max(p_border, 1.45 * px);
  float frontAng = atan(p.y - cornerPt.y, p.x - cornerPt.x);
  float travelWave = 0.78 + 0.22 * sin(frontAng * 5.0 - phase);
  float dFront = max(dFrameOuter, abs(dScorchRaw) - bw * 0.52);
  float dFilament = max(dFrameOuter, abs(dScorchRaw + bw * 0.14) - max(bw * 0.24 * travelWave, 0.9 * px));

  float dBody = min(dRailPerf, dScorch);
  float covBody = fillw(dBody, 0.08);
  float covFront = fillw(dFront, max(bw * 1.6, 0.1));
  float covFil = fillw(dFilament, max(bw * 0.9, 0.08));
  float solidCov = max(covBody, max(covFront, covFil));

  float edgeFade = 1.0 - smoothstep(0.79, 0.96, max(abs(uv.x), abs(uv.y)));
  float outsideTrim = 1.0 - smoothstep(0.03, 0.14, max(dFrameOuter, 0.0));
  float frontHalo = EDGE * (0.62 + 0.25 * travelWave) * halo(max(dFront, 0.0), bw * 1.55 + 0.04) * edgeFade * outsideTrim;
  float railHalo = EDGE * 0.34 * halo(max(dBody, 0.0), 0.08) * edgeFade * outsideTrim;
  float alpha = max(solidCov * edgeFade, max(frontHalo, railHalo));

  // Layered scorch shading: incandescent front (c0) -> dull amber scorch shelf -> charred nitrate corner with faint crackle veins (c1).
  float charGrad = clamp(-dScorchRaw / max(bw * 2.8, 0.16), 0.0, 1.0);
  float crackle = 0.5 + 0.5 * sin(p.x * 24.0 + p.y * 19.0 + PLAY * 6.2831853) * cos(p.x * 15.0 - p.y * 27.0);
  vec3 amberShelf = mix(c0, c1, smoothstep(0.0, 0.72, charGrad));
  vec3 charRgb = mix(amberShelf, mix(c1, c0, 0.18 * crackle), smoothstep(0.45, 0.95, charGrad));
  vec3 rgb = mix(charRgb, c0, clamp(covFront, 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(covFil * (0.72 + 0.28 * EDGE) * travelWave, 0.0, 1.0));

  vec3 inkedRgb = inked(rgb, dBody * 1.25);
  vec3 solidRgb = mix(inkedRgb, rgb, clamp(covFil * 0.85, 0.0, 1.0));
  vec3 haloRgb = mix(c1, c0, clamp(frontHalo / max(frontHalo + railHalo, 0.0001), 0.0, 1.0));
  vec3 outRgb = mix(haloRgb, solidRgb, clamp((solidCov * edgeFade) / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});

/**
 * Boiling emulsion blisters swelling and popping along the advancing nitrate burn front.
 * c0 is the vibrant blister rim, burst ring and outer heat leak (accent), c1 the molten blister dome (primary),
 * c2 the hot pop core (core).
 */
export const emulsionBlisters = defineShape({
  name: 'emulsion-blisters',
  about: 'Heat-swollen emulsion blisters bubbling and popping seamlessly along a burning film corner.',
  params: { open: 1, corner: 0, depth: 0.48, count: 6, cycles: 2 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv;
  float px = max(PIXEL, 0.004);

  vec2 frameHalf = vec2(0.73, 0.69);
  float ang = p_corner * 1.5707963 + 0.78539816;
  vec2 cornerPt = sign(vec2(cos(ang), sin(ang))) * frameHalf;
  float reach = clamp(p_depth, 0.18, 0.85);
  float frontR = 0.34 + reach * 1.02;

  float nB = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float cyc = max(floor(p_cycles + 0.5), 1.0);

  float dDome = 10.0;
  float dRing = 10.0;
  float popHot = 0.0;

  // Up to 8 blister beads distributed along the curved burn front arc inside the frame.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < nB) {
      float f = (fi + 0.5) / nB;
      float inAng = ang + 3.14159265 + mix(-0.72, 0.72, f);
      float rJit = frontR * (0.85 + 0.24 * hash21(vec2(fi + 1.3, floor(PLAY * 47.0))));
      vec2 bp = cornerPt + vec2(cos(inAng), sin(inAng)) * rJit;
      bp = clamp(bp, -frameHalf + vec2(0.09), frameHalf - vec2(0.09));

      // Seamless swelling & popping phase over U in 0..1.
      float ph = fract(U * cyc + f * 1.37 + PLAY * 0.5);
      float swell = ph < 0.65 ? smoothstep(0.0, 0.65, ph) : max(0.0, 1.0 - (ph - 0.65) / 0.35);
      float br = max(0.068 + 0.075 * swell, 1.5 * px);
      float dist = length(p - bp);
      float dCur = dist - br;
      float dRCur = abs(dist - br * 0.86) - max(0.036, 1.2 * px);
      if (dCur < dDome) {
        dDome = dCur;
        popHot = smoothstep(0.45, 0.72, ph) * (1.0 - smoothstep(0.72, 0.95, ph));
      }
      dRing = min(dRing, dRCur);
    }
  }

  float edgeFade = 1.0 - smoothstep(0.79, 0.96, max(abs(uv.x), abs(uv.y)));
  float covDome = fillw(dDome, 0.12) * edgeFade;
  float covRing = fillw(dRing, 0.1) * edgeFade;
  float bloom = EDGE * 0.78 * halo(max(dDome, 0.0), 0.19) * edgeFade;
  float alpha = max(max(covDome, covRing), bloom);

  // Vibrant blister dome and ring in c0 (accent), molten highlight in c1/c2 on pop.
  vec3 domeRgb = mix(c0, c1, 0.15 * EDGE);
  vec3 rgb = mix(domeRgb, c0, clamp(covRing, 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(covDome * (0.14 * EDGE + 0.42 * popHot), 0.0, 1.0));
  vec3 inkedRgb = inked(rgb, dDome * 1.65);
  vec3 outRgb = mix(c0, inkedRgb, clamp(max(covDome, covRing) / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});
