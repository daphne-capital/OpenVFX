// Emitter and receiver node shape for tech.laser-tripwire.
import { defineShape } from '../core/define.ts';

/**
 * Wall-mounted laser emitter / receiver head facing +x: mounting flange, beveled housing (c0), emitter barrel,
 * bright diode lens and status LED bar (c1), plus a tight directional optical bloom on soft-light themes (EDGE > 0.2)
 * that tapers to zero before the quad border. On flat themes (EDGE <= 0.2) bloom is off so the silhouette stays solid.
 */
export const tripwireEmitter = defineShape({
  name: 'tripwire-emitter',
  about: 'A wall-mounted security laser emitter node facing +x: flange and beveled c0 housing with a glowing c1 lens and status bar.',
  params: {
    lit: 1,
    bloom: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  // Wall mounting flange on the back edge.
  vec2 qf = abs(uv - vec2(-0.56, 0.0));
  float dFlange = max(qf.x - 0.12, qf.y - 0.52);

  // Beveled main housing body.
  vec2 qb = abs(uv - vec2(-0.18, 0.0));
  float dBox = max(qb.x - 0.34, qb.y - 0.39);
  float dCham = (qb.x + qb.y - 0.60) * 0.70710678;
  float dBody = max(dBox, dCham);

  // Forward emitter nozzle barrel.
  vec2 qn = abs(uv - vec2(0.28, 0.0));
  float dNoz = max(qn.x - 0.18, qn.y - 0.20);
  float dShell = min(min(dFlange, dBody), dNoz);

  // Glowing diode aperture lens at the tip of the barrel.
  float lensR = max(0.18, 0.72 * PIXEL);
  float dLens = length(uv - vec2(0.46, 0.0)) - lensR;

  // Vertical status indicator LED bar on the housing.
  vec2 ql = abs(uv - vec2(-0.20, 0.0));
  float ledW = max(0.08, 0.55 * PIXEL);
  float dLed = max(ql.x - ledW, ql.y - 0.20);

  float dAll = min(dShell, dLens);
  float bodyA = fill(dAll);

  // Fade optical bloom strictly to zero before all four quad borders (Chebyshev distance).
  float boxR = max(abs(uv.x), abs(uv.y));
  float fadeEdge = 1.0 - smoothstep(0.70, 0.96, boxR);
  float bloom = step(0.2, EDGE) * EDGE * p_bloom * clamp(p_lit, 0.0, 1.0) * (
    0.75 * halo(max(dLens, 0.0), 0.28) + 0.25 * halo(max(dLed, 0.0), 0.18)
  ) * fadeEdge;

  float outA = max(bodyA, bloom);
  vec3 bodyCol = mix(c0 * 0.56, c0, fillw(min(dNoz, dBody + 0.14), 0.14));
  float litMask = max(fillw(dLens, 0.18), fillw(dLed, 0.14) * clamp(p_lit, 0.0, 1.0));
  vec3 solidCol = mix(bodyCol, c1, litMask);
  vec3 inkedCol = inked(solidCol, dAll);
  vec3 outCol = mix(c1, inkedCol, clamp(bodyA / max(outA, 0.0001), 0.0, 1.0));
  return vec4(outCol, outA);
}`,
});
