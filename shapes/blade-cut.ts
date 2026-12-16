import { defineShape } from '../core/define.ts';

/**
 * A sharp blade cut that draws across the contact point, holds, then widens and splits open from the middle
 * into two short glowing edges that separate cleanly and shrink to nothing. Oriented along +x inside an elongated quad.
 */
export const bladeCut = defineShape({
  name: 'blade-cut',
  about: 'A razor blade cut that zips across a target, widens, and splits open from the middle into two short glowing edges.',
  params: {
    draw: 1,
    retract: 1,
    split: 0,
    gap: 0.42,
    edgeW: 0.12,
    bloom: 1,
    aspect: 2.2,
  },
  glsl: `vec4 shape(vec2 uv) {
  float span = 0.84;
  float x0 = -span * p_retract;
  float x1 = mix(-span + 0.04, span, clamp(p_draw, 0.0, 1.0)) * p_retract;
  float xm = 0.5 * (x0 + x1);
  float hl = max(0.02, 0.5 * (x1 - x0));
  float ax = clamp(abs(uv.x - xm) / hl, 0.0, 1.0);
  float taper = pow(max(0.0, 1.0 - ax * ax), 0.72);
  // Separate cleanly into two distinct edges (including at the tips) instead of staying pinned as a closed eye loop.
  float sep = p_split * p_gap * (0.34 + 0.66 * taper);
  float w = p_edgeW * taper;
  // Keep at least half an art pixel on pixel themes while the edges are still open.
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.55 * step(0.015, p_edgeW) * step(0.14, taper)) : w;
  float dEdgeY = abs(abs(uv.y) - sep);
  float dLine = dEdgeY - pxW;
  float dEnds = (abs(uv.x - xm) - hl) * p_aspect;
  float d = max(dLine, dEnds);
  float inside = fillw(d, max(0.07, pxW * 2.0));
  // Soft outer glow on glowing themes; stays well inside the quad border so it is never clipped.
  float glowR = min(0.16, 0.045 + pxW * 1.3);
  float g = EDGE * 0.65 * p_bloom * halo(max(d, 0.0), glowR) * step(0.005, p_edgeW);
  float a = max(inside, g);
  // Hot core along each edge spine, primary along the inner cutting lip, secondary along the outer bevel, tips and outer halo.
  float spine = clamp(1.0 - dEdgeY / max(pxW, 0.012), 0.0, 1.0);
  float tip = smoothstep(0.24, 0.82, ax);
  float outerLip = smoothstep(-pxW * 0.15, pxW * 0.52, abs(uv.y) - sep) * smoothstep(0.04, 0.32, p_split);
  float secMix = clamp(max(outerLip * 0.88, tip * 0.68 + p_split * 0.36), 0.0, 0.92);
  vec3 baseCol = mix(c0, c2, secMix);
  float coreAmt = spine * spine * (1.0 - 0.25 * p_split) * (1.0 - 0.25 * tip);
  vec3 fillCol = mix(baseCol, c1, coreAmt);
  vec3 body = mix(fillCol, inked(fillCol, d), smoothstep(0.048, 0.115, pxW));
  vec3 col = mix(mix(c2, c0, 0.45), body, inside);
  return vec4(col, a);
}`,
});
